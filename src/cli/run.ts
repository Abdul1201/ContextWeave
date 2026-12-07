import { readFile, realpath, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { indexRepository } from "../indexer/index.js";
import { analyzeReuseCandidates } from "../reuse/match.js";
import { isRetrievalBenchmarkReport, runRetrievalBenchmark, type RetrievalBenchmarkCase } from "../benchmark/benchmark.js";
import { compileContext, type RetrievalMode } from "../compressor/compiler.js";
import { recommendModel, type ModelProfile, type RouteRequest } from "../router/advisor.js";
import { renderDashboard, type DashboardBenchmarkReport } from "../dashboard/render.js";

interface Output {
  stdout: (value: string, appendNewline?: boolean) => void;
  stderr: (value: string) => void;
}

const HELP = `ContextWeave — Find reusable code. Build focused context.

Usage:
  contextweave index <repository> [--json]
  contextweave reuse <repository> [--json]
  contextweave compile <repository> --task <text> --budget <tokens> [--mode retention|aggressive] [--required <path>] [--json]
  contextweave benchmark <repository> --tasks <manifest.json> [--out <report.json>] [--json]
  contextweave route --models <catalog.json> --task-kind <kind> --reasoning-effort <effort> --context-tokens <n> --output-tokens <n> [--json]
  contextweave dashboard <repository> --task <text> --budget <tokens> [--mode retention|aggressive] --models <catalog.json> --task-kind <kind> --reasoning-effort <effort> --output-tokens <n> --out <report.html> [--benchmark <results.json>]
  contextweave --help

Commands:
  index   Parse JS/TS files and list symbols, imports, and source locations.
  reuse   Rank exact and structurally similar AST candidates with bounded search.
  compile Compile task-focused, dependency-aware context within a token budget.
  benchmark Compare repository-baseline, task-only, and expanded context retrieval.
  route   Recommend a model from a local catalog; does not call a provider.
  dashboard Generate a standalone evidence report outside the analyzed repository.

Analyzed repositories are read-only. ContextWeave does not execute repository code.`;

const defaultOutput: Output = {
  stdout: (value, appendNewline = true) => process.stdout.write(appendNewline ? `${value}\n` : value),
  stderr: (value) => process.stderr.write(`${value}\n`),
};

export async function runCli(args: string[], output: Output = defaultOutput): Promise<number> {
  if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
    output.stdout(HELP);
    return 0;
  }

  const [command, ...rest] = args;
  if (command === "benchmark") {
    const parsed = parseBenchmarkArguments(rest);
    if ("error" in parsed) {
      output.stderr(`ContextWeave: ${parsed.error}`);
      return 2;
    }
    try {
      const manifest = await readBenchmarkManifest(parsed.tasksPath);
      const index = await indexRepository(parsed.root);
      const report = runRetrievalBenchmark(index, manifest.cases, manifest.fixture);
      if (parsed.outputPath) {
        await writeArtifactOutsideRepository(index.root, parsed.outputPath, `${JSON.stringify(report, null, 2)}\n`, "Benchmark");
      }
      if (parsed.json) {
        output.stdout(JSON.stringify(report, null, 2));
      } else {
        output.stdout(`ContextWeave benchmark completed ${report.cases.length} case(s) with digest ${report.reproducibilitySha256}.`);
        if (parsed.outputPath) output.stdout(`Report written to ${path.basename(path.resolve(parsed.outputPath))}.`);
        for (const benchmarkCase of report.cases) {
          output.stdout(`  ${escapeTerminalControls(benchmarkCase.id)} (${escapeTerminalControls(benchmarkCase.task)})`);
          for (const measurement of benchmarkCase.measurements) {
            const retained = measurement.requiredContext.retentionPercentage === null
              ? "n/a"
              : `${measurement.requiredContext.retentionPercentage}%`;
            output.stdout(`    ${measurement.strategy}: ${measurement.outputTokens ?? "unavailable"} tokens, ${retained} required context, ${measurement.latency.medianMs} ms median`);
            for (const missingPath of measurement.requiredContext.missingPaths) {
              output.stdout(`      missing required context: ${escapeTerminalControls(missingPath)}`);
            }
          }
        }
      }
      return 0;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected benchmark error";
      output.stderr(`ContextWeave: ${message}`);
      return 1;
    }
  }

  if (command === "dashboard") {
    const parsed = parseDashboardArguments(rest);
    if ("error" in parsed) {
      output.stderr(`ContextWeave: ${parsed.error}`);
      return 2;
    }
    try {
      const index = await indexRepository(parsed.root);
      const compilation = compileContext(index, { task: parsed.task, budget: parsed.budget, mode: parsed.mode });
      const models = await readModelCatalog(parsed.modelsPath);
      const benchmark = parsed.benchmarkPath ? await readBenchmarkReport(parsed.benchmarkPath) : undefined;
      const route: { status: string; explanation: string; selectedModel?: { id: string; provider: string } } = compilation.outputTokenEstimate === null
        ? { status: "not_evaluated", explanation: `No route recommendation because compilation status is ${compilation.status}.` }
        : recommendModel({
          taskKind: parsed.request.taskKind,
          reasoningEffort: parsed.request.reasoningEffort,
          contextTokens: compilation.outputTokenEstimate,
          reservedOutputTokens: parsed.request.reservedOutputTokens,
        }, models);
      const reuseAnalysis = analyzeReuseCandidates(index);
      const html = renderDashboard({
        repositoryName: path.basename(index.root),
        task: compilation.task,
        budget: compilation.budget,
        indexedFileCount: index.files.length,
        symbols: index.symbols.map(({ name, kind, signature, path: filePath, startLine }) => ({ name, kind, signature, path: filePath, startLine })),
        reuseCandidates: reuseAnalysis.candidates.map((candidate) => ({
          matchType: candidate.matchType,
          score: candidate.score,
          explanation: candidate.explanation,
          symbols: candidate.symbols.map(({ name, signature, path: filePath, startLine }) => ({ name, signature, path: filePath, startLine })),
        })),
        reuseSearch: { comparisonsPerformed: reuseAnalysis.comparisonsPerformed, truncated: reuseAnalysis.truncated },
        ...(benchmark ? { benchmark } : {}),
        compilation: {
          status: compilation.status,
          mode: parsed.mode,
          inputTokenEstimate: compilation.inputTokenEstimate,
          outputTokenEstimate: compilation.outputTokenEstimate,
          reductionPercentage: compilation.reductionPercentage,
          selectedFiles: compilation.selectedFiles.map(({ path: filePath, roles }) => ({ path: filePath, roles })),
          omittedDependencies: compilation.omittedDependencies,
        },
        route: {
          status: route.status,
          modelId: route.status === "recommended" ? route.selectedModel?.id : undefined,
          provider: route.status === "recommended" ? route.selectedModel?.provider : undefined,
          explanation: route.explanation,
        },
      });
      const resolvedOutput = await writeArtifactOutsideRepository(index.root, parsed.outputPath, html, "Dashboard");
      output.stdout(`ContextWeave dashboard wrote ${path.basename(resolvedOutput)}. Open the standalone report locally.`);
      return 0;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected dashboard error";
      output.stderr(`ContextWeave: ${message}`);
      return 1;
    }
  }

  if (command === "route") {
    const parsed = parseRouteArguments(rest);
    if ("error" in parsed) {
      output.stderr(`ContextWeave: ${parsed.error}`);
      return 2;
    }
    try {
      const models = await readModelCatalog(parsed.modelsPath);
      const result = recommendModel(parsed.request, models);
      if (parsed.json) output.stdout(JSON.stringify(result, null, 2));
      else {
        output.stdout(`ContextWeave route ${result.status}${result.selectedModel ? `: ${result.selectedModel.id} (${result.selectedModel.provider})` : ""}.`);
        output.stdout(result.explanation);
        for (const candidate of result.candidates) {
          output.stdout(`  ${candidate.eligible ? "eligible" : "rejected"} ${candidate.id}${candidate.reasons.length ? `: ${candidate.reasons.join("; ")}` : ""}`);
        }
      }
      return result.status === "recommended" ? 0 : 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected routing error";
      output.stderr(`ContextWeave: ${message}`);
      return 1;
    }
  }

  if (command === "compile") {
    const parsed = parseCompileArguments(rest);
    if ("error" in parsed) {
      output.stderr(`ContextWeave: ${parsed.error}`);
      return 2;
    }
    try {
      const index = await indexRepository(parsed.root);
      const result = compileContext(index, parsed.options);
      if (!parsed.json && index.indexStatus === "incomplete") {
        output.stderr("ContextWeave index incomplete: files exceeded the indexing limit.");
        const oversizedPaths = new Set(index.skippedLargeFiles);
        for (const { path: filePath, reason } of index.fileExclusions) {
          if (oversizedPaths.has(filePath)) output.stderr(`  omitted ${escapeTerminalControls(filePath)}: ${reason}`);
        }
      }
      if (!parsed.json) output.stderr(`ContextWeave retrieval mode: ${parsed.options.mode}.`);
      if (parsed.json) output.stdout(JSON.stringify({ ...result, mode: parsed.options.mode }, null, 2));
      else if (result.status === "ready" && result.bundle) {
        output.stderr(`ContextWeave compile ready: input≈${result.inputTokenEstimate}, output=${result.outputTokenEstimate}, reduction=${result.reductionPercentage ?? "n/a"}% (${result.encoding}).`);
        output.stderr(`Included ${result.selectedFiles.length} file(s); omitted ${result.omittedFiles.length} file(s).`);
        for (const { fromPath, path: dependency, reason } of result.omittedDependencies) {
          output.stderr(`  omitted local dependency ${dependency} (imported by ${fromPath}): ${reason}`);
        }
        output.stdout(result.bundle, false);
      } else {
        output.stderr(`ContextWeave compile ${result.status}: input≈${result.inputTokenEstimate}, candidate=${result.outputTokenEstimate ?? "unavailable"}, budget=${result.budget}.`);
        for (const item of result.selectedFiles) output.stderr(`  selected ${item.path} (${item.roles.join(", ")})`);
        for (const item of result.omittedFiles) output.stderr(`  omitted ${item.path}: ${item.reason}`);
        for (const item of result.missingRequiredFiles) output.stderr(`  missing required ${item}`);
      }
      return result.status === "ready" || result.status === "no_match" ? 0 : result.status === "budget_conflict" ? 3 : 1;
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected compilation error";
      output.stderr(`ContextWeave: ${message}`);
      return 1;
    }
  }

  if (command !== "index" && command !== "reuse") {
    output.stderr(`ContextWeave: unknown command "${command}". Run contextweave --help.`);
    return 2;
  }
  const json = rest.includes("--json");
  const positionals = rest.filter((arg) => arg !== "--json");
  if (positionals.length !== 1) {
    output.stderr(`ContextWeave: ${command} requires one repository path. Run contextweave --help.`);
    return 2;
  }

  try {
    const index = await indexRepository(positionals[0]);
    if (command === "index") {
      const visibleIndex = {
        product: "ContextWeave",
        command,
        root: index.root,
        indexStatus: index.indexStatus,
        files: index.files,
         symbols: index.symbols.map(({ normalizedAst: _normalizedAst, astFeatures: _astFeatures, parameterCount: _parameterCount, ...symbol }) => symbol),
        imports: index.imports,
        issues: index.issues,
        skippedLargeFiles: index.skippedLargeFiles,
        omittedFiles: index.fileExclusions,
      };
      if (json) output.stdout(JSON.stringify(visibleIndex, null, 2));
      else {
        output.stdout(`ContextWeave indexed ${index.files.length} source files.`);
        if (index.indexStatus === "incomplete") {
          output.stderr("ContextWeave index incomplete: files exceeded the indexing limit.");
        }
        for (const symbol of visibleIndex.symbols) {
          output.stdout(`  ${symbol.path}:${symbol.startLine}  ${symbol.signature}`);
        }
        for (const item of index.imports) {
          output.stdout(`  import ${item.specifier}  (${item.path}:${item.startLine})`);
        }
        for (const issue of index.issues) {
          output.stderr(`  syntax ${issue.kind}  ${issue.path}:${issue.startLine}`);
        }
        for (const omission of index.fileExclusions.slice(0, 10)) {
          output.stderr(`  omitted ${omission.path}: ${omission.reason}`);
        }
        if (index.fileExclusions.length > 10) output.stderr(`  ${index.fileExclusions.length - 10} additional omitted paths; use --json to list them.`);
      }
      return 0;
    }

    const analysis = analyzeReuseCandidates(index);
    const { candidates, comparisonsPerformed, truncated } = analysis;
    const result = { product: "ContextWeave", command, root: index.root, analysis: { comparisonsPerformed, truncated }, candidates };
    if (json) output.stdout(JSON.stringify(result, null, 2));
    else {
      output.stdout(`ContextWeave found ${candidates.length} exact or structural reuse candidate(s) after ${comparisonsPerformed} comparisons${truncated ? " (search truncated)" : ""}.`);
      for (const candidate of candidates) {
        output.stdout(`  ${candidate.matchType} match (${Math.round(candidate.score * 100)}%, ${candidate.signatureCompatibility} signature): ${candidate.explanation}`);
        for (const symbol of candidate.symbols) {
          output.stdout(`    ${symbol.path}:${symbol.startLine}  ${symbol.signature}`);
        }
      }
      if (truncated) output.stdout("  Search was truncated by a configured result or comparison bound; results may be incomplete.");
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected indexing error";
    output.stderr(`ContextWeave: ${message}`);
    return 1;
  }
}

async function readModelCatalog(modelsPath: string): Promise<ModelProfile[]> {
  const catalogValue: unknown = JSON.parse(await readFile(modelsPath, "utf8"));
  if (!catalogValue || typeof catalogValue !== "object" || !Array.isArray((catalogValue as { models?: unknown }).models)) {
    throw new Error("Model catalog must be a JSON object with a models array");
  }
  return (catalogValue as { models: ModelProfile[] }).models;
}

interface BenchmarkManifest {
  fixture: string;
  cases: RetrievalBenchmarkCase[];
}

const MAX_BENCHMARK_MANIFEST_BYTES = 1_000_000;
const MAX_BENCHMARK_CASES = 25;
const MAX_BENCHMARK_PATHS_PER_CASE = 1_000;

function escapeTerminalControls(value: string): string {
  let safe = "";
  for (const character of value) {
    const codePoint = character.codePointAt(0)!;
    if (codePoint <= 0x1f || (codePoint >= 0x7f && codePoint <= 0x9f)) {
      safe += `\\u{${codePoint.toString(16).toUpperCase()}}`;
    } else {
      safe += character;
    }
  }
  return safe;
}

async function readBenchmarkManifest(manifestPath: string): Promise<BenchmarkManifest> {
  const info = await stat(manifestPath);
  if (!info.isFile() || info.size > MAX_BENCHMARK_MANIFEST_BYTES) {
    throw new Error("Benchmark task manifest must be a regular file no larger than 1 MB");
  }

  let value: unknown;
  try {
    value = JSON.parse(await readFile(manifestPath, "utf8"));
  } catch {
    throw new Error("invalid benchmark task manifest: JSON could not be parsed");
  }
  if (!isRecord(value) || !isBoundedString(value.fixture, 1, 256) || !Array.isArray(value.cases)
    || value.cases.length === 0 || value.cases.length > MAX_BENCHMARK_CASES) {
    throw new Error("invalid benchmark task manifest: expected a fixture label and 1–25 cases");
  }

  const cases: RetrievalBenchmarkCase[] = [];
  for (const item of value.cases) {
    if (!isRecord(item) || !isBoundedString(item.id, 1, 128) || !isBoundedString(item.task, 1, 10_000)
      || !Array.isArray(item.requiredPaths) || item.requiredPaths.length > MAX_BENCHMARK_PATHS_PER_CASE
      || item.requiredPaths.some((filePath) => !isBoundedString(filePath, 1, 2_048))) {
      throw new Error("invalid benchmark task manifest: case ids, tasks, and required paths must be bounded non-empty strings");
    }
    cases.push({ id: item.id, task: item.task, requiredPaths: item.requiredPaths });
  }
  return { fixture: value.fixture, cases };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isBoundedString(value: unknown, minimumLength: number, maximumLength: number): value is string {
  return typeof value === "string" && value.trim().length >= minimumLength && value.length <= maximumLength;
}

async function writeArtifactOutsideRepository(root: string, requestedOutput: string, content: string, artifactName: string): Promise<string> {
  const rootPath = await realpath(root);
  const requestedPath = path.resolve(requestedOutput);
  const outputParent = await realpath(path.dirname(requestedPath));
  const resolvedOutput = path.join(outputParent, path.basename(requestedPath));
  const relativeOutput = path.relative(rootPath, resolvedOutput);
  const outputIsInsideRoot = relativeOutput === "" ||
    (relativeOutput !== ".." && !relativeOutput.startsWith(`..${path.sep}`) && !path.isAbsolute(relativeOutput));
  if (outputIsInsideRoot) throw new Error(`${artifactName} output must be outside the analyzed repository`);
  await writeFile(resolvedOutput, content, { encoding: "utf8", flag: "wx" });
  return resolvedOutput;
}

function parseBenchmarkArguments(args: string[]):
  | { root: string; tasksPath: string; outputPath?: string; json: boolean }
  | { error: string } {
  let root: string | undefined;
  let tasksPath: string | undefined;
  let outputPath: string | undefined;
  let json = false;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index]!;
    if (argument === "--json") {
      if (json) return { error: "--json may only be provided once" };
      json = true;
      continue;
    }
    if (argument === "--tasks" || argument === "--out") {
      const value = args[index + 1];
      if (!value || value.startsWith("--")) return { error: `${argument} requires a value` };
      if (argument === "--tasks") {
        if (tasksPath) return { error: "--tasks may only be provided once" };
        tasksPath = value;
      } else {
        if (outputPath) return { error: "--out may only be provided once" };
        outputPath = value;
      }
      index += 1;
      continue;
    }
    if (argument.startsWith("--")) return { error: `unknown benchmark option "${argument}"` };
    if (root) return { error: "benchmark accepts one repository path" };
    root = argument;
  }
  if (!root) return { error: "benchmark requires one repository path" };
  if (!tasksPath) return { error: "benchmark requires --tasks <manifest.json>" };
  return { root, tasksPath, ...(outputPath ? { outputPath } : {}), json };
}

