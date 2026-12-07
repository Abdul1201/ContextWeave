# 03 — Design: Day 1 CLI workflow

## Intent
Provide a local CLI that can explain where reusable JavaScript/TypeScript code lives and why a declaration is a candidate. The output is evidence for a developer, not a claim that two functions behave the same.

## Approaches considered
- Regex scanning: simple, but fails on nested syntax, comments, generics, and multiline declarations. Rejected because real AST parsing is required.
- Tree-sitter AST queries with supported language grammars: gives concrete syntax nodes and byte/line provenance while tolerating incomplete editor files. Selected.
- TypeScript compiler API only: strong TS semantics but not a single parser path for JavaScript/JSX and unsupported by the explicit Tree-sitter requirement. Could be added later for type resolution.

## Architecture
- `src/parser/`: parser instances and AST extraction for declaration symbols and imports.
- `src/indexer/`: bounded repository file discovery, parse orchestration, and indexed result types.
- `src/reuse/`: deterministic candidate grouping and explanation based on normalized AST shape and compatible signatures.
- `src/cli/`: argument parsing and output formatting; keep it thin and call the shared core.
- `tests/fixtures/`: synthetic TS/JS repositories with duplicated utilities and imports.

## Decisions
- Supported source extensions in this slice: `.ts`, `.tsx`, `.js`, `.jsx`; grammar selection follows the extension.
- Extract declaration nodes from AST node types, not regex. Preserve exact source text and 1-based inclusive line spans. Callable summaries use the AST name and the count of non-extra parameter nodes; comments do not affect arity. Do not remove comments with regex.
- Index top-level variable declarations and class/interface members while excluding function/block-local variables from repository-level retrieval candidates.
- Import edges are syntactic specifiers and remain unresolved until a later resolver stage.
- Walk only regular files under the caller-supplied root, apply root and nested `.gitignore` patterns, skip `.git`, `node_modules`, and common build output directories, and do not follow symlinks. Record exclusion paths/reasons without reading their content. Global Git excludes are not read in this first slice.
- Candidate grouping uses identical SHA-256 fingerprints of canonical Tree-sitter ASTs plus matching kind/signature summaries. Comments and formatting are ignored; identifiers and literals remain. Report source spans. A match is only a reuse candidate.
- Emit JSON on `--json`; default text output includes the ContextWeave name. Exit nonzero for invalid arguments or inaccessible root.
- Never invoke repository scripts or load repository modules while indexing.

## Non-goals
- Type-aware dependency resolution, semantic equivalence, context pruning, token budgets, model API calls, dashboard, and MCP.

## Verification plan
- Unit-test grammar selection, valid/malformed syntax, declaration extraction, import spans/specifiers, duplicate candidates, and stable output.
- Exercise invalid roots and ensure traversal skips `.gitignore`-excluded paths, ignored directories, and symlinks.
- Run `npm test` and `npm run build`; inspect the final diff and package/CLI identity.

## Context compiler design (next module)

### Acceptance criteria
- Add `contextweave compile <root> --task <text> --budget <tokens> [--required <path>] [--json]`.
- Rank seed files deterministically from task-term matches against AST-derived symbol names/signatures and paths; expose why each seed was selected.
- Resolve relative import/export edges only within the authorized, indexed root. Report unresolved or ambiguous local imports; do not guess among multiple matches.
- Expand dependencies, related test/spec files that import selected code, applicable ancestor `AGENTS.md` and `package.json` files, and root `README.md` context.
- Include complete files only. Do not remove comments, imports, directives, or AST syntax. Block a selected source with Tree-sitter issues instead of exporting a malformed excerpt.
- Use `js-tiktoken` `cl100k_base` to count the exact serialized bundle, including task, headings, paths, metadata, and code fences. Count the eligible-repository baseline with the same serializer. Report estimates and reduction; do not call them provider usage or billing.
- On budget overflow or unavailable required context, return a structured conflict and all missing/omitted paths, and omit the bundle string. Never silently drop selected files.
- Report ignored directories, ignored files, symlinks, and unsupported files as omissions; count only supported source and context files in the eligible-repository baseline.
- Run best-effort secret-pattern screening over candidate text. If a candidate looks sensitive, omit that whole file and report only the path/reason; if it is required or the only task match, block bundle output. This is a detector, not a guarantee.
- Support empty queries, invalid budgets, missing required paths, external imports, root escapes, ambiguous extensionless imports, ignored files, malformed files, and deterministic output.

