# 04 — Build

## Current task
Expose the existing reproducible retrieval benchmark through the installed `contextweave` CLI, validate its bounded task manifest, and preserve read-only repository/output-boundary guarantees.

## Current status
Parser/index/reuse, dependency-aware compilation, local routing advice, dashboard, benchmark engine, licensed fixture, package verification, and MCP plan are complete. Current task: add the missing CLI benchmark surface without implementing duplicate benchmark logic or claiming MCP runtime support.

## Before implementation
- [x] Workspace inspected; empty bootstrap workspace confirmed.
- [x] Product, package, and binary identity recorded as ContextWeave / `contextweave`.
- [x] Relevant parser/reuse/compressor/router source folders inspected; they do not exist yet in this fresh repository.
- [x] Design and acceptance criteria recorded in `03-design.md`.
- [x] Parser and index implementation.
- [x] Reuse candidate and CLI implementation.
- [x] Vitest coverage, including malformed input, nested/root `.gitignore`, symlink boundary, ignored directories, budgeted file size, and misleading matches.
- [x] README, security/architecture docs, and an original synthetic fixture.
- [x] Record first CLI verification in `05-verify.md` and `evidence/model-discipline-log.md`.
- [x] Implement safe local static import resolution and whole-file compiler serialization.
- [x] Include dependency closure, related tests, applicable instructions/manifests, and required paths.
- [x] Add token/budget accounting and best-effort secret-suspect omission with focused tests.
- [x] Add a repeatable CLI demo for success and budget-conflict paths.
- [x] Update architecture, security, README, lifecycle evidence, and model-discipline log.
- [x] Compare repository baseline, task-only retrieval, and expanded retrieval using shared compiler accounting.
- [x] Add a fixed task manifest, deterministic benchmark runner, raw report, and reproduction documentation.
- [x] Verify expected fixture paths and byte-identical report generation across repeated runs.
- [x] Add pure model recommendation policy with capability, effort, context, and caller-ranked cost constraints.
- [x] Add local JSON/text `route` CLI, example model catalog, no-route errors, and policy tests.

## Benchmark evidence slice
- [x] Implement first-class baseline mode and stable per-strategy required-context/omission/latency results.
- [x] Add validated optional dashboard benchmark input and demo output for all three strategies.
- [x] Run RED/GREEN tests, full suite/build, repeat benchmark digest check, demo, and package dry-run; record evidence.

## Licensed fixture slice
- [x] Add pinned MIT source and attribution after inspecting the upstream license and source.
- [x] Add dependency-retention benchmark coverage, regenerate report, update docs/demo/dashboard evidence.
- [x] Run full tests/build, repeat benchmark, demo, package dry-run, and diff review; record evidence.

## Runtime and package verification slice
- [x] Verify clean install, full tests, and build with Node 22 and Node 24.
- [x] Pack and install the actual tarball in a temporary consumer; smoke-test the generated `contextweave` executable.
- [x] Add a dedicated installation guide describing tested commands and unverified release surfaces.

## CLI benchmark command slice
- [x] Add `contextweave benchmark` over the shared indexer and benchmark engine.
- [x] Bound and validate manifest input; preserve missing-path results; reuse safe external exclusive report creation.
- [x] Route `npm run benchmark` through the CLI while retaining its expanded-retention regression check.
- [x] Verify JSON output, malformed fields, CLI argument errors, repository-write refusal, and overwrite refusal.
- [x] Verify packaged CLI execution, clean Node 22/24 lockfile installs, full tests/builds, and repeated stable digest.

## Structural reuse slice
- [x] Inspect and reuse existing Tree-sitter parser, symbol/index, reuse, CLI, and dashboard interfaces.
- [x] Add failing tests, observe expected RED failures, and implement internal normalized AST features and callable arity.
- [x] Preserve exact groups; add deterministic compatible structural pairs, a comparison cap, candidate cap, and truncation metadata.
- [x] Surface score, match type, compatibility, comparison count, and search completeness in CLI/dashboard without exposing internal parser metadata.
- [x] Run full suite/build, demo, package dry-run, and final product/docs/diff review; record actual verification and reasoning evidence.
- [x] Verify recommendation output and document that no provider is invoked.
- [x] Generate a standalone dashboard with accessible evidence tables and local filtering.
- [x] Keep source bodies/bundles out of the report and enforce an external, non-overwrite output path.
- [x] Test HTML escaping, CLI output boundaries, no-overwrite behavior, and catalog-based routing.

## Benchmark security remediation — implemented
- [x] Neutralize terminal control characters in human-readable manifest-derived output.
- [x] Bound report arrays and replace nested membership checks with linear Set-based validation.
- [x] Add regression tests; focused tests and the full 63-test suite pass; build and diff check pass.

## MCP integration — implemented
- [x] Implement the read-only stdio compile tool with the pinned official MCP TypeScript SDK.
- [x] Verify initialize/list/call/close with the SDK client; successful initialization/call confirms stdout remained valid protocol traffic.
- [x] Register the server in Codex CLI; record the initial approval-gated failure and successful read-only per-tool approval override separately.
- [x] Update installation, public rubric evidence, and release pack verification; protocol behavior remains available independently of Codex host approval policy.
