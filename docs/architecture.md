# ContextWeave architecture

## Current data flow

`contextweave index|reuse|compile|route` → CLI argument/output layer → bounded repository walker → extension-selected Tree-sitter grammar → AST symbol/import extraction → local import resolution → (for `compile`) task retrieval, dependency/test/instruction expansion, whole-file serialization, and `js-tiktoken` accounting; (for `route`) local profile validation and constraint-based recommendation.

## Modules

- `src/parser/ast.ts` selects the JavaScript, TypeScript, or TSX grammar, parses source text, and extracts declarations, static imports/re-exports, syntax issues, and line spans. It hashes the canonicalized AST so source literals are not retained in the reuse fingerprint.
- `src/indexer/index.ts` resolves the authorized root, incrementally walks entries with `opendir`, applies root and nested `.gitignore` rules, skips generated/dependency directories and symlinks, and enforces finite entry/file/aggregate-byte/depth/ignore-file limits in addition to the 1 MB per-file limit.
- `src/indexer/resolve.ts` resolves relative static import/re-export specifiers against indexed files. Extensionless ambiguity, unresolved local imports, and root escapes are reported instead of guessed.
- `src/reuse/match.ts` groups declarations with the same kind, signature summary, and canonicalized AST. Comments and formatting are ignored by Tree-sitter structure; identifiers and literals remain part of the fingerprint.
- `src/compressor/compiler.ts` matches task terms against AST-derived symbols, expands local dependency closure and importing tests, includes applicable `AGENTS.md`/`package.json` files and the root README, and emits complete selected files only. One tokenizer/serializer computes both eligible-repository baseline and output counts.
- `src/benchmark/benchmark.ts` compares the compiler's eligible-repository baseline, task-only seeds, and expanded retrieval on fixed fixtures while reusing the same index, serializer, and tokenizer.
- `src/router/advisor.ts` selects from caller-provided model profiles by task kind, reasoning effort, context fit, and ordinal cost rank. It performs no provider discovery or execution.
- `src/dashboard/render.ts` generates a standalone, accessible HTML report from metadata and evidence; it does not include source bodies or bundles.
- `src/cli/` provides `index`, `reuse`, `compile`, `route`, and `dashboard` and calls the same exported core as library consumers.

## Boundaries and next milestones

This compiler does not perform partial AST pruning. If selected files exceed budget it returns a conflict and no bundle. Import resolution covers relative static imports only; dynamic imports, `require`, package aliases, and type-aware edges are not resolved. MCP adapter implementation remains future work. The routing policy only interprets caller-supplied profile data; provider execution is not implemented.
