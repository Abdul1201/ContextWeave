import { createHash } from "node:crypto";
import path from "node:path";
import Parser from "tree-sitter";
import JavaScript from "tree-sitter-javascript";
import TypeScriptGrammars from "tree-sitter-typescript";

export type SourceLanguage = "javascript" | "typescript";

export interface SourceLocation {
  startLine: number;
  endLine: number;
}

export interface ParsedSymbol extends SourceLocation {
  name: string;
  kind: string;
  /** AST-derived summary, intentionally excludes source literals and bodies. */
  signature: string;
  /** Internal syntax fingerprint; do not expose in CLI output or logs. */
  normalizedAst: string;
  /** Internal structural evidence; excludes identifier and literal contents. */
  astFeatures: string[];
  /** Tree-sitter parameter count for callables, otherwise null. */
  parameterCount: number | null;
}

export interface ParsedImport extends SourceLocation {
  specifier: string;
  kind: "import" | "re-export";
}

export interface ParseIssue extends SourceLocation {
  nodeType: string;
  kind: "error" | "missing";
}

export interface ParseResult {
  language: SourceLanguage;
  symbols: ParsedSymbol[];
  imports: ParsedImport[];
  issues: ParseIssue[];
}

const SYMBOL_KINDS = new Map<string, string>([
  ["function_declaration", "function"],
  ["class_declaration", "class"],
  ["interface_declaration", "interface"],
  ["type_alias_declaration", "type"],
  ["enum_declaration", "enum"],
  ["method_definition", "method"],
  ["method_signature", "method"],
]);

function languageForPath(filePath: string): SourceLanguage {
  const extension = path.extname(filePath).toLowerCase();
  if ([".ts", ".tsx"].includes(extension)) return "typescript";
  if ([".js", ".jsx"].includes(extension)) return "javascript";
  throw new Error(`Unsupported source extension: ${extension || "(none)"}`);
}

function grammarForPath(filePath: string): unknown {
  const extension = path.extname(filePath).toLowerCase();
  if (extension === ".tsx") return TypeScriptGrammars.tsx;
  if (extension === ".ts") return TypeScriptGrammars.typescript;
  if (extension === ".jsx" || extension === ".js") return JavaScript;
  throw new Error(`Unsupported source extension: ${extension || "(none)"}`);
}

function lineSpan(node: Parser.SyntaxNode): SourceLocation {
  const startLine = node.startPosition.row + 1;
  const endRow = node.endPosition.row;
  const endLine = Math.max(startLine, endRow + (node.endPosition.column === 0 ? 0 : 1));
  return { startLine, endLine };
}

function canonicalize(node: Parser.SyntaxNode): string {
  if (node.type === "comment") return "";
  if (node.childCount === 0) {
    return node.isNamed ? `${node.type}:${node.text}` : node.text;
  }
  const children = node.children.map(canonicalize).filter(Boolean);
  return `${node.type}[${children.join(" ")}]`;
}

function structuralLabel(node: Parser.SyntaxNode): string {
  if (node.type === "comment") return "";
  return node.isNamed ? `node:${node.type}` : `token:${node.text}`;
}

function structuralFeatures(node: Parser.SyntaxNode): string[] {
  const features: string[] = [];
  const visit = (current: Parser.SyntaxNode): void => {
    if (current.type === "comment") return;
    const parentLabel = structuralLabel(current);
    if (parentLabel) features.push(parentLabel);
    for (const child of current.children) {
      if (child.type === "comment") continue;
      const childLabel = structuralLabel(child);
      if (parentLabel && childLabel) features.push(`edge:${parentLabel}>${childLabel}`);
      visit(child);
    }
  };
  visit(node);
  return features;
}

function declarationName(node: Parser.SyntaxNode): string | undefined {
  const nameNode = node.childForFieldName("name");
  if (nameNode) return nameNode.text;
  if (node.type !== "variable_declarator") return undefined;

  return node.childForFieldName("name")?.text;
}

