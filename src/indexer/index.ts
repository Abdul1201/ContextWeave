import { readdir, readFile, realpath, stat } from "node:fs/promises";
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
const MAX_SOURCE_BYTES = 1_000_000;

export interface IndexedSymbol extends ParsedSymbol {
  path: string;
}

export interface IndexedImport extends ParsedImport {
  path: string;
}

export interface RepositoryIndex {
  root: string;
  files: string[];
  symbols: IndexedSymbol[];
  imports: IndexedImport[];
  issues: Array<ParseIssue & { path: string }>;
  skippedLargeFiles: string[];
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
  return scopes.some(({ base, matcher }) => {
    const relative = portableRelative(base, absolutePath);
    if (!relative) return false;
    return matcher.ignores(isDirectory ? `${relative}/` : relative);
  });
}

async function collectSourceFiles(root: string): Promise<string[]> {
  const found: string[] = [];
  async function visit(directory: string, parentScopes: IgnoreScope[]): Promise<void> {
    let scopes = parentScopes;
    try {
      const rules = await readFile(path.join(directory, ".gitignore"), "utf8");
      scopes = [...parentScopes, { base: directory, matcher: ignore().add(rules) }];
    } catch (error) {
      if (!(error instanceof Error && "code" in error && error.code === "ENOENT")) throw error;
    }

    const entries = await readdir(directory, { withFileTypes: true });
    entries.sort((left, right) => left.name.localeCompare(right.name));
    for (const entry of entries) {
      if (entry.isSymbolicLink()) continue;
      const absolutePath = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (!IGNORED_DIRECTORIES.has(entry.name) && !isGitIgnored(absolutePath, true, scopes)) {
          await visit(absolutePath, scopes);
        }
      } else if (
        entry.isFile() &&
        SOURCE_EXTENSIONS.has(path.extname(entry.name).toLowerCase()) &&
        !isGitIgnored(absolutePath, false, scopes)
      ) {
        found.push(absolutePath);
      }
    }
  }
  await visit(root, []);
  return found;
}

/** Read and parse source files under the caller-authorized root without executing repository code. */
export async function indexRepository(rootPath: string): Promise<RepositoryIndex> {
  let root: string;
  try {
    root = await realpath(rootPath);
  } catch {
    throw new Error(`Cannot access repository root: ${rootPath}`);
  }
  const rootStat = await stat(root);
  if (!rootStat.isDirectory()) throw new Error(`Repository root is not a directory: ${rootPath}`);

  const files: string[] = [];
  const symbols: IndexedSymbol[] = [];
  const imports: IndexedImport[] = [];
  const issues: Array<ParseIssue & { path: string }> = [];
  const skippedLargeFiles: string[] = [];
  const sourceFiles = await collectSourceFiles(root);

  for (const absolutePath of sourceFiles) {
    const actualPath = await realpath(absolutePath);
    if (!isInsideRoot(root, actualPath)) continue;
    const relativePath = portableRelative(root, actualPath);
    const metadata = await stat(actualPath);
    if (metadata.size > MAX_SOURCE_BYTES) {
      skippedLargeFiles.push(relativePath);
      continue;
    }
    const source = await readFile(actualPath, "utf8");
    const parsed = parseSource(actualPath, source);
    files.push(relativePath);
    symbols.push(...parsed.symbols.map((symbol) => ({ ...symbol, path: relativePath })));
    imports.push(...parsed.imports.map((item) => ({ ...item, path: relativePath })));
    issues.push(...parsed.issues.map((issue) => ({ ...issue, path: relativePath })));
  }

  files.sort();
  symbols.sort((left, right) => left.path.localeCompare(right.path) || left.startLine - right.startLine);
  imports.sort((left, right) => left.path.localeCompare(right.path) || left.startLine - right.startLine);
  issues.sort((left, right) => left.path.localeCompare(right.path) || left.startLine - right.startLine);
  skippedLargeFiles.sort();
  return { root, files, symbols, imports, issues, skippedLargeFiles };
}
