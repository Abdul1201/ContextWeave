import { lstat, opendir, readFile, realpath, stat } from "node:fs/promises";
import path from "node:path";
import ignore from "ignore";
import { parseSource, type ParseIssue, type ParsedImport, type ParsedSymbol } from "../parser/ast.js";

const SOURCE_EXTENSIONS = new Set([".ts", ".tsx", ".js", ".jsx"]);
const IGNORED_DIRECTORIES = new Set([
  ".git",
  "node_modules",
  "dist",
  "build",
  "coverage",
  ".next",
  ".turbo",
]);
const CONTEXT_FILENAMES = new Set(["AGENTS.md", "package.json"]);
const MAX_SOURCE_BYTES = 1_000_000;
interface RepositoryResourceLimits {
  maxEntries: number;
  maxFiles: number;
  maxTotalBytes: number;
  maxDirectoryDepth: number;
  maxGitignoreBytes: number;
  maxGitignoreRules: number;
}

const DEFAULT_REPOSITORY_LIMITS: RepositoryResourceLimits = {
  maxEntries: 50_000,
  maxFiles: 10_000,
  maxTotalBytes: 16_000_000,
  maxDirectoryDepth: 128,
  maxGitignoreBytes: 256_000,
  maxGitignoreRules: 10_000,
} as const;

export type RepositoryLimits = Partial<RepositoryResourceLimits>;

function resolveRepositoryLimits(overrides: RepositoryLimits): RepositoryResourceLimits {
  const limits = { ...DEFAULT_REPOSITORY_LIMITS, ...overrides };
  for (const [name, value] of Object.entries(limits)) {
    const defaultValue = DEFAULT_REPOSITORY_LIMITS[name as keyof typeof DEFAULT_REPOSITORY_LIMITS];
    if (!Number.isSafeInteger(value) || value <= 0 || value > defaultValue) {
      throw new Error(`Indexing limits must be positive safe integers no greater than defaults (${name})`);
    }
  }
  return limits;
}

export interface IndexedSymbol extends ParsedSymbol {
  path: string;
}

export interface IndexedImport extends ParsedImport {
  path: string;
}

export interface FileExclusion {
  path: string;
  reason: string;
}

export interface RepositoryIndex {
  root: string;
  indexStatus: "complete" | "incomplete";
  files: string[];
  contextFiles: string[];
  /** Source text is retained in memory for local compilation and excluded from CLI serialization. */
  sourceByPath: Map<string, string>;
  /** Applicable instructions and root metadata are retained in memory for local compilation. */
  contextByPath: Map<string, string>;
  symbols: IndexedSymbol[];
  imports: IndexedImport[];
  issues: Array<ParseIssue & { path: string }>;
  skippedLargeFiles: string[];
  fileExclusions: FileExclusion[];
}

function isInsideRoot(root: string, candidate: string): boolean {
  const relative = path.relative(root, candidate);
  return relative === "" || (!relative.startsWith(`..${path.sep}`) && relative !== ".." && !path.isAbsolute(relative));
}

interface IgnoreScope {
  base: string;
  matcher: ReturnType<typeof ignore>;
}

function portableRelative(base: string, target: string): string {
  return path.relative(base, target).split(path.sep).join("/");
}

function isGitIgnored(absolutePath: string, isDirectory: boolean, scopes: IgnoreScope[]): boolean {
  let ignored = false;
  for (const { base, matcher } of scopes) {
    const relative = portableRelative(base, absolutePath);
    if (!relative) continue;
    const result = matcher.test(isDirectory ? `${relative}/` : relative);
    if (result.ignored || result.unignored) ignored = result.ignored;
  }
  return ignored;
}

interface RepositoryInventory {
  sourceFiles: string[];
  contextFiles: string[];
  fileExclusions: FileExclusion[];
}

