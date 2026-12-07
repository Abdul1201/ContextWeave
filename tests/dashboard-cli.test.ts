import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { runCli } from "../src/cli/run.js";

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

async function makeProject(): Promise<{ workspace: string; root: string; output: string }> {
  const workspace = await mkdtemp(path.join(os.tmpdir(), "contextweave-dashboard-"));
  roots.push(workspace);
  const root = path.join(workspace, "repo");
  await mkdir(root);
  await writeFile(path.join(root, "index.js"), 'export function answer() { return "PRIVATE_SOURCE_SENTINEL"; }\n');
  return { workspace, root, output: path.join(workspace, "report.html") };
}

function dashboardArgs(root: string, output: string): string[] {
  return [
    "dashboard", root, "--task", "answer", "--budget", "4000", "--models", path.resolve("examples/models.json"),
    "--task-kind", "edit", "--reasoning-effort", "medium", "--output-tokens", "1000", "--out", output,
  ];
}

describe("ContextWeave dashboard CLI", () => {
  it("shows why a usable bundle omits an indexed local dependency", async () => {
    const { root, output } = await makeProject();
    await writeFile(path.join(root, "index.js"),
      'import { helper } from "./helper.js"; export function answer() { return helper(); }');
    await writeFile(path.join(root, "helper.js"), `export const helper = () => "${" x".repeat(5000)}";`);
    const code = await runCli(dashboardArgs(root, output), { stdout: () => undefined, stderr: () => undefined });
    const html = await readFile(output, "utf8");
    expect(code).toBe(0);
    expect(html).toContain("Omitted local dependencies");
    expect(html).toContain("<td>index.js</td><td>helper.js</td><td>omitted to fit token budget</td>");
  });

  it("writes a standalone metadata report outside the analyzed repository", async () => {
    const { root, output } = await makeProject();
    const code = await runCli(dashboardArgs(root, output), {
      stdout: () => undefined,
      stderr: () => undefined,
    });
    const html = await readFile(output, "utf8");

    expect(code).toBe(0);
    expect(html).toContain("ContextWeave Dashboard");
    expect(html).toContain("answer");
    expect(html).not.toContain("PRIVATE_SOURCE_SENTINEL");
  });

  it("refuses output inside the analyzed repository", async () => {
    const { root } = await makeProject();
    const output = path.join(root, "dashboard.html");
    const code = await runCli(dashboardArgs(root, output), {
      stdout: () => undefined,
      stderr: () => undefined,
    });

    expect(code).toBe(1);
    await expect(readFile(output, "utf8")).rejects.toThrow();
  });

  it("refuses to overwrite an existing report", async () => {
    const { root, output } = await makeProject();
    await writeFile(output, "keep this report");
    const code = await runCli(dashboardArgs(root, output), {
      stdout: () => undefined,
      stderr: () => undefined,
    });

    expect(code).toBe(1);
    await expect(readFile(output, "utf8")).resolves.toBe("keep this report");
  });

  it("rejects a malformed caller-supplied route catalog", async () => {
    const { workspace } = await makeProject();
    const catalog = path.join(workspace, "models.json");
    await writeFile(catalog, '{"profiles":[]}');
    const errors: string[] = [];
    const code = await runCli([
      "route", "--models", catalog, "--task-kind", "edit", "--reasoning-effort", "medium",
      "--context-tokens", "10", "--output-tokens", "5",
    ], { stdout: () => undefined, stderr: (value) => errors.push(value) });

    expect(code).toBe(1);
    expect(errors[0]).toContain("models array");
  });

  it("includes a validated benchmark report supplied by the caller", async () => {
    const { workspace, root, output } = await makeProject();
    const benchmarkPath = path.join(workspace, "benchmark.json");
    const measurement = (strategy: string, retained: string[], missing: string[]) => ({
      strategy,
      status: "ready",
      inputTokens: 20,
      outputTokens: 8,
      reductionPercentage: 60,
      selectedFiles: [{ path: "index.js", roles: ["task_match"], matchedTerms: ["answer"], relevanceScore: 5 }],
      omittedFiles: [{ path: "unused.js", reason: "not selected <by strategy>" }],
      requiredContext: { requiredPaths: ["index.js"], retainedPaths: retained, missingPaths: missing, retentionPercentage: retained.length ? 100 : 0 },
      latency: { sampleCount: 5, medianMs: 0.5, minMs: 0.4, maxMs: 0.6 },
      bundleSha256: "b".repeat(64),
    });
    await writeFile(benchmarkPath, JSON.stringify({
      product: "ContextWeave",
      schemaVersion: 2,
      fixture: "licensed fixture <demo>",
      encoding: "cl100k_base",
      tokenBudget: 100_000,
      reproducibilitySha256: "a".repeat(64),
      cases: [{
        id: "answer-task",
        task: "answer",
        requiredPaths: ["index.js"],
        measurements: [measurement("repository_baseline", ["index.js"], []), measurement("task_only", [], ["index.js"]), measurement("expanded", ["index.js"], [])],
      }],
    }));

    const args = [...dashboardArgs(root, output), "--benchmark", benchmarkPath];
    const code = await runCli(args, { stdout: () => undefined, stderr: () => undefined });
    const html = await readFile(output, "utf8");

    expect(code).toBe(0);
    expect(html).toContain("Retrieval benchmark");
    expect(html).toContain("task_only");
    expect(html).toContain("0.5 ms");
    expect(html).toContain("unused.js: not selected &lt;by strategy&gt;");
    expect(html).toContain("licensed fixture &lt;demo&gt;");
    expect(html).not.toContain("licensed fixture <demo>");
  });

  it("rejects a malformed benchmark report without writing a dashboard", async () => {
    const { workspace, root, output } = await makeProject();
    const benchmarkPath = path.join(workspace, "benchmark.json");
    await writeFile(benchmarkPath, JSON.stringify({ product: "Other", schemaVersion: 2 }));
    const errors: string[] = [];

    const code = await runCli([...dashboardArgs(root, output), "--benchmark", benchmarkPath], {
      stdout: () => undefined,
      stderr: (value) => errors.push(value),
    });

    expect(code).toBe(1);
    expect(errors.join(" ")).toContain("invalid ContextWeave schema");
    await expect(readFile(output, "utf8")).rejects.toThrow();
  });

  it("rejects benchmark report files above the size limit", async () => {
    const { workspace, root, output } = await makeProject();
    const benchmarkPath = path.join(workspace, "oversized-benchmark.json");
    await writeFile(benchmarkPath, " ".repeat(2_000_001));
    const errors: string[] = [];

    const code = await runCli([...dashboardArgs(root, output), "--benchmark", benchmarkPath], {
      stdout: () => undefined,
      stderr: (value) => errors.push(value),
    });

    expect(code).toBe(1);
    expect(errors.join(" ")).toContain("no larger than 2 MB");
    await expect(readFile(output, "utf8")).rejects.toThrow();
  });
});
