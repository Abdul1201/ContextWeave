import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import {pathToFileURL} from 'node:url';
import ts from 'typescript';

const [rootArg, suite] = process.argv.slice(2);
assert(rootArg && ['acceptance', 'regression'].includes(suite), 'Usage: node --import tsx grade.mjs <ky-root> <acceptance|regression>');
const root = path.resolve(rootArg);
const {default: ky} = await import(pathToFileURL(path.join(root, 'source/index.ts')).href);
const request = 'https://example.invalid';
const makeResponse = () => new Response('{"id":7}', {headers: {'x-format': 'test'}});

if (suite === 'acceptance') {
  const failures = [];
  for (const mode of ['shortcut', 'response']) {
    const received = [];
    const reply = makeResponse();
    const call = ky(request, {fetch: async () => reply, parseJson: (...args) => {
      received.push(args);
      return JSON.parse(args[0]);
    }});
    const returned = mode === 'response' ? await call : undefined;
    try {
      assert.deepEqual(await (returned ?? call).json(), {id: 7});
      assert.equal(received.length, 1);
      assert.equal(received[0][0], '{"id":7}');
      assert(received[0][1] instanceof Response, mode + ' parser receives a Response');
      assert.equal(received[0][1], returned ?? reply, mode + ' parser receives the parsed response');
      assert.equal(received[0][1].headers.get('x-format'), 'test');
    } catch (error) {
      failures.push(error.message);
    }
  }
  const typePath = path.join(root, 'source/types/options.ts');
  const temp = path.join(root, 'source/types/__cw_typecheck.ts').replaceAll('\\', '/');
  const options = {strict: true, noEmit: true, skipLibCheck: true, target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.NodeNext, types: []};
  const host = ts.createCompilerHost(options);
  const exists = host.fileExists.bind(host);
  const read = host.readFile.bind(host);
  const assertion = "import type {Options} from './options.js'; const a: NonNullable<Options['parseJson']> = (text, response) => { const r: Response = response; return [text, r.headers]; }; const b: NonNullable<Options['parseJson']> = text => JSON.parse(text);";
  host.fileExists = name => name === temp || exists(name);
  host.readFile = name => name === temp ? assertion : read(name);
  await readFile(typePath);
  const program = ts.createProgram([temp], options, host);
  const diagnostics = ts.getPreEmitDiagnostics(program).filter(item => item.file?.fileName === temp);
  if (diagnostics.length) failures.push(...diagnostics.map(item => ts.flattenDiagnosticMessageText(item.messageText, ' ')));
  for (const failure of failures) console.error(failure);
  assert.equal(failures.length, 0, 'parseJson acceptance failures');
} else {
  assert.deepEqual(await ky(request, {fetch: async () => makeResponse()}).json(), {id: 7});
  for (const mode of ['shortcut', 'response']) {
    const call = ky(request, {fetch: async () => makeResponse(), parseJson: text => JSON.parse(text).id * 2});
    assert.equal(await (mode === 'response' ? await call : call).json(), 14);
  }
  assert.equal(await ky(request, {fetch: async () => new Response(null, {status: 204}), parseJson: () => {
    throw new Error('Empty response should bypass the custom parser');
  }}).json(), '');
}
console.log(suite + ' passed');
