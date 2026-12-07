import { describe, expect, it } from "vitest";
import { parseSource } from "../src/parser/ast.js";

describe("parseSource", () => {
  it("extracts JavaScript declarations, imports, and line provenance from AST nodes", () => {
    const parsed = parseSource("src/math.js", `import { clamp } from "./numbers.js";\nexport function add(left, right) {\n  return left + right;\n}`);

    expect(parsed.language).toBe("javascript");
    expect(parsed.imports).toEqual([{ specifier: "./numbers.js", kind: "import", startLine: 1, endLine: 1 }]);
    expect(parsed.symbols).toEqual([
      expect.objectContaining({ name: "add", kind: "function", signature: "function add/2", startLine: 2, endLine: 4 }),
    ]);
    expect(parsed.issues).toEqual([]);
  });

  it("uses the TypeScript and TSX grammars for typed functions and components", () => {
    const typed = parseSource("src/math.ts", "export const inc = (value: number): number => value + 1;");
    const component = parseSource("src/Card.tsx", "export function Card() { return <article />; }");

    expect(typed.symbols[0]).toMatchObject({ name: "inc", kind: "function", signature: "function inc/1" });
    expect(component.symbols[0]).toMatchObject({ name: "Card", kind: "function", signature: "function Card/0" });
    expect(typed.issues).toEqual([]);
    expect(component.issues).toEqual([]);
  });

  it("does not count comments as callable parameters", () => {
    const parsed = parseSource("src/math.js", "function add(left, /* explanation */ right) { return left + right; }");

    expect(parsed.symbols[0].signature).toBe("function add/2");
  });

  it("derives privacy-safe structural features from Tree-sitter nodes and retains syntax operators", () => {
    const parsed = parseSource("src/math.js", "function add(left, right) { return left + 5; }");
    const symbol = parsed.symbols[0];

    expect(symbol.parameterCount).toBe(2);
    expect(symbol.astFeatures).toContain("token:+");
    expect(symbol.astFeatures.some((feature) => feature.includes("left") || feature.includes("5"))).toBe(false);
  });

  it("keeps block-local variables out of repository-level symbols", () => {
    const parsed = parseSource("src/math.js", "export function add(a, b) { const temporary = a + b; return temporary; }");

    expect(parsed.symbols.map((symbol) => symbol.name)).toEqual(["add"]);
  });

  it("reports malformed source using AST error nodes without throwing", () => {
    const parsed = parseSource("broken.ts", "export function missing( {");

    expect(parsed.issues.length).toBeGreaterThan(0);
    expect(parsed.issues[0]).toMatchObject({ kind: "error", startLine: 1 });
  });

  it("rejects unsupported file extensions", () => {
    expect(() => parseSource("src/file.py", "pass")).toThrow("Unsupported source extension");
  });
});

it("preserves Unicode text and line provenance beyond the native default buffer", () => {
  const source = `// ${"🙂".repeat(16384)}\r\nimport item from "./élan.js";\r\nexport function readItem() { return item; }\r\n`;
  const parsed = parseSource("large.js", source);

  expect(parsed.issues).toEqual([]);
  expect(parsed.imports).toEqual([{ kind: "import", specifier: "./élan.js", startLine: 2, endLine: 2 }]);
  expect(parsed.symbols).toEqual([
    expect.objectContaining({ name: "readItem", startLine: 3, endLine: 3 }),
  ]);
});
