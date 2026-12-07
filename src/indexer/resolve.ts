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

interface DeclarationLink {
  entry: string;
  declaration: string;
  metadata: string;
  field: string;
}

function packageTarget(metadata: string, target: unknown): string | undefined {
  if (typeof target !== "string" || !target || target.includes("\\") || target.includes(":")
    || path.posix.isAbsolute(target) || target.split("/").some((part) => part === ".." || part === "node_modules")
    || target.includes("*")) return undefined;
  return path.posix.join(path.posix.dirname(metadata), target);
}

/** Read explicit public entry/declaration pairs from already indexed package metadata. */
export function publicDeclarationLinks(contents: ReadonlyMap<string, string>): DeclarationLink[] {
  const links: DeclarationLink[] = [];
  for (const [metadata, text] of contents) {
    if (path.posix.basename(metadata) !== "package.json") continue;
    let manifest: unknown;
    try {
      manifest = JSON.parse(text);
    } catch {
      continue;
    }
    if (!manifest || typeof manifest !== "object" || Array.isArray(manifest)) continue;
    const pkg = manifest as Record<string, unknown>;
    const add = (runtime: unknown, types: unknown, field: string): void => {
      const entry = packageTarget(metadata, runtime);
      const declaration = packageTarget(metadata, types);
      if (entry && [".js", ".jsx"].includes(path.posix.extname(entry)) && declaration?.endsWith(".d.ts")) {
        links.push({ entry, declaration, metadata, field });
      }
    };
    const visit = (node: unknown, field: string, inheritedTypes?: { target: unknown; field: string }): void => {
      if (typeof node === "string") {
        if (inheritedTypes) add(node, inheritedTypes.target, inheritedTypes.field);
        return;
      }
      if (!node || typeof node !== "object" || Array.isArray(node)) return;
      const branches = Object.entries(node);
      const ownTypes = branches.find(([key]) => key === "types");
      const types = ownTypes ? { target: ownTypes[1], field: field + ".types" } : inheritedTypes;
      for (const [key, value] of branches) {
        if (key !== "types" && !key.startsWith(".")) visit(value, field + "." + key, types);
      }
    };
    const fallback = pkg.types !== undefined ? { target: pkg.types, field: "types" }
      : pkg.typings !== undefined ? { target: pkg.typings, field: "typings" } : undefined;
    if (pkg.exports && typeof pkg.exports === "object" && !Array.isArray(pkg.exports)
      && Object.keys(pkg.exports).some((key) => key.startsWith("."))) {
      for (const [key, value] of Object.entries(pkg.exports)) {
        if ((key === "." || key.startsWith("./")) && !key.includes("*")) {
          visit(value, "exports[" + JSON.stringify(key) + "]", key === "." ? fallback : undefined);
        }
      }
    } else if (pkg.exports !== undefined) {
      visit(pkg.exports, "exports", fallback);
    } else if (fallback) {
      add(pkg.main ?? "index.js", fallback.target, fallback.field);
    }
  }
  return links;
}