### Design decisions
- Reuse `RepositoryIndex` and its Tree-sitter facts. Extend it with non-serialized in-memory source/context maps rather than creating another parser or filesystem walker.
- Keep only task terms out of source parsing; simple word matching is ranking, not semantic understanding. No embeddings or external model calls in this slice.
- The full baseline and candidate bundle share one serializer and tokenizer. Candidate files are not truncated or pruned; a future AST-pruner must be a separate module with its own syntax-preservation verification.
- `--required` is repeatable and accepts repository-relative files discovered by the safe indexer. Missing/ignored paths are reported explicitly.

### Verification plan
- Add tests for dependency closure, related tests, instruction applicability, unresolved/ambiguous imports, source spans/whole-file preservation, exact token accounting, budget conflicts, missing required files, syntax errors, secret-suspect omission, and stable ordering.
- Test that every emitted source block reparses with zero Tree-sitter issues and all included paths remain under the root.
- Run `npm test`, `npm run build`, `npm ci`, and the built CLI against the demo fixture.

## Reproducible retrieval benchmark design

### Acceptance criteria
- Compare three defined strategies on the same checked-in synthetic fixtures and task prompts: eligible-repository baseline, task-term seed files only, and task-term seeds plus local dependency/test/context expansion.
- Reuse compiler indexing, serialization, and `cl100k_base` counting. Do not add a second token counter or claim model/provider token usage.
- Record each case's strategy, task identifier, input baseline tokens, selected/output tokens, reduction percentage, selected paths/roles, and result status as deterministic JSON. Keep raw results checked in.
- Run from a documented command with no network calls, no randomness, and no target-repository writes beyond the benchmark output artifact.
- Include at least two tasks with different expected relevant files. Validate that task-only and expanded strategies produce valid bundles and that expanded retrieval adds expected dependencies/tests on the fixture.
- Document that this fixture benchmark measures retrieval/token volume only; it does not measure answer quality, latency, cost, or production repositories.

### Design decisions
- Add an explicit retrieval strategy option to the existing compiler core, defaulting to expanded behavior so the CLI contract does not change. Task-only mode reuses task matching and serialization while disabling dependency, test, instruction, and README expansion.
- The benchmark harness invokes the same compiler core for task-only and expanded cases. Its baseline is the compiler's already-tokenized eligible-context estimate for the same index/task.
- Use fixture manifests for stable task IDs and expected path assertions. Avoid duplicating parser, tokenizer, serializer, import resolution, or relevance ranking logic.
- Keep benchmark results labeled synthetic and version the result schema. No quality score is inferred from retrieval size.

### Verification plan
- Unit test strategy selection and deterministic JSON serialization.
- Add benchmark tests asserting strategy ordering, baseline token counts, selected expected paths, and output token counts equal direct encoding of the exact bundle.
- Execute the documented command twice and compare generated JSON byte-for-byte; run `npm test` and `npm run build`.
- Review fixture licensing/provenance, checked-in result freshness, deterministic ordering, and claims in README/evidence documentation.

### CLI benchmark command design — 2026-12-07

