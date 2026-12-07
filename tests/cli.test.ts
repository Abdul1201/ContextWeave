import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { runCli } from "../src/cli/run.js";

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

function capture() {
  const stdout: string[] = [];
  const stderr: string[] = [];
  return { stdout, stderr, output: { stdout: (value: string) => stdout.push(value), stderr: (value: string) => stderr.push(value) } };
}

describe("ContextWeave CLI", () => {
  it("documents the benchmark command in CLI help", async () => {
    const io = capture();
    const code = await runCli(["--help"], io.output);

    expect(code).toBe(0);
    expect(io.stdout[0]).toContain("contextweave benchmark <repository> --tasks <manifest.json>");
  });

  it("prints machine-readable index output with ContextWeave identity", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "contextweave-cli-"));
    roots.push(root);
    await writeFile(path.join(root, "index.ts"), "export function answer() { return 42; }");
    const io = capture();

    const code = await runCli(["index", root, "--json"], io.output);
    const result = JSON.parse(io.stdout[0]);

    expect(code).toBe(0);
    expect(result).toMatchObject({ product: "ContextWeave", command: "index" });
    expect(result.symbols[0]).toMatchObject({ name: "answer", path: "index.ts" });
    expect(JSON.stringify(result)).not.toContain("astFeatures");
    expect(JSON.stringify(result)).not.toContain("parameterCount");
    expect(io.stderr).toEqual([]);
  });

  it("explains reuse candidates and validates command arguments", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "contextweave-cli-"));
    roots.push(root);
    await writeFile(path.join(root, "one.js"), "export function add(a, b) { return a + b; }");
    await writeFile(path.join(root, "two.js"), "export function add(a, b) { return a + b; }");
    const io = capture();

    const reuseCode = await runCli(["reuse", root], io.output);
    const invalidCode = await runCli(["unknown"], io.output);

    expect(reuseCode).toBe(0);
    expect(io.stdout.join("\n")).toContain("Review behavior independently");
    expect(invalidCode).toBe(2);
    expect(io.stderr[0]).toContain("ContextWeave");
  });

  it("returns ranked reuse evidence and explicit search completeness in JSON", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "contextweave-cli-"));
    roots.push(root);
    await writeFile(path.join(root, "one.js"), "export function add(a, b) { return a + b; }");
    await writeFile(path.join(root, "two.js"), "export function sum(a, b) { return a + b + 1; }");
    const io = capture();

    const code = await runCli(["reuse", root, "--json"], io.output);
    const result = JSON.parse(io.stdout[0]);

    expect(code).toBe(0);
    expect(result.analysis).toMatchObject({ comparisonsPerformed: 1, truncated: false });
    expect(result.candidates[0]).toMatchObject({ matchType: "structural", signatureCompatibility: "compatible" });
    expect(result.candidates[0].score).toBeGreaterThan(0);
    expect(JSON.stringify(result)).not.toContain("astFeatures");
    expect(JSON.stringify(result)).not.toContain("normalizedAst");
  });

  it("compiles JSON context through the shared CLI workflow", async () => {
    const root = await mkdtemp(path.join(os.tmpdir(), "contextweave-cli-"));
    roots.push(root);
    await writeFile(path.join(root, "index.ts"), "export function answer() { return 42; }");
    const io = capture();

    const code = await runCli(["compile", root, "--task", "answer", "--budget", "10000", "--json"], io.output);
    const result = JSON.parse(io.stdout[0]);

    expect(code).toBe(0);
    expect(result).toMatchObject({ product: "ContextWeave", command: "compile", status: "ready", encoding: "cl100k_base" });
    expect(result.bundle).toContain("# ContextWeave compiled context");
  });

  it("prints a local JSON route recommendation from a caller-supplied catalog", async () => {
    const catalog = path.resolve("examples/models.json");
    const io = capture();

    const code = await runCli([
      "route", "--models", catalog, "--task-kind", "design", "--reasoning-effort", "high",
      "--context-tokens", "20000", "--output-tokens", "3000", "--json",
    ], io.output);
    const result = JSON.parse(io.stdout[0]);

    expect(code).toBe(0);
    expect(result).toMatchObject({
      product: "ContextWeave",
      command: "route",
      status: "recommended",
      selectedModel: { id: "reasoning-large", provider: "example-provider" },
    });
    expect(result.providerInvoked).toBeUndefined();
    expect(io.stderr).toEqual([]);
  });

  it("rejects unknown route flags and missing catalog fields", async () => {
    const io = capture();
    const code = await runCli(["route", "--unexpected"], io.output);
    const missingIo = capture();
    const missingCode = await runCli(["route", "--models", "examples/models.json"], missingIo.output);
    expect(code).toBe(2);
    expect(io.stderr[0]).toContain("unknown route option");
    expect(missingCode).toBe(2);
    expect(missingIo.stderr[0]).toContain("--task-kind");
  });

  it("runs the benchmark command, prints JSON, writes an external report, and preserves required-path misses", async () => {
    const repository = await mkdtemp(path.join(os.tmpdir(), "contextweave-benchmark-repo-"));
    const inputDir = await mkdtemp(path.join(os.tmpdir(), "contextweave-benchmark-input-"));
    const outputDir = await mkdtemp(path.join(os.tmpdir(), "contextweave-benchmark-output-"));
    roots.push(repository, inputDir, outputDir);
    await writeFile(path.join(repository, "index.js"), "export function answer() { return 42; }\n");
    const manifestPath = path.join(inputDir, "tasks.json");
    await writeFile(manifestPath, JSON.stringify({
      fixture: "cli-fixture",
      cases: [{ id: "answer-case", task: "answer", requiredPaths: ["index.js", "missing.js"] }],
    }));
    const reportPath = path.join(outputDir, "report.json");
    const io = capture();

    const code = await runCli(["benchmark", repository, "--tasks", manifestPath, "--out", reportPath, "--json"], io.output);
    const report = JSON.parse(io.stdout[0]!);
    const written = JSON.parse(await readFile(reportPath, "utf8"));

    expect(code).toBe(0);
    expect(report).toEqual(written);
    expect(report).toMatchObject({ product: "ContextWeave", schemaVersion: 2, fixture: "cli-fixture" });
    expect(report.cases[0].measurements[2].requiredContext.missingPaths).toEqual(["missing.js"]);
    expect(io.stderr).toEqual([]);
  });

  it("visibly escapes terminal controls from human-readable benchmark manifests", async () => {
    const repository = await mkdtemp(path.join(os.tmpdir(), "contextweave-benchmark-repo-"));
    const inputDir = await mkdtemp(path.join(os.tmpdir(), "contextweave-benchmark-input-"));
    roots.push(repository, inputDir);
    await writeFile(path.join(repository, "index.js"), "export function answer() { return 42; }\n");
    const manifestPath = path.join(inputDir, "tasks.json");
    await writeFile(manifestPath, JSON.stringify({
      fixture: "cli-fixture",
      cases: [{ id: "case\u001b[2J", task: "answer\nmalicious", requiredPaths: ["missing\u001b[31m.js"] }],
    }));
    const io = capture();

    const code = await runCli(["benchmark", repository, "--tasks", manifestPath], io.output);
    const combined = io.stdout.join("\n");

    expect(code).toBe(0);
    expect(combined).not.toContain("\u001b");
    expect(combined).toContain("case\\u{1B}[2J");
    expect(combined).toContain("answer\\u{A}malicious");
    expect(combined).toContain("missing\\u{1B}[31m.js");
  });

  it("rejects invalid benchmark manifests and malformed command arguments", async () => {
    const repository = await mkdtemp(path.join(os.tmpdir(), "contextweave-benchmark-repo-"));
    const inputDir = await mkdtemp(path.join(os.tmpdir(), "contextweave-benchmark-input-"));
    roots.push(repository, inputDir);
    await writeFile(path.join(repository, "index.js"), "export function answer() { return 42; }\n");
    const manifestPath = path.join(inputDir, "tasks.json");
    await writeFile(manifestPath, JSON.stringify({ fixture: "cli-fixture", cases: [{ id: "bad", task: 7, requiredPaths: [] }] }));

    const invalidManifestIo = capture();
    const invalidManifestCode = await runCli(["benchmark", repository, "--tasks", manifestPath], invalidManifestIo.output);
    const missingManifestIo = capture();
    const missingManifestCode = await runCli(["benchmark", repository], missingManifestIo.output);
    const duplicateFlagIo = capture();
    const duplicateFlagCode = await runCli(["benchmark", repository, "--tasks", manifestPath, "--tasks", manifestPath], duplicateFlagIo.output);

    expect(invalidManifestCode).toBe(1);
    expect(invalidManifestIo.stderr[0]).toContain("invalid benchmark task manifest");
    expect(missingManifestCode).toBe(2);
    expect(missingManifestIo.stderr[0]).toContain("--tasks");
    expect(duplicateFlagCode).toBe(2);
    expect(duplicateFlagIo.stderr[0]).toContain("may only be provided once");
  });

  it("refuses benchmark output inside the repository and does not overwrite external files", async () => {
    const repository = await mkdtemp(path.join(os.tmpdir(), "contextweave-benchmark-repo-"));
    const inputDir = await mkdtemp(path.join(os.tmpdir(), "contextweave-benchmark-input-"));
    const outputDir = await mkdtemp(path.join(os.tmpdir(), "contextweave-benchmark-output-"));
    roots.push(repository, inputDir, outputDir);
    await writeFile(path.join(repository, "index.js"), "export function answer() { return 42; }\n");
    const manifestPath = path.join(inputDir, "tasks.json");
    await writeFile(manifestPath, JSON.stringify({ fixture: "cli-fixture", cases: [{ id: "answer", task: "answer", requiredPaths: [] }] }));

    const insideIo = capture();
    const insideCode = await runCli(["benchmark", repository, "--tasks", manifestPath, "--out", path.join(repository, "report.json")], insideIo.output);
    const existingPath = path.join(outputDir, "report.json");
    await writeFile(existingPath, "keep this report\n");
    const overwriteIo = capture();
    const overwriteCode = await runCli(["benchmark", repository, "--tasks", manifestPath, "--out", existingPath], overwriteIo.output);

    expect(insideCode).toBe(1);
    expect(insideIo.stderr[0]).toContain("outside the analyzed repository");
    expect(overwriteCode).toBe(1);
    expect(await readFile(existingPath, "utf8")).toBe("keep this report\n");
  });
});

