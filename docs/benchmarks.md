# ContextWeave retrieval benchmark

## Reproduce

From the repository root, run:

```powershell
& 'C:\Program Files\nodejs\npm.cmd' run benchmark
```

The offline command indexes the checked-in `examples/fixture/`, reads `benchmarks/tasks.json`, and writes `benchmarks/results/contextweave-fixture.json`. It writes only that generated result artifact. The JSON contains paths, strategy roles, token counts, reduction percentages, statuses, and SHA-256 digests of generated bundles; it does not copy source into a second artifact.

The harness compares three strategies for each task:

1. `repository_baseline`: all eligible source/context files serialized by the compiler's baseline serializer.
2. `task_only`: AST-derived task-term seed files with expansion disabled.
3. `expanded`: the default compiler retrieval with local dependencies, related tests, and applicable project context.

All strategies use the same in-memory index and `cl100k_base` tokenizer, and both retrieval strategies use the production bundle serializer. The fixed budget is 100,000 tokens so these small fixtures do not encounter a budget conflict. Run the command twice and compare SHA-256 of the raw JSON to check determinism.

## Current synthetic fixture results

| Task | Baseline | Task-only | Expanded | Expected paths present |
|---|---:|---:|---:|---|
| `formatTitle` | 387 tokens | 77 tokens (80.10% reduction) | 163 tokens (57.88% reduction) | Yes |
| `summarizeCategory` | 389 tokens | 209 tokens (46.27% reduction) | 209 tokens (46.27% reduction) | Yes |

The `formatTitle` task demonstrates why expansion may increase the selected context while still reducing tokens against the full repository: the expanded bundle includes its local utility and related test. `summarizeCategory` has no local dependency or related test in the fixture, so task-only and expanded outputs match.

Last deterministic report SHA-256: `B92F6055550AB5BCBBBD46380F05F0D0EB7882BBF650EFCA6AD5CE084D81A454`.

## Limits

This is a small, synthetic, checked-in fixture. The measurements describe serialized token volume and retrieval paths only. They do not measure answer correctness, recall over human relevance judgments, latency, provider usage, cost, routing quality, or production-repository behavior. The result is not a benchmark of language models and must not be presented as one.
