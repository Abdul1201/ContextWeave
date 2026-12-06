import { readFile, realpath, writeFile } from "node:fs/promises";
import path from "node:path";
import { indexRepository } from "../indexer/index.js";
import { findReuseCandidates } from "../reuse/match.js";
import { compileContext } from "../compressor/compiler.js";
import { recommendModel, type ModelProfile, type RouteRequest } from "../router/advisor.js";
import { renderDashboard } from "../dashboard/render.js";

interface Output {
  stdout: (value: string, appendNewline?: boolean) => void;
  stderr: (value: string) => void;
}

const HELP = `ContextWeave — Find reusable code. Build focused context.

Usage:
  contextweave index <repository> [--json]
  contextweave reuse <repository> [--json]
  contextweave compile <repository> --task <text> --budget <tokens> [--required <path>] [--json]
  contextweave route --models <catalog.json> --task-kind <kind> --reasoning-effort <effort> --context-tokens <n> --output-tokens <n> [--json]
  contextweave dashboard <repository> --task <text> --budget <tokens> --models <catalog.json> --task-kind <kind> --reasoning-effort <effort> --output-tokens <n> --out <report.html>
  contextweave --help

Commands:
  index   Parse JS/TS files and list symbols, imports, and source locations.
  reuse   Find exact normalized AST matches to review as reuse candidates.
  compile Compile task-focused, dependency-aware context within a token budget.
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
  if (command === "dashboard") {
    const parsed = parseDashboardArguments(rest);
    if ("error" in parsed) {
      output.stderr(`ContextWeave: ${parsed.error}`);
      return 2;
    }
    try {
      const index = await indexRepository(parsed.root);
      const compilation = compileContext(index, { task: parsed.task, budget: parsed.budget });
      const models = await readModelCatalog(parsed.modelsPath);
      const route: { status: string; explanation: string; selectedModel?: { id: string; provider: string } } = compilation.outputTokenEstimate === null
        ? { status: "not_evaluated", explanation: `No route recommendation because compilation status is ${compilation.status}.` }
        : recommendModel({
          taskKind: parsed.request.taskKind,
          reasoningEffort: parsed.request.reasoningEffort,
          contextTokens: compilation.outputTokenEstimate,
          reservedOutputTokens: parsed.request.reservedOutputTokens,
        }, models);
      const html = renderDashboard({
        repositoryName: path.basename(index.root),
        task: compilation.task,
        budget: compilation.budget,
        indexedFileCount: index.files.length,
        symbols: index.symbols.map(({ name, kind, signature, path: filePath, startLine }) => ({ name, kind, signature, path: filePath, startLine })),
        reuseCandidates: findReuseCandidates(index).map((candidate) => ({
          explanation: candidate.explanation,
          symbols: candidate.symbols.map(({ name, signature, path: filePath, startLine }) => ({ name, signature, path: filePath, startLine })),
        })),
        compilation: {
          status: compilation.status,
          inputTokenEstimate: compilation.inputTokenEstimate,
          outputTokenEstimate: compilation.outputTokenEstimate,
          reductionPercentage: compilation.reductionPercentage,
          selectedFiles: compilation.selectedFiles.map(({ path: filePath, roles }) => ({ path: filePath, roles })),
        },
        route: {
          status: route.status,
          modelId: route.status === "recommended" ? route.selectedModel?.id : undefined,
          provider: route.status === "recommended" ? route.selectedModel?.provider : undefined,
          explanation: route.explanation,
        },
      });
      const rootPath = await realpath(index.root);
      const requestedOutput = path.resolve(parsed.outputPath);
      const outputParent = await realpath(path.dirname(requestedOutput));
      const resolvedOutput = path.join(outputParent, path.basename(requestedOutput));
      const relativeOutput = path.relative(rootPath, resolvedOutput);
      const outputIsInsideRoot = relativeOutput === "" ||
        (relativeOutput !== ".." && !relativeOutput.startsWith(`..${path.sep}`) && !path.isAbsolute(relativeOutput));
      if (outputIsInsideRoot) {
        throw new Error("Dashboard output must be outside the analyzed repository");
      }
      await writeFile(resolvedOutput, html, { encoding: "utf8", flag: "wx" });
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
      if (parsed.json) output.stdout(JSON.stringify(result, null, 2));
      else if (result.status === "ready" && result.bundle) {
        output.stderr(`ContextWeave compile ready: input≈${result.inputTokenEstimate}, output=${result.outputTokenEstimate}, reduction=${result.reductionPercentage ?? "n/a"}% (${result.encoding}).`);
        output.stderr(`Included ${result.selectedFiles.length} file(s); omitted ${result.omittedFiles.length} file(s).`);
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
        files: index.files,
        symbols: index.symbols.map(({ normalizedAst: _normalizedAst, ...symbol }) => symbol),
        imports: index.imports,
        issues: index.issues,
        skippedLargeFiles: index.skippedLargeFiles,
        omittedFiles: index.fileExclusions,
      };
      if (json) output.stdout(JSON.stringify(visibleIndex, null, 2));
      else {
        output.stdout(`ContextWeave indexed ${index.files.length} source files.`);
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

    const candidates = findReuseCandidates(index);
    const result = { product: "ContextWeave", command, root: index.root, candidates };
    if (json) output.stdout(JSON.stringify(result, null, 2));
    else {
      output.stdout(`ContextWeave found ${candidates.length} exact reuse candidate group(s).`);
      for (const candidate of candidates) {
        output.stdout(`  ${candidate.explanation}`);
        for (const symbol of candidate.symbols) {
          output.stdout(`    ${symbol.path}:${symbol.startLine}  ${symbol.signature}`);
        }
      }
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

function parseDashboardArguments(args: string[]): {
  root: string;
  task: string;
  budget: number;
  modelsPath: string;
  request: RouteRequest;
  outputPath: string;
} | { error: string } {
  const root = args[0];
  if (!root || root.startsWith("--")) return { error: "dashboard requires a repository path" };
  const valueFlags = new Set(["--task", "--budget", "--models", "--task-kind", "--reasoning-effort", "--output-tokens", "--out"]);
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
  const missing = [...valueFlags].filter((flag) => !values.has(flag));
  if (missing.length > 0) return { error: `dashboard requires ${missing.join(", ")}` };
  const budget = Number(values.get("--budget"));
  const outputTokens = Number(values.get("--output-tokens"));
  if (!Number.isSafeInteger(budget) || budget <= 0 || !Number.isSafeInteger(outputTokens) || outputTokens < 0) {
    return { error: "--budget must be positive and --output-tokens must be a non-negative safe integer" };
  }
  return {
    root,
    task: values.get("--task")!,
    budget,
    modelsPath: values.get("--models")!,
    request: {
      taskKind: values.get("--task-kind") as RouteRequest["taskKind"],
      reasoningEffort: values.get("--reasoning-effort") as RouteRequest["reasoningEffort"],
      contextTokens: 0,
      reservedOutputTokens: outputTokens,
    },
    outputPath: values.get("--out")!,
  };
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
  | { root: string; json: boolean; options: { task: string; budget: number; requiredPaths: string[] } }
  | { error: string } {
  let root: string | undefined;
  let task: string | undefined;
  let budget: number | undefined;
  const requiredPaths: string[] = [];
  let json = false;

  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (argument === "--json") {
      json = true;
      continue;
    }
    if (argument === "--task" || argument === "--budget" || argument === "--required") {
      const value = args[index + 1];
      if (!value || value.startsWith("--")) return { error: `${argument} requires a value.` };
      index += 1;
      if (argument === "--task") task = value;
      else if (argument === "--budget") budget = Number(value);
      else requiredPaths.push(value);
      continue;
    }
    if (argument.startsWith("--")) return { error: `unknown compile option "${argument}".` };
    if (root) return { error: "compile accepts one repository path." };
    root = argument;
  }

  if (!root) return { error: "compile requires one repository path." };
  if (!task?.trim()) return { error: "compile requires a non-empty --task value." };
  if (!Number.isSafeInteger(budget) || (budget ?? 0) <= 0) return { error: "--budget must be a positive integer." };
  return { root, json, options: { task, budget: budget!, requiredPaths } };
}
