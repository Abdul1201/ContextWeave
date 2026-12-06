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
Reviewed the first CLI slice. No blocking defects remain in the tested path. Global Git excludes, semantic import resolution, dynamic imports/`require`, a comprehensive secret scanner, and behavioral equivalence checks remain outside this milestone and are documented as limits. Reuse output retains the “review independently” warning.
