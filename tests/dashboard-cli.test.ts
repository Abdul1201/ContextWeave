import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { runCli } from "../src/cli/run.js";

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

async function makeProject(): Promise<{ workspace: string; root: string; output: string }> {
  const workspace = await mkdtemp(path.join(os.tmpdir(), "contextweave-dashboard-"));
  roots.push(workspace);
  const root = path.join(workspace, "repo");
  await mkdir(root);
  await writeFile(path.join(root, "index.js"), 'export function answer() { return "PRIVATE_SOURCE_SENTINEL"; }\n');
  return { workspace, root, output: path.join(workspace, "report.html") };
}

function dashboardArgs(root: string, output: string): string[] {
  return [
    "dashboard", root, "--task", "answer", "--budget", "4000", "--models", path.resolve("examples/models.json"),
    "--task-kind", "edit", "--reasoning-effort", "medium", "--output-tokens", "1000", "--out", output,
  ];
}

describe("ContextWeave dashboard CLI", () => {
  it("writes a standalone metadata report outside the analyzed repository", async () => {
    const { root, output } = await makeProject();
    const code = await runCli(dashboardArgs(root, output), {
      stdout: () => undefined,
      stderr: () => undefined,
    });
    const html = await readFile(output, "utf8");

    expect(code).toBe(0);
    expect(html).toContain("ContextWeave Dashboard");
    expect(html).toContain("answer");
    expect(html).not.toContain("PRIVATE_SOURCE_SENTINEL");
  });

  it("refuses output inside the analyzed repository", async () => {
    const { root } = await makeProject();
    const output = path.join(root, "dashboard.html");
    const code = await runCli(dashboardArgs(root, output), {
      stdout: () => undefined,
      stderr: () => undefined,
    });

    expect(code).toBe(1);
    await expect(readFile(output, "utf8")).rejects.toThrow();
  });

  it("refuses to overwrite an existing report", async () => {
    const { root, output } = await makeProject();
    await writeFile(output, "keep this report");
    const code = await runCli(dashboardArgs(root, output), {
      stdout: () => undefined,
      stderr: () => undefined,
    });

    expect(code).toBe(1);
    await expect(readFile(output, "utf8")).resolves.toBe("keep this report");
  });

  it("rejects a malformed caller-supplied route catalog", async () => {
    const { workspace } = await makeProject();
    const catalog = path.join(workspace, "models.json");
    await writeFile(catalog, '{"profiles":[]}');
    const errors: string[] = [];
    const code = await runCli([
      "route", "--models", catalog, "--task-kind", "edit", "--reasoning-effort", "medium",
      "--context-tokens", "10", "--output-tokens", "5",
    ], { stdout: () => undefined, stderr: (value) => errors.push(value) });

    expect(code).toBe(1);
    expect(errors[0]).toContain("models array");
  });
});