function parseDashboardArguments(args: string[]): {
  root: string;
  task: string;
  budget: number;
  mode: RetrievalMode;
  modelsPath: string;
  request: RouteRequest;
  outputPath: string;
  benchmarkPath?: string;
} | { error: string } {
  const root = args[0];
  if (!root || root.startsWith("--")) return { error: "dashboard requires a repository path" };
  const valueFlags = new Set(["--task", "--budget", "--models", "--task-kind", "--reasoning-effort", "--output-tokens", "--out", "--benchmark", "--mode"]);
  const values = new Map<string, string>();
  for (let index = 1; index < args.length; index += 1) {
    const flag = args[index]!;
    if (!valueFlags.has(flag)) return { error: `unknown dashboard option "${flag}"` };
    if (values.has(flag)) return { error: `${flag} may only be provided once` };
    const value = args[index + 1];
    if (!value || value.startsWith("--")) return { error: `${flag} requires a value` };
    values.set(flag, value);
    index += 1;
  }
  const missing = [...valueFlags].filter((flag) => flag !== "--benchmark" && flag !== "--mode" && !values.has(flag));
  if (missing.length > 0) return { error: `dashboard requires ${missing.join(", ")}` };
  const mode = values.get("--mode") ?? "aggressive";
  if (mode !== "retention" && mode !== "aggressive") return { error: "--mode must be retention or aggressive" };
  const budget = Number(values.get("--budget"));
  const outputTokens = Number(values.get("--output-tokens"));
  if (!Number.isSafeInteger(budget) || budget <= 0 || !Number.isSafeInteger(outputTokens) || outputTokens < 0) {
    return { error: "--budget must be positive and --output-tokens must be a non-negative safe integer" };
  }
  return {
    root,
    task: values.get("--task")!,
    budget,
    mode,
    modelsPath: values.get("--models")!,
    request: {
      taskKind: values.get("--task-kind") as RouteRequest["taskKind"],
      reasoningEffort: values.get("--reasoning-effort") as RouteRequest["reasoningEffort"],
      contextTokens: 0,
      reservedOutputTokens: outputTokens,
    },
    outputPath: values.get("--out")!,
    ...(values.has("--benchmark") ? { benchmarkPath: values.get("--benchmark")! } : {}),
  };
}

