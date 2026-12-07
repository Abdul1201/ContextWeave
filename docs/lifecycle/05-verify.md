# 05 — Verify

## Required checks
- Challenge audit: link the official primary source, distinguish the public five unnamed checkpoints from the local lifecycle, record the published 100-point rubric, and keep private invite details and ContextWeave's actual score unverified.
- Dashboard browser walkthrough: run the actual CLI against the fixture and current benchmark JSON with output outside the fixture; open the HTML locally and inspect key sections, search interaction, escaping, and network/source-content boundaries.
- Structural reuse checks: focused Vitest RED/GREEN for Tree-sitter feature normalization/operator retention, compatible arity, ranking, comparison/result limits, CLI/dashboard score evidence, and no internal metadata serialization; then full `npm test` and `npm run build`.
- Benchmark evidence checks: verify all three strategies' required-path retention and omissions, fixed repeated latency samples, stable digest across runs, dashboard validation/rendering/escaping, and demo strategy output; then run `npm test`, `npm run build`, benchmark twice, demo, and package dry-run.
- CLI benchmark checks: exercise `contextweave benchmark` JSON and report-file paths, bounded manifest validation, required-context miss reporting, output-root refusal, and overwrite refusal; then run the full suite/build and benchmark reproduction flow.
- Licensed fixture checks: verify copied source/license notices against pinned upstream commits, test local import dependency closure and required-path retention, regenerate and compare stable report digest, and run the complete verification suite.
- Release package checks: install the actual tarball in a clean temporary consumer and invoke its installed `contextweave` binary; `npm pack --dry-run` alone is insufficient.

## Structural reuse results — 2026-12-07
- RED confirmed missing parser features/arity and absent reuse analysis; existing exact-match tests remained green.
- Focused tests passed: 5 files / 24 tests (`tests/parser.test.ts`, `tests/reuse.test.ts`, `tests/cli.test.ts`, `tests/dashboard.test.ts`, `tests/dashboard-cli.test.ts`).
- Full `npm test` passed: 10 files / 53 tests. `npm run build` passed after the implementation.
- `scripts/demo.ps1` passed, including exact and structural reuse candidates, successful compile, and expected budget conflict. `npm pack --dry-run` passed and packaged `contextweave@0.1.0` with its CLI.

## Benchmark evidence results — 2026-12-07
- RED tests confirmed the missing required-path case contract and baseline compiler mode; then the focused benchmark/dashboard suite passed (3 files / 13 tests).
- Licensed fixture RED failed required-context retention before the p-limit and yocto-queue source files existed; GREEN passed after adding the pinned MIT source, local import adaptation, and benchmark assertions.
- Full `npm test` passed: 10 files / 58 tests. `npm run build` passed.
- `npm run benchmark` passed twice with the same stable reproducibility digest: `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`. Latency samples are intentionally excluded from that digest.

