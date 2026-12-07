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

- [Two-minute demo and judge questions](../docs/demo.md)
- [Benchmark method, strategy results, task manifests, and stable content digest](../docs/benchmarks.md) and [`benchmarks/results/contextweave-fixture.json`](../benchmarks/results/contextweave-fixture.json)
- [Clean install, local tarball checksum/package contents, consumer CLI, and MCP package smoke](../docs/installation.md)
- [Versioned public runnable tarball](../release/contextweave-0.1.0.tgz) and [`SHA256SUMS`](../release/SHA256SUMS)
- [Rubric mapping and official submission checklist](../docs/rubric-to-evidence.md)
- [Security review and known limitations](../docs/security.md) and [lifecycle review](../docs/lifecycle/06-review.md)

The benchmark compares repository baseline, task-only retrieval, and dependency-aware retrieval on the same three fixture tasks using `cl100k_base`, production serialization, and a 100,000-token budget. Its current content digest is `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`; variable local latency samples are excluded. Retained paths measure context selection and do not establish repair correctness.

MCP protocol-level smoke and a real Codex CLI invocation are separate verification results in `05-verify.md`. The dashboard has a current localhost browser walkthrough recorded there. Codex Security's completed diff review covered 42 files and reported zero candidates/findings; the generated report is referenced in `05-verify.md` and `model-discipline-log.md`.

## Submission readiness

- Local Git history, `AGENTS.md`, lifecycle records, the model log, benchmark, demo, and local runnable tarball are present.
- No Git remote is configured. A public repository, remote CI run, and public release URL are not claimed. Pushing requires the user's repository URL and explicit authorization.
- The published rubric is mapped, but the judge score, invite-specific workshop date, exact checkpoint names, and submission form fields are not known. No 100/100 prediction is made.