#### Acceptance criteria
- Add `contextweave benchmark <repository> --tasks <manifest.json> [--out <report.json>] [--json]` to the public help and installed CLI.
- Accept the checked-in manifest shape (`fixture` label plus `cases`) and reject malformed or oversized manifests before indexing/measurement. Bound case count and field sizes to keep untrusted inputs from creating unbounded benchmark work.
- Reuse `indexRepository` and `runRetrievalBenchmark`; preserve the existing report schema, stable digest, production serializer, tokenizer, timing strategy, and explicit required-path miss reporting.
- `--json` prints the complete schema-v2 report. Optional `--out` writes the same report with exclusive creation and refuses a destination inside the analyzed repository. Do not overwrite an existing file.
- Convert `npm run benchmark` to call the CLI workflow so the npm script and installed binary exercise the same command implementation.
- Add CLI tests for successful JSON/report output, malformed manifests, unknown/missing/duplicate flags, output-root escape prevention, and overwrite refusal.

#### Design decisions
- Keep benchmark measurement pure in `src/benchmark/benchmark.ts`; implement only manifest parsing, indexing orchestration, formatting, and artifact writing in `src/cli/run.ts`.
- Extract the dashboard's existing canonical-parent/root-boundary/exclusive-write logic into one private CLI artifact writer and reuse it for dashboard and benchmark outputs.
- Treat a required-path miss as benchmark evidence, not a command crash. The report must retain the miss and exit normally so experiments can record regressions.
- Keep npm's fixture manifest as the canonical example; `fixture` is a report label and never a filesystem path used to select the repository.

#### Verification plan
- First add failing CLI tests for the command, manifest contract, output boundary, and exclusive create.
- Run focused CLI/benchmark tests; then `npm test`, `npm run build`, `npm run benchmark` twice and compare stable digest/JSON, demo, package dry-run, and `git diff --check`.
- Run the built CLI against a temporary fixture and the checked-in licensed fixture. Confirm no generated artifact is placed within the analyzed repository and no source file changes.

## Model advisor and dry-run routing design

### Acceptance criteria
- Add a pure local routing policy that selects only from caller-supplied model profiles.
- Require task kind (`lookup`, `edit`, `debug`, `design`), reasoning effort (`low`, `medium`, `high`), context token count, and reserved output token count.
- Reject profiles that lack the requested task/effort capability or cannot fit context plus reserved output in their declared context window.
- Select the lowest caller-assigned relative `costRank` among capable fitting models, breaking ties deterministically by model ID. Never fetch model lists/prices or claim the rank is live pricing.
- Return a structured explanation, filtered candidate reasons, and a no-route status when nothing fits; never silently pick a model that violates constraints.
- Add `contextweave route --models <catalog.json> ... [--json]` as a local dry run. It reads the chosen JSON catalog and prints a recommendation; it does not invoke a provider or send task/source content anywhere.
- Validate malformed catalogs, duplicate IDs, invalid ranks/windows/capabilities, invalid token counts, and unknown CLI flags with Vitest coverage.
- Provide a small example catalog and document how users supply and update their own model profiles.

### Design decisions
- Treat context window, task capabilities, reasoning efforts, and relative cost rank as user-provided profile data. Provider/model specifications and prices can change, so do not bake in external current claims.
- Export `recommendModel` as a pure function and keep file reading/CLI formatting in the CLI layer. This makes policy deterministic and usable by future local UI/MCP adapters.
- Cost rank is an ordinal preference supplied by the user, not a price or automatic cost estimate. Tie-break by profile ID for stable output.
- Keep provider execution behind a future explicit adapter and user authorization gate; this milestone only recommends a route.

### Verification plan
- Unit-test context boundary fit, insufficient context, task/effort incompatibility, lower cost-rank selection, deterministic ties, malformed/duplicate profiles, and no-route explanations.
- CLI-test the example catalog JSON output and confirm no provider call path exists.
- Run `npm test`, `npm run build`, and a route dry run; inspect help text, product naming, and docs.

## Local dashboard design (next module)

