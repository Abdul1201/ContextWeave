# ContextWeave two-minute demo

## Presenter script

**0:00–0:15 — Problem.** “Large repositories repeat useful code, but sending the whole repository wastes context. ContextWeave reads JavaScript and TypeScript locally and gives source locations, token counts, and omissions. It does not execute the repository.”

**0:15–0:35 — Reuse evidence.** Run `node dist/cli/index.js reuse examples/fixture`. Point out the exact `normalizeTitle` pair and the scored structural suggestions. These are AST similarity candidates, not proof of behavioral equivalence.

**0:35–1:05 — Three benchmark strategies.** Run `node dist/cli/index.js benchmark examples/fixture --tasks benchmarks/tasks.json`. Compare the same fixture, tasks, tokenizer, production serializer, and 100,000-token budget. For `pLimit concurrency`, repository baseline used 1,820 tokens with 2/2 required files; task-only used 987 tokens with 1/2; dependency-aware retrieval used 1,465 tokens with 2/2. The queue file appears because the Tree-sitter import index identifies `../yocto-queue/index.js`, and expansion assigns it the `dependency` role. This is file-retention evidence, not repair correctness.

**1:05–1:25 — Compile context.** Run `node dist/cli/index.js compile examples/fixture --task "pLimit concurrency" --budget 10000 --json`. Show the selected `p-limit` source and queue dependency, token estimate, roles, and omission reasons.

**1:25–1:40 — Dashboard.** Run the dashboard command from the README with the benchmark report and an output path outside the fixture. Open the report to compare strategy totals and filter the symbol list.

**1:40–1:50 — Budget conflict.** Run `node dist/cli/index.js compile examples/fixture --task formatTitle --budget 1 --json`. The CLI returns exit code 3 and no bundle rather than silently pruning required source.

**1:50–2:00 — Reproduction.** Run `npm run benchmark` twice. The report's stable digest should remain `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`; the digest excludes variable latency samples.

## Clean-install sequence

See [`installation.md`](installation.md) for `npm ci`, tests, build, local tarball creation, fresh-consumer install, and the installed binary smoke command. The tarball test is local Windows x64 evidence, not a registry release.

## Judge questions

- **What reuse did it find?** Exact and structural Tree-sitter candidate pairs with source locations and scores.
- **What context fit the budget?** The compiler reports actual serialized tokens, selected file roles, missing required paths, and omissions.
- **Can a judge reproduce it?** Yes, from the lockfile and fixture task manifest; repeated benchmark output carries a stable content digest.
