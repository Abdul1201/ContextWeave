# Ky custom JSON parser case study

**2026-12-07 IST.** Ky `f9a9f3889752d033f06335868fc44877fca04953` (v1.7.5, MIT). Task: pass the actual response to the custom JSON parser in both JSON call paths and update its TypeScript type. Both graded sessions requested `gpt-6.2-sol` at `medium`. ContextWeave applied a 40,000-token retrieval cap with `cl100k_base`. The fallback supplied the same 5,331-token editing surface to each arm outside that cap.

| Graded fallback arm | Retrieval tokens | Relevant files in retrieval | Extra source reads | Acceptance | Regression | Saved artifacts |
|---|---:|---|---|---|---|---|
| A. Task only | 3,673 | 0/2 | 0 visible successful tool reads | Pass, exit 0 | Focused pass, upstream exit 1 with baseline failures only | [Patch](a.patch), [transcript](a-fallback.jsonl) |
| B. ContextWeave MCP | 34,619 | 2/2 | 0 visible successful tool reads | Pass, exit 0 | Focused pass, upstream exit 1 with baseline failures only | [Patch](b.patch), [transcript](b-fallback.jsonl) |

Both patches changed `source/core/Ky.ts` and `source/types/options.ts` and made the same runtime edits. Their comment wording differed. The original editing comparison was inconclusive because of host tool restrictions. The output-only comparison tied on acceptance and introduced no additional failures in the exercised upstream suite. Expanded retrieval found the two production files that task-only missed, while the fallback supplied both files to both arms. The measured result cannot attribute the patches to MCP retrieval.

## Developer need and acceptance