function kindForNode(node: Parser.SyntaxNode): string | undefined {
  const mapped = SYMBOL_KINDS.get(node.type);
  if (mapped) return mapped;
  if (node.type !== "variable_declarator") return undefined;
  let scope = node.parent?.parent ?? null;
  if (scope?.type === "export_statement") scope = scope.parent;
  if (scope?.type !== "program") return undefined;
  const value = node.childForFieldName("value");
  return value && ["arrow_function", "function_expression"].includes(value.type) ? "function" : "variable";
}

function parameterNode(node: Parser.SyntaxNode): Parser.SyntaxNode | null {
  if (node.type === "variable_declarator") {
    return node.childForFieldName("value")?.childForFieldName("parameters") ?? null;
  }
  return node.childForFieldName("parameters");
}

function signatureFor(node: Parser.SyntaxNode, kind: string, name: string): string {
  const parameters = parameterNode(node);
  if (!parameters) return `${kind} ${name}`;
  const parameterCount = parameters.namedChildren.filter((parameter) => !parameter.isExtra).length;
  return `${kind} ${name}/${parameterCount}`;
}

function parameterCountFor(node: Parser.SyntaxNode): number | null {
  const parameters = parameterNode(node);
  return parameters ? parameters.namedChildren.filter((parameter) => !parameter.isExtra).length : null;
}

function pushSymbols(node: Parser.SyntaxNode, output: ParsedSymbol[]): void {
  const kind = kindForNode(node);
  const name = declarationName(node);
  if (kind && name) {
    output.push({
      name,
      kind,
      signature: signatureFor(node, kind, name),
      normalizedAst: createHash("sha256").update(canonicalize(node)).digest("hex"),
      astFeatures: structuralFeatures(node),
      parameterCount: parameterCountFor(node),
      ...lineSpan(node),
    });
  }
  for (const child of node.namedChildren) pushSymbols(child, output);
}

function importSpecifier(node: Parser.SyntaxNode): string | undefined {
  const sourceNode = node.childForFieldName("source");
  if (!sourceNode) return undefined;
  const fragment = sourceNode.namedChildren
    .filter((child) => child.type === "string_fragment")
    .map((child) => child.text)
    .join("");
  if (fragment) return fragment;
  const raw = sourceNode.text;
  return raw.length >= 2 ? raw.slice(1, -1) : undefined;
}

function pushImports(node: Parser.SyntaxNode, output: ParsedImport[]): void {
  if (node.type === "import_statement" || node.type === "export_statement") {
    const specifier = importSpecifier(node);
    if (specifier !== undefined) {
      output.push({
        specifier,
        kind: node.type === "import_statement" ? "import" : "re-export",
        ...lineSpan(node),
      });
    }
  }
  for (const child of node.namedChildren) pushImports(child, output);
}

function pushIssues(node: Parser.SyntaxNode, output: ParseIssue[]): void {
  if (node.isError || node.type === "ERROR") {
    output.push({ ...lineSpan(node), nodeType: node.type, kind: "error" });
  } else if (node.isMissing) {
    output.push({ ...lineSpan(node), nodeType: node.type, kind: "missing" });
  }
  for (const child of node.children) pushIssues(child, output);
}

/** Parse one ContextWeave JS/TS input and extract declaration/import facts from Tree-sitter nodes. */
export function parseSource(filePath: string, source: string): ParseResult {
  const parser = new Parser();
  parser.setLanguage(grammarForPath(filePath) as never);
  // The native UTF-16 input buffer needs room for the source and its terminator.
  const tree = parser.parse(source, undefined, { bufferSize: source.length + 1 });
  const symbols: ParsedSymbol[] = [];
  const imports: ParsedImport[] = [];
  const issues: ParseIssue[] = [];
  pushSymbols(tree.rootNode, symbols);
  pushImports(tree.rootNode, imports);
  pushIssues(tree.rootNode, issues);
  symbols.sort((left, right) => left.startLine - right.startLine || left.name.localeCompare(right.name));
  imports.sort((left, right) => left.startLine - right.startLine);
  issues.sort((left, right) => left.startLine - right.startLine || left.kind.localeCompare(right.kind));
  return { language: languageForPath(filePath), symbols, imports, issues };
}
