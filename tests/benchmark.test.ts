import path from "node:path";
import { describe, expect, it } from "vitest";
import { getEncoding } from "js-tiktoken";
import { compileContext } from "../src/compressor/compiler.js";
import { isRetrievalBenchmarkReport, runRetrievalBenchmark } from "../src/benchmark/benchmark.js";
import { indexRepository } from "../src/indexer/index.js";

const fixtureRoot = path.resolve("examples/fixture");

describe("runRetrievalBenchmark", () => {
  it("compares whole-repository, task-only, and expanded retrieval deterministically", async () => {
    const index = await indexRepository(fixtureRoot);
    const cases = [
      { id: "format-title", task: "formatTitle", requiredPaths: ["src/format.js", "src/shared.js", "tests/shared.test.js"] },
      { id: "report-category", task: "summarizeCategory", requiredPaths: ["src/reporting.js"] },
      {
        id: "p-limit-real-world",
        task: "pLimit concurrency",
        requiredPaths: ["third-party/p-limit/index.js", "third-party/yocto-queue/index.js"],
      },
    ];

    const report = runRetrievalBenchmark(index, cases, "examples/fixture");
    const repeated = runRetrievalBenchmark(index, cases, "examples/fixture");

    expect(report.reproducibilitySha256).toBe(repeated.reproducibilitySha256);
    expect(report.product).toBe("ContextWeave");
    expect(report.schemaVersion).toBe(2);
    expect(isRetrievalBenchmarkReport(report)).toBe(true);
    expect(report.cases.map((item) => item.measurements.map((measurement) => measurement.strategy))).toEqual([
      ["repository_baseline", "task_only", "expanded"],
      ["repository_baseline", "task_only", "expanded"],
      ["repository_baseline", "task_only", "expanded"],
    ]);
    const format = report.cases[0]!;
    expect(format.measurements[1]!.selectedFiles.map((item) => item.path)).toEqual(["src/format.js"]);
    expect(format.measurements[2]!.selectedFiles.map((item) => item.path)).toEqual([
      "src/format.js", "src/shared.js", "tests/shared.test.js",
    ]);
    for (const benchmarkCase of report.cases) {
      expect(benchmarkCase.measurements[0]!.selectedFiles.length).toBeGreaterThan(benchmarkCase.requiredPaths.length);
      expect(benchmarkCase.measurements[0]!.requiredContext.retentionPercentage).toBe(100);
      expect(benchmarkCase.measurements[2]!.requiredContext.missingPaths).toEqual([]);
      expect(benchmarkCase.measurements[2]!.requiredContext.retentionPercentage).toBe(100);
      for (const measurement of benchmarkCase.measurements) {
        expect(measurement.requiredContext.requiredPaths).toEqual(benchmarkCase.requiredPaths);
        expect(measurement.latency.sampleCount).toBe(5);
        expect(measurement.latency.minMs).toBeLessThanOrEqual(measurement.latency.medianMs);
        expect(measurement.latency.medianMs).toBeLessThanOrEqual(measurement.latency.maxMs);
        expect(measurement.omittedFiles).toEqual(expect.any(Array));
        expect(measurement.outputTokens).toBeGreaterThan(0);
        expect(measurement.bundleSha256).toMatch(/^[a-f0-9]{64}$/);
      }
      expect(benchmarkCase.measurements[1]!.omittedFiles.length).toBeGreaterThan(0);
    }
    expect(report.cases[0]!.measurements[1]!.requiredContext.retentionPercentage).toBe(33.33);
    const realWorld = report.cases[2]!;
    expect(realWorld.measurements[1]!.selectedFiles.map(({ path: filePath }) => filePath)).toContain("third-party/p-limit/index.js");
    expect(realWorld.measurements[1]!.selectedFiles.map(({ path: filePath }) => filePath)).not.toContain("third-party/yocto-queue/index.js");
    expect(realWorld.measurements[2]!.selectedFiles.map(({ path: filePath }) => filePath)).toEqual(realWorld.requiredPaths);
    expect(realWorld.measurements[2]!.selectedFiles.find(({ path: filePath }) => filePath === "third-party/yocto-queue/index.js")?.roles).toContain("dependency");
    expect(realWorld.measurements[2]!.requiredContext.retentionPercentage).toBe(100);
    expect(isRetrievalBenchmarkReport({ ...report, schemaVersion: 1 })).toBe(false);

    const oversized = structuredClone(report);
    const tooManyPaths = Array.from({ length: 1_001 }, (_, index) => `path-${index}`);
    oversized.cases[0]!.requiredPaths = tooManyPaths;
    for (const measurement of oversized.cases[0]!.measurements) {
      measurement.requiredContext.requiredPaths = [...tooManyPaths];
      measurement.requiredContext.retainedPaths = [];
      measurement.requiredContext.missingPaths = [...tooManyPaths];
      measurement.requiredContext.retentionPercentage = 0;
    }
    expect(isRetrievalBenchmarkReport(oversized)).toBe(false);

    const duplicatePaths = structuredClone(report);
    duplicatePaths.cases[0]!.requiredPaths[1] = duplicatePaths.cases[0]!.requiredPaths[0]!;
    for (const measurement of duplicatePaths.cases[0]!.measurements) {
      measurement.requiredContext.requiredPaths = [...duplicatePaths.cases[0]!.requiredPaths];
      measurement.requiredContext.retainedPaths = [];
      measurement.requiredContext.missingPaths = [...new Set(duplicatePaths.cases[0]!.requiredPaths)];
      measurement.requiredContext.retentionPercentage = 0;
    }
    expect(isRetrievalBenchmarkReport(duplicatePaths)).toBe(false);
  }, 15_000);

  it("rejects empty or duplicate case identifiers", async () => {
    const index = await indexRepository(fixtureRoot);
    expect(() => runRetrievalBenchmark(index, [
      { id: "same", task: "formatTitle", requiredPaths: [] },
      { id: "same", task: "normalizeTitle", requiredPaths: [] },
    ], "examples/fixture")).toThrow("Benchmark case ids must be non-empty and unique");
  });

  it("compiles the repository baseline through the production serializer", async () => {
    const index = await indexRepository(fixtureRoot);
    const result = compileContext(index, { task: "formatTitle", budget: 100_000, retrievalStrategy: "repository_baseline" });

    expect(result.status).toBe("ready");
    expect(result.selectedFiles.map(({ path: filePath }) => filePath)).toEqual([
      "src/format.js", "src/legacy.js", "src/reporting.js", "src/shared.js", "tests/shared.test.js",
      "third-party/p-limit/index.js", "third-party/yocto-queue/index.js",
    ]);
    expect(result.outputTokenEstimate).toBe(result.inputTokenEstimate);
    expect(result.bundle).toContain("# ContextWeave compiled context");
  });
});