### Acceptance criteria
- Add `contextweave dashboard <repository> --task <text> --budget <tokens> --models <catalog.json> --task-kind <kind> --reasoning-effort <effort> --output-tokens <n> --out <report.html>`.
- Reuse `indexRepository`, `findReuseCandidates`, `compileContext`, and `recommendModel` data contracts where applicable; do not implement parsing, tokenization, reuse matching, or routing logic again.
- Generate a self-contained HTML file with no CDN, remote fonts, external scripts, or network calls. Show ContextWeave identity, indexed file/symbol counts, reuse candidates with provenance, compile token totals/status and selected paths, and a sample-catalog route recommendation.
- Do not embed source bodies or compiler bundle content. Dynamic strings must be HTML-escaped; the report only displays metadata and evidence already returned by safe local modules.
- Use semantic headings, labeled search, readable tables, visible keyboard focus, and responsive layout. Search filters symbols and reuse candidates without external libraries.
- Require an explicit output file path whose resolved parent exists; reject outputs inside the analyzed repository and refuse overwrite. Keep target analysis read-only.
- Add tests for generated sections, escaping adversarial names/task text, absence of raw source/bundle, output boundary checks, and overwrite refusal.

### Design decisions
- Generate a static artifact rather than start a server. This avoids an HTTP attack surface, service lifecycle, and unexpected network exposure.
- Use inline CSS/JavaScript only and render repository-derived values as escaped text/attributes. Keep HTML generation in `src/dashboard/` and output-path/write policy in the CLI.
- Require task and budget so the report consistently includes context compiler evidence. Use the caller-supplied catalog and route requirements for the recommendation panel; display catalog-derived constraints and clarify that no provider is called.
- On report-generation errors, return a nonzero CLI code and leave the target repository unchanged. Use exclusive file creation so existing reports are not silently replaced.

### Verification plan
- Unit-test dashboard HTML for required semantic sections, data rendering, escaping, source/bundle omission, and search-field presence.
- CLI-test generation to an external temp directory, refusal for output inside the source root, refusal to overwrite, and malformed arguments.
- Run the generated report command, `npm test`, `npm run build`, `npm pack --dry-run`, and the existing demo/benchmark workflows.

## MCP adapter integration plan (documentation scope)
- Future adapter should use a maintained MCP TypeScript SDK after a current protocol/security review and pinned dependency selection.
- Keep transport local over stdio. Do not expose an HTTP listener, connect to provider APIs, or execute analyzed repository code.
- Expose thin tools for repository index, reuse candidates, context compilation, and local model recommendation by delegating to the existing exported core functions.
- Validate and bound tool input, require a caller-authorized repository root, preserve read-only traversal, and return structured status/provenance rather than guessing or suppressing conflicts.
- Treat compile output as sensitive because it can contain selected source. Do not log bundle contents; let the MCP host/user control where results are sent.
- Add protocol integration tests, tool-schema tests, boundary/symlink tests, and host launch documentation before claiming MCP support.

## Aggregate input resource bounds
- Extend `indexRepository` with optional stricter limits, merged with safe finite defaults; caller overrides may lower, never raise, the defaults.
- Reuse the existing indexer traversal and ignore matcher. Replace eager `readdir` arrays with async `opendir` iteration so per-directory allocation is not proportional to entry count.
- Apply defaults for maximum directory entries, eligible files, aggregate source/context bytes, recursion depth, `.gitignore` bytes, and `.gitignore` rules. Check limits before adding paths, reading eligible content, or descending into another directory.
- Preserve the existing 1 MB per-file skip behavior. Report exceeded aggregate limits with a specific error and stop indexing rather than returning a silently incomplete index.
- Tests will use smaller stricter limit values to verify each boundary without creating huge fixtures. No parser, reuse, compiler, or router helper is needed; existing interfaces are sufficient.

## Ranked structural reuse
- Keep current exact normalized-AST groups as `matchType: exact`, score 1.0, and preserve the legacy `findReuseCandidates(index)` API as a wrapper.
- Add `analyzeReuseCandidates(index, { maxComparisons? })` with candidates, performed-comparison count, and truncation status. Limits may tighten but never raise a finite default; cap returned candidates and report truncation.
- Preserve `findReuseCandidates` for source compatibility but throw with guidance to the detailed analyzer if its bounded result is truncated, so the legacy array-only API cannot silently hide incompleteness.
- Tree-sitter emits internal AST features from node kinds and syntax tokens. Identifier and literal contents are normalized; node kinds and anonymous syntax operators remain. Compare feature multisets with Jaccard similarity.