async function collectRepositoryFiles(root: string, limits: typeof DEFAULT_REPOSITORY_LIMITS): Promise<RepositoryInventory> {
  const sourceFiles: string[] = [];
  const contextFiles: string[] = [];
  const fileExclusions: FileExclusion[] = [];
  let entriesVisited = 0;
  let eligibleFiles = 0;
  async function visit(directory: string, parentScopes: IgnoreScope[], depth: number): Promise<void> {
    let scopes = parentScopes;
    const ignorePath = path.join(directory, ".gitignore");
    try {
      const metadata = await lstat(ignorePath);
      if (metadata.isFile() && !metadata.isSymbolicLink()) {
        if (metadata.size > limits.maxGitignoreBytes) {
          throw new Error(`Repository indexing exceeded .gitignore byte limit (${limits.maxGitignoreBytes})`);
        }
        const rules = await readFile(ignorePath, "utf8");
        if (Buffer.byteLength(rules, "utf8") > limits.maxGitignoreBytes) {
          throw new Error(`Repository indexing exceeded .gitignore byte limit (${limits.maxGitignoreBytes})`);
        }
        const ruleCount = rules.split(/\r?\n/).filter((rule) => rule.length > 0).length;
        if (ruleCount > limits.maxGitignoreRules) {
          throw new Error(`Repository indexing exceeded .gitignore rule limit (${limits.maxGitignoreRules})`);
        }
        scopes = [...parentScopes, { base: directory, matcher: ignore().add(rules) }];
      }
    } catch (error) {
      if (error instanceof Error && "code" in error && error.code === "ENOENT") {
        // No ignore rules at this directory.
      } else {
        throw error;
      }
    }

    const entries = await opendir(directory);
    for await (const entry of entries) {
      entriesVisited += 1;
      if (entriesVisited > limits.maxEntries) {
        throw new Error(`Repository indexing exceeded directory entry limit (${limits.maxEntries})`);
      }
      const absolutePath = path.join(directory, entry.name);
      const relativePath = portableRelative(root, absolutePath);
      if (entry.isSymbolicLink()) {
        fileExclusions.push({ path: relativePath, reason: "symlink not followed" });
        continue;
      }
      if (entry.isDirectory()) {
        if (IGNORED_DIRECTORIES.has(entry.name)) {
          fileExclusions.push({ path: `${relativePath}/`, reason: "directory excluded by ContextWeave defaults" });
        } else if (isGitIgnored(absolutePath, true, scopes)) {
          fileExclusions.push({ path: `${relativePath}/`, reason: "directory excluded by .gitignore" });
        } else {
          if (depth >= limits.maxDirectoryDepth) {
            throw new Error(`Repository indexing exceeded directory depth limit (${limits.maxDirectoryDepth})`);
          }
          await visit(absolutePath, scopes, depth + 1);
        }
      } else if (entry.isFile() && isGitIgnored(absolutePath, false, scopes)) {
        fileExclusions.push({ path: relativePath, reason: "file excluded by .gitignore" });
      } else if (entry.isFile()) {
        const isSource = SOURCE_EXTENSIONS.has(path.extname(entry.name).toLowerCase());
        const isInstruction = CONTEXT_FILENAMES.has(entry.name);
        const isRootMetadata = directory === root && entry.name === "README.md";
        if (isSource) sourceFiles.push(absolutePath);
        else if (isInstruction || isRootMetadata) contextFiles.push(absolutePath);
        else fileExclusions.push({ path: relativePath, reason: "unsupported file type" });
        if (isSource || isInstruction || isRootMetadata) {
          eligibleFiles += 1;
          if (eligibleFiles > limits.maxFiles) {
            throw new Error(`Repository indexing exceeded eligible file limit (${limits.maxFiles})`);
          }
        }
      }
    }
  }
  await visit(root, [], 0);
  sourceFiles.sort();
  contextFiles.sort();
  fileExclusions.sort((left, right) => left.path.localeCompare(right.path));
  return { sourceFiles, contextFiles, fileExclusions };
}

