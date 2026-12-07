import { getEncoding } from "js-tiktoken";
import path from "node:path";
import type { RepositoryIndex } from "../indexer/index.js";
import { publicDeclarationLinks, resolveImport, type ImportResolution } from "../indexer/resolve.js";

export const TOKEN_ENCODING = "cl100k_base" as const;

export type RetrievalMode = "retention" | "aggressive";

export interface CompileOptions {
  mode?: RetrievalMode;
  task: string;
  budget: number;
  requiredPaths?: string[];
  retrievalStrategy?: "repository_baseline" | "task_only" | "expanded";
}

export interface SelectedContextFile {
  path: string;
  roles: string[];
  matchedTerms: string[];
  relevanceScore: number;
  declarationFor?: Array<{ entry: string; metadata: string; field: string }>;
}

export interface ContextOmission {
  path: string;
  reason: string;
}

export interface OmittedContextDependency extends ContextOmission {
  fromPath: string;
}

export interface UnresolvedContextImport {
  fromPath: string;
  specifier: string;
  status: Extract<ImportResolution["status"], "unresolved" | "ambiguous" | "root_escape">;
  candidates: string[];
}

export interface CompileResult {
  product: "ContextWeave";
  command: "compile";
  indexStatus: RepositoryIndex["indexStatus"];
  status: "ready" | "no_match" | "budget_conflict" | "missing_required" | "sensitive_context" | "invalid_source";
  task: string;
  budget: number;
  encoding: typeof TOKEN_ENCODING;
  inputTokenEstimate: number;
  outputTokenEstimate: number | null;
  reductionPercentage: number | null;
  selectedFiles: SelectedContextFile[];
  omittedFiles: ContextOmission[];
  omittedDependencies: OmittedContextDependency[];
  missingRequiredFiles: string[];
  unresolvedImports: UnresolvedContextImport[];
  syntaxIssues: Array<{ path: string; startLine: number; endLine: number; kind: string }>;
  budgetConflict: { requiredTokens: number; overBy: number } | null;
  bundle?: string;
}

type FileRole = "public_declaration" | "task_match" | "dependency" | "related_test" | "instruction" | "project_metadata" | "required" | "eligible repository context";

interface MutableSelection {
  roles: Set<FileRole>;
  matchedTerms: Set<string>;
  relevanceScore: number;
}

interface BundleFile {
  path: string;
  content: string;
  roles: string[];
}

const tokenEncoder = getEncoding(TOKEN_ENCODING);
const SECRET_PATTERNS = [
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bxox[baprs]-[A-Za-z0-9-]{20,}\b/,
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\bsk-(?:proj-)?[A-Za-z0-9_-]{20,}\b/,
];

function countTokens(text: string): number {
  return tokenEncoder.encode(text, [], []).length;
}

function hasSuspectedSecret(content: string): boolean {
  return SECRET_PATTERNS.some((pattern) => pattern.test(content));
}

function taskTerms(task: string): string[] {
  return [...new Set(task.toLowerCase().split(/[^\p{L}\p{N}_$]+/u).filter(Boolean))];
}

function scoreSymbol(pathName: string, symbolName: string, signature: string, terms: string[]) {
  const fields = [symbolName.toLowerCase(), signature.toLowerCase(), pathName.toLowerCase()];
  const matchedTerms = new Set<string>();
  let score = 0;
  for (const term of terms) {
    const fieldIndex = fields.findIndex((field) => field.includes(term));
    if (fieldIndex < 0) continue;
    matchedTerms.add(term);
    score += fieldIndex === 0 ? 5 : fieldIndex === 1 ? 3 : 2;
  }
  return { score, matchedTerms };
}

function normalizeRequiredPath(value: string): string | undefined {
  const portable = value.replaceAll("\\", "/");
  const normalized = path.posix.normalize(portable);
  if (!normalized || normalized === "." || path.posix.isAbsolute(normalized) || normalized === ".." || normalized.startsWith("../")) {
    return undefined;
  }
  return normalized;
}

function isTestPath(filePath: string): boolean {
  const lower = filePath.toLowerCase();
  const parts = lower.split("/");
  return parts.some((part) => part === "test" || part === "tests") || lower.includes(".test.") || lower.includes(".spec.");
}

