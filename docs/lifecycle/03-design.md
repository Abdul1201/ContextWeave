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
- Import edges are syntactic specifiers and remain unresolved until a later resolver stage.
- Walk only regular files under the caller-supplied root, apply root and nested `.gitignore` patterns, skip `.git`, `node_modules`, and common build output directories, and do not follow symlinks. Global Git excludes are not read in this first slice.
- Candidate grouping uses identical SHA-256 fingerprints of canonical Tree-sitter ASTs plus matching kind/signature summaries. Comments and formatting are ignored; identifiers and literals remain. Report source spans. A match is only a reuse candidate.
- Emit JSON on `--json`; default text output includes the ContextWeave name. Exit nonzero for invalid arguments or inaccessible root.
- Never invoke repository scripts or load repository modules while indexing.

## Non-goals
- Type-aware dependency resolution, semantic equivalence, context pruning, token budgets, model API calls, dashboard, and MCP.

## Verification plan
- Unit-test grammar selection, valid/malformed syntax, declaration extraction, import spans/specifiers, duplicate candidates, and stable output.
- Exercise invalid roots and ensure traversal skips `.gitignore`-excluded paths, ignored directories, and symlinks.
- Run `npm test` and `npm run build`; inspect the final diff and package/CLI identity.
