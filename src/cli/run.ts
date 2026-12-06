import { indexRepository } from "../indexer/index.js";
import { findReuseCandidates } from "../reuse/match.js";

interface Output {
  stdout: (value: string) => void;
  stderr: (value: string) => void;
}

const HELP = `ContextWeave — Find reusable code. Build focused context.

Usage:
  contextweave index <repository> [--json]
  contextweave reuse <repository> [--json]
  contextweave --help

Commands:
  index   Parse JS/TS files and list symbols, imports, and source locations.
  reuse   Find exact normalized AST matches to review as reuse candidates.

Analyzed repositories are read-only. ContextWeave does not execute repository code.`;

const defaultOutput: Output = {
  stdout: (value) => process.stdout.write(`${value}\n`),
  stderr: (value) => process.stderr.write(`${value}\n`),
};

export async function runCli(args: string[], output: Output = defaultOutput): Promise<number> {
  if (args.length === 0 || args[0] === "--help" || args[0] === "-h") {
    output.stdout(HELP);
    return 0;
  }

  const [command, ...rest] = args;
  if (command !== "index" && command !== "reuse") {
    output.stderr(`ContextWeave: unknown command "${command}". Run contextweave --help.`);
    return 2;
  }
  const json = rest.includes("--json");
  const positionals = rest.filter((arg) => arg !== "--json");
  if (positionals.length !== 1) {
    output.stderr(`ContextWeave: ${command} requires one repository path. Run contextweave --help.`);
    return 2;
  }

  try {
    const index = await indexRepository(positionals[0]);
    if (command === "index") {
      const visibleIndex = {
        product: "ContextWeave",
        command,
        root: index.root,
        files: index.files,
        symbols: index.symbols.map(({ normalizedAst: _normalizedAst, ...symbol }) => symbol),
        imports: index.imports,
        issues: index.issues,
        skippedLargeFiles: index.skippedLargeFiles,
      };
      if (json) output.stdout(JSON.stringify(visibleIndex, null, 2));
      else {
        output.stdout(`ContextWeave indexed ${index.files.length} source files.`);
        for (const symbol of visibleIndex.symbols) {
          output.stdout(`  ${symbol.path}:${symbol.startLine}  ${symbol.signature}`);
        }
        for (const item of index.imports) {
          output.stdout(`  import ${item.specifier}  (${item.path}:${item.startLine})`);
        }
        for (const issue of index.issues) {
          output.stderr(`  syntax ${issue.kind}  ${issue.path}:${issue.startLine}`);
        }
      }
      return 0;
    }

    const candidates = findReuseCandidates(index);
    const result = { product: "ContextWeave", command, root: index.root, candidates };
    if (json) output.stdout(JSON.stringify(result, null, 2));
    else {
      output.stdout(`ContextWeave found ${candidates.length} exact reuse candidate group(s).`);
      for (const candidate of candidates) {
        output.stdout(`  ${candidate.explanation}`);
        for (const symbol of candidate.symbols) {
          output.stdout(`    ${symbol.path}:${symbol.startLine}  ${symbol.signature}`);
        }
      }
    }
    return 0;
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unexpected indexing error";
    output.stderr(`ContextWeave: ${message}`);
    return 1;
  }
}