The [pinned Ky documentation](https://github.com/sindresorhus/ky/blob/f9a9f3889752d033f06335868fc44877fca04953/readme.md#parsejson) describes a text-only custom parser. A developer choosing a parser using response headers needs the response object in that callback. Both coding arms extended the existing option and kept one-argument callbacks compatible. The [evaluator](grade.mjs) verifies response identity and headers in both call paths, checks the public type, and exercises the default parser, older custom callback and the shortcut's empty response behavior. On the untouched snapshot, both runtime assertions failed for the missing response argument, and TypeScript rejected a callback with two required parameters. The focused regression passed.

On Node 24.22.3 and npm 11.21.3, `npm run build` exited 0 for the baseline and both patches. Running `ava --serial` over all top-level `test/*.ts` except `test/browser.ts` exited 1 for each tree with the same two unexpected failures and two expected failures. The unexpected failures were `headers › form-data sets content-length header` (121 bytes versus expected 119) and `main › ky.create() does not mangle search params` (returned `/?` versus expected `/`). [Recorded runner results](evaluation.md)

## Retrieval and provenance

The clean snapshot contains 20 production TypeScript files, 34 tracked TypeScript files overall and 34,672 eligible estimated tokens. The actual stdio MCP request was `compile_context({repository: <pinned Ky checkout>, task: "parseJson", budget: 40000})`. No paths were forced. Task-only selected `test/helpers/parse-body.ts` and `test/hooks.ts`. The hook test imports `source/index.ts` and `source/types/options.ts`. The entry point imports `source/core/Ky.ts`. MCP classified the two production files as dependencies.

| Measure | Task only | ContextWeave MCP |
|---|---:|---:|
| Selected files | 2 | 35 |
| Omission entries | 48 | 15 |
| Retrieval wall time | 343 ms | 2,198 ms |
| Budget conflict | None | None |

Indexing in the host process took 1,387 ms on that run. The task-only timer starts after indexing. MCP time covers the tool round trip, including its own index and serialization, and excludes MCP connection setup. Compare the two timings only with that difference in scope. The measured index covered all 34 tracked TypeScript files and neither bundle reached the retrieval cap. The expanded bundle took 99.85% of the eligible baseline, including `package.json`. This study measures retrieval and does not exercise reuse comparison truncation. All selected paths, roles, unresolved imports and omissions are in [retrieval.json](retrieval.json).

## Model settings and attempts

The [frozen protocol and amendments](protocol.md) were committed before each pair. Protocol commits: `416661a`, `4c21e77`, and `6f6d1fd`. Both arms used CLI `0.174.0-alpha.17` with the existing ChatGPT sign-in and a 180-second limit per attempt.

| Attempt | Requested settings | Runtime evidence |
|---|---|---|
| Initial launch | `gpt-5.4`, `medium`, workspace-write | Both exited 1 before generation because the account rejected the model. [A](a-rejected-model.jsonl), [B](b-rejected-model.jsonl) |
| Edit attempt | `gpt-6.2-sol`, `medium`, workspace-write | Both exited 0 without edits. Host policy denied A's three source read attempts and B's write. [A](a-blocked-edit.jsonl), [B](b-blocked-edit.jsonl) |
| Output-only fallback | `gpt-6.2-sol`, `medium`, read-only | Both completed with unified diffs. Runtime model identifier and reasoning setting were unavailable in saved JSONL. Runtime usage reported 34,848 and 66,068 input tokens, respectively, including host context. [A](a-fallback.jsonl), [B](b-fallback.jsonl) |

For the supported attempts the invocation was:

```powershell
$sandbox = 'read-only' # workspace-write on the edit attempt
Get-Content -Raw $promptFile | codex exec --ignore-user-config --ephemeral --json --sandbox $sandbox --model gpt-6.2-sol -c 'model_reasoning_effort="medium"' -c 'approval_policy="never"' -c 'sandbox_workspace_write.network_access=false' -
```

The runner passed UTF-8 prompt bytes to stdin, in each independent Ky checkout. The fallback prompts were 9,099 and 40,045 estimated tokens including instructions and the common editing surface. No test commands or evaluator output entered the sessions. The transcripts contain the emitted edits and selected JSONL events. Private session IDs and internal tool details were omitted, and retained text was checked for private paths and credential patterns.

## External comparison

[Repomix 1.7.0](https://www.npmjs.com/package/repomix/v/1.7.0) packed 35 files and retained both implementation files from the same clean snapshot. Its Markdown counted **34,949** tokens when re-encoded with ContextWeave's `cl100k_base` tokenizer. Repomix used explicit include patterns and default configuration. The invocation packs that file set without a task query. This compares packed input size and file presence. It adds no third coding arm.

```powershell
npm exec --yes --package repomix@1.7.0 -- repomix $kyCheckout --include 'source/**/*.ts,test/**/*.ts,package.json' --style markdown --output $outputFile
```

## Reproduce the retrieval and grade the patches

From a fresh ContextWeave checkout on Windows, use Node 24 and the repository setup commands `npm ci` and `npm run build`. Each command below creates a clean pinned Ky snapshot in a new directory. Substitute a full path to `npm.cmd` with `-Npm` if necessary.

```powershell
.\evidence\ky-study\retrieve.ps1 -WorkDirectory "$env:TEMP\cw-ky-retrieval"
.\evidence\ky-study\grade.ps1 -WorkDirectory "$env:TEMP\cw-ky-grading"
```

Retrieval makes one local MCP call and needs no model session. The grade command applies both saved patches, runs the acceptance and focused regression scripts, builds Ky and runs its upstream Node AVA suite. It writes per-check logs and `results.json`. Browser tests are excluded because the grading environment did not install Playwright browsers. The historical Ky release does not track a dependency lockfile, so a fresh npm install may resolve different transitive versions. The judge demo and ContextWeave release remain the existing competition artifacts.

## Rubric to evidence

| Criterion | Inspect |
|---|---|
| Lifecycle Coverage and Depth | [Documented need](#developer-need-and-acceptance), [frozen decisions](protocol.md), [grader](grade.ps1) and the existing [runnable ContextWeave release](../../release/contextweave-0.1.0.tgz) |
| Codex Capability Use and Fit | [MCP results](retrieval.json), both patches and fallback transcripts, plus the recorded permission boundary |
| Model and Reasoning-Effort Discipline | [Protocol](protocol.md), [attempt history](#model-settings-and-attempts) and [discipline log](../model-discipline-log.md) |
| Working Result and Engineering Craft | [Retrieval and timings](#retrieval-and-provenance), [evaluator](grade.mjs) and reproduction commands |
| Problem Worth Solving and Originality | [Pinned Ky workflow](#developer-need-and-acceptance) and [observed Repomix comparison](#external-comparison) |
