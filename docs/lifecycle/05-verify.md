# 05 — Verify

## Required checks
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
- MCP currently has a design plan only; no protocol tests or runtime support are claimed.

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
