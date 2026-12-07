# Ky retrieval follow-up protocol

Frozen before editing the compiler. The original study remains the historical baseline. Compare the checked-in ContextWeave v0.1.0 release tarball with the candidate at Ky v1.7.5 revision `f9a9f3889752d033f06335868fc44877fca04953`.

| Task | Exact retrieval wording | Evaluation-only relevant files |
|---|---|---|
| Original custom parser change | `parseJson` | `source/core/Ky.ts`, `source/types/options.ts` |
| Retry normalization maintenance | `normalizeRetryOptions` | `source/utils/normalize.ts`, `source/types/retry.ts` |

The second task is to maintain the numeric retry shorthand while preserving the documented defaults. The implementation owns the numeric-to-options conversion. The imported public retry type defines the resulting contract. [Pinned retry documentation](https://github.com/sindresorhus/ky/blob/f9a9f3889752d033f06335868fc44877fca04953/readme.md#retry)

Use budgets 40,000, 16,000, 8,000 and 4,000, identical indexed content, `cl100k_base`, and each compiler's production whole-file serializer. Pass only task and budget to retrieval. Grade the manifest after compilation. Report both candidate selection and emitted bundle retention on conflicts. Time only the compile call, alternate release and candidate within each measurement, warm both once, and record the median of five calls. Report omission paths and verify emitted bundle token counts and complete source spans. The stretch target is 2/2 emitted files at 8,000 for the original task. Re-run the existing fixture benchmark under its checked-in manifest.

## Selection trace and design

- The released result was reproduced at 34,619 tokens. First-selection attribution by marginal serialization, with final role labels held fixed, is 35 header, 3,643 task matches, 12,402 seed dependencies, 17,197 related tests, 426 related-test dependencies, and 916 metadata tokens. No instruction files were selected. The increments sum exactly to the reported count.
- The largest avoidable step is reverse test discovery from dependencies reached only through an initial test match. For example, `test/hooks.ts` imports `source/index.ts`, which also causes unrelated `test/browser.ts` to be selected by reverse lookup.
- Limit reverse test discovery to production paths reached from production seeds or explicit requirements. Keep dependencies of directly matching tests available.
- If this still exceeds budget, keep task matches, explicit requirements and their local dependency closure, and all applicable instructions. Trim other context in dependency discovery order before reverse tests and metadata. Fit a prefix using exact serializer counts and report excluded paths. Preserve existing conflict and validation behavior on mandatory content. No excerpts or repository-specific matching rules.
