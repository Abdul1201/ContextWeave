import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import type { RepositoryIndex } from "../indexer/index.js";
import { compileContext, TOKEN_ENCODING, type CompileResult, type ContextOmission, type SelectedContextFile } from "../compressor/compiler.js";

export interface RetrievalBenchmarkCase {
  id: string;
  task: string;
  /** Paths considered necessary for this task, evaluated without forcing their selection. */
  requiredPaths: string[];
}

export type RetrievalStrategy = "repository_baseline" | "task_only" | "expanded";

export interface RequiredContextRetention {
  requiredPaths: string[];
  retainedPaths: string[];
  missingPaths: string[];
  retentionPercentage: number | null;
}

export interface RetrievalMeasurement {
  strategy: RetrievalStrategy;
  status: CompileResult["status"];
  inputTokens: number;
  outputTokens: number | null;
  reductionPercentage: number | null;
  selectedFiles: SelectedContextFile[];
  omittedFiles: ContextOmission[];
  requiredContext: RequiredContextRetention;
  latency: { sampleCount: number; medianMs: number; minMs: number; maxMs: number };
  bundleSha256?: string;
}

export interface RetrievalBenchmarkReport {
  product: "ContextWeave";
  schemaVersion: 2;
  fixture: string;
  encoding: typeof TOKEN_ENCODING;
  tokenBudget: number;
  reproducibilitySha256: string;
  cases: Array<{
    id: string;
    task: string;
    requiredPaths: string[];
    measurements: RetrievalMeasurement[];
  }>;
}

const BENCHMARK_TOKEN_BUDGET = 100_000;
const WARMUP_RUNS = 1;
const MEASURED_RUNS = 5;
const STRATEGIES: RetrievalStrategy[] = ["repository_baseline", "task_only", "expanded"];
const MAX_REPORT_CASES = 25;
const MAX_REPORT_PATHS_PER_CASE = 1_000;
const MAX_REPORT_SELECTED_FILES = 10_000;
const MAX_REPORT_OMITTED_FILES = 10_000;

function roundMilliseconds(milliseconds: number): number {
  return Math.round(milliseconds * 100) / 100;
}

function measureStrategy(
  index: RepositoryIndex,
  task: string,
  strategy: RetrievalStrategy,
): { result: CompileResult; latency: RetrievalMeasurement["latency"] } {
  const options = { task, budget: BENCHMARK_TOKEN_BUDGET, retrievalStrategy: strategy } as const;
  for (let run = 0; run < WARMUP_RUNS; run += 1) compileContext(index, options);

  const durations: number[] = [];
  let result: CompileResult | undefined;
  for (let run = 0; run < MEASURED_RUNS; run += 1) {
    const start = performance.now();
    result = compileContext(index, options);
    durations.push(performance.now() - start);
  }
  const ordered = durations.sort((left, right) => left - right);
  const median = ordered[Math.floor(ordered.length / 2)] ?? 0;
  return {
    result: result!,
    latency: {
      sampleCount: durations.length,
      medianMs: roundMilliseconds(median),
      minMs: roundMilliseconds(ordered[0] ?? 0),
      maxMs: roundMilliseconds(ordered.at(-1) ?? 0),
    },
  };
}

function retentionFor(requiredPaths: string[], selectedFiles: SelectedContextFile[]): RequiredContextRetention {
  const selected = new Set(selectedFiles.map((file) => file.path));
  const retainedPaths = requiredPaths.filter((filePath) => selected.has(filePath));
  const missingPaths = requiredPaths.filter((filePath) => !selected.has(filePath));
  const retentionPercentage = requiredPaths.length === 0
    ? null
    : Math.round((retainedPaths.length / requiredPaths.length) * 10_000) / 100;
  return { requiredPaths, retainedPaths, missingPaths, retentionPercentage };
}

function measurement(
  strategy: RetrievalStrategy,
  requiredPaths: string[],
  measured: ReturnType<typeof measureStrategy>,
): RetrievalMeasurement {
  const result = measured.result;
  return {
    strategy,
    status: result.status,
    inputTokens: result.inputTokenEstimate,
    outputTokens: result.outputTokenEstimate,
    reductionPercentage: result.reductionPercentage,
    selectedFiles: result.selectedFiles,
    omittedFiles: result.omittedFiles,
    requiredContext: retentionFor(requiredPaths, result.selectedFiles),
    latency: measured.latency,
    ...(result.bundle ? { bundleSha256: createHash("sha256").update(result.bundle).digest("hex") } : {}),
  };
}

function stablePayload(report: Omit<RetrievalBenchmarkReport, "reproducibilitySha256">): unknown {
  return {
    product: report.product,
    schemaVersion: report.schemaVersion,
    fixture: report.fixture,
    encoding: report.encoding,
    tokenBudget: report.tokenBudget,
    cases: report.cases.map((benchmarkCase) => ({
      id: benchmarkCase.id,
      task: benchmarkCase.task,
      requiredPaths: benchmarkCase.requiredPaths,
      measurements: benchmarkCase.measurements.map(({ latency: _latency, ...stableMeasurement }) => stableMeasurement),
    })),
  };
}