/** Read and parse source files under the caller-authorized root without executing repository code. */
export async function indexRepository(rootPath: string, limitOverrides: RepositoryLimits = {}): Promise<RepositoryIndex> {
  const limits = resolveRepositoryLimits(limitOverrides);
  let root: string;
  try {
    root = await realpath(rootPath);
  } catch {
    throw new Error(`Cannot access repository root: ${rootPath}`);
  }
  const rootStat = await stat(root);
  if (!rootStat.isDirectory()) throw new Error(`Repository root is not a directory: ${rootPath}`);

  const files: string[] = [];
  const contextFiles: string[] = [];
  const sourceByPath = new Map<string, string>();
  const contextByPath = new Map<string, string>();
  const symbols: IndexedSymbol[] = [];
  const imports: IndexedImport[] = [];
  const issues: Array<ParseIssue & { path: string }> = [];
  const skippedLargeFiles: string[] = [];
  const inventory = await collectRepositoryFiles(root, limits);
  const fileExclusions = [...inventory.fileExclusions];
  let totalContentBytes = 0;

  for (const absolutePath of inventory.sourceFiles) {
    const actualPath = await realpath(absolutePath);
    if (!isInsideRoot(root, actualPath)) continue;
    const relativePath = portableRelative(root, actualPath);
    const metadata = await stat(actualPath);
    if (metadata.size > MAX_SOURCE_BYTES) {
      skippedLargeFiles.push(relativePath);
      fileExclusions.push({ path: relativePath, reason: "source file exceeds the 1 MB indexing limit" });
      continue;
    }
    totalContentBytes += metadata.size;
    if (totalContentBytes > limits.maxTotalBytes) {
      throw new Error(`Repository indexing exceeded aggregate source/context byte limit (${limits.maxTotalBytes})`);
    }
    const source = await readFile(actualPath, "utf8");
    const parsed = parseSource(actualPath, source);
    files.push(relativePath);
    sourceByPath.set(relativePath, source);
    symbols.push(...parsed.symbols.map((symbol) => ({ ...symbol, path: relativePath })));
    imports.push(...parsed.imports.map((item) => ({ ...item, path: relativePath })));
    issues.push(...parsed.issues.map((issue) => ({ ...issue, path: relativePath })));
  }

  for (const absolutePath of inventory.contextFiles) {
    const actualPath = await realpath(absolutePath);
    if (!isInsideRoot(root, actualPath)) continue;
    const relativePath = portableRelative(root, actualPath);
    const metadata = await stat(actualPath);
    if (metadata.size > MAX_SOURCE_BYTES) {
      skippedLargeFiles.push(relativePath);
      fileExclusions.push({ path: relativePath, reason: "context file exceeds the 1 MB indexing limit" });
      continue;
    }
    totalContentBytes += metadata.size;
    if (totalContentBytes > limits.maxTotalBytes) {
      throw new Error(`Repository indexing exceeded aggregate source/context byte limit (${limits.maxTotalBytes})`);
    }
    contextFiles.push(relativePath);
    contextByPath.set(relativePath, await readFile(actualPath, "utf8"));
  }

  files.sort();
  contextFiles.sort();
  symbols.sort((left, right) => left.path.localeCompare(right.path) || left.startLine - right.startLine);
  imports.sort((left, right) => left.path.localeCompare(right.path) || left.startLine - right.startLine);
  issues.sort((left, right) => left.path.localeCompare(right.path) || left.startLine - right.startLine);
  skippedLargeFiles.sort();
  fileExclusions.sort((left, right) => left.path.localeCompare(right.path) || left.reason.localeCompare(right.reason));
  return {
    root, indexStatus: skippedLargeFiles.length ? "incomplete" : "complete",
    files, contextFiles, sourceByPath, contextByPath, symbols, imports, issues, skippedLargeFiles, fileExclusions,
  };
}
