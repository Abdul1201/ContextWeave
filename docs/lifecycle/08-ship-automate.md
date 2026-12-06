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
The package passes local clean install, 40 Vitest tests, TypeScript build, the repeatable CLI demo, and `npm pack --dry-run`; CI is configured but has not run on a remote provider. No publication, push, or release was requested or performed.

The compiler milestone satisfies local exit criteria. The success path emits a bundle; the budget-conflict path exits 3 without emitting one. The benchmark milestone has a deterministic offline runner and checked-in raw results. Routing is a local recommendation only. Dashboard is a standalone report with no server; MCP is documented as a future adapter only.
