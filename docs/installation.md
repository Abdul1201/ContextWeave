# ContextWeave installation

## Requirements

- Node.js 22.12 or newer and npm.
- The checked-in lockfile and the pinned native Tree-sitter packages are used by `npm ci`.

Clean lockfile installs, tests, and builds passed on Windows x64 with Node 22.23.5 and 24.23.0. Other operating systems and architectures are not yet verified.

## Work from a checkout

From the repository root:

```powershell
npm ci
npm test
npm run build
node dist/cli/index.js --help
node dist/cli/index.js benchmark examples/fixture --tasks benchmarks/tasks.json --json
```

The `package.json` allow-list authorizes install scripts only for the pinned esbuild and Tree-sitter packages needed to build native/runtime assets.

## Validate a local package tarball

ContextWeave is not published to npm. To smoke-test a packed release locally, first build the project and create a tarball:

```powershell
npm run build
npm pack --pack-destination $env:TEMP\contextweave-pack
```

In a fresh consumer directory, create a `package.json` like this before installing. npm 11 uses the explicit allow-list for the pinned native dependencies:

```json
{
  "name": "contextweave-consumer-smoke",
  "version": "1.0.0",
  "private": true,
  "allowScripts": {
    "esbuild@0.28.2": true,
    "tree-sitter@0.21.1": true,
    "tree-sitter-javascript@0.21.4": true,
    "tree-sitter-typescript@0.21.2": true
  }
}
```

Then invoke the installed executable against a repository path:

```powershell
npm install "$env:TEMP\contextweave-pack\contextweave-0.1.0.tgz"
$repositoryPath = 'C:\path\to\repository'
.\node_modules\.bin\contextweave.cmd index $repositoryPath --json
$taskManifest = 'C:\path\to\tasks.json'
$reportPath = Join-Path $env:TEMP 'contextweave-benchmark.json'
.\node_modules\.bin\contextweave.cmd benchmark $repositoryPath --tasks $taskManifest --out $reportPath --json
```

The local tarball install, `index`, and `benchmark` commands were smoke-tested in fresh temporary consumers on Windows x64. The benchmark smoke used the checked-in task manifest and wrote its report outside the analyzed fixture. The public GitHub tarball URL was installed and smoke-tested in a fresh consumer; npm registry publication, global installation, and other operating systems/architectures remain unverified.

### Latest local tarball evidence

On Node 22.23.5, `npm pack --pack-destination <temp>` created `contextweave-0.1.0.tgz` (SHA-256 `bc0389d1135471a704da42408e88a1e3cc0a5b2ea9f2a5761d54c75fe8f6e00b`). The 36-file archive contains both CLI and MCP runtime output, and excludes `src/` and `tests/`. A fresh consumer installed 12 packages with zero reported vulnerabilities; the installed CLI indexed the fixture (7 files) and emitted a 3-case benchmark with digest `d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae`. A separate client smoke against the installed MCP entrypoint compiled the p-limit task with both required source files (1,465 tokens). This is local tarball evidence; the package is not published.

### Revalidation on Node 24 — 2026-12-07

Using the PATH `node` (`v24.22.3`) and npm CLI `11.21.3`, I repeated the local package boundary and consumer checks:

```powershell
$npmCli = 'C:\Program Files\nodejs\node_modules\npm\bin\npm-cli.js'
node $npmCli pack --json --pack-destination <temp-pack-directory>
node $npmCli install <path-to-contextweave-0.1.0.tgz>
.\node_modules\.bin\contextweave.cmd index D:\ContextWeave\examples\fixture
```

The tarball was again 36 files with SHA-256 `bc0389d1135471a704da42408e88a1e3cc0a5b2ea9f2a5761d54c75fe8f6e00b`; it included `dist/cli/index.js` and `dist/mcp/index.js` and excluded `src/` and `tests/`. The fresh consumer installed 12 packages with zero reported vulnerabilities, and the installed command reported seven indexed source files. npm-pack and consumer-install evidence is local; this is not a registry publication.

## Local release candidate

The candidate is `contextweave@0.1.1-rc.1`. Download the [GitHub Release tarball](https://github.com/Abdul1201/ContextWeave/releases/download/v0.1.1-rc.1/contextweave-0.1.1-rc.1.tgz) and [SHA256SUMS](https://github.com/Abdul1201/ContextWeave/releases/download/v0.1.1-rc.1/SHA256SUMS). Compare the downloaded file's SHA-256 with the checksum before installing. Give a fresh consumer the `allowScripts` configuration shown above, then install the tarball and invoke the installed Windows shim:

```powershell
npm install $candidateTarball
.\node_modules\.bin\contextweave.cmd compile $kyCheckout --task parseJson --budget 16000 --json
.\node_modules\.bin\contextweave.cmd compile $kyCheckout --task parseJson --budget 8000
```

Use an absolute path for `$candidateTarball` and point `$kyCheckout` at Ky v1.7.5 pinned to `f9a9f3889752d033f06335868fc44877fca04953`. For local MCP configuration, use the installed `node_modules/contextweave/dist/mcp/index.js` entrypoint under the consumer directory. [Candidate handoff](../evidence/ky-study/local-release.md)

## Public runnable tarball

The verified `contextweave-0.1.0.tgz` is also available at the versioned repository path [`release/contextweave-0.1.0.tgz`](https://raw.githubusercontent.com/Abdul1201/ContextWeave/main/release/contextweave-0.1.0.tgz), with its digest in [`release/SHA256SUMS`](https://raw.githubusercontent.com/Abdul1201/ContextWeave/main/release/SHA256SUMS). Install and run it with Node.js 22.12 or newer:

```powershell
& 'C:\Program Files\nodejs\npm.cmd' install https://raw.githubusercontent.com/Abdul1201/ContextWeave/main/release/contextweave-0.1.0.tgz
node_modules\.bin\contextweave.cmd index C:\path\to\repository --json
```

This is a public GitHub-hosted tarball, not an npm registry publication. A fresh consumer installed from the direct URL; the download hash matched `bc0389d1135471a704da42408e88a1e3cc0a5b2ea9f2a5761d54c75fe8f6e00b`, npm installed 12 packages with zero vulnerabilities, and the CLI indexed seven fixture files with zero parser issues on Node `v24.22.3`.

## Run the local MCP server

After `npm run build`, the read-only stdio server can be started with `npm run mcp`. It exposes `compile_context` and keeps stdout reserved for MCP JSON-RPC. For a Codex CLI user configuration, register the built entrypoint with:

```powershell
codex mcp add contextweave -- node 'D:\path\to\ContextWeave\dist\mcp\index.js'
codex mcp list
```

Restart the Codex host if its current session does not reload MCP configuration. The tool accepts an explicitly authorized local repository path, task, positive token budget, and optional required paths. It uses the same bounded indexer as the CLI and does not execute source files or call a model provider. The protocol smoke is automated; real Codex invocation status is recorded separately in the lifecycle verification notes.
