import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const [consumer, repositoryArg, output] = process.argv.slice(2);
assert(consumer && repositoryArg && output, "Usage: node verify-rc2.mjs <consumer> <p-map-checkout> <new-report.json>");
const repository = path.resolve(repositoryArg);
const installed = path.resolve(consumer, "node_modules", "contextweave");
const { version } = JSON.parse(await readFile(path.join(installed, "package.json"), "utf8"));
assert.equal(version, "0.1.1-rc.2");

function cli(command, root, args = []) {
  const result = spawnSync(process.execPath, [path.join(installed, "dist/cli/index.js"),
    command, root, ...args, "--json"], { encoding: "utf8", maxBuffer: 8 * 1024 * 1024 });
  assert.equal(result.status, 0, result.stderr || result.error?.message);
  return JSON.parse(result.stdout);
}

const index = cli("index", repository);
assert.equal(index.indexStatus, "complete");
assert(index.files.includes("test.js"));
assert(!index.issues.some(({ path: filePath }) => filePath === "test.js"));
const task = "pMapIterable";
const budget = 16_000;
const compiled = cli("compile", repository, ["--task", task, "--budget", String(budget)]);
assert.equal(compiled.status, "ready");
assert.equal(compiled.indexStatus, "complete");
assert(compiled.outputTokenEstimate <= budget);
assert.deepEqual(compiled.selectedFiles.find(({ path: filePath }) => filePath === "index.d.ts")?.declarationFor, [
  { entry: "index.js", metadata: "package.json", field: "exports.types" },
]);

const client = new Client({ name: "contextweave-local-rc2-verifier", version: "1" });
const oversizedRoot = await mkdtemp(path.join(os.tmpdir(), "cw-rc2-oversize-"));
try {
  await client.connect(new StdioClientTransport({
    command: process.execPath, args: [path.join(installed, "dist/mcp/index.js")],
  }));
  async function mcp(args) {
    const response = await client.callTool({ name: "compile_context", arguments: args });
    assert(!response.isError, JSON.stringify(response.content));
    return JSON.parse(response.content.find(({ type }) => type === "text").text).result;
  }
  assert.deepEqual(await mcp({ repository, task, budget }), compiled);

  await writeFile(path.join(oversizedRoot, "answer.js"), "export function answer() { return 42; }");
  await writeFile(path.join(oversizedRoot, "oversized.js"), "//".padEnd(1_000_001, "x"));
  const limited = await mcp({ repository: oversizedRoot, task: "answer", budget: 1000 });
  assert.equal(limited.status, "ready");
  assert.equal(limited.indexStatus, "incomplete");
  assert(limited.omittedFiles.some(({ path: filePath, reason }) =>
    filePath === "oversized.js" && reason === "source file exceeds the 1 MB indexing limit"));
  assert.deepEqual(limited, cli("compile", oversizedRoot, ["--task", "answer", "--budget", "1000"]));
  const { bundle: _bundle, ...result } = compiled;
  await writeFile(output, JSON.stringify({
    version, node: process.version, indexStatus: index.indexStatus, indexedFiles: index.files,
    indexIssues: index.issues, installedCliMcpEqual: true, oversizedCliMcpEqual: true,
    oversizedIndexStatus: limited.indexStatus, oversizedOmissions: limited.omittedFiles, result,
  }, null, 2) + "\n", { flag: "wx" });
} finally {
  await client.close();
  await rm(oversizedRoot, { recursive: true, force: true });
}
