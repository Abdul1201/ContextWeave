import { mkdtemp, rm, mkdir, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { getEncoding } from "js-tiktoken";
import { compileContext } from "../src/compressor/compiler.js";
import { indexRepository } from "../src/indexer/index.js";
import { parseSource } from "../src/parser/ast.js";

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

async function makeRoot(): Promise<string> {
  const root = await mkdtemp(path.join(os.tmpdir(), "contextweave-compile-"));
  roots.push(root);
  await mkdir(path.join(root, "src"), { recursive: true });
  await mkdir(path.join(root, "tests"), { recursive: true });
  await mkdir(path.join(root, "ignored"));
  await writeFile(path.join(root, "AGENTS.md"), "Use the established formatter and keep this repository read-only.\n");
  await writeFile(path.join(root, "package.json"), '{"name":"sample-project","scripts":{"test":"vitest"}}\n');
  await writeFile(path.join(root, "README.md"), "Sample project context.\n");
  await writeFile(path.join(root, ".gitignore"), "ignored/\n");
  await writeFile(path.join(root, "notes.md"), "Irrelevant notes are outside eligible source/context files.\n");
  await writeFile(path.join(root, "ignored", "extra.js"), "export function ignored() {}\n");
  await writeFile(path.join(root, "src", "AGENTS.md"), "Prefer existing formatting helpers.\n");
  await writeFile(path.join(root, "src", "package.json"), '{"name":"source-package","dependencies":{"shared":"local"}}\n');
  await writeFile(path.join(root, "src", "shared.js"), "export function normalizeTitle(value) { return value.trim().toLowerCase(); }\n");
  await writeFile(path.join(root, "src", "format.js"), 'import { normalizeTitle } from "./shared.js";\n\nexport function formatTitle(value) {\n  return normalizeTitle(value);\n}\n');
  await writeFile(path.join(root, "src", "unused.js"), "export function unrelated() { return 0; }\n");
  await writeFile(path.join(root, "tests", "format.test.js"), 'import { formatTitle } from "../src/format.js";\nimport { it, expect } from "vitest";\nit("formats", () => expect(formatTitle(" X ")).toBe("x"));\n');
  return root;
}

describe("compileContext", () => {
  it("does not fan out from a matching test into other tests that share its entry point", async () => {
    const root = await makeRoot();
    await writeFile(path.join(root, "tests", "feature.test.js"),
      'import { formatTitle } from "../src/format.js"; export function checkFormatting() { return formatTitle("X"); }');
    const result = compileContext(await indexRepository(root), { task: "checkFormatting", budget: 20_000 });
    expect(result.status).toBe("ready");
    expect(result.selectedFiles.map(({ path: filePath }) => filePath)).toEqual(expect.arrayContaining([
      "tests/feature.test.js", "src/format.js", "src/shared.js",
    ]));
    expect(result.omittedFiles).toContainEqual({
      path: "tests/format.test.js", reason: "not selected by task retrieval",
    });
  });

  it("fits optional dependencies to the serialized budget while preserving explicit dependency closure", async () => {
    const root = await makeRoot();
    await writeFile(path.join(root, "src", "shared.js"),
      `export const normalizeTitle = () => "${" x".repeat(1200)}";`);
    const index = await indexRepository(root);
    const options = { task: "formatTitle", budget: 400 };
    const optional = compileContext(index, options);
    expect(optional.status).toBe("ready");
    expect(optional.omittedFiles).toContainEqual({
      path: "src/shared.js", reason: "omitted to fit token budget",
    });
    expect(optional.omittedDependencies).toEqual([{
      fromPath: "src/format.js", path: "src/shared.js", reason: "omitted to fit token budget",
    }]);
    expect(optional.outputTokenEstimate).toBe(getEncoding("cl100k_base").encode(optional.bundle!, [], []).length);
    expect(optional.outputTokenEstimate).toBeLessThanOrEqual(options.budget);
    expect(optional.selectedFiles.map(({ path: filePath }) => filePath)).toContain("src/AGENTS.md");
    const required = compileContext(index, { ...options, requiredPaths: ["src/format.js"] });
    expect(required.status).toBe("budget_conflict");
    expect(required.selectedFiles.map(({ path: filePath }) => filePath)).toContain("src/shared.js");
    expect(required.bundle).toBeUndefined();
  });

  it("includes whole task matches, local dependencies, relevant tests, applicable instructions, and project metadata", async () => {
    const root = await makeRoot();
    const index = await indexRepository(root);
    const result = compileContext(index, { task: "formatTitle", budget: 20_000 });

    expect(result.status).toBe("ready");
    expect(result.selectedFiles.map((item) => item.path)).toEqual([
      "AGENTS.md",
      "package.json",
      "README.md",
      "src/AGENTS.md",
      "src/format.js",
      "src/package.json",
      "src/shared.js",
      "tests/format.test.js",
    ]);
    expect(result.bundle).toContain("Prefer existing formatting helpers.");
    expect(result.bundle).toContain('"name":"source-package"');
    expect(result.bundle).toContain('import { normalizeTitle } from "./shared.js";');
    expect(result.bundle).toContain("it(\"formats\"");
    expect(result.bundle).not.toContain("function unrelated");
    expect(result.unresolvedImports).toEqual([]);
    expect(result.omittedFiles).toContainEqual({ path: "ignored/", reason: "directory excluded by .gitignore" });
    expect(result.omittedFiles).toContainEqual({ path: "notes.md", reason: "unsupported file type" });

    const directTokens = getEncoding("cl100k_base").encode(result.bundle!, [], []).length;
    expect(result.outputTokenEstimate).toBe(directTokens);
    expect(result.inputTokenEstimate).toBeGreaterThan(result.outputTokenEstimate!);
    for (const selected of result.selectedFiles.filter((file) => file.path.endsWith(".js"))) {
      const source = index.sourceByPath.get(selected.path)!;
      expect(parseSource(selected.path, source).issues).toEqual([]);
    }
  });

  it("reports budget conflicts without returning a partial bundle", async () => {
    const root = await makeRoot();
    const result = compileContext(await indexRepository(root), {
      task: "unrelated task terms",
      budget: 1,
      requiredPaths: ["src/format.js"],
    });

    expect(result.status).toBe("budget_conflict");
    expect(result.bundle).toBeUndefined();
    expect(result.budgetConflict).toMatchObject({ overBy: result.outputTokenEstimate! - 1 });
    expect(result.selectedFiles.map((item) => item.path)).toContain("src/format.js");
    expect(result.selectedFiles.map((item) => item.path)).toContain("src/shared.js");
  });

  it("reports missing required files and refuses to emit a bundle", async () => {
    const root = await makeRoot();
    const result = compileContext(await indexRepository(root), {
      task: "formatTitle",
      budget: 20_000,
      requiredPaths: ["missing/required.ts", "../outside.js"],
    });

    expect(result.status).toBe("missing_required");
    expect(result.missingRequiredFiles).toEqual(["../outside.js", "missing/required.ts"]);
    expect(result.bundle).toBeUndefined();
  });

  it("blocks a task match that contains a suspected secret without echoing the value", async () => {
    const root = await makeRoot();
    const secret = "sk-proj-abcdefghijklmnopqrstuvwxyz123456";
    await writeFile(path.join(root, "src", "client.js"), `export const client = "${secret}";\n`);

    const index = await indexRepository(root);
    const result = compileContext(index, { task: "client", budget: 20_000 });
    const required = compileContext(index, { task: "unrelated", budget: 20_000, requiredPaths: ["src/client.js"] });

    expect(result.status).toBe("sensitive_context");
    expect(result.bundle).toBeUndefined();
    expect(JSON.stringify(result)).not.toContain(secret);
    expect(result.omittedFiles).toContainEqual({ path: "src/client.js", reason: "suspected secret pattern; file withheld" });
    expect(required.status).toBe("sensitive_context");
    expect(JSON.stringify(required)).not.toContain(secret);
  });

  it("withholds secret-like task text from compile results", async () => {
    const root = await makeRoot();
    const secret = "ghp_abcdefghijklmnopqrstuvwxyz1234567890";
    const result = compileContext(await indexRepository(root), { task: `inspect ${secret}`, budget: 20_000 });

    expect(result.status).toBe("sensitive_context");
    expect(result.task).toContain("withheld");
    expect(JSON.stringify(result)).not.toContain(secret);
  });

  it("blocks malformed selected source and reports unresolved imports for valid files", async () => {
    const root = await makeRoot();
    await writeFile(path.join(root, "src", "format.js"), 'import "./missing.js";\nexport function formatTitle() { return "ok";\n');
    const invalid = compileContext(await indexRepository(root), { task: "formatTitle", budget: 20_000 });
    expect(invalid.status).toBe("invalid_source");
    expect(invalid.bundle).toBeUndefined();
    expect(invalid.syntaxIssues.length).toBeGreaterThan(0);

    await writeFile(path.join(root, "src", "format.js"), 'import "./missing.js";\nexport function formatTitle() { return "ok"; }\n');
    const unresolved = compileContext(await indexRepository(root), { task: "formatTitle", budget: 20_000 });
    expect(unresolved.status).toBe("ready");
    expect(unresolved.unresolvedImports).toEqual([
      { fromPath: "src/format.js", specifier: "./missing.js", status: "unresolved", candidates: [] },
    ]);
  });

  it("returns no_match for a task with no matching symbol", async () => {
    const root = await makeRoot();
    const index = await indexRepository(root);
    const result = compileContext(index, { task: "unknownFeature", budget: 20_000 });

    expect(result.status).toBe("no_match");
    expect(result.bundle).toBeUndefined();
    expect(() => compileContext(index, { task: "anything", budget: 0 })).toThrow("positive safe integer");
  });
});
