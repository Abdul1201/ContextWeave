import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { indexRepository } from "../src/indexer/index.js";

const temporaryRoots: string[] = [];

async function makeRoot(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "contextweave-index-"));
  temporaryRoots.push(root);
  return root;
}

afterEach(async () => {
  await Promise.all(temporaryRoots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

describe("indexRepository", () => {
  it("indexes supported source files and ignores dependency/build directories and unsupported secrets files", async () => {
    const root = await makeRoot();
    await mkdir(path.join(root, "src"));
    await mkdir(path.join(root, "node_modules", "fake"), { recursive: true });
    await mkdir(path.join(root, "dist"));
    await writeFile(path.join(root, "src", "main.ts"), 'import "./dep.js";\nexport const value = 3;');
    await writeFile(path.join(root, "node_modules", "fake", "ignored.js"), "export function ignored() {}");
    await writeFile(path.join(root, "dist", "built.js"), "export function built() {}");
    await writeFile(path.join(root, ".env"), "API_KEY=sample");

    const result = await indexRepository(root);

    expect(result.files).toEqual(["src/main.ts"]);
    expect(result.symbols.map((symbol) => symbol.name)).toEqual(["value"]);
    expect(result.imports[0]).toMatchObject({ specifier: "./dep.js", path: "src/main.ts" });
    expect(result.fileExclusions).toContainEqual({ path: "node_modules/", reason: "directory excluded by ContextWeave defaults" });
    expect(result.fileExclusions).toContainEqual({ path: "dist/", reason: "directory excluded by ContextWeave defaults" });
    expect(result.fileExclusions).toContainEqual({ path: ".env", reason: "unsupported file type" });
  });

  it("applies root and nested .gitignore rules before reading source files", async () => {
    const root = await makeRoot();
    await mkdir(path.join(root, "src"), { recursive: true });
    await mkdir(path.join(root, "ignored"));
    await writeFile(path.join(root, ".gitignore"), "private.js\nignored/\nsrc/keep.js\n");
    await writeFile(path.join(root, "src", ".gitignore"), "local.js\n!keep.js\n");
    await writeFile(path.join(root, "src", "main.ts"), "export function visible() {}");
    await writeFile(path.join(root, "src", "keep.js"), "export function restored() {}");
    await writeFile(path.join(root, "src", "local.js"), "export function localSecret() {}");
    await writeFile(path.join(root, "private.js"), "export function privateSecret() {}");
    await writeFile(path.join(root, "ignored", "ignored.js"), "export function ignored() {}");

    const result = await indexRepository(root);

    expect(result.files).toEqual(["src/keep.js", "src/main.ts"]);
    expect(result.symbols.map((symbol) => symbol.name)).toEqual(["restored", "visible"]);
    expect(result.fileExclusions).toContainEqual({ path: "ignored/", reason: "directory excluded by .gitignore" });
    expect(result.fileExclusions).toContainEqual({ path: "src/local.js", reason: "file excluded by .gitignore" });
    expect(result.fileExclusions).not.toContainEqual({ path: "src/keep.js", reason: "file excluded by .gitignore" });
  });

  it("does not follow directory symlinks or junctions outside the root", async () => {
    const root = await makeRoot();
    const outside = await makeRoot();
    await writeFile(path.join(outside, "external.js"), "export function external() {}");
    const linkPath = path.join(root, "linked");
    await symlink(outside, linkPath, process.platform === "win32" ? "junction" : "dir");

    const result = await indexRepository(root);
    expect(result.files).toEqual([]);
    expect(result.symbols).toEqual([]);
    expect(result.fileExclusions).toContainEqual({ path: "linked", reason: "symlink not followed" });
  });

  it("rejects non-directory and inaccessible roots", async () => {
    const root = await makeRoot();
    const file = path.join(root, "plain.js");
    await writeFile(file, "export const n = 1;");

    await expect(indexRepository(path.join(root, "missing"))).rejects.toThrow("Cannot access repository root");
    await expect(indexRepository(file)).rejects.toThrow("not a directory");
  });

  it("skips oversized source files", async () => {
    const root = await makeRoot();
    const file = path.join(root, "large.js");
    await writeFile(file, `//${"x".repeat(1_000_001)}`);

    const result = await indexRepository(root);
    expect(result.files).toEqual([]);
    expect(result.skippedLargeFiles).toEqual(["large.js"]);
    expect(result.fileExclusions).toContainEqual({ path: "large.js", reason: "source file exceeds the 1 MB indexing limit" });
  });
});
