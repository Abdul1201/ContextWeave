# Full-checkout parser verification plan

The installed release exits 1 on the unmodified pinned p-map checkout during compile, before a bundle is created. Its 38,027-byte test.js triggers Invalid argument with Tree-sitter 0.21.1 and JavaScript grammar 0.21.4. The installed TypeScript grammar is 0.21.2. A valid single-line ASCII comment succeeds at 32,767 characters and throws at 32,768. Native CallbackInput defaults to 32,768 UTF-16 units and the N-API extraction needs an extra unit for termination. The same source parses using an explicit buffer of source.length + 1. Keep string input and the existing 1,000,000-byte per-file cutoff, with an explicit UTF-16 buffer size. Verify long Unicode source and line/semantic provenance. Surface size omissions as an incomplete index without changing compile readiness or bundle accounting.

Keep the original scoped experiment intact. Compare both releases on the complete checkout, verify the versioned installed CLI and MCP, and rerun Ky and fixture benchmarks. Preserve the earlier result as a known-task coding rerun scoped to the exclusion-based bundle.

## Reduced reproduction

From the worktree after npm ci, run this using the installed parser and grammar versions:

```js
import Parser from "tree-sitter";
import JavaScript from "tree-sitter-javascript";

for (const length of [32_767, 32_768]) {
  const source = "//".padEnd(length, "x");
  for (const options of [undefined, { bufferSize: source.length + 1 }]) {
    const parser = new Parser();
    parser.setLanguage(JavaScript);
    try {
      const tree = parser.parse(source, undefined, options);
      console.log(length, options, tree.rootNode.endIndex, tree.rootNode.hasError);
    } catch (error) {
      console.log(length, options, error.message);
    }
  }
}
```

Run the snippet through `node --input-type=module`. At 32,767 characters both modes parsed without errors. At 32,768 the default threw `Invalid argument` and the explicitly sized mode parsed all 32,768 characters without errors.