async function readBenchmarkReport(reportPath: string): Promise<DashboardBenchmarkReport> {
  const info = await stat(reportPath);
  if (!info.isFile() || info.size > 2_000_000) throw new Error("Benchmark report must be a regular file no larger than 2 MB");
  const parsed: unknown = JSON.parse(await readFile(reportPath, "utf8"));
  if (!isRetrievalBenchmarkReport(parsed)) throw new Error("Benchmark report has an invalid ContextWeave schema");
  return parsed;
}

function parseRouteArguments(args: string[]): { modelsPath: string; request: RouteRequest; json: boolean } | { error: string } {
  const valueFlags = new Set(["--models", "--task-kind", "--reasoning-effort", "--context-tokens", "--output-tokens"]);
  const values = new Map<string, string>();
  let json = false;
  for (let index = 0; index < args.length; index += 1) {
    const flag = args[index]!;
    if (flag === "--json") {
      if (json) return { error: "--json may only be provided once" };
      json = true;
      continue;
    }
    if (!valueFlags.has(flag)) return { error: `unknown route option "${flag}"` };
    if (values.has(flag)) return { error: `${flag} may only be provided once` };
    const value = args[index + 1];
    if (!value || value.startsWith("--")) return { error: `${flag} requires a value` };
    values.set(flag, value);
    index += 1;
  }

  const requiredFlags = [...valueFlags];
  const missing = requiredFlags.filter((flag) => !values.has(flag));
  if (missing.length > 0) return { error: `route requires ${missing.join(", ")}` };
  const contextTokens = Number(values.get("--context-tokens"));
  const outputTokens = Number(values.get("--output-tokens"));
  if (!Number.isSafeInteger(contextTokens) || contextTokens < 0 || !Number.isSafeInteger(outputTokens) || outputTokens < 0) {
    return { error: "--context-tokens and --output-tokens must be non-negative safe integers" };
  }
  return {
    modelsPath: values.get("--models")!,
    request: {
      taskKind: values.get("--task-kind") as RouteRequest["taskKind"],
      reasoningEffort: values.get("--reasoning-effort") as RouteRequest["reasoningEffort"],
      contextTokens,
      reservedOutputTokens: outputTokens,
    },
    json,
  };
}

