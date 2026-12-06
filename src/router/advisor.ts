export const TASK_KINDS = ["lookup", "edit", "debug", "design"] as const;
export const REASONING_EFFORTS = ["low", "medium", "high"] as const;

export type TaskKind = (typeof TASK_KINDS)[number];
export type ReasoningEffort = (typeof REASONING_EFFORTS)[number];

export interface ModelProfile {
  id: string;
  provider: string;
  contextWindowTokens: number;
  supportedTaskKinds: TaskKind[];
  supportedReasoningEfforts: ReasoningEffort[];
  /** Caller-provided ordinal preference; this is not a live price. Lower ranks are preferred. */
  costRank: number;
}

export interface RouteRequest {
  taskKind: TaskKind;
  reasoningEffort: ReasoningEffort;
  contextTokens: number;
  reservedOutputTokens: number;
}

export interface RouteCandidate {
  id: string;
  provider: string;
  contextWindowTokens: number;
  costRank: number;
  eligible: boolean;
  reasons: string[];
}

export interface RouteRecommendation {
  product: "ContextWeave";
  command: "route";
  status: "recommended" | "no_model_fits_context" | "no_capable_model";
  request: RouteRequest;
  selectedModel?: Pick<ModelProfile, "id" | "provider" | "contextWindowTokens" | "costRank">;
  candidates: RouteCandidate[];
  explanation: string;
}

function isOneOf<T extends string>(value: unknown, choices: readonly T[]): value is T {
  return typeof value === "string" && choices.includes(value as T);
}

function compareIds(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0;
}

function validateRequest(request: RouteRequest): void {
  if (!isOneOf(request.taskKind, TASK_KINDS)) throw new Error("Unknown task kind");
  if (!isOneOf(request.reasoningEffort, REASONING_EFFORTS)) throw new Error("Unknown reasoning effort");
  if (!Number.isSafeInteger(request.contextTokens) || request.contextTokens < 0 ||
      !Number.isSafeInteger(request.reservedOutputTokens) || request.reservedOutputTokens < 0 ||
      !Number.isSafeInteger(request.contextTokens + request.reservedOutputTokens)) {
    throw new Error("Context and reserved output token counts must be non-negative safe integers");
  }
}

function validateProfiles(profiles: ModelProfile[]): void {
  const ids = new Set<string>();
  for (const profile of profiles) {
    if (!profile || typeof profile !== "object") throw new Error("Each model profile must be an object");
    if (typeof profile.id !== "string" || profile.id.trim().length === 0) throw new Error("Model profile ids must be non-empty strings");
    if (ids.has(profile.id)) throw new Error("Model profile ids must be unique");
    ids.add(profile.id);
    if (typeof profile.provider !== "string" || profile.provider.trim().length === 0) throw new Error(`Model ${profile.id} provider must be a non-empty string`);
    if (!Number.isSafeInteger(profile.contextWindowTokens) || profile.contextWindowTokens <= 0) {
      throw new Error(`Model ${profile.id} contextWindowTokens must be a positive safe integer`);
    }
    if (typeof profile.costRank !== "number" || !Number.isFinite(profile.costRank) || profile.costRank < 0) {
      throw new Error(`Model ${profile.id} costRank must be a finite non-negative number`);
    }
    if (!Array.isArray(profile.supportedTaskKinds) || profile.supportedTaskKinds.length === 0 ||
        profile.supportedTaskKinds.some((item) => !isOneOf(item, TASK_KINDS))) {
      throw new Error(`Model ${profile.id} supportedTaskKinds must contain valid task kinds`);
    }
    if (!Array.isArray(profile.supportedReasoningEfforts) || profile.supportedReasoningEfforts.length === 0 ||
        profile.supportedReasoningEfforts.some((item) => !isOneOf(item, REASONING_EFFORTS))) {
      throw new Error(`Model ${profile.id} supportedReasoningEfforts must contain valid reasoning efforts`);
    }
  }
}

/** Recommend a caller-catalog model locally; this function never discovers or invokes providers. */
export function recommendModel(request: RouteRequest, profiles: ModelProfile[]): RouteRecommendation {
  validateRequest(request);
  validateProfiles(profiles);
  const requiredTokens = request.contextTokens + request.reservedOutputTokens;
  const candidates = profiles.map((profile): RouteCandidate => {
    const reasons: string[] = [];
    const supportsTask = profile.supportedTaskKinds.includes(request.taskKind);
    const supportsEffort = profile.supportedReasoningEfforts.includes(request.reasoningEffort);
    if (!supportsTask) reasons.push("task kind is unsupported");
    if (!supportsEffort) reasons.push("reasoning effort is unsupported");
    if (profile.contextWindowTokens < requiredTokens) reasons.push("context window is smaller than context plus reserved output");
    return {
      id: profile.id,
      provider: profile.provider,
      contextWindowTokens: profile.contextWindowTokens,
      costRank: profile.costRank,
      eligible: reasons.length === 0,
      reasons,
    };
  }).sort((left, right) => compareIds(left.id, right.id));

  const capable = profiles.filter((profile) =>
    profile.supportedTaskKinds.includes(request.taskKind) && profile.supportedReasoningEfforts.includes(request.reasoningEffort));
  const eligible = capable
    .filter((profile) => profile.contextWindowTokens >= requiredTokens)
    .sort((left, right) => left.costRank - right.costRank || compareIds(left.id, right.id));
  if (eligible.length > 0) {
    const selected = eligible[0]!;
    return {
      product: "ContextWeave",
      command: "route",
      status: "recommended",
      request: { ...request },
      selectedModel: {
        id: selected.id,
        provider: selected.provider,
        contextWindowTokens: selected.contextWindowTokens,
        costRank: selected.costRank,
      },
      candidates,
      explanation: `Selected ${selected.id}: lowest caller-assigned cost rank among capable profiles that fit ${requiredTokens} tokens.`,
    };
  }

  const status = capable.length > 0 ? "no_model_fits_context" : "no_capable_model";
  return {
    product: "ContextWeave",
    command: "route",
    status,
    request: { ...request },
    candidates,
    explanation: status === "no_model_fits_context"
      ? `No capable profile fits ${requiredTokens} context and reserved output tokens.`
      : "No supplied profile supports both the requested task kind and reasoning effort.",
  };
}