## Licensed retrieval fixture
- Add pinned upstream JavaScript sources under a dedicated subdirectory of the existing offline fixture. Keep source licenses and provenance in adjacent fixture documentation.
- Adapt only p-limit's bare package import to a relative path to the vendored yocto-queue module; note the exact one-line adaptation and source commits.
- Add a manifest case for `pLimit` with the p-limit and queue paths as required context. Existing benchmark runner/compiler behavior remains shared so baseline, task-only, and expanded measurements stay comparable.
- Preserve schema-v2 report structure; the new case is appended to the same fixture report. Update docs with the generated values and label all results as local fixture measurements.

## Runtime compatibility verification
- Use an official, pinned Node 22 Windows x64 archive and verify its SHA-256 before extraction to a temporary directory. Do not alter package metadata or system PATH.
- Invoke the existing npm CLI JavaScript through the explicit Node 22 executable for clean install, tests, and build; repeat using the installed Node 24 executable to restore the workspace dependency tree.
- Record local runtime outcomes only. Remote CI execution remains separate evidence.

## Packed package installation verification
- Use `npm pack --pack-destination <temp>` from the repository after a successful build, then install the tarball into a fresh temporary consumer using explicit pinned Node 24/npm executables.
- Grant install scripts only for the pinned Tree-sitter/esbuild packages listed by the project's native dependency policy; do not run project scripts from the analyzed fixture.
- Invoke the consumer's generated `contextweave` command to index the checked-in fixture as JSON. Verify the command identity, result product name, and successful exit.
- Document separate checkout and local-tarball steps in `docs/installation.md`; do not imply registry publication or remote installation.
- Structural suggestions are individual symbol pairs, require matching declaration kind and parameter arity (both null for non-callables), and use a documented minimum similarity threshold. Exact pairs are excluded from structural duplication.

## Benchmark evidence quality
- Add `repository_baseline` to the shared compiler strategy enum so baseline serialization and token counting use the same production path as retrieval. It selects all safe eligible files and returns normal omission reasons.
- Rename the benchmark manifest path contract to `requiredPaths`. For every strategy, report retained/missing required paths and retention percentage (`null` when none are required), selected files, omission path/reasons, token counts, and status. Do not pass required paths into retrieval because that would force the answer.
- Time a warmup plus five measured compiler runs per strategy with `performance.now()`; report median/min/max milliseconds and sample count. Timing fields vary by run and are not part of the canonical reproducibility digest.
- Compute a SHA-256 reproducibility digest from the stable report payload (case metadata, selected paths/roles, omissions, token/status/retention fields, and bundle hashes), excluding latency and the digest itself.
- Extend standalone dashboard input with optional `--benchmark <report.json>`. Validate the ContextWeave schema and render strategy/token/latency/retention/omission evidence. If absent, state that no benchmark report was supplied. Never silently load the package fixture for an unrelated analyzed repository.
- Update the demo to run the benchmark and print each task's three strategies and results before the existing compile/budget-conflict demonstration.
- Tests cover baseline compilation, required-path manifests/retention per strategy, omissions, repeated latency samples, stable digest across runs, malformed dashboard benchmark data, report escaping, and demo behavior.
- Candidate results add exact/structural match type and exact/compatible signature compatibility. Sort by score descending, exact first on ties, then normalized path and source line. Hide fingerprint/features/arity from user-facing output.
- CLI and dashboard surface score, match type, and search completeness; no output claims behavioral equivalence. Test normalization/operator retention, arity compatibility, ranking stability, caps/truncation, and serialization privacy.
- Verification includes indexer unit tests, full `npm test`, `npm run build`, fixture demo, benchmark determinism, and security diff review. Confirm existing supported code still parses using the shared Tree-sitter parser.

