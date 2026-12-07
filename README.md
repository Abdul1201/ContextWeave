# ContextWeave

**Find reusable code. Build focused context.**

ContextWeave is a local-first context compiler for JavaScript and TypeScript repositories. It parses source with Tree-sitter, indexes declarations and imports with line provenance, ranks exact and structurally similar AST reuse candidates, and compiles dependency-aware task bundles with `js-tiktoken` token accounting.

## Requirements

- Node.js 22.12 or newer (clean installs, tests, and builds verified with Node 22.23.5 and 24.23.0 on Windows x64).
- npm. On the supplied Windows workspace, invoke it as `C:\Program Files\nodejs\npm.cmd` because npm is not on `PATH`.

See the [installation guide](docs/installation.md) for checkout setup and the [public runnable tarball](https://raw.githubusercontent.com/Abdul1201/ContextWeave/main/release/contextweave-0.1.0.tgz). ContextWeave has not been published to the npm registry.

Install the versioned tarball directly from the public repository:

```powershell
& 'C:\Program Files\nodejs\npm.cmd' install https://raw.githubusercontent.com/Abdul1201/ContextWeave/main/release/contextweave-0.1.0.tgz
node_modules\.bin\contextweave.cmd index C:\path\to\repository --json
```

## Install and run from a checkout

```powershell
& 'C:\Program Files\nodejs\npm.cmd' ci
& 'C:\Program Files\nodejs\npm.cmd' test
& 'C:\Program Files\nodejs\npm.cmd' run build
& 'C:\Program Files\nodejs\npm.cmd' run benchmark
node dist/cli/index.js benchmark examples/fixture --tasks benchmarks/tasks.json --json
node dist/cli/index.js index examples/fixture
node dist/cli/index.js reuse examples/fixture --json
node dist/cli/index.js compile examples/fixture --task "formatTitle normalizeTitle" --budget 10000 --json
node dist/cli/index.js route --models examples/models.json --task-kind design --reasoning-effort high --context-tokens 20000 --output-tokens 3000 --json
node dist/cli/index.js dashboard examples/fixture --task "formatTitle normalizeTitle" --budget 10000 --models examples/models.json --task-kind edit --reasoning-effort medium --output-tokens 1000 --benchmark benchmarks/results/contextweave-fixture.json --out ..\ContextWeave-report.html
```

For development without a production build:

```powershell
& 'C:\Program Files\nodejs\npm.cmd' run dev -- index examples/fixture --json
```

The package and installed executable are named `contextweave`. The current commands are:

- `contextweave index <repository> [--json]` — list supported source files, declaration signatures, import specifiers, syntax issues, and source locations.
- `contextweave reuse <repository> [--json]` — rank exact and structurally similar Tree-sitter declarations with score, signature compatibility, source provenance, comparison count, and truncation status. Structural evidence normalizes identifier/literal contents but preserves node kinds and syntax tokens; suggestions use a 55% minimum multiset-Jaccard score and are not claims of behavioral equivalence.
- `contextweave compile <repository> --task <text> --budget <tokens> [--required <path>] [--json]` — retrieve whole source files using AST symbol matches, include local dependencies, related tests, applicable instructions, and project manifests, then count the complete bundle with `js-tiktoken` (`cl100k_base`). Repeat `--required` to make files mandatory.
- `contextweave benchmark <repository> --tasks <manifest.json> [--out <report.json>] [--json]` — compare repository-baseline, task-only, and expanded retrieval from a bounded manifest using the production index/compiler. Required-path misses remain visible in the report. Optional output is created outside the analyzed repository and never overwrites an existing file.
- `contextweave route --models <catalog.json> --task-kind <kind> --reasoning-effort <effort> --context-tokens <n> --output-tokens <n> [--json]` — recommend the lowest caller-ranked capable profile that fits the context and output reserve. This local dry run reads a caller-supplied catalog and never calls a provider.
- `contextweave dashboard <repository> --task <text> --budget <tokens> --models <catalog.json> --task-kind <kind> --reasoning-effort <effort> --output-tokens <n> --out <report.html>` — write a standalone local report for index, reuse, compilation, and route evidence. The output path must be outside the analyzed repository and must not already exist. The report contains metadata and paths, never source bodies or compiled bundles.
- `npm run mcp` — start the local stdio MCP server after build. It exposes the read-only `compile_context` tool; register it with Codex CLI using the command in `docs/installation.md`.

See the [two-minute judge demo](docs/demo.md) for the exact benchmark, dependency-closure, budget-conflict, and reproduction flow.

On the current checkout, expanded compilation can omit optional dependency files, related tests, and metadata to meet the budget. Check `omittedFiles` before using the bundle. Explicit `--required` source paths and their local dependency closure stay together. If mandatory context exceeds the cap, compilation reports a conflict. See the [Ky retrieval follow-up](evidence/ky-study/follow-up.md) for the comparison with the v0.1.0 tarball.

The demo in `examples/fixture/` includes a reusable utility, an importing dependency, a test, and ignored/irrelevant files. Reuse matches are review candidates, not claims of equivalent behavior. On package `contextweave@0.1.0`, the exact command below (also listed above) reports a full-eligible-repository baseline of **1,821** and selected bundle of **214** estimated tokens (**88.25% reduction**) using `cl100k_base`:

```sh
node dist/cli/index.js compile examples/fixture --task "formatTitle normalizeTitle" --budget 10000 --json
```

It selects `src/format.js` and `src/legacy.js` as task matches, `src/shared.js` as a dependency/task match, and `tests/shared.test.js` as a related test. These are local token estimates and file-retention evidence, not provider usage or repair correctness. With the same task at budget `400`, the serialized budget header changes the estimates to **1,820 → 213**; it is the same fixture and release. A 1-token budget reports a conflict and emits no partial bundle. Unsupported, ignored, oversized, or secret-suspect files are listed as omissions; only supported source/context files enter the full-repository baseline.

## Reproducible retrieval benchmark

Run `contextweave benchmark examples/fixture --tasks benchmarks/tasks.json --json` to print a report, or use `npm run benchmark` to refresh the checked-in raw report. The npm script invokes the same CLI command and retains the expanded required-path regression check. Methodology, measured results, and limitations are in [`docs/benchmarks.md`](docs/benchmarks.md). These results measure token volume and selected paths only, not answer quality or production performance.

## Local routing recommendation

`examples/models.json` shows the catalog schema. The `costRank`, context window, task kinds, and reasoning efforts are sample inputs, not current provider specifications or prices. Update profiles from sources you trust. A recommendation requires a profile that supports both requested task kind and reasoning effort and can fit `contextTokens + outputTokens`; otherwise the command returns a reasoned no-route status.

## Standalone dashboard

The dashboard command writes one self-contained HTML report and starts no server. It has no remote assets or network calls. It refuses output inside the analyzed repository and will not replace an existing report. See [`docs/dashboard.md`](docs/dashboard.md) for the report contents and safety boundaries.

## How Codex contributed

Codex initialized this project from an empty workspace, recorded the lifecycle and design decisions before implementation, checked npm package compatibility, built the parser/index/reuse CLI, and added Vitest tests. The official [Build with Codex challenge page](https://www.geeksforgeeks.org/build-with-codex-access-code) publishes an eight-stage lifecycle expectation, a one-month-from-workshop deadline, three submission artifacts, and a 100-point rubric. The [overview](https://www.geeksforgeeks.org/build-with-codex/) describes a 90-minute live build across five checkpoints, but does not name them. The rubric and submission evidence are mapped in [the rubric-to-evidence checklist](docs/rubric-to-evidence.md); no judge score is claimed. This session did not observe or independently verify a model/effort setting.

## Project docs

- [Architecture](docs/architecture.md)
- [Security notes](docs/security.md)
- [Lifecycle](docs/lifecycle/01-understand.md)
- [Evidence log](evidence/model-discipline-log.md)

## Dogfooding retrieval modes

Run `node dist/cli/index.js compile src --task compileContext --budget 8000 --mode aggressive --json` after building. On the submission sprint source, the bundle used 7,453 estimated tokens against 26,370 eligible baseline tokens, saving 18,917 (71.74%). At a flat input-token rate that is a 71.74% estimated input cost reduction. Retention reported a budget conflict because its full expansion needed 10,462 tokens. At 16,000, both modes emitted that 10,462-token bundle.

Run `node dist/cli/index.js reuse src --json` for structural reuse evidence. The bounded result returned 249 structural candidates and one exact group, with 12,880 comparisons and truncation reported. Review the suggested pairs before reuse.
