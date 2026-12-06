# 03 — Design: Day 1 CLI workflow

## Intent
Provide a local CLI that can explain where reusable JavaScript/TypeScript code lives and why a declaration is a candidate. The output is evidence for a developer, not a claim that two functions behave the same.

## Approaches considered
- Regex scanning: simple, but fails on nested syntax, comments, generics, and multiline declarations. Rejected because real AST parsing is required.
- Tree-sitter AST queries with supported language grammars: gives concrete syntax nodes and byte/line provenance while tolerating incomplete editor files. Selected.
- TypeScript compiler API only: strong TS semantics but not a single parser path for JavaScript/JSX and unsupported by the explicit Tree-sitter requirement. Could be added later for type resolution.

## Architecture
- `src/parser/`: parser instances and AST extraction for declaration symbols and imports.
- `src/indexer/`: bounded repository file discovery, parse orchestration, and indexed result types.
- `src/reuse/`: deterministic candidate grouping and explanation based on normalized AST shape and compatible signatures.
- `src/cli/`: argument parsing and output formatting; keep it thin and call the shared core.
- `tests/fixtures/`: synthetic TS/JS repositories with duplicated utilities and imports.

## Decisions
- Supported source extensions in this slice: `.ts`, `.tsx`, `.js`, `.jsx`; grammar selection follows the extension.
- Extract declaration nodes from AST node types, not regex. Preserve exact source text and 1-based inclusive line spans. Callable summaries use the AST name and the count of non-extra parameter nodes; comments do not affect arity. Do not remove comments with regex.
- Index top-level variable declarations and class/interface members while excluding function/block-local variables from repository-level retrieval candidates.
- Import edges are syntactic specifiers and remain unresolved until a later resolver stage.
- Walk only regular files under the caller-supplied root, apply root and nested `.gitignore` patterns, skip `.git`, `node_modules`, and common build output directories, and do not follow symlinks. Record exclusion paths/reasons without reading their content. Global Git excludes are not read in this first slice.
- Candidate grouping uses identical SHA-256 fingerprints of canonical Tree-sitter ASTs plus matching kind/signature summaries. Comments and formatting are ignored; identifiers and literals remain. Report source spans. A match is only a reuse candidate.
- Emit JSON on `--json`; default text output includes the ContextWeave name. Exit nonzero for invalid arguments or inaccessible root.
- Never invoke repository scripts or load repository modules while indexing.

## Non-goals
- Type-aware dependency resolution, semantic equivalence, context pruning, token budgets, model API calls, dashboard, and MCP.

## Verification plan
- Unit-test grammar selection, valid/malformed syntax, declaration extraction, import spans/specifiers, duplicate candidates, and stable output.
- Exercise invalid roots and ensure traversal skips `.gitignore`-excluded paths, ignored directories, and symlinks.
- Run `npm test` and `npm run build`; inspect the final diff and package/CLI identity.

## Context compiler design (next module)

### Acceptance criteria
- Add `contextweave compile <root> --task <text> --budget <tokens> [--required <path>] [--json]`.
- Rank seed files deterministically from task-term matches against AST-derived symbol names/signatures and paths; expose why each seed was selected.
- Resolve relative import/export edges only within the authorized, indexed root. Report unresolved or ambiguous local imports; do not guess among multiple matches.
- Expand dependencies, related test/spec files that import selected code, applicable ancestor `AGENTS.md` and `package.json` files, and root `README.md` context.
- Include complete files only. Do not remove comments, imports, directives, or AST syntax. Block a selected source with Tree-sitter issues instead of exporting a malformed excerpt.
- Use `js-tiktoken` `cl100k_base` to count the exact serialized bundle, including task, headings, paths, metadata, and code fences. Count the eligible-repository baseline with the same serializer. Report estimates and reduction; do not call them provider usage or billing.
- On budget overflow or unavailable required context, return a structured conflict and all missing/omitted paths, and omit the bundle string. Never silently drop selected files.
- Report ignored directories, ignored files, symlinks, and unsupported files as omissions; count only supported source and context files in the eligible-repository baseline.
- Run best-effort secret-pattern screening over candidate text. If a candidate looks sensitive, omit that whole file and report only the path/reason; if it is required or the only task match, block bundle output. This is a detector, not a guarantee.
- Support empty queries, invalid budgets, missing required paths, external imports, root escapes, ambiguous extensionless imports, ignored files, malformed files, and deterministic output.

### Design decisions
- Reuse `RepositoryIndex` and its Tree-sitter facts. Extend it with non-serialized in-memory source/context maps rather than creating another parser or filesystem walker.
- Keep only task terms out of source parsing; simple word matching is ranking, not semantic understanding. No embeddings or external model calls in this slice.
- The full baseline and candidate bundle share one serializer and tokenizer. Candidate files are not truncated or pruned; a future AST-pruner must be a separate module with its own syntax-preservation verification.
- `--required` is repeatable and accepts repository-relative files discovered by the safe indexer. Missing/ignored paths are reported explicitly.

### Verification plan
- Add tests for dependency closure, related tests, instruction applicability, unresolved/ambiguous imports, source spans/whole-file preservation, exact token accounting, budget conflicts, missing required files, syntax errors, secret-suspect omission, and stable ordering.
- Test that every emitted source block reparses with zero Tree-sitter issues and all included paths remain under the root.
- Run `npm test`, `npm run build`, `npm ci`, and the built CLI against the demo fixture.

## Reproducible retrieval benchmark design (next module)

### Acceptance criteria
- Compare three defined strategies on the same checked-in synthetic fixtures and task prompts: eligible-repository baseline, task-term seed files only, and task-term seeds plus local dependency/test/context expansion.
- Reuse compiler indexing, serialization, and `cl100k_base` counting. Do not add a second token counter or claim model/provider token usage.
- Record each case's strategy, task identifier, input baseline tokens, selected/output tokens, reduction percentage, selected paths/roles, and result status as deterministic JSON. Keep raw results checked in.
- Run from a documented command with no network calls, no randomness, and no target-repository writes beyond the benchmark output artifact.
- Include at least two tasks with different expected relevant files. Validate that task-only and expanded strategies produce valid bundles and that expanded retrieval adds expected dependencies/tests on the fixture.
- Document that this fixture benchmark measures retrieval/token volume only; it does not measure answer quality, latency, cost, or production repositories.

### Design decisions
- Add an explicit retrieval strategy option to the existing compiler core, defaulting to expanded behavior so the CLI contract does not change. Task-only mode reuses task matching and serialization while disabling dependency, test, instruction, and README expansion.
- The benchmark harness invokes the same compiler core for task-only and expanded cases. Its baseline is the compiler's already-tokenized eligible-context estimate for the same index/task.
- Use fixture manifests for stable task IDs and expected path assertions. Avoid duplicating parser, tokenizer, serializer, import resolution, or relevance ranking logic.
- Keep benchmark results labeled synthetic and version the result schema. No quality score is inferred from retrieval size.

### Verification plan
- Unit test strategy selection and deterministic JSON serialization.
- Add benchmark tests asserting strategy ordering, baseline token counts, selected expected paths, and output token counts equal direct encoding of the exact bundle.
- Execute the documented command twice and compare generated JSON byte-for-byte; run `npm test` and `npm run build`.
- Review fixture licensing/provenance, checked-in result freshness, deterministic ordering, and claims in README/evidence documentation.
