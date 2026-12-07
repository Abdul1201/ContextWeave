# Ky retrieval follow-up

The candidate cuts the original 40,000-budget export from **34,619 to 16,991 estimated tokens (50.9%)** and retains both relevant files. At a cap of 16,000 it emits **15,898 tokens with both files**, where the release conflicts. It misses the 8,000 stretch target. This is a retrieval comparison. In the [original coding study](README.md), both patches passed after the same editing surface was supplied to both sessions.

Tested compiler commit `fa1511b2c8112735a8b616c0e93c37c1869e6283` on Ky `f9a9f3889752d033f06335868fc44877fca04953` and Node `v24.22.3`. The comparator is the checksum-verified ContextWeave v0.1.0 tarball. The [pre-edit protocol](follow-up-protocol.md) freezes queries, budgets and evaluation-only manifests.

## Why the release selected 99.85%

| First inclusion | Added files | Marginal tokens |
|---|---:|---:|
| Empty export framing | 0 | 35 |
| AST task matches | 2 | 3,643 |
| Local dependencies of task matches | 21 | 12,402 |
| Related tests | 9 | 17,197 |
| Local dependencies of related tests | 2 | 426 |
| Applicable instructions and project metadata | 1 | 916 |
| **Total** | **35** | **34,619** |

The comparison serializes each cumulative phase with the release serializer and final role labels, then takes the difference from the preceding count. A file is charged only to its first phase. Holding roles fixed accounts for the five-token difference between the seed phase (3,678 tokens including framing) and the original task-only result (3,673). The one metadata file was `package.json`. No instructions were selected.

`test/hooks.ts` matched `parseJson` and imported `source/index.ts`. From that entry point the compiler reached `source/core/Ky.ts`. The reverse test rule then included `test/browser.ts` because it also imports the entry point, despite having no task match. That reverse lookup, applied to dependencies of the matching tests, was the largest avoidable addition. The new lookup uses production roots and their dependencies. An initial test match still keeps its forward dependencies eligible, with no reverse sweep rooted solely in that test. The [machine report](follow-up-results.json) lists the exact first-inclusion paths.

## Measured trade-off

Each cell shows **estimated tokens / relevant files emitted / omitted release dependencies / median compile ms**. A conflict's token count is the size of its attempted selection. It emits no bundle. Omitted dependency counts compare the planned selection to dependency roles in the release's 40,000-budget result for the same task. The machine report also lists missing direct import edges among the selected files.

| Query | Budget | Release | Candidate |
|---|---:|---|---|
| `parseJson` | 40,000 | 34,619 / 2 of 2 / 0 / 305.4 | 16,991 / 2 of 2 / 2 / 218.5 |
| `parseJson` | 16,000 | 34,619 / 0 of 2 / 0 / 325.1, conflict | 15,898 / 2 of 2 / 4 / 502.3 |
| `parseJson` | 8,000 | 34,619 / 0 of 2 / 0 / 297.9, conflict | 7,075 / 1 of 2 / 20 / 424.7 |
| `parseJson` | 4,000 | 34,619 / 0 of 2 / 0 / 295.2, conflict | 3,673 / 0 of 2 / 23 / 373.0 |
| `normalizeRetryOptions` | 40,000 | 34,571 / 2 of 2 / 0 / 297.7 | 34,571 / 2 of 2 / 0 / 306.4 |
| `normalizeRetryOptions` | 16,000 | 34,571 / 0 of 2 / 0 / 294.9, conflict | 15,592 / 2 of 2 / 4 / 678.0 |
| `normalizeRetryOptions` | 8,000 | 34,571 / 0 of 2 / 0 / 291.8, conflict | 6,043 / 2 of 2 / 16 / 455.6 |
| `normalizeRetryOptions` | 4,000 | 34,571 / 0 of 2 / 0 / 293.2, conflict | 3,888 / 2 of 2 / 20 / 431.1 |

Every release conflict still lists both relevant files in its attempted selection. No candidate row conflicts. At the original cap, the two omitted dependencies are browser/performance test helpers, and no selected file imports an omitted local dependency. At 16,000 for `parseJson`, two additional dependencies are excluded and two direct import edges are incomplete. At 8,000 only `source/types/options.ts` remains among the two relevant files. A separate accounting check that serialized just the two mandatory task matches and the two relevant files gave 9,018 tokens at that budget, before instructions or other dependencies. Retaining all four whole files under 8,000 is therefore outside this design's capacity.

At the roomy cap the independently chosen retry task shows no reduction. Its production seed still qualifies for reverse test discovery. Under tight budgets both tasks took longer than the release's failed compilations because the candidate measured multiple serializations to fit the prefix. Those timings measure completed local compiler calls, with the same prebuilt index, one warmup and five measured samples per arm. They exclude index construction and MCP transport.

## Verification and reproduction

The harness independently re-encoded all emitted bundles, checked each selected source body against the indexed text, and checked repeated compiler results for equality. The compiler emits whole files. The two new regression tests failed against the old compiler and passed against the candidate. All **66** ContextWeave tests passed, the TypeScript build passed, and `git diff --check` passed. The existing fixture benchmark retained all required files in expanded mode for all three tasks and reproduced digest `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`.

From the ContextWeave checkout after `npm ci` and `npm run build`, run the verified command with a clean checkout of Ky v1.7.5 at the commit above:

```powershell
node evidence/ky-study/follow-up.mjs $kyCheckout
```

Pass a new output JSON path as the second argument to retain the full table, phase trace and omission paths. The harness reads the pinned checkout and release archive and stages its comparison copy in an OS temporary directory.

**Recommendation: ship the candidate in the next release.** It removes the verified test fan-out in the original task and makes tight budgets useful, with visible dependency omissions. Document that a ready bundle under pressure can contain incomplete import chains. Use explicit `--required` paths when their closure must fit, and keep the 8,000-token original-task miss as an open evaluation target. No new coding outcomes were measured.
