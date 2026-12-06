import { createHash } from "node:crypto";
import type { RepositoryIndex } from "../indexer/index.js";
import { compileContext, TOKEN_ENCODING, type SelectedContextFile } from "../compressor/compiler.js";

export interface RetrievalBenchmarkCase {
  id: string;
  task: string;
  expectedPaths: string[];
}

export type RetrievalStrategy = "repository_baseline" | "task_only" | "expanded";

export interface RetrievalMeasurement {
  strategy: RetrievalStrategy;
  status: string;
  inputTokens: number;
  outputTokens: number | null;
  reductionPercentage: number | null;
  selectedFiles: SelectedContextFile[];
  expectedPathsPresent: boolean | null;
  bundleSha256?: string;
}

export interface RetrievalBenchmarkReport {
  product: "ContextWeave";
  schemaVersion: 1;
  fixture: string;
  encoding: typeof TOKEN_ENCODING;
  tokenBudget: number;
  cases: Array<{
    id: string;
    task: string;
    expectedPaths: string[];
    measurements: RetrievalMeasurement[];
  }>;
}

const BENCHMARK_TOKEN_BUDGET = 100_000;

/** Compare repository baseline, task-only, and expanded context from the same indexed fixture. */
export function runRetrievalBenchmark(
  index: RepositoryIndex,
  cases: RetrievalBenchmarkCase[],
  fixture: string,
): RetrievalBenchmarkReport {
  const ids = new Set<string>();
  for (const benchmarkCase of cases) {
    if (!benchmarkCase.id.trim() || ids.has(benchmarkCase.id)) {
      throw new Error("Benchmark case ids must be non-empty and unique");
    }
    ids.add(benchmarkCase.id);
  }

  return {
    product: "ContextWeave",
    schemaVersion: 1,
    fixture,
    encoding: TOKEN_ENCODING,
    tokenBudget: BENCHMARK_TOKEN_BUDGET,
    cases: cases.map((benchmarkCase) => {
      const taskOnly = compileContext(index, {
        task: benchmarkCase.task,
        budget: BENCHMARK_TOKEN_BUDGET,
        retrievalStrategy: "task_only",
      });
      const expanded = compileContext(index, {
        task: benchmarkCase.task,
        budget: BENCHMARK_TOKEN_BUDGET,
        retrievalStrategy: "expanded",
      });
      const expected = new Set(benchmarkCase.expectedPaths);
      const eligiblePaths = [...index.sourceByPath.keys(), ...index.contextByPath.keys()].sort((a, b) => a.localeCompare(b));
      const baselineFiles: SelectedContextFile[] = eligiblePaths.map((filePath) => ({
        path: filePath,
        roles: ["eligible_repository_context"],
        matchedTerms: [],
        relevanceScore: 0,
      }));

      return {
        id: benchmarkCase.id,
        task: benchmarkCase.task,
        expectedPaths: [...benchmarkCase.expectedPaths].sort((a, b) => a.localeCompare(b)),
        measurements: [
          {
            strategy: "repository_baseline",
            status: "ready",
            inputTokens: expanded.inputTokenEstimate,
            outputTokens: expanded.inputTokenEstimate,
            reductionPercentage: 0,
            selectedFiles: baselineFiles,
            expectedPathsPresent: null,
          },
          {
            strategy: "task_only",
            status: taskOnly.status,
            inputTokens: taskOnly.inputTokenEstimate,
            outputTokens: taskOnly.outputTokenEstimate,
            reductionPercentage: taskOnly.reductionPercentage,
            selectedFiles: taskOnly.selectedFiles,
            expectedPathsPresent: null,
            ...(taskOnly.bundle ? { bundleSha256: createHash("sha256").update(taskOnly.bundle).digest("hex") } : {}),
          },
          {
            strategy: "expanded",
            status: expanded.status,
            inputTokens: expanded.inputTokenEstimate,
            outputTokens: expanded.outputTokenEstimate,
            reductionPercentage: expanded.reductionPercentage,
            selectedFiles: expanded.selectedFiles,
            expectedPathsPresent: [...expected].every((filePath) => expanded.selectedFiles.some((file) => file.path === filePath)),
            ...(expanded.bundle ? { bundleSha256: createHash("sha256").update(expanded.bundle).digest("hex") } : {}),
          },
        ],
      };
    }),
  };
}
