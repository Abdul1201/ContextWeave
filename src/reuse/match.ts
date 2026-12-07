import type { IndexedSymbol, RepositoryIndex } from "../indexer/index.js";

export interface ReuseCandidate {
  matchType: "exact" | "structural";
  score: number;
  signatureCompatibility: "exact" | "compatible";
  explanation: string;
  symbols: Array<Omit<IndexedSymbol, "normalizedAst" | "astFeatures" | "parameterCount">>;
}

export interface ReuseAnalysis {
  candidates: ReuseCandidate[];
  comparisonsPerformed: number;
  truncated: boolean;
}

export interface ReuseAnalysisOptions {
  /** A caller may lower, but never raise, the bounded default. */
  maxComparisons?: number;
}

const DEFAULT_MAX_COMPARISONS = 20_000;
const MAX_CANDIDATES = 250;
const MIN_STRUCTURAL_SCORE = 0.55;

function visibleSymbol(symbol: IndexedSymbol): ReuseCandidate["symbols"][number] {
  const { normalizedAst: _normalizedAst, astFeatures: _astFeatures, parameterCount: _parameterCount, ...visible } = symbol;
  return visible;
}

function compareSymbols(
  left: Pick<IndexedSymbol, "path" | "startLine" | "name">,
  right: Pick<IndexedSymbol, "path" | "startLine" | "name">,
): number {
  return left.path.localeCompare(right.path) || left.startLine - right.startLine || left.name.localeCompare(right.name);
}

function featureSimilarity(left: string[], right: string[]): number {
  const leftCounts = new Map<string, number>();
  const rightCounts = new Map<string, number>();
  for (const feature of left) leftCounts.set(feature, (leftCounts.get(feature) ?? 0) + 1);
  for (const feature of right) rightCounts.set(feature, (rightCounts.get(feature) ?? 0) + 1);
  const keys = new Set([...leftCounts.keys(), ...rightCounts.keys()]);
  let intersection = 0;
  let union = 0;
  for (const key of keys) {
    const leftCount = leftCounts.get(key) ?? 0;
    const rightCount = rightCounts.get(key) ?? 0;
    intersection += Math.min(leftCount, rightCount);
    union += Math.max(leftCount, rightCount);
  }
  return union === 0 ? 0 : intersection / union;
}

function compatible(left: IndexedSymbol, right: IndexedSymbol): boolean {
  return left.kind === right.kind && left.parameterCount === right.parameterCount;
}

function sortCandidates(left: ReuseCandidate, right: ReuseCandidate): number {
  if (left.score !== right.score) return right.score - left.score;
  if (left.matchType !== right.matchType) return left.matchType === "exact" ? -1 : 1;
  return compareSymbols(left.symbols[0]!, right.symbols[0]!)
    || compareSymbols(left.symbols[1]!, right.symbols[1]!);
}

/** Return exact groups plus bounded structural pair suggestions and explicit search completeness. */
export function analyzeReuseCandidates(index: RepositoryIndex, options: ReuseAnalysisOptions = {}): ReuseAnalysis {
  const maxComparisons = options.maxComparisons ?? DEFAULT_MAX_COMPARISONS;
  if (!Number.isSafeInteger(maxComparisons) || maxComparisons < 1 || maxComparisons > DEFAULT_MAX_COMPARISONS) {
    throw new Error(`maxComparisons must be a positive safe integer no greater than ${DEFAULT_MAX_COMPARISONS}`);
  }

  const groups = new Map<string, IndexedSymbol[]>();
  for (const symbol of index.symbols) {
    const key = `${symbol.kind}\u0000${symbol.signature}\u0000${symbol.normalizedAst}`;
    const group = groups.get(key) ?? [];
    group.push(symbol);
    groups.set(key, group);
  }

  const exactCandidates = [...groups.values()]
    .filter((group) => group.length > 1)
    .map((group) => ({
      matchType: "exact" as const,
      score: 1,
      signatureCompatibility: "exact" as const,
      explanation: "Declarations have identical normalized Tree-sitter syntax; comments and formatting are ignored, while identifiers and literals are retained. Review behavior independently.",
      symbols: group
        .sort(compareSymbols)
        .map(visibleSymbol),
    }));

  const candidates: ReuseCandidate[] = [...exactCandidates];
  let comparisonsPerformed = 0;
  let truncated = false;
  const symbols = [...index.symbols].sort(compareSymbols);
  for (let leftIndex = 0; leftIndex < symbols.length; leftIndex += 1) {
    const left = symbols[leftIndex];
    if (!left) continue;
    for (let rightIndex = leftIndex + 1; rightIndex < symbols.length; rightIndex += 1) {
      const right = symbols[rightIndex];
      if (!right) continue;
      if (comparisonsPerformed >= maxComparisons) {
        truncated = true;
        break;
      }
      comparisonsPerformed += 1;
      if (!compatible(left, right)) continue;
      if (left.signature === right.signature && left.normalizedAst === right.normalizedAst) continue;
      const score = featureSimilarity(left.astFeatures, right.astFeatures);
      if (score < MIN_STRUCTURAL_SCORE) continue;
      candidates.push({
        matchType: "structural",
        score,
        signatureCompatibility: left.signature === right.signature ? "exact" : "compatible",
        explanation: `Tree-sitter structure is ${Math.round(score * 100)}% similar after normalizing identifier and literal contents; node kinds and syntax tokens are retained. Review behavior independently.`,
        symbols: [visibleSymbol(left), visibleSymbol(right)],
      });
    }
    if (truncated) break;
  }

  candidates.sort(sortCandidates);
  if (candidates.length > MAX_CANDIDATES) {
    candidates.length = MAX_CANDIDATES;
    truncated = true;
  }
  return { candidates, comparisonsPerformed, truncated };
}

/** Backwards-compatible candidate-only view; refuses to hide an incomplete bounded search. */
export function findReuseCandidates(index: RepositoryIndex, options: ReuseAnalysisOptions = {}): ReuseCandidate[] {
  const analysis = analyzeReuseCandidates(index, options);
  if (analysis.truncated) throw new Error("Reuse search was truncated; call analyzeReuseCandidates for completeness metadata");
  return analysis.candidates;
}
