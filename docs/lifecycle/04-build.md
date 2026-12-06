# 04 — Build

## Current task
Current status: local model advisor and dry-run routing policy are implemented and verified. Next module: local read-only dashboard; scope is recorded in `01-understand.md`.

## Before implementation
- [x] Workspace inspected; empty bootstrap workspace confirmed.
- [x] Product, package, and binary identity recorded as ContextWeave / `contextweave`.
- [x] Relevant parser/reuse/compressor/router source folders inspected; they do not exist yet in this fresh repository.
- [x] Design and acceptance criteria recorded in `03-design.md`.
- [x] Parser and index implementation.
- [x] Reuse candidate and CLI implementation.
- [x] Vitest coverage, including malformed input, nested/root `.gitignore`, symlink boundary, ignored directories, budgeted file size, and misleading matches.
- [x] README, security/architecture docs, and an original synthetic fixture.
- [x] Record first CLI verification in `05-verify.md` and `evidence/model-discipline-log.md`.
- [x] Implement safe local static import resolution and whole-file compiler serialization.
- [x] Include dependency closure, related tests, applicable instructions/manifests, and required paths.
- [x] Add token/budget accounting and best-effort secret-suspect omission with focused tests.
- [x] Add a repeatable CLI demo for success and budget-conflict paths.
- [x] Update architecture, security, README, lifecycle evidence, and model-discipline log.
- [x] Compare repository baseline, task-only retrieval, and expanded retrieval using shared compiler accounting.
- [x] Add a fixed task manifest, deterministic benchmark runner, raw report, and reproduction documentation.
- [x] Verify expected fixture paths and byte-identical report generation across repeated runs.
- [x] Add pure model recommendation policy with capability, effort, context, and caller-ranked cost constraints.
- [x] Add local JSON/text `route` CLI, example model catalog, no-route errors, and policy tests.
- [x] Verify recommendation output and document that no provider is invoked.
