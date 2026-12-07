# RC4 package verification

Artifact D:/ContextWeave-RC4/contextweave-0.1.1-rc.4.tgz. SHA-256 80d3474b999143e7c96bd2fd422b9324e2731435d298fe0e18b6caa2cc31acc8.

- npm test passed 74 tests. npm run build passed.
- Two fixture benchmark runs matched digest 5a71fafa73b80b0b39c076efab07c8cb3c9f246fa15aa41af5502aa33770468e. Command: node dist/cli/index.js benchmark examples/fixture --tasks benchmarks/tasks.json --json --out <new-report>.
- npm pack --pack-destination D:/ContextWeave-RC4; fresh consumer npm init -y and npm install --no-audit --no-fund D:/ContextWeave-RC4/contextweave-0.1.1-rc.4.tgz. Installed help passed. npm reported native dependency install-script notices. The installed CLI, dashboard and MCP ran successfully.
- Installed compile used src, query compileContext, budget 8000, and both mode flags with --json. Retention exited 3 with a 10,461-token candidate and aggressive exited 0 with a 7,453-token bundle. The installed dashboard used the same inputs with examples/models.json, task kind edit, reasoning effort medium and 1000 reserved output tokens. Generated HTML verified the distinct labels and no-bundle message.
- Installed MCP processed the real [trial call](d-retrieval.json), retaining index.js and package metadata from the pinned source.

Package source commit 58b5c5b4f7aa8793ee3523c8c9378f23eb19e663. The worktree content used by npm pack matches that compiler revision.