function fenceTicks(content: string): string {
  let longest = 2;
  let current = 0;
  for (const character of content) {
    if (character === "`") {
      current += 1;
      longest = Math.max(longest, current);
    } else {
      current = 0;
    }
  }
  return "`".repeat(longest + 1);
}

function languageForPath(filePath: string): string {
  const extension = path.posix.extname(filePath).toLowerCase();
  return extension === ".md" ? "markdown" : extension.slice(1);
}

function serializeBundle(task: string, budget: number, files: BundleFile[]): string {
  const ordered = [...files].sort((left, right) => left.path.localeCompare(right.path));
  const lines = [
    "# ContextWeave compiled context",
    "",
    `Encoding: ${TOKEN_ENCODING}`,
    `Token budget: ${budget}`,
    "",
    "## Task",
    task,
    "",
    "## Included files",
    ...ordered.map((file) => `- ${file.path} (${file.roles.join(", ")})`),
    "",
    "## Source material",
    "",
  ];

  for (const file of ordered) {
    const fence = fenceTicks(file.content);
    lines.push(`### ${file.path}`, "", `${fence}${languageForPath(file.path)}`, file.content, fence, "");
  }
  return lines.join("\n");
}

function addSelection(
  selection: Map<string, MutableSelection>,
  filePath: string,
  role: FileRole,
  matchedTerms: Iterable<string> = [],
  relevanceScore = 0,
): boolean {
  const existing = selection.get(filePath);
  const item = existing ?? { roles: new Set<FileRole>(), matchedTerms: new Set<string>(), relevanceScore: 0 };
  item.roles.add(role);
  for (const term of matchedTerms) item.matchedTerms.add(term);
  item.relevanceScore = Math.max(item.relevanceScore, relevanceScore);
  selection.set(filePath, item);
  return !existing;
}

function applicableInstructionPaths(index: RepositoryIndex, sourcePath: string): string[] {
  const result: string[] = [];
  let directory = path.posix.dirname(sourcePath);
  while (true) {
    for (const basename of ["AGENTS.md", "package.json"]) {
      const contextPath = directory === "." ? basename : path.posix.join(directory, basename);
      if (index.contextByPath.has(contextPath)) result.push(contextPath);
    }
    if (directory === ".") break;
    const parent = path.posix.dirname(directory);
    directory = parent === directory ? "." : parent;
  }
  return result;
}

function unresolvedImport(
  fromPath: string,
  specifier: string,
  resolution: ImportResolution,
): UnresolvedContextImport | undefined {
  if (resolution.status === "unresolved" || resolution.status === "ambiguous" || resolution.status === "root_escape") {
    return {
      fromPath,
      specifier,
      status: resolution.status,
      candidates: resolution.status === "root_escape" ? [] : resolution.candidates,
    };
  }
  return undefined;
}

function percentageReduction(input: number, output: number): number | null {
  if (input === 0) return null;
  return Math.round(((input - output) / input) * 10_000) / 100;
}

