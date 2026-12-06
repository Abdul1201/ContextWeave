# 05 — Verify

## Required checks
- `npm test` — Vitest unit and CLI contract tests.
- `npm run build` — TypeScript production build and declaration checks.
- Check package name, `contextweave` bin, README commands, CLI banners, and evidence logs for consistent ContextWeave identity.
- Inspect parse error reporting, source line spans, deterministic ordering, root/nested `.gitignore` behavior, ignored directories, symlink behavior, and read-only target handling.

## Results
- Clean dependency installation: `npm ci` passed from the lockfile after the package's native dependency scripts were explicitly allow-listed in `package.json`.
- Unit tests: `npm test` passed, 6 files / 26 tests.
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
