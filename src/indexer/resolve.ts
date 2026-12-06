import path from "node:path";

export type ImportResolution =
  | { status: "external" }
  | { status: "root_escape" }
  | { status: "unresolved"; candidates: string[] }
  | { status: "ambiguous"; candidates: string[] }
  | { status: "local"; path: string };

const SOURCE_EXTENSIONS = [".ts", ".tsx", ".js", ".jsx"];

/** Resolve only relative static imports against indexed files; never guess among multiple matches. */
export function resolveImport(
  importerPath: string,
  specifier: string,
  availableFiles: ReadonlySet<string>,
): ImportResolution {
  if (!specifier.startsWith(".")) return { status: "external" };

  const base = path.posix.normalize(path.posix.join(path.posix.dirname(importerPath), specifier));
  if (path.posix.isAbsolute(base) || base === ".." || base.startsWith("../")) {
    return { status: "root_escape" };
  }
  if (availableFiles.has(base)) return { status: "local", path: base };

  const candidates = new Set<string>();
  const extension = path.posix.extname(base);
  if (extension === ".js") candidates.add(`${base.slice(0, -extension.length)}.ts`);
  else if (extension === ".jsx") candidates.add(`${base.slice(0, -extension.length)}.tsx`);
  else if (!extension) {
    for (const candidateExtension of SOURCE_EXTENSIONS) {
      candidates.add(`${base}${candidateExtension}`);
      candidates.add(path.posix.join(base, `index${candidateExtension}`));
    }
  }

  const matches = [...candidates].filter((candidate) => availableFiles.has(candidate)).sort();
  if (matches.length === 1) return { status: "local", path: matches[0] };
  if (matches.length > 1) return { status: "ambiguous", candidates: matches };
  return { status: "unresolved", candidates: [] };
}
