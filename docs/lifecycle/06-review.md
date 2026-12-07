# 06 — Review

## Review checklist
- Benchmark methodology distinguishes measured runtime from deterministic output, assesses required paths without forcing their selection, and keeps synthetic results from implying answer quality or production performance.
- Structural candidates preserve exact-match compatibility, require same kind/arity, expose their score and truncation state, and never imply behavioral equivalence.
- AST parsing and source locations are derived from Tree-sitter nodes.
- No fragile regex parses code or strips comments.
- Reuse output describes evidence and uncertainty; it does not claim equivalent behavior.
- Repository traversal is bounded and read-only; no target commands are executed.
- CLI output and all project-facing logs consistently use ContextWeave identity.
- Tests include malformed source, ignored directories, root boundaries, and misleading matches.
- Remaining limitations and unverified challenge requirements are explicit.

## Status
Reviewed the parser/index/reuse and compiler slices. No blocking defects remain in the tested paths. Global Git excludes, semantic import resolution, dynamic imports/`require`, a comprehensive secret scanner, and behavioral equivalence checks remain outside these milestones and are documented as limits. Reuse output retains the “review independently” warning.

## Structural reuse review — 2026-12-07
- Exact groups remain available and structural suggestions require matching declaration kind and AST-derived parameter count.
- Pair comparisons and returned candidate count are bounded; the API, CLI JSON/text, and dashboard expose completeness/truncation metadata.
- Identifier/literal contents, normalized fingerprints, and internal feature arrays are excluded from CLI and dashboard JSON/HTML surfaces. Syntax tokens and Tree-sitter node kinds are intentionally represented in internal features and summary scores.
- Similarity is syntactic evidence only; review for behavioral compatibility remains a human decision. No parser errors were introduced by this feature because it emits candidates and does not rewrite source.
- A fresh Codex Security diff scan reviewed all 21 changed files and reported zero findings: [security report](C:/Users/shaik/.codex/state/plugins/codex-security/scans/ContextWeave/c9eab53ec5eac7862c3eb8b719a606f04454bee0_20261207T063013Z_30c7d684/report.md). This was a source-level review, not adversarial large-repository, deep-AST, or concurrent-mutation stress testing.

## Licensed benchmark fixture review — 2026-12-07
- `p-limit` and `yocto-queue` source revisions and MIT license texts are recorded with the fixture; p-limit's only source change is its import path for offline local dependency resolution.
- The fixture is indexed and tokenized as source but never imported, executed, or installed as a dependency. Expanded retrieval includes the local queue dependency and reports complete required-path retention.
- A fresh Codex Security working-tree diff scan reviewed 35 files and reported zero findings: [security report](C:/Users/shaik/.codex/state/plugins/codex-security/scans/ContextWeave/c9eab53ec5eac7862c3eb8b719a606f04454bee0_20261207T070903Z_0735fb45/report.md). The scan excluded remote CI, published package installation, and provider integrations; adversarial large-repository, deep-AST, and concurrent-mutation stress were not run.
- Three small tasks are useful for deterministic local comparison but do not establish production latency or answer quality.

## Runtime compatibility review — 2026-12-07
- Both declared Node majors pass a clean lockfile install, the full suite, and build using explicit runtime binaries; no package metadata or lockfile changes were needed.
- Verification covers this Windows x64 workspace. Other operating systems, architectures, and remote CI remain unverified.

## Challenge evidence review — 2026-12-07
- At this historical check, the program page named five build checkpoints without listing them. The current official access/challenge page now publishes the numerical rubric and deadline; see the current audit in `01-understand.md` and `rubric-to-evidence.md`.
- The self-imposed 100/100 target is not represented as an official score, and no unrelated Build Week criteria are substituted.

## Packed package review — 2026-12-07
- A real package tarball installed into a fresh consumer and its generated CLI shim ran successfully; only the four pinned native dependency scripts were approved in the temporary consumer manifest.
- The package contains compiled `dist`, README, and project license. No registry publication or global install was performed.

Compiler review checked ambiguous/unresolved imports, root escapes, required paths, secret-suspect omissions, complete-file budget conflicts, and serialized bundle token accounting. The full serialized bundle is counted, and conflicts omit the bundle. Selection is static and heuristic; whole-file inclusion can over-select, and secret filtering only catches common patterns. No claim of complete secret detection or semantic dependency resolution is made.

Benchmark review confirmed all strategies share the same index, serializer, and tokenizer; task cases and ordering are stable; raw results contain path/count/digest evidence rather than source; and repeated runs are byte-identical. Results are clearly labeled synthetic and make no production or answer-quality claims.

## Dashboard browser review — 2026-12-07
- The actual generated report rendered its repository overview, compilation paths and roles, route recommendation, benchmark evidence, AST symbol table, and reuse table in a local browser. Search filtered the symbol list to the requested declaration while retaining its reuse rows.
- The standalone artifact was generated outside the fixture and had no external script or stylesheet references or `fetch` call in a static artifact check. The page explicitly says source contents are not included. No provider was contacted.
- This was a visual and interaction walkthrough, not a screen-reader audit or browser network-panel capture. Existing dashboard escaping and boundary behavior remains supported by automated tests; no malicious payload was entered into the browser.

## Verification stability review — 2026-12-07
- The initial full-suite failure was a Vitest timeout on the repeat-heavy benchmark contract under worker contention; the isolated case passed in 2.1 seconds. A focused 15-second test timeout addresses the measured runtime variance without changing benchmark behavior. The full default suite, build, and diff whitespace check then passed.

