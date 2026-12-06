# 01 — Understand

## Goal
Bootstrap ContextWeave in the empty `D:\ContextWeave` workspace as a local-first context compiler for JavaScript and TypeScript repositories. The first milestone is the Day 1 CLI workflow: parse a fixture, index symbols and imports, and explain a reuse candidate.

## User and problem
Developers and coding agents need a small, auditable set of repository context instead of repeatedly passing whole repositories. The product must show what it selected, where it came from, and what it omitted.

## Inputs inspected
- Workspace was empty at task start; no Git repository, `AGENTS.md`, `package.json`, or source tree existed.
- Runtime: Node v24.22.3, Git 2.56.0, npm 11.21.3 at `C:\Program Files\nodejs\npm.cmd` (not on PATH).
- npm registry metadata: tree-sitter 0.25.1, tree-sitter-typescript 0.23.2, tree-sitter-javascript 0.25.0, js-tiktoken 1.0.21; Vitest 5.1.2 accepts Node ^22.12.0, ^24, or >=26.
- Challenge lookup did not locate authoritative GfG rules for the stated “1-Month Build Challenge”, an exact 100-point rubric, deadline, or submission requirements. Results surfaced a different GfG invite-only “Build with Codex” event and a separate OpenAI Build Week. Neither is treated as the user's competition rubric. These requirements remain unverified.
- Working lifecycle and deliverables therefore follow the supplied ContextWeave master prompt and the user's explicit 8-stage discipline.

## Scope for this milestone
- Establish package identity, instructions, lifecycle records, evidence log, and fresh Git history.
- Implement a tree-sitter-backed index and explainable reuse candidate workflow with Vitest coverage.
- Defer dependency-aware bundle compilation, token budgeting, router, dashboard, MCP, and benchmark experiments to later milestones.

## Acceptance criteria
- Package is `contextweave`; executable is `contextweave`; product-facing output and docs say ContextWeave.
- Index uses real Tree-sitter grammars and returns symbol names, signatures, imports, source paths, and line spans.
- Reuse workflow explains the candidate evidence and does not infer behavioral equivalence.
- CLI supports JSON output and clear errors for invalid roots/files.
- `npm test` and `npm run build` pass after implementation.

## Completed milestone: context compilation
The CLI compiles task-focused bundles from whole source files, expands local dependencies, includes related tests and applicable repository instructions, counts the complete serialized bundle with `js-tiktoken`, and reports omissions or budget conflicts without silently dropping selected material.

The full challenge scope also requires secret-safe exports and unresolved import reporting. Exact competition terms remain unverified; this task follows the supplied master prompt.

## Completed milestone: reproducible retrieval benchmarks
The offline harness compares eligible-repository baseline, task-term retrieval, and expanded retrieval for two checked-in synthetic tasks. It stores deterministic raw JSON and documents reproduction and measurement limits.

## Completed milestone: local dashboard
The dashboard CLI writes a standalone, read-only HTML report for index/reuse/compiler evidence and a caller-catalog route recommendation. It avoids external services and omits raw source and compiled bundles.

## Completed milestone: MCP integration plan
Documented a future local stdio adapter that exposes existing read-only core operations without duplicating parsing, tokenization, or routing policy. The adapter remains unimplemented pending protocol SDK and host review.

## Completed milestone: model advisor and dry-run routing
The local policy selects a caller-supplied profile by task capability, reasoning effort, context-window fit, and caller-assigned ordinal cost rank. The CLI returns explanations and no-route statuses without invoking providers.

## Completed milestone: local dashboard
Generated a standalone, read-only HTML report for index/reuse/compiler evidence and route recommendations. It keeps analyzed repositories read-only, avoids external services, and omits raw source and compiled bundles.

## Security finding: aggregate repository input limits
The completed offline source review found that per-file limits do not cap total traversal entries, eligible file count, aggregate source/context bytes, recursion depth, or `.gitignore` size/rule count. A local user who indexes an attacker-influenced repository could incur excessive memory or CPU use. This is a local availability issue requiring explicit user invocation; the scan reported one Low finding (CWE-400).

### Acceptance criteria
- Traverse directories incrementally and enforce finite entry and nesting limits.
- Enforce eligible file-count, aggregate source/context byte, and `.gitignore` byte/rule limits before retaining unbounded data.
- Keep the existing one-megabyte per-file behavior and provide clear limit errors.
- Cover limit boundaries with Vitest tests; preserve normal indexing and compile output behavior.
- Run `npm test`, `npm run build`, demo, and benchmark; record actual results.
