import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdtemp, readFile, realpath, rm, symlink, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { performance } from "node:perf_hooks";
import { getEncoding } from "js-tiktoken";
import { compileContext as candidate } from "../../dist/compressor/compiler.js";
import { indexRepository } from "../../dist/indexer/index.js";
import { resolveImport } from "../../dist/indexer/resolve.js";

const [checkout, output] = process.argv.slice(2);
assert(checkout, "Usage: node evidence/ky-study/follow-up.mjs <clean-ky-checkout> [new-report.json]");
const resolvedCheckout = await realpath(checkout);
const reportPath = output ? path.join(await realpath(path.dirname(path.resolve(output))), path.basename(output)) : undefined;
if (reportPath) {
  const relative = path.relative(resolvedCheckout, reportPath);
  assert(path.isAbsolute(relative) || relative.startsWith(".." + path.sep), "Report must be outside the Ky checkout");
}
const revision = execFileSync("git", ["rev-parse", "HEAD"], { cwd: checkout, encoding: "utf8" }).trim();
assert.equal(revision, "f9a9f3889752d033f06335868fc44877fca04953");
assert.equal(execFileSync("git", ["status", "--porcelain", "--untracked-files=all"], { cwd: checkout, encoding: "utf8" }), "");
const codeRevision = execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim();
const root = fileURLToPath(new URL("../../", import.meta.url));
const archive = path.join(root, "release", "contextweave-0.1.0.tgz");
const digest = createHash("sha256").update(await readFile(archive)).digest("hex");
assert.equal(digest, (await readFile(path.join(root, "release", "SHA256SUMS"), "utf8")).split(/\s/)[0]);
const temp = await mkdtemp(path.join(os.tmpdir(), "contextweave-follow-up-"));
const encoder = getEncoding("cl100k_base");
const tasks = [
  { task: "parseJson", relevant: ["source/core/Ky.ts", "source/types/options.ts"] },
  { task: "normalizeRetryOptions", relevant: ["source/utils/normalize.ts", "source/types/retry.ts"] },
];
try {
  execFileSync("tar", ["-xf", archive, "-C", temp]);
  const extracted = path.join(temp, "package");
  await symlink(path.join(root, "node_modules"), path.join(extracted, "node_modules"), "junction");
  const compilerPath = path.join(extracted, "dist", "compressor", "compiler.js");
  const { compileContext: released } = await import(pathToFileURL(compilerPath).href);
  const index = await indexRepository(checkout);
  const files = new Set(index.files);

  // Instrument a copy of the extracted release to snapshot first inclusion at each phase.
  let traceSource = await readFile(compilerPath, "utf8");
  for (const [needle, name, after] of [
    ["expandDependencies([...selection.keys()]", "task matches", false],
    ["const selectedSourcePaths = ", "seed dependencies", false],
    ["expandDependencies(relatedTestPaths);", "related tests", false],
    ["expandDependencies(relatedTestPaths);", "related-test dependencies", true],
    ["const selectedSourcePathsFinal = ", "instructions and metadata", false],
  ]) {
    assert(traceSource.includes(needle));
    const mark = `trace.push([${JSON.stringify(name)}, [...selection.keys()]]);`;
    traceSource = traceSource.replace(needle, after ? needle + mark : mark + needle);
  }
  const tracePath = path.join(path.dirname(compilerPath), "trace.js");
  await writeFile(tracePath, traceSource + "\nexport const trace = [];\nexport {serializeBundle, countTokens};\n");
  const traced = await import(pathToFileURL(tracePath).href);
  const traceOptions = { task: "parseJson", budget: 40_000 };
  const result = traced.compileContext(index, traceOptions);
  const finalRoles = new Map(result.selectedFiles.map(file => [file.path, file.roles]));
  const countTrace = paths => traced.countTokens(traced.serializeBundle(traceOptions.task, traceOptions.budget,
    paths.map(file => ({ path: file, roles: finalRoles.get(file), content: index.sourceByPath.get(file) ?? index.contextByPath.get(file) }))));
  let previousTokens = countTrace([]);
  const seen = new Set();
  const attribution = [{ phase: "header", tokens: previousTokens, paths: [] }];
  for (const [phase, paths] of traced.trace) {
    const tokens = countTrace(paths);
    attribution.push({ phase, tokens: tokens - previousTokens, paths: paths.filter(file => !seen.has(file)) });
    paths.forEach(file => seen.add(file));
    previousTokens = tokens;
  }
  assert.equal(previousTokens, 34_619);
  assert.equal(result.outputTokenEstimate, released(index, traceOptions).outputTokenEstimate);

  const rows = [];
  for (const { task, relevant } of tasks) {
    const reference = released(index, { task, budget: 40_000 });
    const dependencyPaths = reference.selectedFiles.filter(file => file.roles.includes("dependency")).map(file => file.path);
    for (const budget of [40_000, 16_000, 8_000, 4_000]) {
      const options = { task, budget };
      const optionsByArm = [{ compiler: "release", fn: released, samples: [] }, { compiler: "candidate", fn: candidate, samples: [] }];
      for (const arm of optionsByArm) arm.result = arm.fn(index, options);
      for (let sample = 0; sample < 5; sample++) {
        for (const arm of sample % 2 === 0 ? optionsByArm : [...optionsByArm].reverse()) {
          const start = performance.now();
          const next = arm.fn(index, options);
          arm.samples.push(performance.now() - start);
          assert.deepEqual(next, arm.result);
        }
      }
      for (const { compiler, samples, result: measured } of optionsByArm) {
        const selected = new Set(measured.selectedFiles.map(file => file.path));
        const selectedRelevant = relevant.filter(file => selected.has(file));
        if (measured.bundle !== undefined) {
          assert.equal(encoder.encode(measured.bundle, [], []).length, measured.outputTokenEstimate);
          assert(measured.outputTokenEstimate <= budget);
          for (const file of measured.selectedFiles) {
            const content = index.sourceByPath.get(file.path) ?? index.contextByPath.get(file.path);
            assert(measured.bundle.includes("\n" + content + "\n"), file.path);
          }
        }
        const omittedLocalImports = index.imports.flatMap(item => {
          if (!selected.has(item.path)) return [];
          const resolved = resolveImport(item.path, item.specifier, files);
          return resolved.status === "local" && !selected.has(resolved.path)
            ? [{ from: item.path, to: resolved.path }] : [];
        });
        rows.push({
          task, budget, compiler, status: measured.status, tokens: measured.outputTokenEstimate,
          selectedCount: selected.size, selectedRelevant, emittedRelevant: measured.bundle ? selectedRelevant : [],
          budgetConflict: measured.budgetConflict, medianMs: samples.sort((a, b) => a - b)[2],
          omittedReleaseDependencies: dependencyPaths.filter(file => !selected.has(file)),
          omittedLocalImports, omittedFiles: measured.omittedFiles,
        });
      }
    }
  }
  const report = { codeRevision, revision, releaseSha256: digest, attribution, rows };
  if (reportPath) await writeFile(reportPath, JSON.stringify(report, null, 2) + "\n", { flag: "wx" });
  console.table(rows.map(row => ({
    task: row.task, budget: row.budget, compiler: row.compiler, status: row.status, tokens: row.tokens,
    files: row.selectedCount, relevant: row.emittedRelevant.length, omittedDeps: row.omittedReleaseDependencies.length,
    medianMs: row.medianMs.toFixed(1),
  })));
} finally {
  await rm(temp, { recursive: true, force: true });
}