function parseCompileArguments(args: string[]):
  | { root: string; json: boolean; options: { task: string; budget: number; requiredPaths: string[]; mode: RetrievalMode } }
  | { error: string } {
  let root: string | undefined;
  let task: string | undefined;
  let budget: number | undefined;
  const requiredPaths: string[] = [];
  let mode: RetrievalMode = "aggressive";
  let json = false;

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--json") {
      json = true;
      continue;
    }
    if (argument === "--task" || argument === "--budget" || argument === "--required" || argument === "--mode") {
      const value = args[index + 1];
      if (!value || value.startsWith("--")) return { error: `${argument} requires a value.` };
      index += 1;
      if (argument === "--task") task = value;
      else if (argument === "--budget") budget = Number(value);
      else if (argument === "--mode") {
        if (value !== "retention" && value !== "aggressive") return { error: "--mode must be retention or aggressive" };
        mode = value;
      } else requiredPaths.push(value);
      continue;
    }
    if (argument.startsWith("--")) return { error: `unknown compile option "${argument}".` };
    if (root) return { error: "compile accepts one repository path." };
    root = argument;
  }

  if (!root) return { error: "compile requires one repository path." };
  if (!task?.trim()) return { error: "compile requires a non-empty --task value." };
  if (!Number.isSafeInteger(budget) || (budget ?? 0) <= 0) return { error: "--budget must be a positive integer." };
  return { root, json, options: { task, budget: budget!, requiredPaths, mode } };
}