/** Compile complete source/context files into a task-focused bundle without silent pruning. */
export function compileContext(index: RepositoryIndex, options: CompileOptions): CompileResult {
  if (!Number.isSafeInteger(options.budget) || options.budget <= 0) {
    throw new Error("Token budget must be a positive safe integer");
  }

  const availableContent = new Map<string, string>([
    ...index.sourceByPath.entries(),
    ...index.contextByPath.entries(),
  ]);
  const safeContent = new Map<string, string>();
  const omittedFiles: ContextOmission[] = index.fileExclusions.map(({ path: filePath, reason }) => ({ path: filePath, reason }));
  for (const [filePath, content] of availableContent) {
    if (hasSuspectedSecret(content)) omittedFiles.push({ path: filePath, reason: "suspected secret pattern; file withheld" });
    else safeContent.set(filePath, content);
  }
  const taskIsSensitive = hasSuspectedSecret(options.task);
  const taskText = taskIsSensitive ? "[withheld: suspected secret pattern]" : options.task;
  if (taskIsSensitive) omittedFiles.push({ path: "<task>", reason: "suspected secret pattern; task text withheld" });

  const allEligibleFiles: BundleFile[] = [...safeContent.entries()].map(([filePath, content]) => ({
    path: filePath,
    content,
    roles: ["eligible repository context"],
  }));
  const baseline = serializeBundle(taskText, options.budget, allEligibleFiles);
  const inputTokenEstimate = countTokens(baseline);
  if (taskIsSensitive) {
    return {
      product: "ContextWeave",
      command: "compile",
      indexStatus: index.indexStatus,
      status: "sensitive_context",
      task: taskText,
      budget: options.budget,
      encoding: TOKEN_ENCODING,
      inputTokenEstimate,
      outputTokenEstimate: null,
      reductionPercentage: null,
      selectedFiles: [],
      omittedFiles: omittedFiles.sort((left, right) => left.path.localeCompare(right.path)),
      omittedDependencies: [],
      missingRequiredFiles: [],
      unresolvedImports: [],
      syntaxIssues: [],
      budgetConflict: null,
    };
  }
  const availablePaths = new Set(index.files);
  const retrievalStrategy = options.retrievalStrategy ?? "expanded";
  const selection = new Map<string, MutableSelection>();
  const terms = taskTerms(taskText);
  const seedScores = new Map<string, { score: number; matchedTerms: Set<string> }>();

  if (retrievalStrategy === "repository_baseline") {
    for (const filePath of safeContent.keys()) addSelection(selection, filePath, "eligible repository context");
  } else {
    for (const symbol of index.symbols) {
      const scored = scoreSymbol(symbol.path, symbol.name, symbol.signature, terms);
      if (scored.score === 0) continue;
      const fileScore = seedScores.get(symbol.path) ?? { score: 0, matchedTerms: new Set<string>() };
      fileScore.score = Math.max(fileScore.score, scored.score);
      for (const term of scored.matchedTerms) fileScore.matchedTerms.add(term);
      seedScores.set(symbol.path, fileScore);
    }
    for (const [filePath, match] of seedScores) {
      addSelection(selection, filePath, "task_match", match.matchedTerms, match.score);
    }
  }

  const missingRequiredFiles: string[] = [];
  for (const requested of options.requiredPaths ?? []) {
    const filePath = normalizeRequiredPath(requested);
    if (!filePath || !availableContent.has(filePath)) {
      missingRequiredFiles.push(requested);
      continue;
    }
    addSelection(selection, filePath, "required");
  }

  const unresolvedImports: UnresolvedContextImport[] = [];
  const unresolvedKeys = new Set<string>();
  const processed = new Set<string>();
  const importsByPath = new Map<string, typeof index.imports>();
  for (const item of index.imports) {
    const imports = importsByPath.get(item.path) ?? [];
    imports.push(item);
    importsByPath.set(item.path, imports);
  }
  function expandDependencies(initialPaths: string[]): void {
    const queue = [...initialPaths];
    const queued = new Set(initialPaths);
    while (queue.length > 0) {
      const importer = queue.shift()!;
      if (processed.has(importer)) continue;
      processed.add(importer);
      for (const item of importsByPath.get(importer) ?? []) {
        const resolution = resolveImport(importer, item.specifier, availablePaths);
        if (resolution.status === "local") {
          addSelection(selection, resolution.path, "dependency");
          if (!processed.has(resolution.path) && !queued.has(resolution.path)) {
            queued.add(resolution.path);
            queue.push(resolution.path);
          }
        } else {
          const unresolved = unresolvedImport(importer, item.specifier, resolution);
          if (unresolved) {
            const key = `${unresolved.fromPath}\u0000${unresolved.specifier}\u0000${unresolved.status}`;
            if (!unresolvedKeys.has(key)) {
              unresolvedKeys.add(key);
              unresolvedImports.push(unresolved);
            }
          }
        }
      }
    }
  }
  const serializeSelection = (paths: Iterable<string>) => serializeBundle(taskText, options.budget,
    [...paths].map((filePath) => ({
      path: filePath,
      content: safeContent.get(filePath)!,
      roles: [...selection.get(filePath)!.roles].sort(),
    })));
  let emittedBundle: string | undefined;
  let emittedTokens: number | undefined;
  const declarationLinks = retrievalStrategy === "expanded"
    ? publicDeclarationLinks(new Map([...index.contextByPath].filter(([filePath]) => safeContent.has(filePath))))
    : [];
  if (retrievalStrategy === "expanded") {
    const seeds = [...selection.keys()].filter((filePath) => availablePaths.has(filePath));
    expandDependencies(seeds.filter((filePath) => selection.get(filePath)!.roles.has("required")));
    const mandatory = new Set(selection.keys());
    expandDependencies(seeds.filter((filePath) => !isTestPath(filePath)));
    // Dependencies reached only from matching tests do not justify reverse test discovery.
    const selectedSourcePaths = new Set([...selection.keys()].filter(
      (filePath) => availablePaths.has(filePath) && !isTestPath(filePath),
    ));
    expandDependencies(seeds);
    const relatedTestPaths: string[] = [];
    for (const filePath of index.files.filter(isTestPath)) {
      const imports = importsByPath.get(filePath) ?? [];
      const relatesToSelection = imports.some((item) => {
        const resolution = resolveImport(filePath, item.specifier, availablePaths);
        return resolution.status === "local" && selectedSourcePaths.has(resolution.path);
      });
      if (relatesToSelection) {
        addSelection(selection, filePath, "related_test");
        relatedTestPaths.push(filePath);
      }
    }
    expandDependencies(relatedTestPaths);

    for (const { entry, declaration } of declarationLinks) {
      if (selection.has(entry) && availablePaths.has(declaration)) {
        addSelection(selection, declaration, "public_declaration");
      }
    }

    const selectedSourcesForContext = [...selection.keys()].filter((filePath) => availablePaths.has(filePath));
    if (selectedSourcesForContext.length > 0) {
      for (const sourcePath of selectedSourcesForContext) {
        for (const contextPath of applicableInstructionPaths(index, sourcePath)) {
          addSelection(selection, contextPath, contextPath.endsWith("package.json") ? "project_metadata" : "instruction");
        }
      }
      if (index.contextByPath.has("README.md")) addSelection(selection, "README.md", "project_metadata");
    }

    // Keep the existing validation outcome for unsafe or invalid selected inputs.
    if (missingRequiredFiles.length === 0 && [...selection.keys()].every((filePath) => safeContent.has(filePath))
      && !index.issues.some((issue) => selection.has(issue.path))) {
      emittedBundle = serializeSelection(selection.keys());
      emittedTokens = countTokens(emittedBundle);
      if (emittedTokens > options.budget && options.mode !== "retention") {
        for (const [filePath, item] of selection) {
          if (item.roles.has("instruction")) mandatory.add(filePath);
        }
        const optional = [...selection.keys()].filter((filePath) => !mandatory.has(filePath));
        const minimum = serializeSelection(mandatory);
        const minimumTokens = countTokens(minimum);
        if (minimumTokens <= options.budget) {
          emittedBundle = minimum;
          emittedTokens = minimumTokens;
          let retained = 0;
          let upper = optional.length;
          while (retained + 1 < upper) {
            const middle = Math.floor((retained + upper) / 2);
            const candidate = serializeSelection([...mandatory, ...optional.slice(0, middle)]);
            const tokens = countTokens(candidate);
            if (tokens <= options.budget) {
              retained = middle;
              emittedBundle = candidate;
              emittedTokens = tokens;
            } else upper = middle;
          }
          for (const filePath of optional.slice(retained)) {
            selection.delete(filePath);
            omittedFiles.push({ path: filePath, reason: "omitted to fit token budget" });
          }
        }
      }
    }
  }

  const selectedSourcePathsFinal = [...selection.keys()].filter((filePath) => availablePaths.has(filePath));
  for (const filePath of [...selection.keys()]) {
    if (!availableContent.has(filePath)) omittedFiles.push({ path: filePath, reason: "required path is unavailable or excluded" });
  }

  const selectedFiles: SelectedContextFile[] = [...selection.entries()]
    .map(([filePath, item]) => ({
      path: filePath,
      roles: [...item.roles].sort(),
      matchedTerms: [...item.matchedTerms].sort(),
      relevanceScore: item.relevanceScore,
    }))
    .sort((left, right) => left.path.localeCompare(right.path));
  const selectedPaths = new Set(selectedFiles.map((file) => file.path));
  const selectedByPath = new Map(selectedFiles.map((file) => [file.path, file]));
  for (const { entry, declaration, metadata, field } of declarationLinks) {
    if (!selectedPaths.has(entry)) continue;
    const selected = selectedByPath.get(declaration);
    if (selected?.roles.includes("public_declaration")) {
      (selected.declarationFor ??= []).push({ entry, metadata, field });
    }
  }
  const suspiciousSelected = selectedFiles.filter((file) => availableContent.has(file.path) && !safeContent.has(file.path));
  const syntaxIssues = index.issues.filter((issue) => selectedPaths.has(issue.path));
  const missingRequiredFilesSorted = [...new Set(missingRequiredFiles)].sort();
  const hasRequiredSelection = (options.requiredPaths?.length ?? 0) > 0;

  for (const filePath of availableContent.keys()) {
    if (!selectedPaths.has(filePath) && !omittedFiles.some((item) => item.path === filePath)) {
      omittedFiles.push({ path: filePath, reason: "not selected by task retrieval" });
    }
  }
  omittedFiles.sort((left, right) => left.path.localeCompare(right.path) || left.reason.localeCompare(right.reason));
  const omissionReasons = new Map(omittedFiles.map(({ path: filePath, reason }) => [filePath, reason]));
  const omittedDependencies: OmittedContextDependency[] = [];
  for (const { path: fromPath } of selectedFiles) {
    const targets = new Set<string>();
    for (const { specifier } of importsByPath.get(fromPath) ?? []) {
      const resolution = resolveImport(fromPath, specifier, availablePaths);
      if (resolution.status === "local" && !selectedPaths.has(resolution.path)) targets.add(resolution.path);
    }
    const unselectedDeclarations = new Set(declarationLinks
      .filter((link) => link.entry === fromPath && !selectedPaths.has(link.declaration))
      .map((link) => link.declaration));
    for (const dependency of unselectedDeclarations) targets.add(dependency);
    for (const dependency of [...targets].sort()) {
      const reason = omissionReasons.get(dependency)
        ?? (unselectedDeclarations.has(dependency) ? "public declaration target unavailable or excluded" : undefined);
      if (reason) omittedDependencies.push({ fromPath, path: dependency, reason });
    }
  }

  const baseResult = {
    product: "ContextWeave" as const,
    command: "compile" as const,
    indexStatus: index.indexStatus,
    task: taskText,
    budget: options.budget,
    encoding: TOKEN_ENCODING,
    inputTokenEstimate,
    outputTokenEstimate: null,
    reductionPercentage: null,
    selectedFiles,
    omittedFiles,
    omittedDependencies,
    missingRequiredFiles: missingRequiredFilesSorted,
    unresolvedImports: unresolvedImports.filter((item) => selectedPaths.has(item.fromPath))
      .sort((left, right) => left.fromPath.localeCompare(right.fromPath) || left.specifier.localeCompare(right.specifier)),
    syntaxIssues: syntaxIssues.map(({ path: filePath, startLine, endLine, kind }) => ({ path: filePath, startLine, endLine, kind })),
    budgetConflict: null,
  };

  if (missingRequiredFilesSorted.length > 0) {
    return { ...baseResult, status: "missing_required" };
  }
  if (suspiciousSelected.length > 0) {
    return { ...baseResult, status: "sensitive_context" };
  }
  if (syntaxIssues.length > 0) {
    return { ...baseResult, status: "invalid_source" };
  }
  if (selectedFiles.length === 0 || (selectedSourcePathsFinal.length === 0 && !hasRequiredSelection)) {
    return { ...baseResult, status: "no_match" };
  }

  const bundle = emittedBundle ?? serializeSelection(selectedPaths);
  const outputTokenEstimate = emittedTokens ?? countTokens(bundle);
  if (outputTokenEstimate > options.budget) {
    return {
      ...baseResult,
      status: "budget_conflict",
      outputTokenEstimate,
      reductionPercentage: percentageReduction(inputTokenEstimate, outputTokenEstimate),
      budgetConflict: { requiredTokens: outputTokenEstimate, overBy: outputTokenEstimate - options.budget },
    };
  }
  return {
    ...baseResult,
    status: "ready",
    outputTokenEstimate,
    reductionPercentage: percentageReduction(inputTokenEstimate, outputTokenEstimate),
    bundle,
  };
}
