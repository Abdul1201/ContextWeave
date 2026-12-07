# Recorded evaluation

Node `v24.22.3`, npm `11.21.3`, Windows x64. The grader ran outside both coding sessions with no feedback to the model.

| Command | Baseline | A | B |
|---|---:|---:|---:|
| `node --import tsx evidence/ky-study/grade.mjs <checkout> acceptance` | 1 | 0 | 0 |
| `node --import tsx evidence/ky-study/grade.mjs <checkout> regression` | 0 | 0 | 0 |
| `npm run build` from Ky | 0 | 0 | 0 |
| `node_modules/.bin/ava.cmd --serial <top-level test/*.ts except browser.ts>` from Ky | 1 | 1 | 1 |

Starting-revision acceptance messages:

~~~text
shortcut parser receives a Response
response parser receives a Response
Type '(text: any, response: any) => any[]' is not assignable to type '(text: string) => unknown'.
Parameter 'text' implicitly has an 'any' type.
Parameter 'response' implicitly has an 'any' type.
~~~

Both patched checkouts printed `acceptance passed` and `regression passed`. Each emitted diff applied with `git apply --recount`. The saved patches normalize only the diff context and line offsets through `git diff --unified=0`. The grading wrapper applies these saved changes with `git apply --unidiff-zero`.

The AVA baseline and both patched copies each show two unexpected failures and two known failures:

- `headers › form-data sets content-length header`, `test/headers.ts:257`: actual `121`, expected `119`.
- `main › ky.create() does not mangle search params`, `test/main.ts:549`: actual `/?`, expected `/`.

MCP retrieval repeated from a fresh ContextWeave checkout and a fresh Ky clone after `npm ci` and `npm run build`. It returned 34 indexed TypeScript files, 3,673 task-only tokens, and 34,619 expanded tokens. Index time was 1,122 ms, task-only compilation 295 ms, and MCP round-trip time 1,994 ms.

ContextWeave's final `npm test` passed 64 tests in 11 files. `npm run build` and `git diff --check` passed. An earlier preflight run launched alongside the build and trace checks hit the existing MCP smoke test's 5-second timeout (63/64). The standalone rerun and the final suite passed. The MCP study calls also succeeded independently.