## Remote CI verification — 2026-12-07
- Public repository: [`Abdul1201/ContextWeave`](https://github.com/Abdul1201/ContextWeave), default branch `main`, published commit `23d45af9b65714b58c7fef74900bdfb69baadc01`.
- GitHub Actions push run [47810738784](https://github.com/Abdul1201/ContextWeave/actions/runs/47810738784) completed with conclusion `success`.
- `Verify on Node 22` and `Verify on Node 24` both completed successfully. In each job, dependency installation, `npm test`, and `npm run build` steps concluded successfully.
- GitHub plugin commit, workflow-run, and job results were inspected. The local `main` HEAD and `git ls-remote origin refs/heads/main` both matched the published SHA. This verifies GitHub Actions CI; it is separate from local tarball installation and does not imply npm publication or challenge-form submission.
- `scripts/demo.ps1` showed three strategies for all three tasks, then completed successful compilation and the expected budget-conflict path. `npm pack --dry-run` passed for `contextweave@0.1.0`.
- For the licensed task, task-only retained 1/2 required files (987 tokens); expanded followed the local static import and retained 2/2 (1465 tokens). No upstream code was executed.
- Current median timing values and omission counts are documented in `docs/benchmarks.md`; timing is local to this small fixture.
- Final `git diff --check` passed after the lifecycle and evidence updates.

## Runtime compatibility results — 2026-12-07
- Node 22.23.5 Windows x64 archive matched official SHA-256 `4a191082e9706866830379d577d2cc8a50c776fcd9436a8d061b063ed0d9a0e3`; extracted only under the user temp directory.
- Under Node 22.23.5: clean `npm ci` passed (50 packages, zero reported vulnerabilities), `npm test` passed (10 files / 58 tests), and `npm run build` passed.
- Under Node 24.22.3: clean `npm ci` passed (50 packages, zero reported vulnerabilities), `npm test` passed (10 files / 58 tests), and `npm run build` passed. This restored the workspace dependency tree for its default runtime.
- The official release is [Node.js 22.23.5 LTS](https://nodejs.org/en/blog/release/v22.23.5); remote CI remains unobserved.

## Packed CLI installation results — 2026-12-07
- `npm pack` created `contextweave-0.1.0.tgz` in a temporary directory; installed it in a fresh consumer with only the pinned native scripts allow-listed.
- The generated `contextweave.cmd` shim successfully ran `index <fixture> --json`; output identified `ContextWeave`, command `index`, and seven indexed files.
- The consumer test used local files under the OS temp directory and left `package.json`, `package-lock.json`, and tracked workspace files unchanged.
- Repeated the tarball install after updating README/install guidance: package `contextweave@0.1.0` installed 9 packages and the command again returned `ContextWeave`, `index`, seven files.
- `docs/installation.md` now separates checkout setup from local tarball validation and explicitly records that registry/global installation and other platforms remain unverified.
- After lifecycle and installation-doc updates, the final Node 24 `npm test` passed (10 files / 58 tests), `npm run build` passed, `npm pack --dry-run` passed, and `git diff --check` passed.

## Dashboard browser verification — 2026-12-07
- Rebuilt the actual standalone dashboard from `examples/fixture` and the committed schema-v2 benchmark JSON, writing `D:\ContextWeave-report.html` outside the analyzed repository.
- Served only that report at `http://127.0.0.1:8765/` and opened it in the Codex in-app browser. The rendered page showed ContextWeave overview, compile evidence, route recommendation, all nine benchmark measurements, AST symbols, and reuse evidence.
- Entered `pLimit` in the labeled symbol/reuse filter. The rendered AST table narrowed to `pLimit` at `third-party/p-limit/index.js:3`; corresponding p-limit concurrency benchmark rows remained visible, including task-only omission of `third-party/yocto-queue/index.js` and expanded retrieval retaining both required paths.
- The screenshot confirmed the filtered view; browser console had zero error entries. This is report selection evidence only and does not establish code-repair correctness.
- Commands: `node dist/cli/index.js dashboard examples/fixture --task "formatTitle normalizeTitle" --budget 10000 --models examples/models.json --task-kind edit --reasoning-effort medium --output-tokens 1000 --benchmark benchmarks/results/contextweave-fixture.json --out D:\ContextWeave-report.html` (exit 0); localhost report served by a temporary Node HTTP process bound to `127.0.0.1`.
- The report uses the committed stable benchmark digest `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`. Local browser verification does not substitute for remote CI or a public release.
- Post-update checks on Node `v24.22.3`: `& 'C:\Program Files\nodejs\npm.cmd' test` passed (11 files / 64 tests), the matching `npm.cmd run build` passed, and `git diff --check` passed. The unqualified `npm test` command was unavailable in this PowerShell session; the explicit installed `npm.cmd` path worked.

## Dashboard browser walkthrough results — 2026-12-07
- Ran `node dist/cli/index.js dashboard examples/fixture --task 'formatTitle normalizeTitle' --budget 10000 --models examples/models.json --task-kind edit --reasoning-effort medium --output-tokens 1000 --benchmark benchmarks/results/contextweave-fixture.json --out <temp html>`; the CLI generated a 26,861-byte standalone report outside the fixture.
- Opened the report in a fresh local Chrome window. The rendered page showed ContextWeave identity, 7 indexed files, 22 AST symbols, 3 reuse candidate groups, 231 structural comparisons, 88.25% token reduction, a 1,821-token eligible baseline, a 214-token selected bundle, and the local example route recommendation.
- The benchmark panel showed the checked-in fixture digest and baseline, task-only, and expanded rows. The symbol filter narrowed the AST table to `formatTitle`; the matching reuse evidence remained visible.
- The report visibly labels that selected file paths and evidence roles are shown without source contents. A static artifact check found no external script, stylesheet, or fetch reference. This walkthrough did not inspect browser network tooling or exercise a malicious-input browser case; those boundaries remain covered by unit/CLI contracts or unverified as noted elsewhere.

## Official challenge handoff audit — 2026-12-07
- Reopened the [official Build with Codex overview](https://www.geeksforgeeks.org/build-with-codex/) and [access/challenge page](https://www.geeksforgeeks.org/build-with-codex-access-code) during this handoff audit.
- The challenge page confirms the one-month-from-workshop timeline; public GitHub repository with commit history and `AGENTS.md`; Codex Evidence Pack covering stages and models; and a live URL or runnable release. Its published rubric totals 100 points: lifecycle 30, Codex capability fit 25, model/reasoning discipline 20, engineering craft 15, originality 10.
- The overview describes a 90-minute live build across five checkpoints, but neither source names the five checkpoints. The linked [submission form](https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform) publicly shows required email, name, Codex account email, workshop attendance date, project title, repository, Evidence Pack, and runnable-release fields. The identity and workshop date values were not supplied here, so no form was submitted and the deadline cannot be verified against the invite.
- Updated `docs/rubric-to-evidence.md` with a status table for the published submission artifacts and linked `evidence/README.md` as the local Evidence Pack index. The public-repository item remains pending a URL and explicit push authorization; the local tarball is verified but unpublished.

## Local tarball revalidation — 2026-12-07
- Created the actual `contextweave-0.1.0.tgz` with `node C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js pack --json --pack-destination <temp-pack-directory>` and installed it in a fresh consumer using `node <npm-cli.js> install <tarball>`.
- The npm CLI reported version `11.21.3`; the PATH Node used by the installed `contextweave.cmd` was `v24.22.3`. The archive had 36 files and SHA-256 `bc0389d1135471a704da42408e88a1e3cc0a5b2ea9f2a5761d54c75fe8f6e00b`, contained CLI/MCP entrypoints, and excluded `src/` and `tests/`.
- Consumer install added 12 packages with zero reported vulnerabilities. Installed `contextweave.cmd index D:\ContextWeave\examples\fixture` exited 0 and indexed seven source files. This is local tarball installation, not publication.

## Repeated benchmark reproduction — 2026-12-07
- Ran `node dist/cli/index.js benchmark examples/fixture --tasks benchmarks/tasks.json --out <temp-report.json> --json` twice, using a distinct temp output path each time. Both exited 0 and reported three tasks, `cl100k_base`, and a 100,000-token budget.
- Both `reproducibilitySha256` values were `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`. The current `stablePayload` explicitly removes each measurement's `latency` before hashing; observed median timings varied between the two reports while stable token/selection data matched.
- On the second report, required-path retention was baseline/task-only/expanded: `formatTitle` 3/3, 1/3, 3/3; `summarizeCategory` 1/1, 1/1, 1/1; `pLimit concurrency` 2/2, 1/2, 2/2. Expanded `pLimit` selected `third-party/yocto-queue/index.js`; task-only omitted it. These are file-selection results, not repair correctness.
- Reports were written only to the OS temp directory; the checked-in benchmark JSON and its recorded latency samples were left unchanged.

## Verification stability follow-up — 2026-12-07
- The required default `npm test` initially had 57/58 passing because the three-case, repeated-sampling benchmark contract test exceeded Vitest's default 5-second timeout under 10 parallel workers. The same test passed alone in 2.1 seconds, confirming parallel worker contention.
- Set a test-specific 15-second timeout for that repeat-heavy contract. The default `npm test` then passed all 10 files / 58 tests in 5.08 seconds; `npm run build` and `git diff --check` passed under the checksum-verified Node 22.23.5 runtime.

## CLI benchmark command results — 2026-12-07
- Focused CLI tests passed (10 tests), covering help, schema-v2 JSON, external report output, required-context miss reporting, invalid manifest fields, missing/duplicate options, output-root refusal, and overwrite refusal.
- The built CLI emitted ContextWeave schema-v2 evidence for all three tasks; expanded retrieval had no required-path misses.
- `npm run benchmark` ran twice through the CLI with the stable digest `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`. The report still includes variable timing samples and required-path misses for task-only retrieval.
- The packed `contextweave@0.1.0` tarball installed in a clean temporary consumer under Node 26.14.0; its `contextweave.cmd benchmark` emitted the three-case report and wrote it outside the analyzed fixture.
- Official Node 24.23.0 Windows x64 archive checksum matched `7f8cb5585b380e593928948c25f94dedea987f5f5a8d51fbbf3b2a1511cc8772`. Clean installs (50 packages, zero vulnerabilities), tests (10 files / 62 tests), and builds passed on Node 24.23.0 and Node 22.23.5.
- The latest timing medians are documented in `docs/benchmarks.md`; latency varies and remains excluded from the stable digest.
- The candidate-only compatibility API refuses truncated results and directs callers to the completeness-reporting analysis API.
- `npm test` — Vitest unit and CLI contract tests.
- `npm run build` — TypeScript production build and declaration checks.
- Check package name, `contextweave` bin, README commands, CLI banners, and evidence logs for consistent ContextWeave identity.
- Inspect parse error reporting, source line spans, deterministic ordering, root/nested `.gitignore` behavior, ignored directories, symlink behavior, and read-only target handling.

## Results
- Clean dependency installation: `npm ci` passed from the lockfile after the package's native dependency scripts were explicitly allow-listed in `package.json`.
- Unit tests: `npm test` passed, 10 files / 40 tests.
- TypeScript build: `npm run build` passed.
- CLI demo: `scripts/demo.ps1` passed. Index, reuse, and the successful compile exited 0; the deliberately undersized compile budget exited 3 and emitted no partial bundle.
- Compiler accounting: for task `formatTitle normalizeTitle`, direct `js-tiktoken` counts matched the serialized output (389 eligible-context baseline tokens, 214 bundle tokens, 44.99% reduction). This is one synthetic fixture run, not a comparative benchmark or provider-usage measurement.
- Package dry run: `npm pack --dry-run --json` passed and identified package `contextweave@0.1.0` with the `dist/cli/index.js` binary target.
- Naming check: no stale or alternate product spellings were found outside generated/dependency folders.
- During implementation, an incompatible Tree-sitter grammar pair, incorrect TypeScript grammar wrapper selection, an omitted variable symbol, and Vitest fixture discovery were caught and corrected before the final passing run.
- CI workflow is configured for Node 22 and 24; remote workflow execution has not been observed.

## Compiler limits
- Compilation includes complete files only. A budget conflict returns no bundle.
- Dependency resolution covers relative static imports/re-exports; dynamic imports, `require`, aliases, and type-aware edges are unresolved.
- Secret-suspect detection is best effort and is not a general secret scanner.
- Remote CI execution has not been observed.

## Benchmark verification
- `npm run benchmark` passed twice on the fixed local fixture; both reports had SHA-256 `B92F6055550AB5BCBBBD46380F05F0D0EB7882BBF650EFCA6AD5CE084D81A454`.
- The checked-in raw JSON compares repository baseline, task-only retrieval, and expanded retrieval for two tasks. Both expanded cases include all expected paths.
- Unit tests cover task-only versus expanded selection, stable serialization, expected paths, output digest, and duplicate case IDs. The compiler's existing direct tokenizer test verifies exact bundle counts.
- Fixture reductions: `formatTitle` baseline 387, task-only 77 (80.10%), expanded 163 (57.88%); `summarizeCategory` baseline 389, task-only/expanded 209 (46.27%). These are synthetic token-volume measurements only.
- No answer-quality, provider usage, cost, latency, routing quality, or production performance claims are made.

## Routing verification plan
- Validate the local recommendation policy with capability, effort, context-window boundary, cost-rank, deterministic tie, and no-fit cases.
- Run the `route` CLI against the checked-in caller-supplied example catalog in JSON and text modes.
- Verify malformed catalogs and arguments fail clearly, and verify the route command makes no provider/network calls.

## Routing verification results
- `npm test` passed, 8 files / 34 tests; `npm run build` passed.
- `npm run dev -- route --models examples/models.json --task-kind design --reasoning-effort high --context-tokens 20000 --output-tokens 3000 --json` returned `recommended` and selected `reasoning-large` from the sample catalog with a 23,000-token fit requirement.
- The CLI test verifies local JSON output, candidate rejection reasons, malformed arguments, and that no provider invocation field is emitted. No provider or network integration exists in this module.

## Dashboard verification results
- `npm test` passed, 10 files / 40 tests; `npm run build` and `npm pack --dry-run` passed.
- Unit tests confirm index/reuse/compile/route evidence renders, malicious task/symbol strings are escaped, and raw source sentinel text is absent.
- CLI tests confirm report creation outside the analyzed root, refusal inside the root, refusal to overwrite, and malformed model catalog rejection.
- The generated report has no remote dependencies; the dashboard command does not start a server.
- At this historical dashboard checkpoint, MCP had a design plan only. The later MCP milestone results below supersede that status.

## Dashboard verification plan
- Verify the HTML contains accessible sections and safely escaped metadata, with no source body, serialized context bundle, or remote resources.
- Verify explicit output paths stay outside the analyzed root and existing files are never overwritten.
- Re-run the project test/build/package checks plus demo and benchmark commands.

## Aggregate input limit verification plan
- Use lower per-test limits to verify entry count, file count, aggregate bytes, ignore-file bytes/rules, and directory depth fail with clear errors before over-limit contents are retained.
- Verify ordinary indexing still indexes supported files and that per-file oversize behavior, `.gitignore`, symlink containment, and parse diagnostics remain intact.
- Run `npm test`, `npm run build`, `scripts/demo.ps1`, and `npm run benchmark`; inspect the working diff and search for consistent ContextWeave identity.

## Aggregate input limit verification results
- TDD red phase: 7 new boundary tests failed because the indexer ignored the requested limits. After implementation, all 7 passed. An eighth test verifies callers cannot raise defaults.
- `npm test` passed: 10 files / 48 tests.
- `npm run build` passed.
- `scripts/demo.ps1` passed, including normal index/reuse/compile output and the expected no-bundle budget conflict.
- `npm pack --dry-run --json` passed for `contextweave@0.1.0` with the `contextweave` binary target.
- `npm run benchmark` passed twice; both generated files had SHA-256 `B92F6055550AB5BCBBBD46380F05F0D0EB7882BBF650EFCA6AD5CE084D81A454`.
- `git diff --check` passed. A scoped Codex Security diff scan reviewed all 9 changed files against `b222708` and completed with zero findings.

## Ranked structural reuse verification plan
- Confirm exact matches retain existing source evidence and score semantics.
- Use Tree-sitter fixtures with renamed identifiers, changed operators/literals, incompatible arities, and unrelated structures to verify normalization, signature gating, and ranking.
- Verify search-limit truncation is deterministic and explicitly reported.
- Verify CLI JSON/text and dashboard display scores and source paths without serializing internal AST feature vectors.
- Run `npm test`, `npm run build`, demo, package dry run, and a focused security diff scan.

## Current sprint continuation verification — 2026-12-07
- `npm run benchmark` followed by the benchmark invoked in `scripts/demo.ps1` produced the same `reproducibilitySha256`: `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`. The report digest excludes variable timing fields.
- `scripts/demo.ps1` exited 0 and showed all nine strategy measurements across three tasks, the indexed p-limit import `../yocto-queue/index.js`, the selected queue file with role `dependency`, required-context retention/omissions, and the no-bundle budget-conflict result. The p-limit case was 1,820 baseline tokens / 2 of 2 required paths; 987 task-only / 1 of 2; 1,465 expanded / 2 of 2. This is file-retention evidence, not repair correctness.
- `npm ci`, `npm test`, and `npm run build` passed under Node 22.23.5 and Node 24.23.0; each test run passed 11 files / 64 tests, and each clean install reported zero vulnerabilities. `git diff --check` passed.

## Submission README and demo reproduction — 2026-12-07
- Revision: `6f1911849a13a4825636f681c2e70fe244b877a7`; package: `contextweave@0.1.0`; runtime: Node `v24.22.3`; fixture: `examples/fixture/` at this revision.
- Reproduced the exact README command: `node dist/cli/index.js compile examples/fixture --task "formatTitle normalizeTitle" --budget 10000 --json`. It exited 0 with budget `10000`, encoding `cl100k_base`, full eligible-repository baseline (`inputTokenEstimate`) 1,821, selected bundle (`outputTokenEstimate`) 214, and 88.25% reduction.
- Selected paths and roles: `src/format.js` (`task_match`), `src/legacy.js` (`task_match`), `src/shared.js` (`dependency`, `task_match`), and `tests/shared.test.js` (`related_test`). No syntax issues, unresolved imports, or budget conflict were reported.
- Compared `node dist/cli/index.js compile examples/fixture --task "formatTitle normalizeTitle" --budget 400 --json`: same four paths and roles, but 1,820 → 213. This is an invocation-budget difference: `src/compressor/compiler.ts` serializes the supplied budget into the text counted on both the full eligible-repository baseline and the bundle (`Token budget: 10000` versus `Token budget: 400`). The README's 1,821 → 214 figures are for its documented 10,000-token command; the 400-token MCP run's 1,820 → 213 is consistent with the same fixture and release, not a fixture, environment, or release-version change. A fresh consumer of the public `0.1.0` tarball had previously reproduced both command results.
- Judge-flow commands: `node dist/cli/index.js reuse examples/fixture` reported exact `normalizeTitle` candidates at `src/legacy.js:2` and `src/shared.js:1`; the 10,000-token compile above retained the shared dependency and related test; `node dist/cli/index.js compile examples/fixture --task formatTitle --budget 1 --json` reported `budget_conflict`, required 162 tokens, overage 161, no bundle, exit code 1.
- The benchmark demo uses `benchmarks/tasks.json` on the same fixture with `cl100k_base` and a 100,000-token cap. For `pLimit concurrency`, baseline was 1,820 tokens and 2/2 required paths, task-only was 987 tokens and 1/2, and dependency-aware retrieval was 1,465 tokens and 2/2. The import `../yocto-queue/index.js` in `third-party/p-limit/index.js` resolves to the retained queue dependency. These measurements establish selected-file retention, not repair correctness.
- Official challenge requirements were rechecked against the [Build with Codex overview](https://www.geeksforgeeks.org/build-with-codex/) and [access/challenge page](https://www.geeksforgeeks.org/build-with-codex-access-code). The linked form was inspected previously for its actual fields; the web text reader could not load Google Forms on this recheck. Required participant/workshop values are not supplied in this workspace, and no form submission was made.
- Final checks after the README/demo/lifecycle edits: `& 'C:\Program Files\nodejs\npm.cmd' test` passed 11 files / 64 tests; `& 'C:\Program Files\nodejs\npm.cmd' run build` passed; `git diff --check` passed (Git reported only its expected LF-to-CRLF conversion notices for edited Markdown files). Bare `npm test` and `npm run build` could not start because `npm` is not on this PowerShell `PATH`; the installed `npm.cmd` path worked.

## Public handoff link recheck — 2026-12-07
- Read-only GitHub plugin checks confirmed public repository `Abdul1201/ContextWeave`, `main` at `6f1911849a13a4825636f681c2e70fe244b877a7`, successful Actions run [47822923052](https://github.com/Abdul1201/ContextWeave/actions/runs/47822923052) for that exact revision, the release directory and public `contextweave-0.1.0.tgz` asset, and the checksum manifest (`bc0389d1135471a704da42408e88a1e3cc0a5b2ea9f2a5761d54c75fe8f6e00b`). The public `evidence/README.md` still claimed the remote, CI, and release did not exist and that form fields were unknown; those statements were stale, so the local Evidence Pack index now records the verified status and known field names.
- GitHub plugin read the remote file and workflow data only; no remote write, push, release publication, or form submission was performed. The corrected Evidence Pack and judge-facing README/demo changes are local until separately pushed.

## Published judge handoff — 2026-12-07
- Published the README, two-minute demo, lifecycle verification, and Evidence Pack status correction in commit [`57f1e1c`](https://github.com/Abdul1201/ContextWeave/commit/57f1e1cb6698a35171b1d19d1f0c61542cdb543c).
- GitHub Actions run [47829213715](https://github.com/Abdul1201/ContextWeave/actions/runs/47829213715) for that exact commit completed successfully. GitHub plugin read-back confirmed the Evidence Pack now lists the public repository, runnable tarball/checksum, known form fields, and unsubmitted status.
- The challenge form remains unsubmitted for the user to complete.

## Judge-path runtime verification — 2026-12-07
- Follow-up at 19:47 IST: reran the demo and independently checked both the JSON response and PowerShell's native exit status. The earlier submission reproduction entry recorded exit code 1 in error. The CLI returned 3 and emitted no bundle. The judge demo guide now reflects that behavior.
- On revision `0d33a7c2a77d3167d299dd2b1a9d9c63edc81cf0` with Node `v24.22.3`, ran `scripts/demo.ps1` end to end. Index, reuse, benchmark, both successful compile paths, and the budget-conflict check all completed successfully.
- The CLI reports `budget_conflict`, returns no bundle, and sets PowerShell `$LASTEXITCODE` to 3. A prior tool result displayed 1 for the same nonzero process; a direct PowerShell probe showed that the tool normalizes nonzero exit values. The demo's expected exit code 3 is correct; no source or script fix was needed.
- The demo benchmark content digest remained `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`. Its generated JSON was restored from the exact pre-run bytes; SHA-256 before and after was `AFB1D8959C32E4A1D91C7A5E5AC9241B3B38DFD3F84C83A026583B41E32D2E14`.
- Direct `route` CLI smoke returned `recommended` and selected the eligible `reasoning-large` profile. Direct `dashboard` CLI smoke generated a 26,872-byte standalone report in the OS temp directory, outside the analyzed fixture.
- Final `npm.cmd test` passed 11 files / 64 tests; `npm.cmd run build` and `git diff --check` passed. `git status` remained clean. These checks cover the exercised paths and do not establish that every possible input is bug-free.
- Protocol smoke passed using the official SDK client against the compiled server in `tests/mcp.test.ts`; packaged-server smoke separately connected to the server installed from the tarball and returned the p-limit and yocto-queue paths at 1,465 tokens.
- `codex mcp list` showed the registered `contextweave` server. An initial headless tool call with `approval_policy="never"` was denied by the approval gate. A later `codex exec --sandbox read-only --ephemeral --json --config 'mcp_servers.contextweave.tools.compile_context.approval_mode="approve"' ...` completed successfully and returned both required files (1,465 tokens). These are distinct host and protocol results.
- Local tarball: `contextweave-0.1.0.tgz`, Node 22.23.5, SHA-256 `bc0389d1135471a704da42408e88a1e3cc0a5b2ea9f2a5761d54c75fe8f6e00b`; 36 packaged files include CLI/MCP output and exclude `src/` and `tests/`. Fresh consumer install added 12 packages with zero vulnerabilities. Exact usage and results are in `docs/installation.md`.
- Official GfG access/challenge page was rechecked and lists the five public 100-point criteria, required submission artifacts, and a one-month-from-workshop deadline. Exact checkpoint names and invite-specific details remain unpublished/private; no ContextWeave score is claimed.
- GitHub Actions was inspected with the GitHub plugin; the current main branch and remote are verified, and the Node 22/24 jobs pass on recent commits. The Codex Security diff review and observed model/effort follow below.
- The earlier browser attempt to reopen the existing `file:` report was blocked by browser policy, then the current report was regenerated and successfully verified through localhost; see “Dashboard browser verification” above.
- Codex Security diff scan `ce425770-37d9-479e-a589-5921e2fad31f` completed over 42/42 changed files with zero findings; scan model/effort were observable as `gpt-6-luna` / `high`. Snapshot digest: `codex-security-snapshot/v1:sha256:3bf3aa4dadc57c6a4c35502ba99224a11c6a665dc7e66f9e8500919f6cb15e25`. Daybreak access was `not_granted`; the local scan still completed. Limits are listed in `06-review.md`.
- Scoped MCP commit `ce1fa3b` (`feat(mcp): add read-only context compilation server`) includes only the adapter, protocol test, SDK dependencies, and MCP/install documentation. The remainder of the benchmark/reuse work remains uncommitted because its CLI hunks are interleaved.

## Public runnable artifact verification — 2026-12-07
- Recreated `contextweave-0.1.0.tgz` on Node `v24.22.3`; archive contains 36 files and has SHA-256 `bc0389d1135471a704da42408e88a1e3cc0a5b2ea9f2a5761d54c75fe8f6e00b`. `npm pack --dry-run --json` also listed 36 files and confirmed the repository `release/` copy is excluded from the npm package payload.
- `Invoke-WebRequest` fetched `https://raw.githubusercontent.com/Abdul1201/ContextWeave/main/release/contextweave-0.1.0.tgz`; its SHA-256 matched the local archive and [`release/SHA256SUMS`](../release/SHA256SUMS). A fresh temporary consumer ran `npm install <raw-tarball-url>` and the installed `contextweave index D:\\ContextWeave\\examples\\fixture --json`; it installed 12 packages with zero vulnerabilities and indexed seven files with zero parser issues on Node `v24.22.3`.
- GitHub plugin inspection confirmed pushed artifact commit `33c94fdb8c2909771d4d4cccb13de4834d7e92e6`, matching checksum file, and Actions run [47821159952](https://github.com/Abdul1201/ContextWeave/actions/runs/47821159952). Node 22 and 24 jobs both passed install, tests, and build. Local `npm test` passed 11 files / 64 tests, `npm run build` passed, and `git diff --check` passed.
- `npm view contextweave version --json` returned E404 and `npm whoami` reported no npm authentication, so no npm registry publication was made. GitHub Releases showed no existing release; the browser upload attempt was blocked because Edge's ChatGPT extension lacks `Allow access to file URLs`. No extension permission was changed; the verified package is hosted at the public repository path instead.
- Rechecked the linked official submission form: it publicly lists required identity and workshop date fields as well as project, repo, Evidence Pack, and runnable release fields. The form was not submitted because the user-specific values were not provided; the exact five challenge checkpoint names remain unavailable.

## Full validation rerun — 2026-12-07
- On Node `v24.22.3`, `& 'C:\Program Files\nodejs\npm.cmd' test` passed 11 files / 64 tests; `npm run build` and `git diff --check` passed.
- `scripts/demo.ps1` exited 0 and exercised indexing, reuse, all three benchmark strategies, p-limit dependency inclusion, successful compilation, and the expected budget conflict with no bundle. The script regenerates the checked-in benchmark report; its pre-run SHA-256 was preserved and restored after the demo.
- Two isolated `node dist/cli/index.js benchmark examples/fixture --tasks benchmarks/tasks.json --out <temp-report> --json` runs reproduced digest `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`.
- `npm pack --dry-run --json` listed 36 package files and excluded the repository `release/` directory. No source fix was needed because the full suite and release checks passed.

Public TypeScript declaration retrieval (2026-12-07) is tracked in the [frozen protocol](../../evidence/public-declarations/protocol.md).

Full-checkout parser verification is tracked in the [release verification plan](../../evidence/public-declarations/full-checkout-plan.md).

The three-codebase retrieval and reuse evidence is tracked in the [frozen benchmark protocol](../../evidence/codex-sessions/three-codebase/protocol.md).

## Retrieval mode verification

Compile and dashboard accept `--mode retention` and `--mode aggressive` (default). Retention keeps the full available static expansion for selected task files or emits a budget conflict. Aggressive may prune optional whole files and reports omissions. Dogfooding at 8,000 tokens produced 71.74% savings in aggressive mode. The fixture's expanded p-limit result retained both expected files with 19.51% savings; its task-only comparison saved 45.77% and retained one of two. Savings and completeness depend on the workload and the static graph.

RC4 dashboard and packaged verification are linked from the [RC4 handoff](../../evidence/rc4/README.md).
