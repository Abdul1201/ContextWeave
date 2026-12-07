import { describe, expect, it } from "vitest";
import { renderDashboard, type DashboardData } from "../src/dashboard/render.js";

const sample: DashboardData = {
  repositoryName: "demo-project",
  task: "normalize title",
  budget: 4000,
  indexedFileCount: 2,
  symbols: [{ name: "normalizeTitle", kind: "function", signature: "function normalizeTitle/1", path: "src/shared.js", startLine: 1 }],
  reuseCandidates: [{
    matchType: "structural",
    score: 0.82,
    explanation: "Matching normalized AST; review behavior independently.",
    symbols: [
      { name: "normalizeTitle", signature: "function normalizeTitle/1", path: "src/one.js", startLine: 1 },
      { name: "normalizeTitle", signature: "function normalizeTitle/1", path: "src/two.js", startLine: 3 },
    ],
  }],
  reuseSearch: { comparisonsPerformed: 3, truncated: false },
  compilation: {
    status: "ready",
    inputTokenEstimate: 1000,
    outputTokenEstimate: 320,
    reductionPercentage: 68,
    selectedFiles: [{ path: "src/shared.js", roles: ["task_match"] }],
  },
  route: { status: "recommended", modelId: "reasoning-large", provider: "example-provider", explanation: "Sample catalog recommendation only." },
};

describe("renderDashboard", () => {
  it("renders index, reuse, compile, and route evidence without source bodies", () => {
    const html = renderDashboard({ ...sample, sourceSentinel: "DO_NOT_RENDER_SOURCE_BODY" } as DashboardData);

    expect(html).toContain("ContextWeave Dashboard");
    expect(html).toContain("<span>Indexed files</span><strong>2</strong>");
    expect(html).toContain("normalizeTitle");
    expect(html).toContain("review behavior independently");
    expect(html).toContain("No benchmark report supplied");
    expect(html).toContain("Structural comparisons");
    expect(html).toContain("82%");
    expect(html).toContain("Structural");
    expect(html).toContain("1,000");
    expect(html).toContain("reasoning-large");
    expect(html).toContain("Filter symbols and reuse evidence");
    expect(html).not.toContain("DO_NOT_RENDER_SOURCE_BODY");
    expect(html).not.toContain("Compiled context bundle");
  });

  it("renders supplied benchmark retention, latency, and omission evidence safely", () => {
    const html = renderDashboard({
      ...sample,
      benchmark: {
        fixture: "fixture <local>",
        encoding: "cl100k_base",
        reproducibilitySha256: "a".repeat(64),
        cases: [{
          id: "task",
          task: "formatTitle <safe>",
          requiredPaths: ["src/shared.js"],
          measurements: [
            { strategy: "task_only", status: "ready", inputTokens: 50, outputTokens: 20, latency: { medianMs: 0.5, minMs: 0.4, maxMs: 0.6, sampleCount: 5 }, requiredContext: { retentionPercentage: 0, retainedPaths: [], missingPaths: ["src/shared.js"] }, omittedFiles: [{ path: "src/shared.js", reason: "not selected <safe>" }] },
          ],
        }],
      },
    });

    expect(html).toContain("Retrieval benchmark");
    expect(html).toContain("task_only");
    expect(html).toContain("0.5 ms");
    expect(html).toContain("src/shared.js: not selected &lt;safe&gt;");
    expect(html).not.toContain("fixture <local>");
    expect(html).toContain("fixture &lt;local&gt;");
    expect(html).not.toContain("formatTitle <safe>");
  });

  it("escapes task and symbol metadata before writing HTML", () => {
    const html = renderDashboard({
      ...sample,
      task: '</script><script>alert("task")</script>',
      symbols: [{ name: '<img src=x onerror="alert(1)">', kind: "function", signature: "unsafe", path: "src/<script>.js", startLine: 1 }],
    });

    expect(html).not.toContain('</script><script>alert');
    expect(html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt;");
    expect(html).toContain("&lt;/script&gt;&lt;script&gt;alert(&quot;task&quot;)&lt;/script&gt;");
  });
});

it("distinguishes a budget conflict from an emitted bundle", () => {
  const ready = renderDashboard(sample);
  expect(ready).toContain("Selected bundle</span> 320 tokens");
  expect(ready).not.toContain("No bundle emitted");
  const conflict = renderDashboard({
    ...sample, compilation: { ...sample.compilation, status: "budget_conflict", outputTokenEstimate: 4200 },
  });
  expect(conflict).toContain("Candidate size</span> 4,200 tokens");
  expect(conflict).toContain("No bundle emitted. CLI exit code 3.");
  expect(conflict).not.toContain("Selected bundle");
});
