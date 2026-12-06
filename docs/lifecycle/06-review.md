# 06 — Review

## Review checklist
- AST parsing and source locations are derived from Tree-sitter nodes.
- No fragile regex parses code or strips comments.
- Reuse output describes evidence and uncertainty; it does not claim equivalent behavior.
- Repository traversal is bounded and read-only; no target commands are executed.
- CLI output and all project-facing logs consistently use ContextWeave identity.
- Tests include malformed source, ignored directories, root boundaries, and misleading matches.
- Remaining limitations and unverified challenge requirements are explicit.

## Status
Reviewed the parser/index/reuse and compiler slices. No blocking defects remain in the tested paths. Global Git excludes, semantic import resolution, dynamic imports/`require`, a comprehensive secret scanner, and behavioral equivalence checks remain outside these milestones and are documented as limits. Reuse output retains the “review independently” warning.

Compiler review checked ambiguous/unresolved imports, root escapes, required paths, secret-suspect omissions, complete-file budget conflicts, and serialized bundle token accounting. The full serialized bundle is counted, and conflicts omit the bundle. Selection is static and heuristic; whole-file inclusion can over-select, and secret filtering only catches common patterns. No claim of complete secret detection or semantic dependency resolution is made.

Benchmark review confirmed all strategies share the same index, serializer, and tokenizer; task cases and ordering are stable; raw results contain path/count/digest evidence rather than source; and repeated runs are byte-identical. Results are clearly labeled synthetic and make no production or answer-quality claims.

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
