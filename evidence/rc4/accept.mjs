import assert from "node:assert/strict";
import {pathToFileURL} from "node:url";
import path from "node:path";
const {default: indent} = await import(pathToFileURL(path.resolve(process.argv[2], "index.js")));
assert.equal(indent("a\r\n\r\nb", 1, {indent: ">", includeEmptyLines: true}), ">a\r\n>\r\n>b");
assert.equal(indent("a\n\nb", 1, {indent: ">", includeEmptyLines: true}), ">a\n>\n>b");
assert.equal(indent("a\r\n\r\nb", 1, {indent: ">"}), ">a\r\n\r\n>b");