## Ranked structural reuse evidence
- Preserve the current exact normalized-AST grouping as `matchType: exact` with score `1.0`.
- During the existing Tree-sitter symbol traversal, derive an internal ordered multiset of structural edge features. Preserve AST node kinds and syntax operators while normalizing identifier and literal contents; do not parse source with regex or reparse code in the reuse module.
- Derive callable arity directly from the parameter AST node. Structural comparisons are allowed only when declaration kind and callable arity match; non-callable declarations compare only to the same kind with no arity.
- Score compatible structures with multiset Jaccard similarity over AST edge features. This is a syntactic ranking score, not semantic equivalence, type compatibility, or a probability.
- Bound comparisons with a configurable lower-only `maxComparisons` limit and return explicit `comparisonsPerformed`/`truncated` metadata so large repositories never silently imply complete ranking.
- Rank by score descending, exact-match precedence on ties, then stable path and line ordering. Include source locations and a plain explanation for each candidate.
- Keep AST shape/arity fields internal; strip them from index JSON and reuse candidate symbols. CLI and dashboard render score/match type but never internal syntax data.
- Tests cover exact preservation, identifier/comment/literal normalization, operator and arity differences, score ordering, deterministic truncation, and safe evidence display.

## Benchmark security remediation design — 2026-12-07
- Human-readable benchmark fields use a character-wise encoder that renders C0/C1 control code points as visible Unicode escape text. JSON output remains standard JSON serialization.
- Report validation rejects more than 25 cases and more than 1,000 required/retained/missing paths per measurement. It verifies path set consistency and uniqueness.
- Membership and subset checks build sets once and perform linear scans; report byte limits remain a separate CLI boundary.
- Tests cover terminal controls, oversized schema arrays, duplicate path sets, and acceptance of the actual generated report.

## MCP and judge handoff design — 2026-12-07
- Use the official MCP TypeScript SDK v2, local stdio transport, one `compile_context` tool, and the same `indexRepository` / `compileContext` functions used by the CLI. No server-side HTTP endpoint or provider call.
- Accept only bounded repository path, task, budget, and required-path arguments. Let the bounded indexer resolve and enforce in-root traversal; do not execute repository files. Return compile status, file/provenance/token evidence, and the bundle only as a caller-requested MCP result. Never log arguments or context.
- Use the SDK client to initialize, list, invoke, and close a spawned server process. Assert stdout contains protocol frames only and malformed arguments are rejected.
- Document the public challenge's five scoring categories and points, cite the source pages, provide a two-minute demo, and separate protocol verification from real host verification.

## Public runnable package artifact
- Keep npm distribution contents restricted by the existing `package.json` `files` allow-list (`dist`, `README.md`, `LICENSE`).
- Preserve the verified `npm pack` tarball and SHA-256 manifest under a versioned repository `release/` path so judges can install the exact package without npm registry publication.
- Document direct HTTPS installation from `raw.githubusercontent.com`, the Node requirement, and checksum; verify the public URL from a fresh consumer after push.
- Do not upload via a browser flow that requires expanding extension access to local files. Keep the package tarball out of the npm package payload and record the registry-auth limitation separately.

Public TypeScript declaration retrieval (2026-12-07) is tracked in the [frozen protocol](../../evidence/public-declarations/protocol.md).

Full-checkout parser verification is tracked in the [release verification plan](../../evidence/public-declarations/full-checkout-plan.md).

The three-codebase retrieval and reuse evidence is tracked in the [frozen benchmark protocol](../../evidence/codex-sessions/three-codebase/protocol.md).

Retrieval modes expose the existing expanded policy as aggressive and a retention policy that rejects an over-budget full expansion. Verify against the same serializer, static graph and task selection.

RC4 distinguishes candidate size from an emitted bundle. Verify both states through the renderer and installed CLI. See the [frozen comparison](../../evidence/rc4/protocol.md).
