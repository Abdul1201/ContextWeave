# ContextWeave 0.1.1-rc.1 local release handoff

Built from `244932758eaa350a5e9dadc672d3dd98a2cd1669` on local branch `release/v0.1.1-rc.1`. The branch contains tested compiler commit `fa1511b2c8112735a8b616c0e93c37c1869e6283` and benchmark evidence commit `054c02edbd7b3e6ab8a597e1b4cc89a3c45f83e5`. Verification used Windows x64, Node `v24.22.3`, npm `11.21.3`, and Ky v1.7.5 pinned to `f9a9f3889752d033f06335868fc44877fca04953`.

## Artifact and verification

- File `contextweave-0.1.1-rc.1.tgz`.
- SHA-256 `71f963fa6fb65814545d457bc463026bfe45b43fdf1025d2363703bfbb5d95fd`.
- `npm version 0.1.1-rc.1 --no-git-tag-version`, `npm test` (67/67), `npm run build` and `npm pack --json --pack-destination <artifact-directory>` completed. The 36-file tarball includes the compiled CLI and MCP entry points, README and license. It excludes source, tests, evidence, and archived releases.
- Installed the actual tarball with `npm install $candidateTarball` in a new consumer using the pinned native dependency allow-list from the [installation guide](../../docs/installation.md). npm added 12 packages and reported zero vulnerabilities.
- The [package verifier](verify-package.mjs) independently invoked the installed CLI entry point and installed stdio MCP server at both budgets. The entire compile result matched across CLI and MCP, including paths, roles, token estimates, bundle, omissions, and omitted dependency edges. The Windows npm shim also ran the [documented candidate demo](../../docs/demo.md).

| Installed surface | `parseJson` budget | Estimated bundle tokens | Selected files | Omitted files | Distinct omitted local import edges |
|---|---:|---:|---:|---:|---:|
| CLI JSON and MCP | 16,000 | 15,898 | 21 | 29 | 2 |
| CLI JSON and MCP | 8,000 | 7,075 | 5 | 45 | 14 |

At 8,000 the installed CLI prints omitted importers, targets and reasons on stderr, while stdout remains the exact counted bundle. MCP returns the same information in `omittedDependencies`. The HTML verifier checked all 14 rows. The in-app browser also rendered the omissions table next to the ready status and displayed `source/index.ts` importing `source/core/Ky.ts` with the reason “omitted to fit token budget.” These are resolved local imports from selected files and do not use the benchmark's relevance manifest.

Installed fixture demo checks verified the two reuse source locations, all three benchmark tasks with digest `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`, fixture compile at 1,821 → 214 estimated tokens, dashboard with benchmark evidence, and the one-token conflict with exit 3 and no bundle. The 40,000-budget installed Ky run also returned 16,991 tokens and both evaluated production files.

To repeat the packaged CLI and MCP checks after installation:

```powershell
node evidence/ky-study/verify-package.mjs $consumerDirectory $kyCheckout
```

## Submission copy

> ContextWeave is a local JavaScript and TypeScript context compiler that uses Tree-sitter to find reusable declarations and select dependency context for Codex. On the pinned Ky v1.7.5 `parseJson` retrieval task, the candidate reduced the 40,000-budget bundle from 34,619 to 16,991 estimated tokens while retaining both evaluated production files. At a 16,000-token cap, v0.1.0 returned a conflict and the candidate retained both files in 15,898 tokens. At 8,000 it retained one of the two files in 7,075 tokens and reported the omitted local imports and their reasons. The installed CLI and MCP agreed at both smaller budgets. These results measure retrieval. In the separate coding study, both patches passed the acceptance test after equal fallback access.

See the [full two-task, four-budget matrix](follow-up.md) and [original coding study](README.md).

## Publication checklist

- Existing runnable URL in the submission form and public docs: [v0.1.0 tarball](https://raw.githubusercontent.com/Abdul1201/ContextWeave/main/release/contextweave-0.1.0.tgz). After approval, add the candidate to the same repository directory and replace the form's runnable URL with `https://raw.githubusercontent.com/Abdul1201/ContextWeave/main/release/contextweave-0.1.1-rc.1.tgz`.
- Add the candidate's entry to the [public checksum manifest](https://raw.githubusercontent.com/Abdul1201/ContextWeave/main/release/SHA256SUMS), retaining the v0.1.0 entry.
- Refresh the release references at the [repository README](https://github.com/Abdul1201/ContextWeave/blob/main/README.md), [installation guide](https://github.com/Abdul1201/ContextWeave/blob/main/docs/installation.md), [demo guide](https://github.com/Abdul1201/ContextWeave/blob/main/docs/demo.md), [rubric checklist](https://github.com/Abdul1201/ContextWeave/blob/main/docs/rubric-to-evidence.md) and [Evidence Pack](https://github.com/Abdul1201/ContextWeave/blob/main/evidence/README.md). The repository and Evidence Pack form URLs themselves can stay the same.
- The planned [candidate handoff URL](https://github.com/Abdul1201/ContextWeave/blob/main/evidence/ky-study/local-release.md) and [matrix URL](https://github.com/Abdul1201/ContextWeave/blob/main/evidence/ky-study/follow-up.md) require publication before sharing.
