# 01 — Understand

## Structural reuse milestone — 2026-12-07
- Initial gap: reuse reported only exact normalized AST groups, so near-duplicate declarations with renamed locals or changed literals were omitted.
- Goal: preserve exact matches and add cautious, ranked structural suggestions with explicit syntax evidence and bounded comparison accounting.
- Acceptance: Tree-sitter-derived features normalize identifiers/literals while retaining syntax node kinds/operators; candidates require compatible kind and callable arity; ordering is deterministic; comparison and result caps report truncation; internal fingerprints/features never leak through public JSON/dashboard surfaces.
- Constraints: no regex parsing, no behavior-equivalence claims, and no helper duplication across parser/reuse/compressor/router.

## Benchmark evidence milestone — 2026-12-07
- Initial gap: benchmark output has token totals and selected paths, but only expanded retrieval is checked against expected paths; it omits per-strategy required-context retention, omission reasons, and latency.
- Goal: make all three retrieval strategies comparable on required context, omissions, token volume, and measured runtime; show those results when explicitly attached to a dashboard and in the demo.
- Acceptance: a required-path manifest is evaluated for baseline, task-only, and expanded retrieval; compiler omission reasons are retained; latency uses a fixed repeat count and monotonic clock; stable report digest excludes variable timings; dashboard validates an optional report before rendering benchmark evidence; the demo prints all three strategy results and preserves its budget-conflict example.
- Constraints: keep the fixture synthetic until an actual source license and attribution are verified; do not imply model quality, answer correctness, production latency, or current provider cost from this benchmark.

## CLI benchmark command gap — 2026-12-07
- Gap: the reproducible benchmark is available through `npm run benchmark`, but `contextweave --help` and the installed CLI do not expose the master prompt's `benchmark` command.
- Goal: make the existing benchmark engine usable from the same CLI as index, reuse, and compile, without duplicating index, tokenizer, serializer, or retrieval logic.
- Acceptance: `contextweave benchmark <repository> --tasks <manifest.json> [--out <report.json>] [--json]` validates a bounded task manifest, uses the production index and benchmark engine, reports measured outcomes including required-path misses, and supports machine-readable output. Optional artifact output must be exclusive-create and outside the analyzed root; input repositories remain read-only.
- Constraints: preserve the existing `npm run benchmark` workflow and stable report schema/digest; do not imply benchmark results establish answer quality or production performance.
- Status: completed 2026-12-07; CLI, npm script delegation, manifest bounds, report output behavior, and package command were verified and documented.

## Licensed fixture milestone — 2026-12-07
- Gap: the only reproducible retrieval fixture is synthetic, so it does not show how dependency expansion behaves against independently authored code.
- Goal: add a compact, offline, dependency-linked source fixture from permissively licensed upstream projects and preserve provenance in the repository.
- Acceptance: source commits and MIT licenses are recorded; copied source retains required notices; the p-limit import is adapted to a relative local path for offline resolution and that edit is documented; a benchmark case reports required paths for the target and its dependency across all three retrieval strategies.
- Constraints: no upstream source is executed; do not infer production latency or semantic quality from a small fixture.

## Node 22 compatibility verification — 2026-12-07
- Gap: the local environment initially had Node 24 only, although CI and project guidance declare Node 22 and 24 support.
- Goal: run a clean lockfile install, full tests, and build under both declared runtimes using an official, checksum-verified Node 22 distribution.
- Acceptance: `npm ci`, `npm test`, and `npm run build` succeed under Node 22 and Node 24 without changing project manifests or lockfiles.

## Packed CLI installation verification — 2026-12-07
- Gap: `npm pack --dry-run` validates package contents but does not install the archive or exercise its published executable shim.
- Goal: install a real ContextWeave tarball in an isolated consumer and run the installed CLI against the checked-in fixture.
- Acceptance: package into a temporary directory, install from that tarball in a fresh consumer, and run `contextweave index` successfully with JSON output; keep all consumer files outside the repository and do not publish.
- Documentation: provide a dedicated install guide that separates checkout setup from local tarball validation and clearly states publication status.

## Challenge materials audit — 2026-12-07
- The official GfG × OpenAI page describes a 90-minute live build with five unnamed checkpoints and a month-long contest. The invite supplies session date/slot/link, and the public page says submissions remain open for a short but unspecified period after the session.
- The official access/challenge page now publishes the 100-point judging rubric, the public submission artifacts, and the deadline as one month from the workshop. The exact five checkpoint names, submission form fields, and invite-specific schedule remain unpublished/private.
- The dashboard walkthrough is recorded in `05-verify.md`; a later localhost-served report was successfully opened and its benchmark rows and symbol filter were verified in-browser. The MCP protocol smoke and real Codex CLI call have both been verified and are separately recorded.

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

## Next feature: ranked structural reuse evidence
The audit found that the reuse module only groups exact AST fingerprints and assigns every group score 1. The supplied build prompt requires ranking candidates using structural similarity and signature compatibility. The official GfG page confirms a month-long contest exists but does not publish the alleged 100-point rubric or exact judging criteria.

### Acceptance criteria
- Preserve exact-AST matches and rank additional candidates from Tree-sitter-derived structural features.
- Require compatible declaration kinds and AST-derived callable arity before comparing candidates; explain the compatibility rule and score meaning.
- Keep all internal AST features out of public CLI output and logs.
- Sort scores and source provenance deterministically, and never claim behavioral equivalence.
- Add tests for ranking, incompatible signatures, operator differences, bounded comparisons, CLI output, and dashboard rendering where applicable.
- Update the evidence checklist with measured implementation and verification results.

## Benchmark security remediation — 2026-12-07
- Security review found that manifest-controlled fields can carry terminal control characters into text output, and dashboard validation repeats linear membership scans over untrusted report arrays.
- Goal: neutralize control characters in human-readable output and make untrusted report membership validation bounded and linear-time.
- Acceptance: CLI tests prove control characters are visibly escaped; report tests reject over-limit arrays and inconsistent duplicate path sets; valid generated benchmark reports still pass; tests, build, benchmark, demo, package smoke, and diff check pass.
- Reasoning tier: High, because the change affects trust boundaries and validation complexity.

## MCP integration and judge handoff — 2026-12-07
- Goal: provide a local, read-only MCP tool for ContextWeave context compilation and deliver a reproducible challenge handoff.
- Acceptance: the stdio server uses the official current TypeScript SDK, delegates to the existing index/compiler and its repository bounds, keeps stdout protocol-only, validates input, and passes a real client initialize/list/call/close smoke test.
- Also deliver a two-minute demo, clean-install commands, and evidence mapped to the public 100-point rubric. Report protocol smoke separately from real Codex host use.
- Unknowns: host configuration may require a Codex restart or project trust; the public page does not name its five checkpoints or submission form fields. Never claim a judge score.
- Reasoning tier: High for the protocol boundary; Low/Fast for the presentation script and rubric documentation.

Public TypeScript declaration retrieval (2026-12-07) is tracked in the [frozen protocol](../../evidence/public-declarations/protocol.md).

Full-checkout parser verification is tracked in the [release verification plan](../../evidence/public-declarations/full-checkout-plan.md).

The three-codebase retrieval and reuse evidence is tracked in the [frozen benchmark protocol](../../evidence/codex-sessions/three-codebase/protocol.md).

Retrieval modes expose the existing expanded policy as aggressive and a retention policy that rejects an over-budget full expansion. Verify against the same serializer, static graph and task selection.

RC4 distinguishes candidate size from an emitted bundle. Verify both states through the renderer and installed CLI. See the [frozen comparison](../../evidence/rc4/protocol.md).
