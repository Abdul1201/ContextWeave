# ContextWeave retrieval benchmark

## Reproduce

From the repository root, run:

```powershell
node dist/cli/index.js benchmark examples/fixture --tasks benchmarks/tasks.json --json
& 'C:\Program Files\nodejs\npm.cmd' run benchmark
```

The CLI command prints the schema-v2 report as JSON. Add `--out <report.json>` to save the same report outside the analyzed repository; output creation is exclusive, so an existing report is never overwritten. The `npm run benchmark` wrapper calls this CLI command, checks expanded required-path retention, and refreshes `benchmarks/results/contextweave-fixture.json`. The JSON contains required paths, per-strategy retention, omission paths/reasons, selected paths/roles, token counts, status, latency samples, bundle digests, and a reproducibility digest; it does not copy source into a second artifact.

The harness compares three strategies for each task:

1. `repository_baseline`: all eligible source/context files serialized by the compiler's baseline serializer.
2. `task_only`: AST-derived task-term seed files with expansion disabled.
3. `expanded`: the default compiler retrieval with local dependencies, related tests, and applicable project context.

All strategies use the same in-memory index, production compiler, serializer, and `cl100k_base` tokenizer. The fixed budget is 100,000 tokens so these small fixtures do not encounter a budget conflict. Each strategy has one warmup and five measured runs using a monotonic clock. The timer wraps only `compileContext(index, { task, budget, retrievalStrategy })`; repository discovery/indexing, manifest loading, report assembly, and file writing are outside the timed region. The report records median/min/max latency. Timing varies between runs, so compare `reproducibilitySha256`, which excludes timings and covers stable paths, omissions, token/status/retention results, and bundle hashes.

## Current synthetic fixture results

| Task | Strategy | Input tokens | Output tokens | Reduction | Required context retained | Omission entries | Median local latency |
|---|---|---:|---:|---:|---:|---:|---:|
| `formatTitle` | Repository baseline | 1819 | 1819 | 0.00% | 3/3 (100%) | 7 | 15.24 ms |
| `formatTitle` | Task-only | 1819 | 77 | 95.77% | 1/3 (33.33%) | 13 | 7.03 ms |
| `formatTitle` | Expanded | 1819 | 163 | 91.04% | 3/3 (100%) | 11 | 7.15 ms |
| `summarizeCategory` | Repository baseline | 1821 | 1821 | 0.00% | 1/1 (100%) | 7 | 14.18 ms |
| `summarizeCategory` | Task-only | 1821 | 209 | 88.52% | 1/1 (100%) | 13 | 7.11 ms |
| `summarizeCategory` | Expanded | 1821 | 209 | 88.52% | 1/1 (100%) | 13 | 6.93 ms |

The `formatTitle` task demonstrates why expansion may increase the selected context while still reducing tokens against the full repository: the expanded bundle includes its local utility and related test. `summarizeCategory` has no local dependency or related test in the fixture, so task-only and expanded outputs match.

## Licensed real-world source fixture

The benchmark also includes a compact sample of upstream [`p-limit`](https://github.com/sindresorhus/p-limit) and its [`yocto-queue`](https://github.com/sindresorhus/yocto-queue) dependency. Pinned source revisions, MIT notices, and the single local-import adaptation are documented in [`ATTRIBUTION.md`](../examples/fixture/third-party/ATTRIBUTION.md). The `pLimit concurrency` task requires both files: task-only selects the target file, while expanded retrieval follows its static relative import and retains the queue dependency.

| Task | Strategy | Input tokens | Output tokens | Reduction | Required context retained | Omission entries | Median local latency |
|---|---|---:|---:|---:|---:|---:|---:|
| `pLimit concurrency` | Repository baseline | 1820 | 1820 | 0.00% | 2/2 (100%) | 7 | 11.78 ms |
| `pLimit concurrency` | Task-only | 1820 | 987 | 45.77% | 1/2 (50%) | 13 | 10.11 ms |
| `pLimit concurrency` | Expanded | 1820 | 1465 | 19.51% | 2/2 (100%) | 12 | 10.95 ms |

This case shows dependency-aware retention and the additional token volume needed to include the dependency. The task-only strategy omits required context by definition; it is a comparison baseline, not a recommended bundle.

The 40–60% reduction and 100% required-context retention values are evaluation targets, not claims that every fixture hits them. In this run, expanded retrieval retains every required path but its reduction ranges from 19.51% to 91.04%; no expanded case lands in the target range. The task-only `pLimit concurrency` case reduces tokens by 45.77% but retains only one of two required files. These outcomes are reported as measured rather than tuned to the target.

Latest recorded reproducibility SHA-256: `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`. Two fresh `npm run benchmark` executions in this verification also produced this digest. Latencies above are from the latest demo-triggered report and will change on rerun.

## Limits

These are small checked-in fixtures, including a pinned MIT-licensed real-world source sample. Latency is local compiler runtime for these tiny inputs and is not production performance. The measurements do not assess answer correctness, recall against human relevance judgments, provider usage/cost, routing quality, or language-model performance.
