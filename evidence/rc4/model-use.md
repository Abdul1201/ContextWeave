# Model execution records

Recommended tier for the experiment design and grading: High. Requested coding settings were gpt-6.2-sol and medium for each preflight and trial. Execution surface: codex-cli 0.174.0-alpha.17, codex exec JSON from an empty per-session directory. The [launcher](run.py) records the exact argument vector and stdin construction. Runtime model ID and effective effort are unobserved. JSONL turn.completed usage includes the host prompt and is not the local bundle estimate. Provider billing telemetry is unobserved.

| Trial | Local bundle tokens (cl100k_base) | Codex runtime input tokens | Runtime output tokens | Reasoning output tokens |
| --- | ---: | ---: | ---: | ---: |
| [A](trial-a.jsonl) | 1514 | 23977 | 783 | 467 |
| [B](trial-b.jsonl) | 294 | 22755 | 419 | 321 |
| [C](trial-c.jsonl) | 1837 | 24300 | 641 | 351 |
| [D](trial-d.jsonl) | 586 | 23056 | 381 | 283 |

Each toy session emitted a diff. All four trial responses emitted diffs with no recorded tool calls. The launcher disabled shell and web tools and requested a read-only sandbox. Actual OS-level read and network restrictions were not independently verified.

Historical Ky runs requested gpt-5.4 / medium and were rejected before generation. The retry and output-only fallback requested gpt-6.2-sol / medium. Effective settings remain unobserved. See the [published command and JSONL records](../ky-study/README.md#model-settings-and-attempts). The p-map known-task rerun requested gpt-6.2-sol / medium. Its runtime usage is in the [preserved first response](../public-declarations/rerun.jsonl); effective settings remain unobserved. Historical RC3 packaging used a Low recommended tier, with model and effective effort unobserved.
