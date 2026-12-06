import { describe, expect, it } from "vitest";
import { resolveImport } from "../src/indexer/resolve.js";

describe("resolveImport", () => {
  it("resolves exact and supported TypeScript source paths", () => {
    const files = new Set(["src/main.ts", "src/shared.js", "src/helper.ts"]);

    expect(resolveImport("src/main.ts", "./shared.js", files)).toEqual({ status: "local", path: "src/shared.js" });
    expect(resolveImport("src/main.ts", "./helper.js", files)).toEqual({ status: "local", path: "src/helper.ts" });
  });

  it("reports unresolved, ambiguous, and root-escaping imports without guessing", () => {
    const files = new Set(["src/main.js", "src/lib.js", "src/lib.ts"]);

    expect(resolveImport("src/main.js", "./missing.js", files)).toMatchObject({ status: "unresolved" });
    expect(resolveImport("src/main.js", "./lib", files)).toMatchObject({ status: "ambiguous", candidates: ["src/lib.js", "src/lib.ts"] });
    expect(resolveImport("src/main.js", "../../../private.js", files)).toEqual({ status: "root_escape" });
  });

  it("classifies package imports as external", () => {
    expect(resolveImport("src/main.js", "@scope/package", new Set(["src/main.js"]))).toEqual({ status: "external" });
  });
});
