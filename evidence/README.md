# ContextWeave Codex Evidence Pack

Prepared 2026-12-07 for the one-month Build with Codex challenge. This index links the project's stage records and reproducible artifacts. The public source repository is [Abdul1201/ContextWeave](https://github.com/Abdul1201/ContextWeave); challenge-form submission and any judge score are unverified.

## Release handoff for v0.1.1-rc.3

[Reproduce the RC3 retrieval mode demo](rc3-mode-demo.md), including installed CLI and dashboard commands and the exact source revision.

## Release handoff for v0.1.1-rc.2

The installed RC2 CLI and MCP indexed the complete p-map v7.0.8 checkout and emitted the same three-file bundle at 4,075 estimated tokens under a 16,000-token ceiling. Start with the [RC2 judge handoff](public-declarations/rc2-handoff.md) for the install commands, full-checkout comparison, and earlier scoped Codex patch evidence. The Ky walkthrough below remains available as a separate study.


## Start here in two minutes

1. **0:00–0:25** — A developer needs enough context to change Ky's custom JSON parser without carrying the whole repository. Start with the documented requirement and the two affected production files. [Developer need and test](ky-study/README.md#developer-need-and-acceptance)
2. **0:25–0:50** — See the recorded `compile_context` call, the import path it followed, and the separate coding trials. Both patches passed after equal access to the files needed for editing. [MCP request and provenance](ky-study/README.md#retrieval-and-provenance)
3. **0:50–1:20** — On Ky v1.7.5 `parseJson`, v0.1.0 conflicted at 16,000 tokens. The candidate emitted 15,898 estimated tokens with both evaluated files. At 40,000, it reduced the bundle from 34,619 to 16,991 tokens (50.9%). At 8,000, it emitted 7,075 tokens with one evaluated file and reported 14 omitted local import edges. [Full retrieval matrix](ky-study/follow-up.md#measured-trade-off)
4. **1:20–2:00** — Install the prerelease tarball, show the 16,000-token result, then show the omitted import at 8,000. [Installed demo commands](../docs/demo.md#candidate-demo-using-the-installed-cli) · [GitHub prerelease](https://github.com/Abdul1201/ContextWeave/releases/tag/v0.1.1-rc.1)

## Rubric and primary evidence

The weights below are from the [official challenge rubric](https://www.geeksforgeeks.org/build-with-codex-access-code).

| Criterion | Weight | Primary evidence |
|---|---:|---|
| Lifecycle Coverage and Depth | 30 | [Follow-up protocol](ky-study/follow-up-protocol.md) links the bounded task to a selection decision, four budgets and an independent second task. [Release handoff](ky-study/local-release.md) records the implementation revision and verification pipeline. |
| Codex Capability Use and Fit | 25 | [Ky coding comparison](ky-study/README.md) links the real MCP request, retrieved paths, two Codex patches, and grading results. It records the blocked editing attempt and output-only fallback. |
| Model and Reasoning-Effort Discipline | 20 | [Frozen protocol](ky-study/protocol.md) records why the coding task used medium effort and routine documentation suited lower effort. [Attempt history](ky-study/README.md#model-settings-and-attempts) distinguishes requests from runtime evidence. |
| Working Result and Engineering Craft | 15 | [Packaged verification](ky-study/local-release.md#artifact-and-verification) records the tested source revision, installed CLI/MCP parity, fixture digest, and the dashboard's omitted import. [Release-branch Actions](https://github.com/Abdul1201/ContextWeave/actions?query=branch%3Arelease%2Fv0.1.1-rc.1) shows the revision each run tested. |
| Problem Worth Solving and Originality | 10 | [Ky evidence](ky-study/README.md#external-comparison) compares task-only retrieval and pinned Repomix packing on the same snapshot. The coding trial measures a separate outcome under equal fallback access. |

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
- [0.1.1-rc.1 judge handoff](ky-study/local-release.md) with checksum, installed CLI and MCP parity, dashboard verification, and submission copy

- [Two-minute demo and judge questions](../docs/demo.md)
- [Benchmark method, strategy results, task manifests, and stable content digest](../docs/benchmarks.md) and [`benchmarks/results/contextweave-fixture.json`](../benchmarks/results/contextweave-fixture.json)
- [Clean install, local tarball checksum/package contents, consumer CLI, and MCP package smoke](../docs/installation.md)
- [Versioned public runnable tarball](../release/contextweave-0.1.0.tgz) and [`SHA256SUMS`](../release/SHA256SUMS)
- [Rubric mapping and official submission checklist](../docs/rubric-to-evidence.md)
- [Security review and known limitations](../docs/security.md) and [lifecycle review](../docs/lifecycle/06-review.md)

The benchmark compares repository baseline, task-only retrieval, and dependency-aware retrieval on the same three fixture tasks using `cl100k_base`, production serialization, and a 100,000-token budget. Its current content digest is `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`; variable local latency samples are excluded. Retained paths measure context selection and do not establish repair correctness.

MCP protocol-level smoke and a real Codex CLI invocation are separate verification results in `05-verify.md`. The dashboard has a current localhost browser walkthrough recorded there. Codex Security's completed diff review covered 42 files and reported zero candidates/findings; the generated report is referenced in `05-verify.md` and `model-discipline-log.md`.

## Submission readiness

- Public repository [Abdul1201/ContextWeave](https://github.com/Abdul1201/ContextWeave) and [release-pinned Evidence Pack](https://github.com/Abdul1201/ContextWeave/blob/v0.1.1-rc.1/evidence/README.md).
- Runnable prerelease [tarball](https://github.com/Abdul1201/ContextWeave/releases/download/v0.1.1-rc.1/contextweave-0.1.1-rc.1.tgz) and [checksums](https://github.com/Abdul1201/ContextWeave/releases/download/v0.1.1-rc.1/SHA256SUMS). See the [handoff](ky-study/local-release.md) for the package source and installed verification.
- The official [submission form](https://docs.google.com/forms/d/e/1FAIpQLScmhNGybHj5MBDIqfYy_u_bZWBR7xec9_VbiInaSVbRYESVjg/viewform) lists required email, name, Codex account email, workshop attendance date, project title, repository, Evidence Pack, and live/runnable release fields. The participant and workshop values were not supplied; the form has not been submitted. The invite-specific session date, slot, joining link, and exact five checkpoint names are unavailable. The judge score remains unverified; no 100/100 prediction is made.

## Local RC4 candidate

[RC4 judge handoff](rc4/README.md) links the frozen four-arm trial, model evidence, and installed dashboard verification.
