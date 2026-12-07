import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { RetrievalBenchmarkReport } from "../src/benchmark/benchmark.js";
import { runCli } from "../src/cli/run.js";

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixtureRoot = path.join(projectRoot, "examples", "fixture");
const manifestPath = path.join(projectRoot, "benchmarks", "tasks.json");
const outputPath = path.join(projectRoot, "benchmarks", "results", "contextweave-fixture.json");
const stdout: string[] = [];
const exitCode = await runCli(
  ["benchmark", fixtureRoot, "--tasks", manifestPath, "--json"],
  { stdout: (value) => stdout.push(value), stderr: (value) => process.stderr.write(`${value}\n`) },
);
if (exitCode !== 0) throw new Error(`ContextWeave benchmark command failed with exit code ${exitCode}`);

const report = JSON.parse(stdout[0] ?? "null") as RetrievalBenchmarkReport;
const missedCases = report.cases.filter((benchmarkCase) => benchmarkCase.measurements
  .find((measurement) => measurement.strategy === "expanded")?.requiredContext.missingPaths.length !== 0);
if (missedCases.length > 0) {
  throw new Error(`Expanded retrieval missed expected paths in: ${missedCases.map((item) => item.id).join(", ")}`);
}

await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(`ContextWeave benchmark wrote ${path.relative(projectRoot, outputPath)} (${report.cases.length} cases, digest ${report.reproducibilitySha256}).`);
