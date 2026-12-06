# ContextWeave MCP integration plan

## Current status

ContextWeave does not currently expose an MCP server. This document is a design plan, not an integration claim. Before implementation, review the current MCP TypeScript SDK and host requirements, then pin a supported version and update the dependency/security review.

## Proposed shape

- Local stdio transport only; no HTTP listener, remote service, provider API, or repository command execution.
- Thin tools delegate to the current core APIs: index repository, explain reuse candidates, compile context, and recommend a model from a caller-supplied catalog.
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
