import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import path from 'node:path';
import {performance} from 'node:perf_hooks';
import {fileURLToPath} from 'node:url';
import {Client} from '@modelcontextprotocol/client';
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio';
import {indexRepository} from '../../dist/indexer/index.js';
import {compileContext} from '../../dist/compressor/compiler.js';

const [rootArg, outArg] = process.argv.slice(2);
assert(rootArg && outArg, 'Usage: node retrieve.mjs <ky-root> <new-output-directory>');
const root = path.resolve(rootArg);
const out = path.resolve(outArg);
const relative = path.relative(root, out);
assert(relative.startsWith('..' + path.sep) || path.isAbsolute(relative), 'Output must be outside Ky');
await mkdir(out);
const task = 'parseJson';
const budget = 40000;
const required = ['source/core/Ky.ts', 'source/types/options.ts'];
let start = performance.now();
const index = await indexRepository(root);
const indexingMs = performance.now() - start;
start = performance.now();
const a = compileContext(index, {task, budget, retrievalStrategy: 'task_only'});
const taskOnlyMs = performance.now() - start;
const client = new Client({name: 'contextweave-ky-study', version: '1'});
const transport = new StdioClientTransport({
  command: process.execPath,
  args: [fileURLToPath(new URL('../../dist/mcp/index.js', import.meta.url))],
});
let b;
let mcpMs;
try {
  await client.connect(transport);
  start = performance.now();
  const response = await client.callTool({name: 'compile_context', arguments: {repository: root, task, budget}});
  mcpMs = performance.now() - start;
  assert(!response.isError);
  b = JSON.parse(response.content.find(block => block.type === 'text').text).result;
} finally {
  await client.close();
}
const metadata = result => {
  const {bundle, ...counts} = result;
  const paths = new Set(counts.selectedFiles.map(file => file.path));
  return {...counts, requiredRetained: required.filter(file => paths.has(file))};
};
for (const [arm, result] of Object.entries({a, b})) {
  assert.equal(result.status, 'ready', arm);
  await writeFile(path.join(out, arm + '.md'), result.bundle);
}
const report = {task, budget, sourceFiles: index.files.length, indexingMs, taskOnlyMs, mcpMs, a: metadata(a), b: metadata(b)};
await writeFile(path.join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({sourceFiles: report.sourceFiles, indexingMs, taskOnlyMs, mcpMs, a: a.outputTokenEstimate, b: b.outputTokenEstimate}));
