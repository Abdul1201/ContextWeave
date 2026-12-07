# ContextWeave two-minute demo

## Presenter script

**0:00–0:15 — Problem.** “Large repositories repeat useful code, but sending the whole repository wastes context. ContextWeave reads JavaScript and TypeScript locally and gives source locations, token counts, and omissions. It does not execute the repository.”

**0:15–0:35 — Reuse evidence.** Run `node dist/cli/index.js reuse examples/fixture`. Point out the exact `normalizeTitle` pair and the scored structural suggestions. These are AST similarity candidates, not proof of behavioral equivalence.

**0:35–1:05 — Three benchmark strategies.** Run `node dist/cli/index.js benchmark examples/fixture --tasks benchmarks/tasks.json`. Compare the same fixture, tasks, tokenizer, production serializer, and 100,000-token budget. For `pLimit concurrency`, repository baseline used 1,820 tokens with 2/2 required files; task-only used 987 tokens with 1/2; dependency-aware retrieval used 1,465 tokens with 2/2. Point to the import in `third-party/p-limit/index.js` (`../yocto-queue/index.js`): the Tree-sitter import index resolves that path, so expansion assigns the queue file the `dependency` role. This is file-retention evidence, not repair correctness.

**1:05–1:25 — Compile context.** Run `node dist/cli/index.js compile examples/fixture --task "formatTitle normalizeTitle" --budget 10000 --json`. Show `src/shared.js` retained as a dependency and `tests/shared.test.js` retained as a related test, alongside the token estimate and omission reasons. The README documents the exact `0.1.0` result and the smaller-budget comparison.

**1:25–1:40 — Dashboard.** Run the dashboard command from the README with the benchmark report and an output path outside the fixture. Open the report to compare strategy totals and filter the symbol list.

**1:40–1:50 — Budget conflict.** Run `node dist/cli/index.js compile examples/fixture --task formatTitle --budget 1 --json`. The CLI reports `budget_conflict` with the required token count and overage, emits no bundle, and exits with code 3. In PowerShell, check `$LASTEXITCODE` immediately after the command.

**1:50–2:00 — Reproduction.** Run `npm run benchmark` twice. The report's stable digest should remain `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`; the digest excludes variable latency samples.

## Clean-install sequence

See [`installation.md`](installation.md) for checkout setup, `npm ci`, tests, build, local tarball creation, fresh-consumer installation, and the installed binary smoke command. The [public runnable tarball](https://raw.githubusercontent.com/Abdul1201/ContextWeave/main/release/contextweave-0.1.0.tgz) is version `0.1.0`; its clean-consumer smoke is recorded as local tarball evidence, not an npm registry release. The fixture is in the [public repository](https://github.com/Abdul1201/ContextWeave/tree/main/examples/fixture), and the public [Codex Evidence Pack index](https://github.com/Abdul1201/ContextWeave/blob/main/evidence/README.md) links the lifecycle records.

## Candidate demo using the installed CLI

From the fresh consumer that installed `0.1.1-rc.1`, set `$checkout` to the ContextWeave source checkout, `$kyCheckout` to the pinned Ky checkout from the [installation guide](installation.md), and `$report` to a new HTML path outside Ky.

```powershell
$cw = '.\node_modules\.bin\contextweave.cmd'
$fixture = Join-Path $checkout 'examples/fixture'
& $cw reuse $fixture
& $cw benchmark $fixture --tasks (Join-Path $checkout 'benchmarks/tasks.json') --json
& $cw compile $fixture --task 'formatTitle normalizeTitle' --budget 10000 --json
& $cw compile $fixture --task formatTitle --budget 1 --json
$LASTEXITCODE
& $cw compile $kyCheckout --task parseJson --budget 16000 --json
& $cw compile $kyCheckout --task parseJson --budget 8000
& $cw dashboard $kyCheckout --task parseJson --budget 8000 --models (Join-Path $checkout 'examples/models.json') --task-kind edit --reasoning-effort medium --output-tokens 1000 --out $report
```

The 8,000-token run emits 7,075 tokens and exposes the missing local import from `source/index.ts` to `source/core/Ky.ts`. Show that row in the dashboard alongside the budget reason. The relevance manifest and counts are in the [full follow-up matrix](../evidence/ky-study/follow-up.md).

## Judge questions

- **What reuse did it find?** Exact and structural Tree-sitter candidate pairs with source locations and scores.
- **What context fit the budget?** The compiler reports actual serialized tokens, selected file roles, missing required paths, and omissions.
- **Can a judge reproduce it?** Yes, from the lockfile and fixture task manifest; repeated benchmark output carries a stable content digest.

For the separately versioned local declaration-retrieval candidate, see the [rc.2 judge handoff](../evidence/public-declarations/rc2-handoff.md).
