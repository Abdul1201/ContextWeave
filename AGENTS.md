# ContextWeave Engineering Guide

## Identity
- Product name: ContextWeave
- npm package and executable: `contextweave`
- Tagline: Find reusable code. Build focused context.

## Workflow
- Follow `docs/lifecycle/` in order: Understand, Plan, Build, Verify, Review, Document, Ship, Automate. The design document is a required gate between Plan and Build; Verify includes tests.
- Before implementing a module, record the problem, acceptance criteria, design choice, and verification plan in its lifecycle documents.
- Assign a reasoning tier before each substantial task and append a timestamped record to `evidence/model-discipline-log.md` when it completes. Record actual observed model/effort only; use `unobserved` otherwise.
- Search `src/parser/`, `src/reuse/`, `src/compressor/`, and `src/router/` before adding helpers in those areas. Extend existing symbols and types where possible.
- Use Tree-sitter for JavaScript/TypeScript syntax, spans, symbols, and comment handling. Use `js-tiktoken` for token counts and pruning decisions.
- New behavior requires Vitest coverage. Run `npm test` and `npm run build` after each completed atomic implementation change and before milestone commits.
- Keep package metadata, CLI output, docs, and logs consistent with ContextWeave identity.
- Keep analyzed repositories read-only and constrain traversal to the authorized root.
- Use scoped Conventional Commit messages. Do not claim verification, measurements, or integrations that did not happen.

## MVP acceptance
- `contextweave index <path>` parses supported JS/TS files and emits symbol/import provenance.
- `contextweave reuse <path>` reports a reuse candidate and evidence without claiming behavioral equivalence.
- CLI output supports JSON and preserves the ContextWeave name.
- Tests and build run on supported Node 22+ and Node 24 environments.
