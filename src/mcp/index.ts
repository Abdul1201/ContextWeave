#!/usr/bin/env node
import { readFileSync } from "node:fs";
import { McpServer, type CallToolResult } from "@modelcontextprotocol/server";
import { serveStdio } from "@modelcontextprotocol/server/stdio";
import { z } from "zod";
import { compileContext } from "../compressor/compiler.js";
import { indexRepository } from "../indexer/index.js";

const MAX_REPOSITORY_PATH_LENGTH = 4_096;
const MAX_TASK_LENGTH = 10_000;
const MAX_TOKEN_BUDGET = 1_000_000;
const MAX_REQUIRED_PATHS = 1_000;
const MAX_REQUIRED_PATH_LENGTH = 2_048;
const { version } = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8")) as { version: string };

function createContextWeaveMcpServer(): McpServer {
  const server = new McpServer({ name: "ContextWeave", version });

  server.registerTool(
    "compile_context",
    {
      description: "Compile read-only, task-focused context from a caller-authorized local JavaScript or TypeScript repository. Uses ContextWeave's bounded Tree-sitter indexer and exact token accounting. Does not execute repository code or contact a model provider.",
      inputSchema: {
        repository: z.string().trim().min(1).max(MAX_REPOSITORY_PATH_LENGTH),
        task: z.string().trim().min(1).max(MAX_TASK_LENGTH),
        budget: z.number().int().positive().max(MAX_TOKEN_BUDGET),
        requiredPaths: z.array(z.string().trim().min(1).max(MAX_REQUIRED_PATH_LENGTH)).max(MAX_REQUIRED_PATHS).optional(),
      },
    },
    async ({ repository, task, budget, requiredPaths }): Promise<CallToolResult> => {
      try {
        const index = await indexRepository(repository);
        const result = compileContext(index, { task, budget, ...(requiredPaths ? { requiredPaths } : {}) });
        const response = { product: "ContextWeave", command: "compile", root: index.root, result };
        return {
          content: [{ type: "text", text: JSON.stringify(response, null, 2) }],
          structuredContent: response,
        };
      } catch (error) {
        const message = error instanceof Error ? error.message : "Unexpected context compilation error";
        return {
          content: [{ type: "text", text: JSON.stringify({ product: "ContextWeave", command: "compile", status: "error", error: message }) }],
          isError: true,
        };
      }
    },
  );

  return server;
}

await serveStdio(() => createContextWeaveMcpServer());
