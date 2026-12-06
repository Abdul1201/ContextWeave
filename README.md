# ContextWeave

**Find reusable code. Build focused context.**

ContextWeave is a local-first context compiler for JavaScript and TypeScript repositories. It parses source with Tree-sitter, indexes declarations and imports with line provenance, finds exact normalized AST reuse candidates, and compiles dependency-aware task bundles with `js-tiktoken` token accounting.

## Requirements

- Node.js 22.12 or newer (the current build was verified with Node 24.22.3).
- npm. On the supplied Windows workspace, invoke it as `C:\Program Files\nodejs\npm.cmd` because npm is not on `PATH`.

## Install and run from a checkout

```powershell
& 'C:\Program Files\nodejs\npm.cmd' ci
& 'C:\Program Files\nodejs\npm.cmd' test
& 'C:\Program Files\nodejs\npm.cmd' run build
& 'C:\Program Files\nodejs\npm.cmd' run benchmark
node dist/cli/index.js index examples/fixture
node dist/cli/index.js reuse examples/fixture --json
node dist/cli/index.js compile examples/fixture --task "formatTitle normalizeTitle" --budget 10000 --json
node dist/cli/index.js route --models examples/models.json --task-kind design --reasoning-effort high --context-tokens 20000 --output-tokens 3000 --json
node dist/cli/index.js dashboard examples/fixture --task "formatTitle normalizeTitle" --budget 10000 --models examples/models.json --task-kind edit --reasoning-effort medium --output-tokens 1000 --out ..\ContextWeave-report.html
```

For development without a production build:

```powershell
& 'C:\Program Files\nodejs\npm.cmd' run dev -- index examples/fixture --json
```

The package and installed executable are named `contextweave`. The current commands are:

- `contextweave index <repository> [--json]` — list supported source files, declaration signatures, import specifiers, syntax issues, and source locations.
- `contextweave reuse <repository> [--json]` — show declarations with identical normalized Tree-sitter syntax and their provenance.
- `contextweave compile <repository> --task <text> --budget <tokens> [--required <path>] [--json]` — retrieve whole source files using AST symbol matches, include local dependencies, related tests, applicable instructions, and project manifests, then count the complete bundle with `js-tiktoken` (`cl100k_base`). Repeat `--required` to make files mandatory.
- `contextweave route --models <catalog.json> --task-kind <kind> --reasoning-effort <effort> --context-tokens <n> --output-tokens <n> [--json]` — recommend the lowest caller-ranked capable profile that fits the context and output reserve. This local dry run reads a caller-supplied catalog and never calls a provider.
- `contextweave dashboard <repository> --task <text> --budget <tokens> --models <catalog.json> --task-kind <kind> --reasoning-effort <effort> --output-tokens <n> --out <report.html>` — write a standalone local report for index, reuse, compilation, and route evidence. The output path must be outside the analyzed repository and must not already exist. The report contains metadata and paths, never source bodies or compiled bundles.

The demo in `examples/fixture/` includes a reusable utility, an importing dependency, a test, and ignored/irrelevant files. Reuse matches are review candidates, not claims of equivalent behavior. A measured demo compile for task `formatTitle normalizeTitle` counted 389 eligible-context tokens and 214 bundle tokens (44.99% reduction); these are local tokenizer estimates for that fixture, not benchmark results or provider usage. A 1-token budget run reports a conflict and emits no partial bundle. Unsupported, ignored, oversized, or secret-suspect files are listed as omissions; only supported source/context files enter the full-repository baseline.

## Reproducible retrieval benchmark

Run `npm run benchmark` to compare the full eligible fixture, task-term seed retrieval, and expanded retrieval. The deterministic raw report is written to `benchmarks/results/contextweave-fixture.json`; methodology, measured results, and limitations are in [`docs/benchmarks.md`](docs/benchmarks.md). These synthetic results measure token volume and selected paths only, not answer quality or production performance.

## Local routing recommendation

`examples/models.json` shows the catalog schema. The `costRank`, context window, task kinds, and reasoning efforts are sample inputs, not current provider specifications or prices. Update profiles from sources you trust. A recommendation requires a profile that supports both requested task kind and reasoning effort and can fit `contextTokens + outputTokens`; otherwise the command returns a reasoned no-route status.

## Standalone dashboard

The dashboard command writes one self-contained HTML report and starts no server. It has no remote assets or network calls. It refuses output inside the analyzed repository and will not replace an existing report. See [`docs/dashboard.md`](docs/dashboard.md) for the report contents and safety boundaries.

## How Codex contributed

Codex initialized this project from an empty workspace, recorded the lifecycle and design decisions before implementation, checked npm package compatibility, built the parser/index/reuse CLI, and added Vitest tests. Challenge rules for the referenced GeeksforGeeks “1-Month Build Challenge” were not available in authoritative materials during this build; see [the rubric-to-evidence checklist](docs/rubric-to-evidence.md) for the current verification status. The session did not observe or independently verify a model/effort setting.

## Project docs

- [Architecture](docs/architecture.md)
- [Security notes](docs/security.md)
- [Lifecycle](docs/lifecycle/01-understand.md)
- [Evidence log](evidence/model-discipline-log.md)
