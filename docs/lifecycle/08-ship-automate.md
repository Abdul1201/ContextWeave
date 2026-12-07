# 08 — Ship and Automate

## Local milestone exit criteria
- Clean install from lockfile on supported Node 22+ / 24.
- `npm test` and `npm run build` pass.
- CLI demo and rubric-to-evidence checklist identify measured artifacts and gaps.
- Scoped Conventional Commit proposed and actual local commit reference recorded if committed.

## Automation
- Add CI for clean dependency installation, `npm test`, and `npm run build` after the first CLI slice is verified.
- Release packaging and public publication are out of scope until explicitly requested.

## Status
The latest working tree passes 64 Vitest tests and the TypeScript build under Node 22.23.5 and Node 24.23.0 after clean installs. The current `contextweave-0.1.0.tgz` passed a fresh consumer CLI and packaged-MCP smoke. Benchmark/demo checks and a 42-file zero-finding Codex Security diff review pass. CI has no remote because this checkout has no Git remote; no push or publication was performed.

The compiler milestone satisfies local runtime exit criteria. The success path emits a bundle; the budget-conflict path exits 3 without emitting one. Structural reuse is covered by parser/reuse/CLI/dashboard tests and the demo shows exact and structural candidates. The benchmark has a deterministic offline runner, repeated latency, required-context retention, and a pinned, attributed MIT source sample. Its small fixtures do not establish production performance or answer quality. Routing is a local recommendation only. Dashboard is a standalone report with no server; MCP exposes a read-only compile tool.

The dashboard browser walkthrough now verifies the actual standalone report and symbol-filter interaction using the fixture benchmark. The report was written outside the fixture and does not reference external scripts or stylesheets; remote CI and registry publication remain unverified.

The 2026-12-07 working-tree diff security scan reviewed 21 changed files and found no reportable candidates. Its source-review limitations are recorded in `06-review.md` and the generated report.

The latest dashboard report was regenerated from the current fixture and benchmark and verified in a localhost browser, including the `pLimit` symbol filter. No Git remote is configured; GitHub Actions checks, public repository submission, and publishing remain external/unverified.

The official submission checklist and local Evidence Pack index are now linked from `docs/rubric-to-evidence.md`. Public repository submission still requires the destination URL and explicit push authorization; the local tarball has not been published.