## CLI benchmark review — 2026-12-07
- The command delegates measurement to the existing benchmark engine and indexer; it adds no copy of retrieval, tokenizer, or serializer logic. The task manifest is capped at 1 MB, 25 cases, 1,000 required paths per case, and bounded string lengths.
- Optional report writes canonicalize the output parent, refuse paths inside the analyzed root, and use exclusive creation. Tests verify root-boundary refusal and preservation of existing files.
- The npm fixture wrapper uses the same CLI command, then checks expanded required-path retention before refreshing the checked-in raw report. The CLI itself reports misses instead of suppressing the measurement.
- Full suites/builds passed under clean Node 22 and Node 24 installs. The packed consumer smoke exercised the installed command under Node 26.14.0.

## Current milestone review — 2026-12-07
- Benchmark report has three fixed tasks, identical eligible fixture revisions and `cl100k_base` token accounting across baseline, task-only, and expanded retrieval. The same 100,000-token budget applies to the two retrieval strategies; each sample times only `compileContext` after the in-memory repository index is built. Required-context retention and omission entries are manifest-based selection measurements, not repair correctness.
- Two consecutive `npm run benchmark` invocations yielded the same reproducibility digest, `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`; variable timing fields are excluded by `stablePayload`.
- Protocol test uses the official MCP SDK client and starts the stdio server as a child process. Real Codex CLI `compile_context` call completed successfully with a per-tool approval override and read-only sandbox; an earlier call with `approval_policy="never"` was rejected by the host approval gate.
- Browser tooling could not reopen the existing `file:` dashboard artifact because this environment blocks file-protocol browser access. The earlier local Chrome dashboard walkthrough remains historical evidence; no new visual walkthrough was made in this continuation.
- No Git remote is configured, so GitHub CI could not be associated with this checkout; remote CI remains unverified.
- Codex Security plugin action: diff scan `ce425770-37d9-479e-a589-5921e2fad31f`, complete status, 42/42 review rows closed, 0 candidates/findings. The tool reported model `gpt-6-luna`, effort `high`, and snapshot digest `codex-security-snapshot/v1:sha256:3bf3aa4dadc57c6a4c35502ba99224a11c6a665dc7e66f9e8500919f6cb15e25`. Daybreak access was not granted, but the local scan completed. The generated report is available at `C:/Users/shaik/.codex/state/plugins/codex-security/scans/ContextWeave/c9eab53ec5eac7862c3eb8b719a606f04454bee0_20261207T102102Z_284a61f5/report.md`.

Routing review confirmed recommendations use only caller-supplied profiles, enforce context/output fit, treat cost rank as an ordinal input, expose candidate rejection reasons, and make no provider call or content transfer. Catalog values are user-maintained and are not verified against live provider specifications.

Dashboard review confirmed metadata-only rendering, escaped dynamic values, inline assets, repository-boundary enforcement, and exclusive output creation. The report does not provide source previews; generated HTML may still expose repository paths and task text entered by the user.

Dashboard review must confirm no source or compiled bundle is embedded, all derived text is escaped and rendered safely, there are no remote dependencies, and the selected output cannot mutate the analyzed repository or overwrite existing files.

## Aggregate input hardening review plan
- Confirm directory enumeration is incremental and all recursive, collection, and content-read paths share finite limits.
- Confirm caller-provided limit overrides can only tighten defaults and invalid limits fail before traversal.
- Confirm `.gitignore` is size-bounded before content is read and its rule count is bounded before matcher construction.
- Confirm errors identify the exhausted resource and no silently partial index can reach the compiler.
- Review the final security diff and rerun a scoped security diff scan when supported.

## Aggregate input hardening review results
- The indexer now uses incremental `opendir` iteration; there is no eager per-directory `readdir` array.
- The six defaults are finite and caller overrides can only tighten them. File and aggregate byte budgets are checked before reading eligible source/context content; `.gitignore` size is checked before loading and its rule count before constructing the ignore matcher.
- Limit exhaustion throws a resource-specific error; the indexer does not return a partial result to the compiler.
- Eight focused tests cover each limit category, invalid values, and attempts to raise defaults. Full test/build/demo/benchmark/package checks passed.
- The original offline Standard scan found one Low (CWE-400) finding at `b222708`. The follow-up diff scan reviewed all 9 changed files and found no remaining reportable issue in the bounded-input remediation. It did not include adversarial large-repository or concurrent-mutation stress testing; the byte-limit tests use source files, while the implementation shares one counter across source and context files.

## Ranked structural reuse review plan
- Confirm structural features come from Tree-sitter nodes and comments/identifier/literal normalization is documented.
- Confirm incompatible declaration kinds and callable arities are excluded, scores are labeled as syntactic similarity, and output never suggests behavioral equivalence.
- Confirm comparison caps are visible to callers and all internal AST features remain private.

Public TypeScript declaration retrieval (2026-12-07) is tracked in the [frozen protocol](../../evidence/public-declarations/protocol.md).

Full-checkout parser verification is tracked in the [release verification plan](../../evidence/public-declarations/full-checkout-plan.md).

The three-codebase retrieval and reuse evidence is tracked in the [frozen benchmark protocol](../../evidence/codex-sessions/three-codebase/protocol.md).

## Retrieval policy review

Budget handling is a policy decision over one task selection and dependency graph. Retention gives developers an all-or-conflict contract for the computed expansion. Aggressive gives developers a bounded bundle with explicit omissions. Both preserve exact serialized accounting. Unresolved imports and excluded files remain visible and limit the scope of completeness.