/** Compare baseline, task-only, and expanded retrieval on the same index and production compiler. */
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
    if (!Array.isArray(benchmarkCase.requiredPaths) || benchmarkCase.requiredPaths.some((item) => typeof item !== "string" || !item.trim())) {
      throw new Error(`Benchmark case ${benchmarkCase.id} must provide non-empty required path strings`);
    }
    ids.add(benchmarkCase.id);
  }

  const reportBase: Omit<RetrievalBenchmarkReport, "reproducibilitySha256"> = {
    product: "ContextWeave",
    schemaVersion: 2,
    fixture,
    encoding: TOKEN_ENCODING,
    tokenBudget: BENCHMARK_TOKEN_BUDGET,
    cases: cases.map((benchmarkCase) => {
      const requiredPaths = [...new Set(benchmarkCase.requiredPaths)].sort((a, b) => a.localeCompare(b));
      const measured = STRATEGIES.map((strategy) => measurement(
        strategy,
        requiredPaths,
        measureStrategy(index, benchmarkCase.task, strategy),
      ));
      return {
        id: benchmarkCase.id,
        task: benchmarkCase.task,
        requiredPaths,
        measurements: measured,
      };
    }),
  };

  const reproducibilitySha256 = createHash("sha256").update(JSON.stringify(stablePayload(reportBase))).digest("hex");
  return { ...reportBase, reproducibilitySha256 };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isNonnegativeInteger(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

/** Validate untrusted dashboard benchmark JSON before rendering its fields. */
export function isRetrievalBenchmarkReport(value: unknown): value is RetrievalBenchmarkReport {
  if (!isRecord(value) || value.product !== "ContextWeave" || value.schemaVersion !== 2
    || typeof value.fixture !== "string" || value.encoding !== TOKEN_ENCODING
    || !isNonnegativeInteger(value.tokenBudget) || value.tokenBudget === 0
    || typeof value.reproducibilitySha256 !== "string" || !/^[a-f0-9]{64}$/.test(value.reproducibilitySha256)
     || !Array.isArray(value.cases) || value.cases.length === 0 || value.cases.length > MAX_REPORT_CASES) return false;

  return value.cases.every((benchmarkCase) => {
    if (!isRecord(benchmarkCase) || typeof benchmarkCase.id !== "string" || typeof benchmarkCase.task !== "string"
       || !isStringArray(benchmarkCase.requiredPaths) || benchmarkCase.requiredPaths.length > MAX_REPORT_PATHS_PER_CASE || !Array.isArray(benchmarkCase.measurements)
      || benchmarkCase.measurements.length !== STRATEGIES.length) return false;
    const requiredPaths = benchmarkCase.requiredPaths as string[];
    const measurements = benchmarkCase.measurements as unknown[];
    return measurements.every((item, index) => {
      if (!isRecord(item) || item.strategy !== STRATEGIES[index] || typeof item.status !== "string"
        || !isNonnegativeInteger(item.inputTokens) || item.outputTokens !== null && !isNonnegativeInteger(item.outputTokens)
        || item.reductionPercentage !== null && !isFiniteNumber(item.reductionPercentage)
         || !Array.isArray(item.selectedFiles) || item.selectedFiles.length > MAX_REPORT_SELECTED_FILES
         || !Array.isArray(item.omittedFiles) || item.omittedFiles.length > MAX_REPORT_OMITTED_FILES
         || !isRecord(item.requiredContext) || !isStringArray(item.requiredContext.requiredPaths)
         || item.requiredContext.requiredPaths.length > MAX_REPORT_PATHS_PER_CASE || !isStringArray(item.requiredContext.retainedPaths)
         || item.requiredContext.retainedPaths.length > MAX_REPORT_PATHS_PER_CASE || !isStringArray(item.requiredContext.missingPaths)
         || item.requiredContext.missingPaths.length > MAX_REPORT_PATHS_PER_CASE
        || item.requiredContext.retentionPercentage !== null && !isFiniteNumber(item.requiredContext.retentionPercentage)
        || !isRecord(item.latency) || !isNonnegativeInteger(item.latency.sampleCount) || item.latency.sampleCount === 0
        || !isFiniteNumber(item.latency.medianMs) || !isFiniteNumber(item.latency.minMs) || !isFiniteNumber(item.latency.maxMs)) return false;
      const context = item.requiredContext as unknown as RequiredContextRetention;
      const latency = item.latency as RetrievalMeasurement["latency"];
      const requiredSet = new Set(requiredPaths);
      const contextRequiredSet = new Set(context.requiredPaths);
      const retainedSet = new Set(context.retainedPaths);
      const missingSet = new Set(context.missingPaths);
      if (requiredSet.size !== requiredPaths.length || contextRequiredSet.size !== context.requiredPaths.length
        || retainedSet.size !== context.retainedPaths.length || missingSet.size !== context.missingPaths.length
        || contextRequiredSet.size !== requiredSet.size
        || [...requiredSet].some((filePath) => !contextRequiredSet.has(filePath))) return false;
      if ([...retainedSet].some((filePath) => !requiredSet.has(filePath) || missingSet.has(filePath))
        || [...missingSet].some((filePath) => !requiredSet.has(filePath))
        || retainedSet.size + missingSet.size !== requiredSet.size) return false;
      const calculatedRetention = requiredPaths.length === 0
        ? null
        : Math.round((context.retainedPaths.length / requiredPaths.length) * 10_000) / 100;
      if (context.retentionPercentage !== calculatedRetention
        || latency.minMs > latency.medianMs || latency.medianMs > latency.maxMs) return false;
      if (!item.selectedFiles.every((file) => isRecord(file) && typeof file.path === "string" && isStringArray(file.roles)
        && isStringArray(file.matchedTerms) && isFiniteNumber(file.relevanceScore))) return false;
      if (!item.omittedFiles.every((file) => isRecord(file) && typeof file.path === "string" && typeof file.reason === "string")) return false;
      return item.bundleSha256 === undefined || typeof item.bundleSha256 === "string" && /^[a-f0-9]{64}$/.test(item.bundleSha256);
    });
  });
}
