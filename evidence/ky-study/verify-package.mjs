import assert from "node:assert/strict";
import { spawnSync, execFileSync } from "node:child_process";
import { mkdtemp, readFile, realpath } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const [consumerArg, kyArg] = process.argv.slice(2);
assert(consumerArg && kyArg, "Usage: node evidence/ky-study/verify-package.mjs <consumer-dir> <ky-checkout>");
const consumer = await realpath(consumerArg);
const ky = await realpath(kyArg);
const root = fileURLToPath(new URL("../../", import.meta.url));
const fixture = path.join(root, "examples", "fixture");
const manifest = path.join(root, "benchmarks", "tasks.json");
const models = path.join(root, "examples", "models.json");
const installed = path.join(consumer, "node_modules", "contextweave");
const cli = path.join(installed, "dist", "cli", "index.js");
const mcp = path.join(installed, "dist", "mcp", "index.js");
const version = JSON.parse(await readFile(path.join(installed, "package.json"), "utf8")).version;
assert.equal(version, "0.1.1-rc.1");
assert.equal(execFileSync("git", ["rev-parse", "HEAD"], { cwd: ky, encoding: "utf8" }).trim(),
  "f9a9f3889752d033f06335868fc44877fca04953");
assert.equal(execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], { cwd: ky, encoding: "utf8" }), "");

function run(args, code = 0) {
  const result = spawnSync(process.execPath, [cli, ...args], { cwd: consumer, encoding: "utf8", maxBuffer: 8_000_000 });
  assert.ifError(result.error);
  assert.equal(result.status, code, result.stderr);
  return result;
}

const dashboardDir = await mkdtemp(path.join(os.tmpdir(), "contextweave-rc-dashboard-"));
const dashboard = path.join(dashboardDir, "ky-8000.html");
const client = new Client({ name: "contextweave-local-release-check", version: "1" });
const transport = new StdioClientTransport({ command: process.execPath, args: [mcp], cwd: consumer });
try {
  await client.connect(transport);
  for (const [budget, tokens] of [[16_000, 15_898], [8_000, 7_075]]) {
    const args = ["compile", ky, "--task", "parseJson", "--budget", String(budget)];
    const result = JSON.parse(run([...args, "--json"]).stdout);
    const reply = await client.callTool({
      name: "compile_context",
      arguments: { repository: ky, task: "parseJson", budget },
    });
    assert(!reply.isError);
    const remote = JSON.parse(reply.content.find(item => item.type === "text").text).result;
    assert.deepEqual(remote, result);
    assert.equal(result.status, "ready");
    assert.equal(result.outputTokenEstimate, tokens);
    const text = run(args);
    assert.equal(text.stdout, result.bundle);
    for (const dependency of result.omittedDependencies) {
      assert(text.stderr.includes(`omitted local dependency ${dependency.path} (imported by ${dependency.fromPath}): ${dependency.reason}`));
    }
    if (budget === 8_000) {
      assert(result.omittedDependencies.some(item => item.fromPath === "source/index.ts"
        && item.path === "source/core/Ky.ts" && item.reason === "omitted to fit token budget"));
      run(["dashboard", ky, "--task", "parseJson", "--budget", "8000", "--models", models, "--task-kind", "edit",
        "--reasoning-effort", "medium", "--output-tokens", "1000", "--out", dashboard]);
      const html = await readFile(dashboard, "utf8");
      assert(html.includes("Omitted local dependencies"));
      const escape = value => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;").replaceAll("'", "&#39;");
      for (const { fromPath, path: omitted, reason } of result.omittedDependencies) {
        assert(html.includes(`<td>${escape(fromPath)}</td><td>${escape(omitted)}</td><td>${escape(reason)}</td>`));
      }
    }
    console.log(JSON.stringify({ version, budget, tokens, selectedPaths: result.selectedFiles.map(item => item.path),
      omissionCount: result.omittedFiles.length, omittedDependencyCount: result.omittedDependencies.length,
      cliMcpParity: true }));
  }
} finally {
  await client.close();
}

assert(run(["index", fixture]).stdout.includes("indexed 7 source files"));
assert(run(["reuse", fixture]).stdout.includes("src/shared.js:1"));
const benchmark = JSON.parse(run(["benchmark", fixture, "--tasks", manifest, "--json"]).stdout);
assert.equal(benchmark.reproducibilitySha256, "d8dc40d08909903f1d9e4fd7ca7a86fc65fda38549683ecb8acd8b57fd4741ae");
const demo = JSON.parse(run(["compile", fixture, "--task", "formatTitle normalizeTitle", "--budget", "10000", "--json"]).stdout);
assert.deepEqual([demo.inputTokenEstimate, demo.outputTokenEstimate], [1821, 214]);
const conflict = JSON.parse(run(["compile", fixture, "--task", "formatTitle", "--budget", "1", "--json"], 3).stdout);
assert.equal(conflict.status, "budget_conflict");
assert.equal(conflict.bundle, undefined);
const fixtureDashboard = path.join(dashboardDir, "fixture.html");
run(["dashboard", fixture, "--task", "formatTitle normalizeTitle", "--budget", "10000", "--models", models,
  "--task-kind", "edit", "--reasoning-effort", "medium", "--output-tokens", "1000",
  "--benchmark", path.join(root, "benchmarks", "results", "contextweave-fixture.json"), "--out", fixtureDashboard]);
assert((await readFile(fixtureDashboard, "utf8")).includes(benchmark.reproducibilitySha256));
console.log(JSON.stringify({ fixtureDigest: benchmark.reproducibilitySha256, fixtureCompile: [1821, 214],
  budgetConflictExit: 3, dashboard, fixtureDashboard }));
