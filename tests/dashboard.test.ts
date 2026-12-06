import { describe, expect, it } from "vitest";
import { renderDashboard, type DashboardData } from "../src/dashboard/render.js";

const sample: DashboardData = {
  repositoryName: "demo-project",
  task: "normalize title",
  budget: 4000,
  indexedFileCount: 2,
  symbols: [{ name: "normalizeTitle", kind: "function", signature: "function normalizeTitle/1", path: "src/shared.js", startLine: 1 }],
  reuseCandidates: [{
    explanation: "Matching normalized AST; review behavior independently.",
    symbols: [
      { name: "normalizeTitle", signature: "function normalizeTitle/1", path: "src/one.js", startLine: 1 },
      { name: "normalizeTitle", signature: "function normalizeTitle/1", path: "src/two.js", startLine: 3 },
    ],
  }],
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
    expect(html).toContain("1,000");
    expect(html).toContain("reasoning-large");
    expect(html).toContain("Filter symbols and reuse evidence");
    expect(html).not.toContain("DO_NOT_RENDER_SOURCE_BODY");
    expect(html).not.toContain("Compiled context bundle");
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