it("marks size-limited context incomplete and names the skipped file", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "contextweave-size-"));
  roots.push(root);
  await writeFile(path.join(root, "answer.js"), "export function answer() { return 42; }");
  await writeFile(path.join(root, "large.js"), "//".padEnd(1_000_001, "x"));
  const args = ["compile", root, "--task", "answer", "--budget", "1000"];
  const json = capture();
  expect(await runCli([...args, "--json"], json.output)).toBe(0);
  expect(JSON.parse(json.stdout[0]!)).toMatchObject({
    status: "ready",
    indexStatus: "incomplete",
    omittedFiles: expect.arrayContaining([{
      path: "large.js", reason: "source file exceeds the 1 MB indexing limit",
    }]),
  });
  const text = capture();
  expect(await runCli(args, text.output)).toBe(0);
  expect(text.stderr.join("\n")).toContain("index incomplete");
  expect(text.stderr.join("\n")).toContain("large.js: source file exceeds the 1 MB indexing limit");
});

it("honors the explicit retention and aggressive budget policies", async () => {
  const root = await mkdtemp(path.join(os.tmpdir(), "contextweave-mode-"));
  roots.push(root);
  await writeFile(path.join(root, "entry.js"), 'import { helper } from "./helper.js"; export function answer() { return helper(); }');
  await writeFile(path.join(root, "helper.js"), `export function helper() { return "${" word".repeat(400)}"; }`);
  const args = ["compile", root, "--task", "answer", "--budget", "150", "--json", "--mode"];
  const aggressive = capture();
  const retention = capture();
  expect(await runCli([...args, "aggressive"], aggressive.output)).toBe(0);
  expect(JSON.parse(aggressive.stdout[0]!)).toMatchObject({ mode: "aggressive", status: "ready" });
  expect(await runCli([...args, "retention"], retention.output)).toBe(3);
  expect(JSON.parse(retention.stdout[0]!)).toMatchObject({ mode: "retention", status: "budget_conflict" });
  expect(await runCli([...args, "invalid"], capture().output)).toBe(2);
});
