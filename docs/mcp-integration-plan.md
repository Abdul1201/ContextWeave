# ContextWeave MCP integration plan

## Current status

At the start of the 2026-12-07 MCP milestone, ContextWeave exposed no MCP server. The minimal read-only `compile_context` tool is now implemented. Protocol smoke and actual Codex host verification are reported separately in `docs/lifecycle/05-verify.md`.

## Proposed shape

- Local stdio transport only; no HTTP listener, remote service, provider API, or repository command execution.
- Start with one thin tool delegating to current core APIs: compile context using the repository indexer and compiler. Reuse, index, and route tools remain future candidates.
- Return structured ContextWeave statuses, paths, provenance, token counts, omissions, and conflict explanations.
- Keep filesystem reads bounded to a caller-authorized root and preserve the indexer's symlink, ignore, size, and extension rules.
- Treat compiled bundles as sensitive source material. Do not log tool arguments or bundle bodies; let the host/user control where results are sent.
- Keep routing local. The MCP layer must not convert a recommendation into an unapproved provider request.

## Implementation gates

1. Verify the current protocol SDK, Node compatibility, tool schema conventions, and host launch model from primary sources.
2. Add a separate stdio server entrypoint and tests for initialization, tool listing, valid/invalid calls, error statuses, and clean shutdown.
3. Add boundary tests for malicious paths, symlinks, oversized requests, sensitive context, and required-file/budget conflicts.
4. Document host configuration without including user credentials or project-specific absolute paths.
5. Run protocol tests, full Vitest/build, clean install, security review, and package dry run before marking MCP support implemented.

## Official documentation checked — 2026-12-07

- MCP TypeScript SDK v2 uses `@modelcontextprotocol/server` and `@modelcontextprotocol/client`; the SDK documents stdio as JSON-RPC over stdin/stdout and explicitly reserves stdout for protocol traffic. [SDK v2](https://ts.sdk.modelcontextprotocol.io/v2/), [stdio transport](https://ts.sdk.modelcontextprotocol.io/v2/serving/stdio), [client quickstart](https://ts.sdk.modelcontextprotocol.io/v2/get-started/first-client.html).
- OpenAI documents Codex CLI/IDE MCP configuration and the shared config file. [Codex Docs MCP setup](https://developers.openai.com/learn/docs-mcp).
- The official GfG challenge page describes a one-month contest after workshop; its access page publishes required submission artifacts and judging criteria. [Program page](https://www.geeksforgeeks.org/build-with-codex/), [challenge and rubric](https://www.geeksforgeeks.org/build-with-codex-access-code).

## Implementation status

- Implemented: local stdio `compile_context`, bounded arguments, same authorized-root indexer, structured result, and no stdout logging.
- Automated protocol smoke: passed initialization, tool listing, successful dependency-aware compile, invalid budget rejection, and stdout framing using the official SDK client.
- Real Codex CLI verification: `codex mcp list` showed the registered server. A headless call using `approval_policy="never"` was rejected by Codex's MCP approval gate; a second isolated `codex exec` with a per-tool `approval_mode="approve"` override succeeded under `--sandbox read-only` and selected both fixture files (1,465 tokens). The approval override was per invocation.
- Final package smoke and current security diff review are recorded in `docs/lifecycle/05-verify.md` and `06-review.md`.
