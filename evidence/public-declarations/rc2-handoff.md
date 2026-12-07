# Local ContextWeave 0.1.1-rc.2 judge handoff

**Ship the local candidate after release authorization.** Its installed CLI and MCP agree on the complete p-map v7.0.8 checkout at `bc8380d3097926eb89c9dc96a94bf0d4ddc4bc03`. The run used the frozen `pMapIterable` query, a 16,000-token ceiling and `cl100k_base`.

| Complete p-map checkout | Index status | Selected files | Estimated tokens | Declaration provenance and omissions |
| --- | --- | --- | ---: | --- |
| Published `0.1.1-rc.1` | Failed, exit 1 | Unavailable | Unavailable | Indexing stopped before retrieval. Declaration provenance and omissions are unavailable. |
| Local `0.1.1-rc.2` | Complete, six source files, zero syntax issues | `index.d.ts`, `index.js`, `package.json` | 4,075 | `package.json` field `exports.types` links `index.js` to `index.d.ts`. No omitted dependencies or budget conflict. `test.js` was indexed and left out by task selection. |

The [published CLI failure](full-checkout-rc1.json) and [installed candidate report](full-checkout-rc2.json) contain the individual operations and full omission evidence. The [parser fix](../../src/parser/ast.ts) sizes the Tree-sitter native UTF-16 buffer from the unchanged input plus a terminator. The same JavaScript grammar parses the upstream 38,027-byte `test.js` cleanly. See the [reduction and versions](full-checkout-plan.md) and [Unicode regression test](../../tests/parser.test.ts). A synthetic 1,000,001-byte file was skipped by the existing limit with its exact path and reason reported as an incomplete index through both installed interfaces.

## Evidence chain

1. The original fresh sessions both abstained. The local frozen study at `cbdb685` used the documented `test.js` exclusion for both arms. [Task-only first response](original-trial-a.jsonl) · [Released MCP first response](original-trial-b.jsonl)
2. On that scoped snapshot the compiler had indexed the declaration; expansion missed the explicit package metadata relationship. The [declaration change](../../src/indexer/resolve.ts) retrieved it and recorded provenance. [Frozen scoped comparison](README.md)
3. One fresh rerun on the known task used the earlier exclusion-based candidate bundle. Its first diff applied unchanged and passed acceptance, focused regression, and the upstream suite including 83 AVA tests. [Saved patch](rerun.patch) · [Grader output](grading.txt)
4. An [independently frozen MIT fixture](fixture/) verified retrieval with a separate JavaScript entry and declaration layout, an unrelated declaration control, and a tight-budget omission check. The passing patch is evidence from one known task. The full-checkout run verified retrieval and did not include a coding session.

Supported declaration links are explicit metadata and exact indexed targets. Wildcard and export-array resolution remain outside scope. Standard exclusions and resource limits still apply.

## Reproduce the local installation

Package source revision `11140b0a2688c266a3231100129c9d8b23cfe318`. Tarball `contextweave-0.1.1-rc.2.tgz`, SHA-256 `5627fc2568e1df96953f59b5f6e555559bb15d762892408c28b88f203ce398ba`. The verifier reported Node `v24.22.3`. From the study worktree with Node and npm available, use a fresh output directory:

```powershell
$checkout = 'D:/ContextWeave-Controlled-RC/target'
$out = Join-Path $env:TEMP ('contextweave-rc2-' + [guid]::NewGuid())
New-Item -ItemType Directory "$out/consumer" | Out-Null
npm ci
npm test
npm run build
npm pack --pack-destination $out
Get-FileHash "$out/contextweave-0.1.1-rc.2.tgz"
Push-Location "$out/consumer"
npm init -y
npm install --no-audit --no-fund "$out/contextweave-0.1.1-rc.2.tgz"
Pop-Location
& "$out/consumer/node_modules/.bin/contextweave.cmd" compile $checkout --task pMapIterable --budget 16000 --json
node evidence/public-declarations/verify-rc2.mjs "$out/consumer" $checkout "$out/full-checkout.json"
node dist/cli/index.js benchmark examples/fixture --tasks benchmarks/tasks.json --json --out "$out/fixture.json"
node evidence/ky-study/follow-up.mjs $kyCheckout "$out/ky-matrix.json"
```

Set `$kyCheckout` before the matrix command. The checkout argument must be a clean p-map v7.0.8 checkout. Use a clean Ky checkout pinned to `f9a9f3889752d033f06335868fc44877fca04953` for the matrix command. The release baseline was reproduced with the installed `contextweave@0.1.1-rc.1` binary using the same compile arguments and separately using `index <checkout> --json`.

Verification passed 72 ContextWeave tests and the build. All three [fixture benchmark cases](rc2-fixture-benchmark.json) retained their expected context and reproduced the earlier same-environment digest. All 16 [Ky matrix rows](rc2-ky-matrix.json) matched the declaration candidate apart from timings. Local package installation emitted npm notices about Tree-sitter install-script configuration; the installed native parser, CLI and MCP ran successfully.
