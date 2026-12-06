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

  it("rejects a repository after its directory-entry budget is reached", async () => {
    const root = await makeRoot();
    await writeFile(path.join(root, "a.js"), "1;\n");
    await writeFile(path.join(root, "b.js"), "2;\n");

    await expect(indexRepository(root, { maxEntries: 1 })).rejects.toThrow("directory entry limit");
  });

  it("rejects a repository after its eligible-file budget is reached", async () => {
    const root = await makeRoot();
    await writeFile(path.join(root, "a.js"), "1;\n");
    await writeFile(path.join(root, "b.ts"), "2;\n");

    await expect(indexRepository(root, { maxFiles: 1 })).rejects.toThrow("eligible file limit");
  });

  it("rejects content that exceeds the aggregate source and context byte budget", async () => {
    const root = await makeRoot();
    await writeFile(path.join(root, "a.js"), "12345");
    await writeFile(path.join(root, "b.js"), "67890");

    await expect(indexRepository(root, { maxTotalBytes: 8 })).rejects.toThrow("aggregate source/context byte limit");
  });

  it("rejects an oversized .gitignore before loading its rules", async () => {
    const root = await makeRoot();
    await writeFile(path.join(root, ".gitignore"), "ignored/\n");

    await expect(indexRepository(root, { maxGitignoreBytes: 4 })).rejects.toThrow(".gitignore byte limit");
  });

  it("rejects a .gitignore that exceeds the rule-count limit", async () => {
    const root = await makeRoot();
    await writeFile(path.join(root, ".gitignore"), "one\ntwo\n");

    await expect(indexRepository(root, { maxGitignoreRules: 1 })).rejects.toThrow(".gitignore rule limit");
  });

  it("rejects directory nesting beyond the configured depth", async () => {
    const root = await makeRoot();
    await mkdir(path.join(root, "one", "two"), { recursive: true });

    await expect(indexRepository(root, { maxDirectoryDepth: 1 })).rejects.toThrow("directory depth limit");
  });

  it("rejects invalid limit overrides", async () => {
    const root = await makeRoot();

    await expect(indexRepository(root, { maxEntries: 0 })).rejects.toThrow("Indexing limits must be positive safe integers");
  });

  it("does not allow caller overrides to raise the safe defaults", async () => {
    const root = await makeRoot();

    await expect(indexRepository(root, { maxEntries: 50_001 })).rejects.toThrow("no greater than defaults");
  });
});
