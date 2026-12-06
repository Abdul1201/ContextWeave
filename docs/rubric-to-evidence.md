# ContextWeave rubric-to-evidence checklist

## Challenge materials status

As of 2026-12-06, web searches did not locate authoritative terms for the referenced GeeksforGeeks × OpenAI “1-Month Build Challenge”, its alleged 100-point rubric, deadline, or exact submission requirements. Search results included a separate invite-only GeeksforGeeks “Build with Codex” promotion and unrelated OpenAI Build Week materials; neither is used as the target rubric. These competition details remain **unverified**. Supply official materials when available and update this checklist before submission.

## Evidence from the supplied ContextWeave master prompt

| Prompt criterion | Observable artifact | Current status |
|---|---|---|
| Local JavaScript/TypeScript AST indexing | `src/parser/ast.ts`, `src/indexer/index.ts`, parser/indexer tests | Implemented; tests pass |
| Explainable reuse candidate with provenance | `src/reuse/match.ts`, CLI `reuse` output, demo fixture | Implemented; candidates do not claim behavioral equivalence |
| Context compilation and token accounting | `src/compressor/compiler.ts`, `contextweave compile`, compiler tests | Implemented for whole-file retrieval; demo measured 389 input / 214 output tokens (44.99% reduction) on one task; not a benchmark result |
| Model/reasoning advisor or authorized routing | `src/router/advisor.ts`, `contextweave route`, `examples/models.json`, router tests | Local explainable recommendation implemented; no provider calls; catalog facts are caller-maintained |
| Dashboard | `contextweave dashboard`, `src/dashboard/render.ts`, `docs/dashboard.md`, dashboard tests | Implemented as standalone metadata-only HTML; no server or source bodies |
| Read-only MCP adapter | `docs/mcp-integration-plan.md` | Plan documented; runtime not implemented |
| Reproducible comparison of three retrieval strategies | `npm run benchmark`, `docs/benchmarks.md`, raw report | Implemented; two synthetic tasks, deterministic output; token volume only |
| Tests and build | Vitest suite and TypeScript build | 40 tests pass; build passes on Node 24.22.3 |
| Clean install and release package | lockfile, install docs, package metadata | Clean install and package dry run pass; not published |
| Demo flow | `examples/fixture/` and CLI commands | Built CLI verified; index/reuse/compile commands work; the 1-token compile rerun returns a budget conflict with no bundle |
