# Baseline record

Revision 475241abcb055eb5223d51d26fec37df35a36a8b. The independent acceptance check on unchanged source returned exit 1. Expected ">a\r\n>\r\n>b", actual ">a\r>\n>\r>\n>b".

Node 24.22.3, npm install --ignore-scripts --no-audit --no-fund, then npm test (xo && ava && tsd). Exit 1: TypeError: util.isDate is not a function, while XO linted index.test-d.ts using eslint-plugin-ava. All four patched checkouts used the same installed dependency tree.

Supplemental Node 22.23.5 baseline run with the same dependency tree: XO completed, AVA passed all 10 tests, then legacy tsd returned 2791 type errors in installed declarations. This run preserves the original upstream command and does not change the primary Node 24 result.

[Supplemental per-arm Node 22 summary](grading-node22-summary.txt). The full local log is D:/ContextWeave-RC4/grading-node22.txt.
