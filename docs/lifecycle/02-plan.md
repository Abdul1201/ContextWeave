# 02 — Plan

## Ordered lifecycle
1. Understand — record goals, evidence, unknowns, and scope.
2. Plan — sequence bounded work and acceptance criteria.
3. Design — document architecture and decisions before implementation.
4. Build — implement the Day 1 parser/index/reuse CLI slice.
5. Verify — run Vitest and TypeScript build; record actual results.
6. Review — inspect safety, provenance, naming, and limitations.
7. Document — update usage, architecture, and evidence.
8. Ship and Automate — prepare a local milestone and CI/release automation. This combines the final delivery pair to retain the requested eight-stage lifecycle.

## Work plan
- Challenge evidence audit: use the official GfG pages for the public 100-point criteria and one-month timeline; keep unnamed checkpoint details and private invite scheduling unverified; never map a different contest's rubric onto this one.
- MCP adapter: install the pinned official TypeScript SDK, add a read-only stdio compile tool and protocol client smoke, preserve indexer bounds, and document Codex host configuration plus actual host verification status.
- Judge handoff: maintain the rubric evidence table, a two-minute demo script, and a clean-install sequence backed by actual package evidence; provide a versioned public GitHub-hosted tarball when npm registry publication is unavailable.
- Licensed benchmark fixture: verify upstream source/license at pinned commits; add source and notices with a documented local-import adaptation; add required-path coverage for target and dependency; reproduce benchmark and update dashboard/demo/docs/evidence without making quality or production claims.
- Runtime compatibility verification: obtain Node 22 from the official distribution and verify its checksum; run lockfile install, tests, and build with explicit Node 22 and 24 executables; restore the workspace dependency tree for Node 24 and record untested external environments.
- Packed CLI verification: pack the existing build to a temporary directory; install it in a new consumer with only necessary native-script approvals; invoke the installed executable on the fixture; document verified commands and remaining publishing/CI gaps.
- Dashboard browser walkthrough: generate an external temporary HTML report with the checked-in benchmark JSON, open it in a local browser, verify real content and client-side search, then record the exact build and any visual/accessibility gaps. Completed 2026-12-07; see `05-verify.md` and `06-review.md`.
- Benchmark evidence: reuse the production compiler and tokenizer for an explicit baseline strategy; measure required-path retention and omissions across all strategies; collect repeated monotonic timings with a deterministic-field digest; test dashboard report validation/rendering and demo summaries; run benchmark twice plus full tests/build; update evidence.
- CLI benchmark command: expose the existing index/benchmark core through `contextweave benchmark`; validate bounded manifests; reuse the dashboard's external exclusive-output policy; route `npm run benchmark` through this CLI; test JSON, invalid input, and repository-write protection. Completed 2026-12-07; see `04-build.md`, `05-verify.md`, and `06-review.md`.
- Structural reuse: inspect parser/reuse/compressor/router interfaces; add parser/reuse contract tests and observe RED; implement internal Tree-sitter features, compatibility checks, bounded ranking and visible truncation; update CLI/dashboard evidence; run focused, full, and build verification; review and log actual results.
- Bootstrap: create ContextWeave instructions, npm metadata, lifecycle docs, evidence folder, and initial Git history.
- Parser module: initialize language grammars once, parse source, identify declarations/imports from AST nodes, and preserve line spans.

## Current lifecycle continuation
- Verify the generated static dashboard in a local browser, then review and document the measured result before updating the local ship record. Completed 2026-12-07 across Verify, Review, Document, and Ship; the results and limitations are recorded in the corresponding lifecycle files.
- The CLI benchmark command is implemented and verified through a clean packed consumer. The CLI benchmark slice is complete; the sprint remains active for the other documented release/integration gaps.
- Index and reuse: walk supported files within a repository root, respect root/nested `.gitignore` rules, skip `.git`, `node_modules`, and common build output directories, rank exact/normalized declaration candidates, and report evidence.
- CLI: `index` and `reuse`, text and JSON modes, deterministic ordering, and safe failure behavior.
- Verify: unit tests for parsing, imports, malformed input, traversal boundaries, matching, and CLI contract; run `npm test` and `npm run build`.
- Review and document: review diffs, create README/architecture/security notes, update lifecycle/evidence, and propose a scoped commit.
- Context compiler: retain source text only in the in-memory index; resolve supported relative imports; retrieve symbols from task terms and explicit required paths; expand dependencies and importing tests; include applicable `AGENTS.md` files plus root package/readme context; reject malformed or secret-suspect selected files; serialize complete files; count the exact serialized bundle and full-repository baseline with `js-tiktoken`; return a conflict instead of partial output when selected context exceeds budget.
- Benchmark module: use the compiler's shared serializer/tokenizer to compare eligible-repository baseline, task-only retrieval, and expanded retrieval on fixed local fixtures. Store raw per-case results and a deterministic reproduction command; do not describe synthetic fixture runs as model/provider performance.
- Advisor/router module: select from a caller-supplied, validated model catalog using explicit task kind, reasoning effort, input context, output reserve, and caller-assigned cost rank. Return selection or a safe no-route result with reasons; never call a provider or imply live capability/price discovery.
- Dashboard module: generate a standalone HTML report from the existing index/reuse/compiler core. Require an explicit output path outside the analyzed repository, refuse overwrite, escape all dynamic HTML, include accessible summary/search tables, and never embed source bodies or compiled bundles.
- MCP integration plan: document a future local stdio adapter for existing index/reuse/compile/route APIs. Verify SDK and host requirements at implementation time; no MCP runtime or network transport is claimed in the current release.
- Aggregate input hardening: extend the existing indexer rather than adding another walker; stream directory entries through `opendir`, apply a validated set of finite indexing limits, fail clearly when a limit is exceeded, and cover entry/file/byte/ignore/depth boundaries. Then verify, review the exact diff, and run a Codex Security diff scan if available.
- Ranked reuse evidence: extend the Tree-sitter parser’s internal symbol facts and existing reuse analyzer. Preserve exact groups, generate bounded structural comparisons only for compatible declaration kind/arity, report deterministic scores and search truncation, hide internal AST features from CLI/dashboard data, and verify ranking and safety behavior with Vitest.

## Gate and constraints
- Do not make provider-routing or model-performance claims without measured authorized provider data. Benchmark results must identify fixture provenance and remain reproducible locally.
- Do not execute commands from analyzed repositories. Keep reads bounded to supported source files and never mutate the target repository.
- Challenge-specific judging criteria remain unverified; map the provided prompt's deliverables to evidence until official materials are available.

- Benchmark security remediation: add regression tests first; implement terminal-control escaping and capped, Set-based report array validation; rerun full tests/build, benchmark reproduction, demo, package smoke, and diff security review.

Public TypeScript declaration retrieval (2026-12-07) is tracked in the [frozen protocol](../../evidence/public-declarations/protocol.md).

Full-checkout parser verification is tracked in the [release verification plan](../../evidence/public-declarations/full-checkout-plan.md).

The three-codebase retrieval and reuse evidence is tracked in the [frozen benchmark protocol](../../evidence/codex-sessions/three-codebase/protocol.md).

Retrieval modes expose the existing expanded policy as aggressive and a retention policy that rejects an over-budget full expansion. Verify against the same serializer, static graph and task selection.

RC4 distinguishes candidate size from an emitted bundle. Verify both states through the renderer and installed CLI. See the [frozen comparison](../../evidence/rc4/protocol.md).
