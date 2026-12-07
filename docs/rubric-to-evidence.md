# ContextWeave rubric-to-evidence checklist

## Challenge materials status

As checked on 2026-12-07, the official [Build with Codex page](https://www.geeksforgeeks.org/build-with-codex/) describes an invite-only program for working tech professionals, a 90-minute live build across five checkpoints, and a one-month contest. Its [access and challenge page](https://www.geeksforgeeks.org/build-with-codex-access-code) publishes a 100-point rubric, required submission artifacts, and a one-month-from-workshop deadline. The linked [submission form](https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform) publicly lists required email, name, Codex account email, workshop attendance date, project title, repository, evidence pack, and live/runnable release fields. The invite-specific session date, slot, joining link, and exact five checkpoint names remain unavailable. The separate [OpenAI Build Week rules](https://openai.devpost.com/rules) describe a different event and are not treated as this contest's rubric.

## Evidence from the supplied ContextWeave master prompt

| Prompt criterion | Observable artifact | Current status |
|---|---|---|
| Local JavaScript/TypeScript AST indexing | `src/parser/ast.ts`, `src/indexer/index.ts`, parser/indexer tests | Implemented; tests pass |
| Explainable reuse candidate with provenance and structural ranking | `src/reuse/match.ts`, CLI `reuse` output, demo fixture | Implemented: exact groups plus bounded Tree-sitter structural scores, kind/arity compatibility, deterministic ranking, and explicit truncation; no behavior-equivalence claim |
| Context compilation and token accounting | `src/compressor/compiler.ts`, `contextweave compile`, compiler tests | Implemented for whole-file retrieval; see the same-task, same-budget comparative measurements in `docs/benchmarks.md`; not a provider measurement |
| Model/reasoning advisor or authorized routing | `src/router/advisor.ts`, `contextweave route`, `examples/models.json`, router tests | Local explainable recommendation implemented; no provider calls; catalog facts are caller-maintained |
| Dashboard with repository, reuse, context, token, and benchmark evidence | `contextweave dashboard`, `src/dashboard/render.ts`, `docs/dashboard.md`, dashboard tests | Implemented for an explicitly supplied validated schema-v2 report: strategy, token, latency, retention, omissions, and digest are rendered; reports are size-bounded and escaped; localhost browser walkthrough verified the main view, all nine benchmark rows, and the `pLimit` symbol filter on 2026-12-07 |
| Read-only MCP adapter | `src/mcp/index.ts`, `npm run mcp`, `tests/mcp.test.ts`, `docs/mcp-integration-plan.md` | `compile_context` implemented; protocol smoke passes; Codex CLI tool invocation also succeeded under a per-tool approval override and read-only sandbox |
| Reproducible comparison of three retrieval strategies | `contextweave benchmark`, `npm run benchmark`, `docs/benchmarks.md`, raw report | Three tasks cover two synthetic examples and a pinned, MIT-licensed p-limit/yocto-queue sample; all strategies report retention, omissions, median latency, and stable digest; CLI reports required-path misses |
| Tests and build | Vitest suite and TypeScript build | Current tree: 64 tests and build pass on Node 24.22.3; clean-install/test/build evidence across Node 22 and 24 is recorded in `05-verify.md` |
| Clean install and release package | lockfile, `docs/installation.md`, package metadata | Clean installs pass on Node 22/24; local tarball installs and its CLI work on Windows x64; registry publication and other platforms unverified |
| Demo flow | `examples/fixture/` and CLI commands | Index, exact/structural reuse, all three benchmark strategy results, successful compile, and budget-conflict paths are shown |

## Official judging rubric

| Public criterion | Points | ContextWeave evidence |
|---|---:|---|
| Lifecycle Coverage and Depth | 30 | `docs/lifecycle/01-understand.md` through `08-ship-automate.md`, plus `evidence/model-discipline-log.md` |
| Codex Capability Use and Fit | 25 | AST compiler/reuse, benchmark tooling, CLI, and lifecycle evidence; record observable model settings only |
| Model and Reasoning-Effort Discipline | 20 | Timestamped evidence log; observed model/effort is recorded only when available |
| Working Result and Engineering Craft | 15 | `npm test`, build, benchmark, demo, MCP protocol smoke, and local tarball install evidence |
| Problem Worth Solving and Originality | 10 | Local-first developer workflow, explainable AST reuse, dependency-aware token budgeting, and routing advice |

The public rubric totals 100 points. It is a judging framework, not a score prediction; no ContextWeave score is claimed.

The [Ky coding comparison](../evidence/ky-study/README.md) maps the documented developer workflow, controlled Codex sessions, measured retrieval, independent grading and external tool comparison to the five criteria.

## Official submission checklist

| Published requirement | Current evidence | Status |
|---|---|---|
| Public GitHub repository with commit history and `AGENTS.md` | [Public repository](https://github.com/Abdul1201/ContextWeave), commit history, and [`AGENTS.md`](../AGENTS.md) | Public repo and pushed history verified; challenge-form submission itself is unverified |
| Codex Evidence Pack of lifecycle stages and models used | Public [`evidence/README.md`](../evidence/README.md), lifecycle records, and [`model-discipline-log.md`](../evidence/model-discipline-log.md) | Included in the public repository; observed model/effort is recorded only when observable |
| Live URL or runnable release | [Public GitHub-hosted tarball](https://raw.githubusercontent.com/Abdul1201/ContextWeave/main/release/contextweave-0.1.0.tgz), install instructions in [`installation.md`](installation.md), and fresh-consumer CLI/MCP smoke | Versioned runnable tarball publicly downloadable; no hosted dashboard or npm registry publication |

## Remaining gaps

- The official form is visible but has not been submitted. It requires participant and workshop details that must come from the user; the public deadline is one month from the workshop date, while the invite-specific session date, slot, and link remain unavailable.
- Automated MCP protocol smoke and a real Codex CLI MCP call are recorded as separate results in `docs/lifecycle/05-verify.md`.
- GitHub Actions CI has passed on Node 22 and 24. npm registry publication and global installs remain unverified. Local clean installs and the GitHub-hosted tarball consumer were tested on Windows x64 only.
- The scorecard is public, but ContextWeave has not been evaluated by the judges. Do not claim 100/100.
