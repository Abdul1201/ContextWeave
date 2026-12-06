import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runRetrievalBenchmark, type RetrievalBenchmarkCase } from "../src/benchmark/benchmark.js";
import { indexRepository } from "../src/indexer/index.js";

interface BenchmarkManifest {
  fixture: string;
  cases: RetrievalBenchmarkCase[];
}

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const manifestPath = path.join(projectRoot, "benchmarks", "tasks.json");
const manifest = JSON.parse(await readFile(manifestPath, "utf8")) as BenchmarkManifest;
const fixtureRoot = path.resolve(projectRoot, manifest.fixture);
const index = await indexRepository(fixtureRoot);
const report = runRetrievalBenchmark(index, manifest.cases, manifest.fixture);

const missedCases = report.cases.filter((benchmarkCase) => !benchmarkCase.measurements[2]?.expectedPathsPresent);
if (missedCases.length > 0) {
  throw new Error(`Expanded retrieval missed expected paths in: ${missedCases.map((item) => item.id).join(", ")}`);
}

const outputPath = path.join(projectRoot, "benchmarks", "results", "contextweave-fixture.json");
await mkdir(path.dirname(outputPath), { recursive: true });
await writeFile(outputPath, `${JSON.stringify(report, null, 2)}\n`, "utf8");
console.log(`ContextWeave benchmark wrote ${path.relative(projectRoot, outputPath)} (${report.cases.length} cases).`);
