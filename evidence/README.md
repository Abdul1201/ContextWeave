# ContextWeave Codex Evidence Pack

Prepared 2026-12-07 for the one-month Build with Codex challenge. This index links the project's stage records and reproducible artifacts. The public source repository is [Abdul1201/ContextWeave](https://github.com/Abdul1201/ContextWeave); challenge-form submission and any judge score are unverified.

## Eight lifecycle stages

| Stage | Evidence |
|---|---|
| 01 — Understand | [Problem, constraints, challenge source audit, and acceptance criteria](../docs/lifecycle/01-understand.md) |
| 02 — Plan | [Milestones, scope, sequencing, and acceptance plan](../docs/lifecycle/02-plan.md) |
| 03 — Design | [Architecture, data boundaries, benchmark contract, dashboard, and MCP design](../docs/lifecycle/03-design.md) |
| 04 — Build | [Implementation milestones and completed slices](../docs/lifecycle/04-build.md) |
| 05 — Verify | [Tests/build, benchmark reproduction, demo, browser, MCP, package, and runtime results](../docs/lifecycle/05-verify.md) |
| 06 — Review | [Engineering/security review, limitations, and findings](../docs/lifecycle/06-review.md) |
| 07 — Document | [Documentation inventory and handoff state](../docs/lifecycle/07-document.md) |
| 08 — Ship and Automate | [CI, package, local commits, and external release status](../docs/lifecycle/08-ship-automate.md) |

## Model and reasoning-effort record

[`model-discipline-log.md`](model-discipline-log.md) is the canonical timestamped record of lifecycle stage, task, reasoning tier, rationale, observed model/effort, and verification result. It records `Unobserved` where the host did not expose the model or effort. The Codex Security plugin scan explicitly reported `gpt-6-luna / high` for the scan runtime; that observation is not attributed to implementation work.

## Reproduction and engineering evidence

- [Ky coding comparison](ky-study/README.md) with the frozen protocol, Codex transcripts, saved patches and grading commands that require no model call
- [Ky retrieval follow-up](ky-study/follow-up.md) with a release-to-candidate comparison at four budgets, exact selection attribution, and reproduction instructions
- [Local 0.1.1-rc.1 handoff](ky-study/local-release.md) with checksum, installed CLI and MCP parity, dashboard verification, and submission copy

- [Two-minute demo and judge questions](../docs/demo.md)
- [Benchmark method, strategy results, task manifests, and stable content digest](../docs/benchmarks.md) and [`benchmarks/results/contextweave-fixture.json`](../benchmarks/results/contextweave-fixture.json)
- [Clean install, local tarball checksum/package contents, consumer CLI, and MCP package smoke](../docs/installation.md)
- [Versioned public runnable tarball](../release/contextweave-0.1.0.tgz) and [`SHA256SUMS`](../release/SHA256SUMS)
- [Rubric mapping and official submission checklist](../docs/rubric-to-evidence.md)
- [Security review and known limitations](../docs/security.md) and [lifecycle review](../docs/lifecycle/06-review.md)

The benchmark compares repository baseline, task-only retrieval, and dependency-aware retrieval on the same three fixture tasks using `cl100k_base`, production serialization, and a 100,000-token budget. Its current content digest is `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`; variable local latency samples are excluded. Retained paths measure context selection and do not establish repair correctness.

MCP protocol-level smoke and a real Codex CLI invocation are separate verification results in `05-verify.md`. The dashboard has a current localhost browser walkthrough recorded there. Codex Security's completed diff review covered 42 files and reported zero candidates/findings; the generated report is referenced in `05-verify.md` and `model-discipline-log.md`.

## Submission readiness

- Public repository: [Abdul1201/ContextWeave](https://github.com/Abdul1201/ContextWeave). The judge-facing handoff is published in commit [`57f1e1c`](https://github.com/Abdul1201/ContextWeave/commit/57f1e1cb6698a35171b1d19d1f0c61542cdb543c); its GitHub Actions run [47829213715](https://github.com/Abdul1201/ContextWeave/actions/runs/47829213715) completed successfully.
- Runnable release: [`contextweave-0.1.0.tgz`](https://raw.githubusercontent.com/Abdul1201/ContextWeave/main/release/contextweave-0.1.0.tgz), SHA-256 `bc0389d1135471a704da42408e88a1e3cc0a5b2ea9f2a5761d54c75fe8f6e00b`. Fresh-consumer CLI/MCP checks are recorded in the installation and lifecycle docs. It is a GitHub-hosted tarball, not an npm registry publication.
- The official [submission form](https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform) lists required email, name, Codex account email, workshop attendance date, project title, repository, Evidence Pack, and live/runnable release fields. The participant and workshop values were not supplied; the form has not been submitted. The invite-specific session date, slot, joining link, and exact five checkpoint names are unavailable. The judge score remains unverified; no 100/100 prediction is made.
