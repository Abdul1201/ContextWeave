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
- Bootstrap: create ContextWeave instructions, npm metadata, lifecycle docs, evidence folder, and initial Git history.
- Parser module: initialize language grammars once, parse source, identify declarations/imports from AST nodes, and preserve line spans.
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

## Gate and constraints
- Do not make provider-routing or model-performance claims without measured authorized provider data. Benchmark results must identify fixture provenance and remain reproducible locally.
- Do not execute commands from analyzed repositories. Keep reads bounded to supported source files and never mutate the target repository.
- Challenge-specific judging criteria remain unverified; map the provided prompt's deliverables to evidence until official materials are available.
