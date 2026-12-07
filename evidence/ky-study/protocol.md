# Ky custom JSON parser experiment

Frozen before either coding session on 2026-12-07 IST. ContextWeave baseline is `908b2fbc52bdc728a083dc0cded2cec8a3d75618`. Ky v1.7.5 is pinned to `f9a9f3889752d033f06335868fc44877fca04953`, MIT licensed, with 20 production TypeScript files and 34 tracked TypeScript files in total. The eligible baseline is 34,672 estimated tokens for the frozen retrieval query and cap. [Pinned custom parser documentation](https://github.com/sindresorhus/ky/blob/f9a9f3889752d033f06335868fc44877fca04953/readme.md#parsejson)

## Understand, plan and design

Ky's documented custom JSON parser receives only body text. A developer parsing different JSON representations based on response metadata needs access to the response headers at the point of parsing. This study uses that documented extension point as a new maintenance task.

**Frozen coding prompt** (identical in both arms, followed by the bundle):

> Extend Ky's public parseJson option to pass the actual Response to the custom parser as a second argument, after the body text, for both ky(url).json() and (await ky(url)).json(). Update the public TypeScript type. Preserve one-argument parser compatibility, default JSON behavior and the shortcut's empty response behavior. Edit only production files under source/. Use the supplied context and read additional source in this checkout only when needed. Do not run tests, access git history, access the network or read outside the checkout. Leave your changes in the working tree.

- **Evaluator:** `grade.mjs` outside the coding copies. Acceptance checks both call paths with stubbed fetch for the exact response object and body text. The public type must require the second callback parameter from Ky while remaining assignable from a one-argument callback. Regression checks exercise existing parser and default behavior and the upstream Node AVA test files other than browser tests. Use the same installed dependency tree for both grades. Record upstream baseline failures separately.
- **Settings:** Codex CLI with existing ChatGPT sign-in, requested `gpt-5.4` and `medium` for both arms, 180 seconds per arm, ephemeral JSONL sessions, workspace-write sandbox, no network and no approval escalation. Record actual runtime-reported settings when available. Medium effort suits two runtime paths and a public type change. Low effort suffices for checking a fixed report and formatting the case study.
- **Retrieval:** Both arms use `parseJson`, 40,000 tokens, `cl100k_base`, the same clean snapshot and the same serializer. A uses the production `task_only` strategy. B uses the stdio MCP `compile_context` tool with default expanded retrieval. No required paths are injected. Evaluate whether each selects `source/core/Ky.ts` and `source/types/options.ts` after retrieval.
- **Isolation and feedback:** Separate clean Windows checkouts of the pinned revision with only its starting Git history. Shell commands are logged, so extra reads can be reported by visible command and named source file. The Windows workspace-write boundary may allow reads outside the checkout. Prompt restrictions and separate evaluator storage reduce exposure. No evaluator, peer patch, or test feedback is supplied to either arm.
- **Scoring:** Primary outcome is acceptance and regression status for each saved patch. Secondary measures are serialized context tokens, relevant paths, visible extra reads, index and retrieval latency, omissions, truncation and changed files. An equal outcome stays a tie. Any failed launch, timeout or retry is recorded.
- **External comparator:** Compare the documented inputs and output of a pinned Repomix release with the task selector. Run it on the same snapshot if available and count its full output with the same encoder. Report packing scope and any mismatch in capabilities separately from the two-arm coding comparison.

## Pre-run amendment

Both first launches exited 1 before generation because the ChatGPT account rejected the requested `gpt-5.4` model. Both checkouts were clean afterward. The installed model catalog lists `gpt-6.2-sol`, so retry both arms once in fresh ephemeral sessions with this model and the same requested `medium` effort. Every other setting and the evaluator remain fixed. Interpret upstream regression results against the observed baseline failures. The focused baseline regression checks passed.
