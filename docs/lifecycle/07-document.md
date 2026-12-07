# 07 — Document

## Required documents
- `README.md`: product, install, supported runtimes, CLI examples, sample output, and Codex collaboration account.
- `docs/architecture.md`: parser/index/reuse boundaries and data flow.
- `docs/security.md`: read-only analysis, traversal boundaries, ignored files, secret handling, and command execution policy.
- `docs/installation.md`: clean checkout install, supported runtime evidence, local tarball installation, and publication limits.
- Lifecycle records and `evidence/model-discipline-log.md` with real verification outcomes.

## Status
README, architecture, security, installation guide, benchmark methodology/results, dashboard guide, rubric-to-evidence checklist, and repeatable fixture demo are present. Structural reuse documentation now covers exact and structural candidate scores, compatibility, bounded search, and truncation. The official public judging criteria are documented in the checklist; benchmark figures are small-fixture token-volume results only, and no judge score is predicted.

`evidence/README.md` is the Codex Evidence Pack index for all eight lifecycle stages, model-discipline records, benchmark and MCP verification, the defensive review, and local package proof. The public repository is available at `https://github.com/Abdul1201/ContextWeave`; challenge-form submission and npm publication remain unverified. Unobserved model details remain unobserved.

Compiler documentation now describes CLI syntax, retrieval behavior, tokenizer accounting, omission/conflict statuses, and security limitations. The fixture demo runs index, exact and structural reuse, successful compile, and budget conflict paths. The docs distinguish those demo results from the three-strategy retrieval benchmark.

Dashboard documentation explains the static report command, included metadata, safe output path, and source/bundle omission in README and `docs/dashboard.md`. `docs/mcp-integration-plan.md` records the implemented read-only MCP compile tool and separates protocol from Codex host evidence.

`docs/benchmarks.md`, the README benchmark command, task manifest, and raw JSON define each retrieval strategy, fixture provenance, reproduction command, result interpretation, and limits on what token-volume measurements establish.

The benchmark workflow is exposed by `contextweave benchmark`; `npm run benchmark` now delegates measurement to that same CLI command and retains the fixture regression check.

`docs/installation.md` records clean Node 22/24 setup and local tarball consumer smoke tests; it does not imply npm publication. The dedicated guide and README were reviewed alongside the installed package command.

The generated dashboard was opened in a local browser and its overview, compile selection, route, benchmark, AST symbol filter, and reuse evidence were inspected. `docs/lifecycle/05-verify.md` records the command, observed counts, and verification limits.

README, `examples/models.json`, `docs/architecture.md`, and `docs/security.md` describe catalog schema, CLI dry-run syntax, caller responsibility for profile freshness, selection reasoning, and the absence of provider execution.

`docs/demo.md` provides the timed judge script and clean-install handoff. The benchmark table reflects the latest recorded local medians; repeat timings vary while the content digest remains stable. Official public criteria and remaining private/invite-only details are separated in `docs/rubric-to-evidence.md`.

Dashboard documentation explains the static report command, included metadata, safe output path rule, and source/bundle omission in README and `docs/dashboard.md`.
