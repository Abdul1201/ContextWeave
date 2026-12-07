import { mkdtemp, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { indexRepository } from "../src/indexer/index.js";
import { analyzeReuseCandidates, findReuseCandidates } from "../src/reuse/match.js";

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

  it("suggests structural reuse for compatible declarations while retaining operator evidence", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "contextweave-reuse-"));
    roots.push(root);
    await writeFile(path.join(root, "one.js"), "export function calculate(a, b) { return a + b; }");
    await writeFile(path.join(root, "two.js"), "export function calculate(a, b) { return a * b; }");

    const candidates = findReuseCandidates(await indexRepository(root));

    expect(candidates).toHaveLength(1);
    expect(candidates[0]).toMatchObject({ matchType: "structural", signatureCompatibility: "exact" });
    expect(candidates[0].score).toBeGreaterThan(0.5);
    expect(candidates[0].score).toBeLessThan(1);
  });

  it("excludes structural suggestions with incompatible callable arity", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "contextweave-reuse-"));
    roots.push(root);
    await writeFile(path.join(root, "one.js"), "export function calculate(a, b) { return a + b; }");
    await writeFile(path.join(root, "two.js"), "export function calculate(a) { return a + 1; }");

    expect(findReuseCandidates(await indexRepository(root))).toEqual([]);
  });

  it("ranks closer compatible structures first and reports comparison truncation", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "contextweave-reuse-"));
    roots.push(root);
    await writeFile(path.join(root, "a.js"), "export function calculate(a, b) { return a + b; }");
    await writeFile(path.join(root, "b.js"), "export function compute(a, b) { return a + b; }");
    await writeFile(path.join(root, "c.js"), "export function calculate(a, b) { return a + b + 1; }");

    const index = await indexRepository(root);
    const ranked = analyzeReuseCandidates(index);
    const analysis = analyzeReuseCandidates(index, { maxComparisons: 1 });

    expect(ranked.candidates[0].score).toBeGreaterThan(ranked.candidates[1].score);
    expect(analysis.comparisonsPerformed).toBe(1);
    expect(analysis.truncated).toBe(true);
  });

  it("counts incompatible pairs toward the work bound and rejects raised limits", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "contextweave-reuse-"));
    roots.push(root);
    await writeFile(path.join(root, "one.js"), "export function one(a) { return a; }");
    await writeFile(path.join(root, "two.js"), "export class Two { value() { return 1; } }");
    await writeFile(path.join(root, "three.js"), "export function three(a, b) { return a + b; }");
    const index = await indexRepository(root);

    const analysis = analyzeReuseCandidates(index, { maxComparisons: 1 });

    expect(analysis).toMatchObject({ comparisonsPerformed: 1, truncated: true, candidates: [] });
    expect(() => analyzeReuseCandidates(index, { maxComparisons: 20_001 })).toThrow("no greater than 20000");
    expect(() => findReuseCandidates(index, { maxComparisons: 1 })).toThrow("call analyzeReuseCandidates");
  });
});
