# Public TypeScript declaration retrieval

Candidate compiler revision `4328d36429c0d323f10269edf5a63e0e2303d35b` starts from release `v0.1.1-rc.1` at `b6adbef00a7cdd7a46cba585b44aed4be03ef550`.

| p-map v7.0.8 at 16,000 tokens | Selected files | Estimated tokens | Patch produced | Patch passed |
| --- | --- | ---: | --- | --- |
| Published expanded retrieval and original coding trial | `index.js`, `package.json` | 2,640 | No, insufficient context | No patch to grade |
| Local candidate, post-fix rerun on the known task | `index.d.ts`, `index.js`, `package.json` | 4,075 | Yes | Yes |

Both retrieval runs used the frozen `pMapIterable` query, `cl100k_base`, the same pinned revision and the original `/test.js` exclusion. The published compiler reproduced the original MCP bundle size and selection. The local candidate records `index.js → index.d.ts` through `package.json` field `exports.types`. See [released metadata](p-map-released.json) and [candidate metadata](p-map-candidate.json).

## Diagnosis and scope

Discovery accepts `.d.ts` through the `.ts` extension. Tree-sitter parsed the declaration with zero issues. The index contained the file and symbols including `IterableOptions`, but no `pMapIterable` symbol. The package manifest was retained as context text. The first lost link was candidate selection, where expansion followed AST imports and did not use the explicit manifest pairing. The assembler therefore never received the declaration.

The candidate uses explicit types targets in exact package exports and supports the root `types` or `typings` field. It resolves links against already indexed paths, rejects path escapes and leaves wildcard and export-array resolution outside scope. It adds the declaration as an optional candidate with provenance and reports an unavailable target or a budget omission against its entry point. Bundle accounting uses the existing full serializer.

On the full pinned checkout, the release and candidate both exited 1 with `ContextWeave: Invalid argument`. It originates in Tree-sitter's string-input parser for the 38,027-character `test.js`. The same text parsed cleanly in a callback-input probe. The parser error aborts indexing for the full checkout. It did not cause the declaration omission on the scoped checkout, where the declaration was already indexed.

## Verification

- [Frozen protocol](protocol.md) and [independent MIT fixture](fixture/) at `4ccee2d`. Its conditional export pairs `lib/entry.js` with `contracts/label.d.ts`. The candidate retained that declaration and left out `contracts/unrelated.d.ts`. At 70 tokens it retained the entry in 67 estimated tokens and reported the declaration omission. Missing target, packages without declarations, escaping paths and task-only behavior were checked.
- The new focused test failed against the release source before the fix. After the fix, `npm test` passed 70 tests, `npm run build` passed, and `git diff --check` passed.
- The [Ky matrix](ky-matrix.json) covers both tasks at 40,000, 16,000, 8,000, and 4,000 tokens. Candidate status, token counts, relevance, and dependency omissions reproduced the tagged evidence. The 8,000-token `parseJson` result still retains one of two relevant files.
- The [fixture benchmark](fixture-benchmark.json) retained all expected paths in all three expanded cases. A fresh published-package baseline and candidate had the same digest, `5a71fafa73b80b0b39c076efab07c8cb3c9f246fa15aa41af5502aa33770468e`. The historical checked-in digest is different from both fresh runs.
- `npm pack` and a fresh `npm install <tarball>` succeeded. The local `contextweave-0.1.1-rc.1.tgz` SHA-256 is `eb46fcd4c2fc955b9f8d6f66845a232675027c46dc9707ca2140e11f2d81f606`. The packaged CLI `compile <scoped-p-map> --task pMapIterable --budget 16000 --json` and MCP `compile_context` with the same repository, task, and budget returned identical results. This tarball is a local test artifact and uses the published version string.

## Post-fix coding rerun

One fresh session received only the frozen coding prompt and candidate MCP bundle. The bundle SHA-256 was `950e8ccdeae2cd477a6fe6a2da74b02324e7d2a204c3f682f7c7bf499e4dcce`. The session used the original empty-directory protocol with requested `gpt-6.2-sol`, medium effort, and a 180-second limit. The effective backend settings and OS-level isolation were unverified. The [sanitized first response](rerun.jsonl) contains no tool events. The [saved diff](rerun.patch) is the first answer, with a terminating newline for the patch file. It applied with plain `git apply`. The [grader output](grading.txt) records the original acceptance check, focused regression, and upstream suite.

Recommend shipping the narrow retrieval change after normal release review. The independent fixture supports the retrieval behavior across two layouts. The passing patch is one post-fix rerun on a known task. It does not establish a general coding-outcome improvement.
