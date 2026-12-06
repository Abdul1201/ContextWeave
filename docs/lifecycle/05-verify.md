# 05 — Verify

## Required checks
- `npm test` — Vitest unit and CLI contract tests.
- `npm run build` — TypeScript production build and declaration checks.
- Check package name, `contextweave` bin, README commands, CLI banners, and evidence logs for consistent identity.
- Inspect parse error reporting, source line spans, deterministic ordering, root/nested `.gitignore` behavior, ignored directories, symlink behavior, and read-only target handling.

## Results
- Clean dependency installation: `npm ci` passed from the lockfile after the package's native dependency scripts were explicitly allow-listed in `package.json`.
- Unit tests: `npm test` passed, 4 files / 14 tests.
- TypeScript build: `npm run build` passed.
- CLI demo: `node dist/cli/index.js index examples/fixture --json` and `node dist/cli/index.js reuse examples/fixture --json` both exited 0. Index reported 4 source files, 3 symbols, 2 imports, and 0 syntax issues. Reuse reported the intended two-file `normalizeTitle` candidate with provenance.
- Package dry run: `npm pack --dry-run --json` passed and identified package `contextweave@0.1.0` with the `dist/cli/index.js` binary target.
- Naming check: search for `contextweaver`, `context weaver`, `ctxweave`, and `context-weave` returned no matches outside generated/dependency folders.
- During implementation, an incompatible Tree-sitter grammar pair, incorrect TypeScript grammar wrapper selection, an omitted variable symbol, and Vitest fixture discovery were caught and corrected before the final passing run.
- CI workflow is configured for Node 22 and 24; remote workflow execution has not been observed.
