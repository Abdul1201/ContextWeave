# ContextWeave rubric-to-evidence checklist

## Challenge materials status

As of 2026-12-06, web searches did not locate authoritative terms for the referenced GeeksforGeeks × OpenAI “1-Month Build Challenge”, its alleged 100-point rubric, deadline, or exact submission requirements. Search results included a separate invite-only GeeksforGeeks “Build with Codex” promotion and unrelated OpenAI Build Week materials; neither is used as the target rubric. These competition details remain **unverified**. Supply official materials when available and update this checklist before submission.

## Evidence from the supplied ContextWeave master prompt

| Prompt criterion | Observable artifact | Current status |
|---|---|---|
| Local JavaScript/TypeScript AST indexing | `src/parser/ast.ts`, `src/indexer/index.ts`, parser/indexer tests | Implemented; tests pass |
| Explainable reuse candidate with provenance | `src/reuse/match.ts`, CLI `reuse` output, demo fixture | Implemented; candidates do not claim behavioral equivalence |
| Context compilation and token accounting | Planned modules | Not implemented |
| Model/reasoning advisor or authorized routing | Planned module | Not implemented |
| Dashboard | Planned product surface | Not implemented |
| Read-only MCP adapter | Planned product surface | Not implemented |
| Reproducible comparison of three retrieval strategies | Benchmark plan and raw results | Not implemented; no measurements claimed |
| Tests and build | Vitest suite and TypeScript build | 13 tests pass; build passes on Node 24.22.3 |
| Clean install and release package | lockfile, install docs, package metadata | Clean-install check pending; not published |
| Demo flow | `examples/fixture/` and CLI commands | Built CLI verified; index and reuse JSON commands exit 0 |
