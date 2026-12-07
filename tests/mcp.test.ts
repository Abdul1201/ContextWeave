import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";

const clients: Client[] = [];

afterEach(async () => {
  await Promise.all(clients.splice(0).map((client) => client.close()));
});

describe("ContextWeave MCP stdio server", () => {
  it("initializes, lists the compile tool, returns dependency-aware context, and rejects invalid input", async () => {
    const client = new Client({ name: "contextweave-protocol-smoke", version: "0.1.0" });
    clients.push(client);
    const workspace = path.resolve(".");
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [path.join(workspace, "node_modules", "tsx", "dist", "cli.mjs"), path.join(workspace, "src", "mcp", "index.ts")],
      cwd: workspace,
    });

    await client.connect(transport);
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name)).toContain("compile_context");

    const result = await client.callTool({
      name: "compile_context",
      arguments: {
        repository: path.join(workspace, "examples", "fixture"),
        task: "pLimit concurrency",
        budget: 10_000,
        requiredPaths: ["third-party/p-limit/index.js", "third-party/yocto-queue/index.js"],
      },
    });
    const response = JSON.parse(result.content.find((block) => block.type === "text")?.text ?? "null");

    expect(result.isError).not.toBe(true);
    expect(response).toMatchObject({ product: "ContextWeave", command: "compile", result: { status: "ready" } });
    expect(response.result.selectedFiles.map((file: { path: string }) => file.path)).toEqual([
      "third-party/p-limit/index.js",
      "third-party/yocto-queue/index.js",
    ]);
    expect(response.result.bundle).toContain("# ContextWeave compiled context");

    const invalid = await client.callTool({
      name: "compile_context",
      arguments: { repository: workspace, task: "answer", budget: -1 },
    });
    expect(invalid.isError).toBe(true);
  });
});
