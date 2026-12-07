# RC4 local judge handoff

This candidate starts at published RC3 tag 9ac0ffeb4ba58b5a99f26f25dcb5ea2e3ce9e1ab. The installed dashboard labels a rejected retention candidate “Candidate size” and shows “No bundle emitted. CLI exit code 3.” Its successful aggressive view says “Selected bundle.” The installed CLI returned 3 and 0 respectively for compileContext on this worktree's src at 8,000 tokens.

## Frozen four-arm trial

All four first diffs applied and passed the frozen acceptance evaluator. This is a tie on acceptance for one CRLF maintenance task on indent-string v5.0.0 at 475241abcb055eb5223d51d26fec37df35a36a8b. The unchanged checkout inserted indentation between CR and LF and failed the first assertion.

| Arm | Budget | Serialized tokens | Required files | Eligible | Applies | Acceptance | Regression |
| --- | ---: | ---: | ---: | --- | --- | --- | --- |
| [A · Full eligible](a.bundle) | 16000 | 1514 | 1/1 | Yes | Yes | Pass | Exit 1, same Node 24 baseline lint error |
| [B · Task-only](b.bundle) | 16000 | 294 | 1/1 | Yes | Yes | Pass | Exit 1, same Node 24 baseline lint error |
| [C · Repomix](c.bundle) | 16000 | 1837 | 1/1 | Yes | Yes | Pass | Exit 1, same Node 24 baseline lint error |
| [D · MCP expanded](d.bundle) | 16000 | 586 | 1/1 | Yes | Yes | Pass | Exit 1, same Node 24 baseline lint error |

The [frozen protocol](protocol.md), [exact coding prompt](prompt.txt), [runtime settings and first responses](model-use.md), [MCP call/result metadata](d-retrieval.json) and [grader transcript](grading.txt) document the experiment. Patches: [A](a.patch), [B](b.patch), [C](c.patch), [D](d.patch). Repomix ran with default config and the same indexed path inventory:

    npx --yes repomix@1.7.0 D:/ContextWeave-RC4/target --include index.d.ts,index.js,index.test-d.ts,package.json,test.js --style markdown --output D:/ContextWeave-RC4/c.bundle

The common measurement re-encoded the full saved Markdown with js-tiktoken cl100k_base. The 1,855 tokens in Repomix's tool summary reflect its own counting. Arm D uses the packaged server's default expanded/aggressive policy. The MCP and task-only arms both retained the only required file. This small task provides no evidence that dependency expansion improved coding success.

To regrade without a model call, use a clean pinned target checkout and run:

    pwsh -NoProfile -File evidence/rc4/regrade.ps1 -Source D:/ContextWeave-RC4/target

The frozen regression command npm test ran on the same Node 24 dependency tree for baseline and all arms. XO failed on util.isDate before AVA or tsd could run. Acceptance figures above come from the independent evaluator.

## Release verification

[Package and dashboard evidence](verification.md). The RC3 71.74% figure applies to its [pinned compileContext demo](../rc3-mode-demo.md). The [Ky matrix](../ky-study/follow-up.md) records both evaluated production files retained in 15,898 estimated tokens at a 16,000-token ceiling. This trial does not change those measurements.

[Baseline transcript summary](baseline.md) · [Bundle checksums](bundle-SHA256SUMS) · [Submission fields](submission.md)
