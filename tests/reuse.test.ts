import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { indexRepository } from "../src/indexer/index.js";
import { findReuseCandidates } from "../src/reuse/match.js";

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

describe("findReuseCandidates", () => {
  it("reports exact AST matches with source provenance and a cautious explanation", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "contextweave-reuse-"));
    roots.push(root);
    await writeFile(path.join(root, "one.js"), "export function add(a, b) { return a + b; }");
    await writeFile(path.join(root, "two.js"), "// comment\nexport function add(a, b) {\n return a + b;\n}");

    const candidates = findReuseCandidates(await indexRepository(root));

    expect(candidates).toHaveLength(1);
    expect(candidates[0].score).toBe(1);
    expect(candidates[0].symbols.map(({ path: sourcePath }) => sourcePath)).toEqual(["one.js", "two.js"]);
    expect(candidates[0].explanation).toContain("Review behavior independently");
    expect(JSON.stringify(candidates)).not.toContain("normalizedAst");
  });

  it("keeps misleadingly similar declarations separate when AST operators differ", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "contextweave-reuse-"));
    roots.push(root);
    await writeFile(path.join(root, "one.js"), "export function calculate(a, b) { return a + b; }");
    await writeFile(path.join(root, "two.js"), "export function calculate(a, b) { return a * b; }");

    expect(findReuseCandidates(await indexRepository(root))).toEqual([]);
  });
});
