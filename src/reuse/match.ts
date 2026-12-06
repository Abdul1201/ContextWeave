import type { IndexedSymbol, RepositoryIndex } from "../indexer/index.js";

export interface ReuseCandidate {
  score: 1;
  explanation: string;
  symbols: Array<Omit<IndexedSymbol, "normalizedAst">>;
}

/** Group exact normalized Tree-sitter syntax matches as review candidates, never behavior claims. */
export function findReuseCandidates(index: RepositoryIndex): ReuseCandidate[] {
  const groups = new Map<string, IndexedSymbol[]>();
  for (const symbol of index.symbols) {
    const key = `${symbol.kind}\u0000${symbol.signature}\u0000${symbol.normalizedAst}`;
    const group = groups.get(key) ?? [];
    group.push(symbol);
    groups.set(key, group);
  }

  return [...groups.values()]
    .filter((group) => group.length > 1)
    .map((group) => ({
      score: 1 as const,
      explanation: "Declarations have identical normalized Tree-sitter syntax; comments and formatting are ignored, while identifiers and literals are retained. Review behavior independently.",
      symbols: group
        .sort((left, right) => left.path.localeCompare(right.path) || left.startLine - right.startLine)
        .map(({ normalizedAst: _normalizedAst, ...visible }) => visible),
    }))
    .sort((left, right) => {
      const leftFirst = left.symbols[0];
      const rightFirst = right.symbols[0];
      return leftFirst.path.localeCompare(rightFirst.path) || leftFirst.startLine - rightFirst.startLine;
    });
}
