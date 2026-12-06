import { describe, expect, it } from "vitest";
import { recommendModel, type ModelProfile, type RouteRequest } from "../src/router/advisor.js";

const request: RouteRequest = {
  taskKind: "edit",
  reasoningEffort: "medium",
  contextTokens: 10_000,
  reservedOutputTokens: 2_000,
};

const profiles: ModelProfile[] = [
  { id: "small", provider: "local", contextWindowTokens: 8_192, supportedTaskKinds: ["edit"], supportedReasoningEfforts: ["medium"], costRank: 1 },
  { id: "zeta", provider: "local", contextWindowTokens: 32_000, supportedTaskKinds: ["edit"], supportedReasoningEfforts: ["medium"], costRank: 5 },
  { id: "alpha", provider: "local", contextWindowTokens: 16_000, supportedTaskKinds: ["edit"], supportedReasoningEfforts: ["medium"], costRank: 5 },
  { id: "fast-only", provider: "local", contextWindowTokens: 32_000, supportedTaskKinds: ["edit"], supportedReasoningEfforts: ["low"], costRank: 0 },
];

describe("recommendModel", () => {
  it("selects the least-cost fitting capable profile with a deterministic tie-break", () => {
    const result = recommendModel(request, profiles);

    expect(result).toMatchObject({
      product: "ContextWeave",
      command: "route",
      status: "recommended",
      selectedModel: { id: "alpha", provider: "local", contextWindowTokens: 16_000, costRank: 5 },
    });
    expect(result.candidates.find((item) => item.id === "small")?.reasons).toContain("context window is smaller than context plus reserved output");
    expect(result.candidates.find((item) => item.id === "fast-only")?.reasons).toContain("reasoning effort is unsupported");
  });

  it("reports when capable profiles cannot fit the requested context", () => {
    const result = recommendModel({ ...request, contextTokens: 31_000 }, profiles);
    expect(result.status).toBe("no_model_fits_context");
    expect(result.selectedModel).toBeUndefined();
  });

  it("reports when no profile supports both the task kind and reasoning effort", () => {
    const result = recommendModel({ ...request, taskKind: "design", reasoningEffort: "high" }, profiles);
    expect(result.status).toBe("no_capable_model");
    expect(result.candidates.every((item) => item.reasons.length > 0)).toBe(true);
  });

  it("rejects invalid token counts and malformed or duplicate catalog profiles", () => {
    expect(() => recommendModel({ ...request, contextTokens: -1 }, profiles)).toThrow(/token counts/);
    expect(() => recommendModel(request, [profiles[0]!, profiles[0]!])).toThrow(/unique/);
    expect(() => recommendModel(request, [{ ...profiles[0]!, costRank: -1 }])).toThrow(/costRank/);
  });
});
