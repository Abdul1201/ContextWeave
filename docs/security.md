# ContextWeave security notes

## Current protections

- Repository analysis reads files only; ContextWeave does not import or execute repository code or scripts.
- The caller supplies the root. Child traversal skips symlinks/junctions and checks resolved paths remain inside the root. Directory entries are enumerated incrementally.
- Root and nested `.gitignore` rules are applied. `.git`, `node_modules`, common build directories, symlinked ignore files, and files larger than 1 MB are skipped.
- Indexing defaults cap the walk at 50,000 entries and 128 directory levels, eligible source/context files at 10,000, aggregate source/context content at 16,000,000 bytes, and each `.gitignore` at 256,000 bytes and 10,000 non-empty rules. Library callers can set stricter per-run limits; overrides cannot raise these defaults.
- File discovery records symlinks, Git-ignored paths, default-excluded directories, unsupported files, and oversized files as omissions without reading their contents.
- Only `.js`, `.jsx`, `.ts`, and `.tsx` files are parsed. Unsupported files such as `.env` are not read as source.
- CLI summaries include symbol signatures and provenance, not source bodies or the internal AST fingerprint. Signatures intentionally omit parameter text and literal defaults; fingerprints are SHA-256 hashes of canonicalized AST structure.
- The compiler screens candidate text for several common private-key and API-token formats. It withholds a whole suspected file or task value and never prints the matched secret. This best-effort check can miss secrets and can flag non-secret examples.
- Source text is held in memory by the repository index for local compilation. The CLI does not serialize that map directly; the compiler emits only selected files after safety and syntax checks.
- The `route` command reads a caller-selected JSON model catalog and applies local policy only. It makes no network requests, executes no provider, and does not send task or source content to a service.
- The dashboard emits metadata-only standalone HTML with escaped dynamic strings, no source bodies/bundles, and no remote resources. Its output must resolve outside the analyzed root, requires an existing parent directory, and uses exclusive creation to avoid overwrites.

## Limits

- Global Git excludes and `.git/info/exclude` are not read in this version.
- Symbol names and file paths can themselves contain sensitive text; users should choose an authorized repository and review exported paths before sharing output.
- There is no comprehensive secret scanner or redaction engine. Do not treat CLI output as guaranteed secret-free.
- Tree-sitter can report malformed input and still return partial syntax; syntax issues are surfaced with locations.
- Reuse groups are syntactic candidates only. A human must verify behavior independently.

## Security review

- An offline source review of revision `b222708` identified one Low-severity local availability finding (CWE-400) for missing aggregate input bounds. The working-tree remediation adds incremental traversal and finite limits. A scoped offline diff scan against that revision reviewed all 9 changed files and returned zero findings.
