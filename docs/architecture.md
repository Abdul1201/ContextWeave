# ContextWeave architecture

## Current data flow

`contextweave index|reuse` → CLI argument/output layer → bounded repository walker → extension-selected Tree-sitter grammar → AST symbol/import extraction → (for `reuse`) exact normalized syntax grouping.

## Modules

- `src/parser/ast.ts` selects the JavaScript, TypeScript, or TSX grammar, parses source text, and extracts declarations, static imports/re-exports, syntax issues, and line spans. It hashes the canonicalized AST so source literals are not retained in the reuse fingerprint.
- `src/indexer/index.ts` resolves the authorized root, walks source extensions, applies root and nested `.gitignore` rules, skips generated/dependency directories, symlinks, and files above 1 MB, then assembles deterministic results.
- `src/reuse/match.ts` groups declarations with the same kind, signature summary, and canonicalized AST. Comments and formatting are ignored by Tree-sitter structure; identifiers and literals remain part of the fingerprint.
- `src/cli/` provides `index` and `reuse` in text or JSON form and calls the same exported core as library consumers.

## Boundaries and next milestones

This slice records import specifiers but does not resolve dependency graphs. It does not yet generate context bundles, perform token-budget pruning, recommend models, route requests, render a dashboard, or expose MCP tools. Future work should extend these modules and preserve the same provenance and read-only analysis contract.
