import path from "node:path";
import { describe, expect, it } from "vitest";
import { getEncoding } from "js-tiktoken";
import { runRetrievalBenchmark } from "../src/benchmark/benchmark.js";
import { indexRepository } from "../src/indexer/index.js";

const fixtureRoot = path.resolve("examples/fixture");

describe("runRetrievalBenchmark", () => {
  it("compares whole-repository, task-only, and expanded retrieval deterministically", async () => {
    const index = await indexRepository(fixtureRoot);
    const cases = [
      { id: "format-title", task: "formatTitle", expectedPaths: ["src/format.js", "src/shared.js", "tests/shared.test.js"] },
      { id: "report-category", task: "summarizeCategory", expectedPaths: ["src/reporting.js"] },
    ];

    const report = runRetrievalBenchmark(index, cases, "examples/fixture");
    const repeated = runRetrievalBenchmark(index, cases, "examples/fixture");

    expect(JSON.stringify(report)).toBe(JSON.stringify(repeated));
    expect(report.product).toBe("ContextWeave");
    expect(report.schemaVersion).toBe(1);
    expect(report.cases.map((item) => item.measurements.map((measurement) => measurement.strategy))).toEqual([
      ["repository_baseline", "task_only", "expanded"],
      ["repository_baseline", "task_only", "expanded"],
    ]);
    const format = report.cases[0]!;
    expect(format.measurements[1]!.selectedFiles.map((item) => item.path)).toEqual(["src/format.js"]);
    expect(format.measurements[2]!.selectedFiles.map((item) => item.path)).toEqual([
      "src/format.js", "src/shared.js", "tests/shared.test.js",
    ]);
    for (const benchmarkCase of report.cases) {
      expect(benchmarkCase.measurements[0]!.selectedFiles.length).toBeGreaterThan(benchmarkCase.expectedPaths.length);
      expect(benchmarkCase.measurements[2]!.expectedPathsPresent).toBe(true);
      for (const measurement of benchmarkCase.measurements) {
        if (measurement.strategy !== "repository_baseline") {
          expect(measurement.outputTokens).toBeGreaterThan(0);
          expect(measurement.bundleSha256).toMatch(/^[a-f0-9]{64}$/);
        }
      }
    }
  });

  it("rejects empty or duplicate case identifiers", async () => {
    const index = await indexRepository(fixtureRoot);
    expect(() => runRetrievalBenchmark(index, [
      { id: "same", task: "formatTitle", expectedPaths: [] },
      { id: "same", task: "normalizeTitle", expectedPaths: [] },
    ], "examples/fixture")).toThrow("Benchmark case ids must be non-empty and unique");
  });
});
