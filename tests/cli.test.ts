import { mkdtemp, rm, writeFile } from "node:fs/promises";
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
});
