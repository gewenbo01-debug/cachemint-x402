import crypto from "node:crypto";

export const MODEL_CACHE_PROFILES = {
  "claude-sonnet-4": {
    id: "claude-sonnet-4",
    name: "Claude Sonnet 4",
    provider: "Anthropic",
    inputPer1M: 3.0,
    cacheReadPer1M: 0.3,
    outputPer1M: 15.0,
    minPrefixTokens: 1024,
    cacheDiscountPct: 90,
  },
  "gpt-4o": {
    id: "gpt-4o",
    name: "GPT-4o",
    provider: "OpenAI",
    inputPer1M: 2.5,
    cacheReadPer1M: 1.25,
    outputPer1M: 10.0,
    minPrefixTokens: 1024,
    cacheDiscountPct: 50,
  },
  "deepseek-flash": {
    id: "deepseek-flash",
    name: "DeepSeek V4.1 Flash",
    provider: "DeepSeek",
    inputPer1M: 0.15,
    cacheReadPer1M: 0.003,
    outputPer1M: 0.6,
    minPrefixTokens: 64,
    cacheDiscountPct: 98,
  },
  "gemini-2.5-flash": {
    id: "gemini-2.5-flash",
    name: "Gemini 2.5 Flash",
    provider: "Google",
    inputPer1M: 0.15,
    cacheReadPer1M: 0.0375,
    outputPer1M: 0.6,
    minPrefixTokens: 1024,
    cacheDiscountPct: 75,
  },
};

export const CACHE_RULES = [
  { id: "CACHE-01", severity: "CRITICAL", title: "Dynamic timestamp or date interpolated inside static system prefix" },
  { id: "CACHE-02", severity: "CRITICAL", title: "Non-deterministic UUID, request_id, or trace_id placed in static prefix" },
  { id: "CACHE-03", severity: "HIGH", title: "Unsorted tools[] array or non-canonical JSON Schema key order" },
  { id: "CACHE-04", severity: "HIGH", title: "Volatile RAG chunks or user profile injected ahead of static instructions" },
  { id: "CACHE-05", severity: "HIGH", title: "Missing explicit cache_control breakpoint or prompt_cache_key routing" },
  { id: "CACHE-06", severity: "HIGH", title: "Unbounded agent loop missing maxSteps, maxCostUsd, or repeat-call fuse" },
  { id: "CACHE-07", severity: "MEDIUM", title: "Static prefix under 1,024-token cacheable threshold" },
  { id: "CACHE-08", severity: "MEDIUM", title: "Dynamic mid-session tool_choice mutation or raw JSON.stringify tool history" },
  { id: "CACHE-09", severity: "MEDIUM", title: "Missing max_tokens / max_completion_tokens output ceiling" },
  { id: "CACHE-10", severity: "LOW", title: "Missing cache_read_input_tokens / cached_tokens usage telemetry" },
];

export function sortKeysDeep(value) {
  if (Array.isArray(value)) return value.map((item) => sortKeysDeep(item));
  if (value && typeof value === "object") {
    const out = {};
    for (const k of Object.keys(value).sort()) {
      if (value[k] !== undefined) out[k] = sortKeysDeep(value[k]);
    }
    return out;
  }
  return value;
}

export function canonicalJson(value) {
  return JSON.stringify(sortKeysDeep(value));
}

export function sha256Hex(str) {
  return crypto.createHash("sha256").update(String(str), "utf8").digest("hex");
}

export function estimateTokens(textOrObj) {
  const s = typeof textOrObj === "string" ? textOrObj : JSON.stringify(textOrObj || "");
  if (!s) return 0;
  return Math.max(1, Math.ceil(s.length / 4));
}

export function validateCacheInput(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return "Request body must be a JSON object";
  }
  if (input.codeText !== undefined && typeof input.codeText !== "string") {
    return "codeText must be a string";
  }
  if (input.codeText && input.codeText.length > 524288) {
    return "codeText exceeds 512 KB limit";
  }
  if (input.system !== undefined && typeof input.system !== "string" && !Array.isArray(input.system)) {
    return "system must be a string or content block array";
  }
  if (input.tools !== undefined && !Array.isArray(input.tools)) {
    return "tools must be an array";
  }
  if (input.messages !== undefined && !Array.isArray(input.messages)) {
    return "messages must be an array";
  }
  if (input.trace !== undefined && !Array.isArray(input.trace)) {
    return "trace must be an array of tool-call steps";
  }
  return null;
}

function getToolName(tool) {
  return String(tool?.name || tool?.function?.name || "");
}

function extractSystemText(system) {
  if (!system) return "";
  if (typeof system === "string") return system;
  if (Array.isArray(system)) {
    return system.map((b) => (typeof b === "string" ? b : String(b?.text || ""))).join("\n");
  }
  return String(system);
}

export function calculateCacheRoi({
  dailyCalls = 25000,
  prefixTokens = 4500,
  hitRateBefore = 0.08,
  hitRateAfter = 0.92,
  model = "claude-sonnet-4",
} = {}) {
  const profile = MODEL_CACHE_PROFILES[model] || MODEL_CACHE_PROFILES["claude-sonnet-4"];
  const callsPerMonth = Math.max(1, Number(dailyCalls) || 25000) * 30;
  const pTokens = Math.max(100, Number(prefixTokens) || 4500);
  const before = Math.min(0.99, Math.max(0, Number(hitRateBefore) ?? 0.08));
  const after = Math.min(0.99, Math.max(0, Number(hitRateAfter) ?? 0.92));

  const monthlyPrefixMillions = (callsPerMonth * pTokens) / 1e6;
  const costBeforeUsd =
    monthlyPrefixMillions * ((1 - before) * profile.inputPer1M + before * profile.cacheReadPer1M);
  const costAfterUsd =
    monthlyPrefixMillions * ((1 - after) * profile.inputPer1M + after * profile.cacheReadPer1M);
  const monthlySavingsUsd = Math.max(0, costBeforeUsd - costAfterUsd);

  return {
    ok: true,
    model: profile.id,
    modelName: profile.name,
    provider: profile.provider,
    dailyCalls: Math.max(1, Number(dailyCalls) || 25000),
    prefixTokens: pTokens,
    minCacheableTokens: profile.minPrefixTokens,
    eligibleForCaching: pTokens >= profile.minPrefixTokens,
    cacheDiscountPct: profile.cacheDiscountPct,
    hitRateBeforePct: Math.round(before * 100),
    hitRateAfterPct: Math.round(after * 100),
    monthlyCostBeforeUsd: Number(costBeforeUsd.toFixed(2)),
    monthlyCostAfterUsd: Number(costAfterUsd.toFixed(2)),
    monthlySavingsUsd: Number(monthlySavingsUsd.toFixed(2)),
    annualSavingsUsd: Number((monthlySavingsUsd * 12).toFixed(2)),
    selfHostKitPriceUsd: 19,
    paybackDays: monthlySavingsUsd > 0 ? Number(Math.max(0.1, (19 / (monthlySavingsUsd / 30))).toFixed(1)) : null,
  };
}

export function lintPromptCache({
  codeText = "",
  system = "",
  tools = [],
  messages = [],
  maxTokens,
  toolChoice,
  model = "claude-sonnet-4",
  dailyCalls = 25000,
} = {}) {
  const findings = [];
  const sysText = extractSystemText(system);
  const combinedSource = `${codeText}\n${sysText}`;

  const addFinding = (id, evidence, fix) => {
    const rule = CACHE_RULES.find((r) => r.id === id);
    if (!rule || findings.some((f) => f.id === id)) return;
    findings.push({ ...rule, evidence, fix });
  };

  if (
    /(new Date\(\)|Date\.now\(\)|datetime\.now|time\.time\(\)|\$\{now\}|\$\{today\}|\b20\d{2}-\d{2}-\d{2}T\d{2}:\d{2})/i.test(
      combinedSource
    )
  ) {
    addFinding(
      "CACHE-01",
      "Detected dynamic timestamp/date expression inside system prompt or prefix template.",
      "Move timestamps out of system[] into the trailing user turn inside a <runtime_context> block."
    );
  }

  if (
    /(randomUUID\(\)|uuidv4\(\)|request_id|trace_id|session_id|\$\{reqId\}|[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12})/i.test(
      combinedSource
    )
  ) {
    addFinding(
      "CACHE-02",
      "Detected per-request UUID or trace/session ID inside static prefix.",
      "Hoist request_id/session_id to trailing user context or pass prompt_cache_key outside prompt text."
    );
  }

  if (Array.isArray(tools) && tools.length > 1) {
    const names = tools.map(getToolName);
    const sortedNames = [...names].sort();
    if (JSON.stringify(names) !== JSON.stringify(sortedNames)) {
      addFinding(
        "CACHE-03",
        `Unsorted tools[] array order: [${names.join(", ")}] != [${sortedNames.join(", ")}].`,
        "Sort tools[] lexicographically by tool name and recursively sort schema property keys before API calls."
      );
    }
  } else if (/tools\s*:\s*\[[^\]]*Object\.values|discoverTools|loadPlugins/i.test(codeText)) {
    addFinding(
      "CACHE-03",
      "Dynamic tools[] registration order detected without deterministic sort.",
      "Apply tools.sort((a, b) => a.name.localeCompare(b.name)) before sending requests."
    );
  }

  if (
    /(rag_chunks|retrieved_docs|user_profile|user_memory|current_user|\$\{rag|\$\{memory|\$\{user)/i.test(
      sysText || codeText
    )
  ) {
    addFinding(
      "CACHE-04",
      "Volatile RAG chunks or user state injected inside system prefix.",
      "Pin static instructions & examples in system[], and append volatile RAG/user context to the last user message."
    );
  }

  const hasAnthropicCacheControl =
    /cache_control\s*:\s*\{[^}]*ephemeral/i.test(codeText) ||
    (Array.isArray(system) && system.some((b) => b?.cache_control?.type === "ephemeral")) ||
    (Array.isArray(tools) && tools.some((t) => t?.cache_control?.type === "ephemeral"));
  const hasOpenAiCacheKey = /prompt_cache_key/i.test(codeText);
  if ((codeText || sysText || tools.length > 0) && !hasAnthropicCacheControl && !hasOpenAiCacheKey) {
    addFinding(
      "CACHE-05",
      "No Anthropic cache_control: { type: 'ephemeral' } breakpoint or OpenAI prompt_cache_key found.",
      "Attach cache_control: { type: 'ephemeral' } to the final static system/tool block and set a deterministic promptCacheKey."
    );
  }

  if (/while\s*\(\s*true\s*\)|for\s*\(\s*;\s*;\s*\)/i.test(codeText) && !/(maxSteps|max_steps|maxIterations|loopFuse|maxCostUsd)/i.test(codeText)) {
    addFinding(
      "CACHE-06",
      "Unbounded while(true) / for(;;) agent loop without maxSteps, maxCostUsd, or repeat-call fuse.",
      "Wrap agent execution with AgentLoopFuse({ maxSteps: 10, maxRepeatCalls: 2, maxCostUsd: 0.50 })."
    );
  }

  const staticTokens = estimateTokens(sysText) + estimateTokens(tools) + (codeText && !sysText ? estimateTokens(codeText) : 0);
  const profile = MODEL_CACHE_PROFILES[model] || MODEL_CACHE_PROFILES["claude-sonnet-4"];
  if ((sysText || tools.length > 0) && staticTokens < profile.minPrefixTokens) {
    addFinding(
      "CACHE-07",
      `Static prefix is ~${staticTokens} tokens, below ${profile.name} minimum (${profile.minPrefixTokens} tokens).`,
      `Consolidate tool schemas and static few-shot examples into the prefix to cross ${profile.minPrefixTokens} tokens.`
    );
  }

  if (/JSON\.stringify\(\s*(toolResult|args|params|result)\s*\)/i.test(codeText) || (toolChoice && typeof toolChoice === "object")) {
    addFinding(
      "CACHE-08",
      "Uncanonicalized JSON.stringify(toolResult) or dynamic tool_choice object in prefix.",
      "Use canonicalJson() for serialized tool responses and keep tool_choice fixed across turns."
    );
  }

  if (
    (/messages\.create|chat\.completions\.create/i.test(codeText) && !/(max_tokens|max_completion_tokens)/i.test(codeText)) ||
    (maxTokens !== undefined && (!Number.isFinite(Number(maxTokens)) || Number(maxTokens) <= 0))
  ) {
    addFinding(
      "CACHE-09",
      "LLM request lacks explicit max_tokens / max_completion_tokens ceiling.",
      "Always set bounded max_tokens (e.g. 2048) to prevent runaway output cost spikes."
    );
  }

  if (/messages\.create|chat\.completions\.create/i.test(codeText) && !/(cache_read_input_tokens|cached_tokens)/i.test(codeText)) {
    addFinding(
      "CACHE-10",
      "LLM call wrapper does not inspect cache_read_input_tokens or prompt_tokens_details.cached_tokens.",
      "Log cache hit ratio per route and alert if hitRate drops below 70%."
    );
  }

  const penalty = findings.reduce((acc, f) => {
    if (f.severity === "CRITICAL") return acc + 25;
    if (f.severity === "HIGH") return acc + 15;
    if (f.severity === "MEDIUM") return acc + 10;
    return acc + 5;
  }, 0);
  const readinessScore = Math.max(0, 100 - penalty);
  const riskScore = Math.min(100, penalty);
  const hasCriticalOrHigh = findings.some((f) => f.severity === "CRITICAL" || f.severity === "HIGH");
  const verdict = hasCriticalOrHigh ? "BLOCK" : findings.length > 0 ? "WARN" : "PASS";

  const estimatedHitBefore = verdict === "BLOCK" ? 0.05 : verdict === "WARN" ? 0.45 : 0.92;
  const roi = calculateCacheRoi({
    dailyCalls,
    prefixTokens: Math.max(2048, staticTokens || 4200),
    hitRateBefore: estimatedHitBefore,
    hitRateAfter: 0.93,
    model,
  });

  return {
    ok: true,
    verdict,
    readinessScore,
    riskScore,
    rulesChecked: CACHE_RULES.length,
    findingsCount: findings.length,
    estimatedStaticTokens: staticTokens,
    findings,
    roiProjection: roi,
  };
}

export function canonicalizePromptPayload({
  system = "",
  tools = [],
  messages = [],
  userContext = {},
  model = "claude-sonnet-4",
  dailyCalls = 25000,
} = {}) {
  let rawSystem = extractSystemText(system);
  const hoistedRuntime = {};

  const isoMatches = rawSystem.match(/\b20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?Z?)?\b/g);
  if (isoMatches) {
    hoistedRuntime.timestamps = isoMatches;
    rawSystem = rawSystem.replace(/\b20\d{2}-\d{2}-\d{2}T\d{2}:\d{2}(?::\d{2}(?:\.\d+)?Z?)?\b/g, "[hoisted-to-runtime-context]");
  }

  const uuidMatches = rawSystem.match(/\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi);
  if (uuidMatches) {
    hoistedRuntime.requestIds = uuidMatches;
    rawSystem = rawSystem.replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\b/gi, "[hoisted-to-runtime-context]");
  }

  if (userContext && typeof userContext === "object" && Object.keys(userContext).length > 0) {
    Object.assign(hoistedRuntime, userContext);
  }

  const sortedTools = sortKeysDeep(
    [...(Array.isArray(tools) ? tools : [])].sort((a, b) => getToolName(a).localeCompare(getToolName(b)))
  );

  const anthropicTools = sortedTools.map((t, idx) =>
    idx === sortedTools.length - 1 ? { ...t, cache_control: { type: "ephemeral" } } : t
  );

  const anthropicSystem = [
    {
      type: "text",
      text: rawSystem.trim(),
      cache_control: { type: "ephemeral" },
    },
  ];

  const normalizedMessages = [...(Array.isArray(messages) ? messages : [])];
  if (Object.keys(hoistedRuntime).length > 0) {
    const runtimeBlock = `<runtime_context>\n${canonicalJson(hoistedRuntime)}\n</runtime_context>`;
    const lastIdx = normalizedMessages.length - 1;
    if (lastIdx >= 0 && normalizedMessages[lastIdx]?.role === "user") {
      const prevContent = normalizedMessages[lastIdx].content;
      normalizedMessages[lastIdx] = {
        ...normalizedMessages[lastIdx],
        content: typeof prevContent === "string" ? `${prevContent}\n\n${runtimeBlock}` : prevContent,
      };
    } else {
      normalizedMessages.push({ role: "user", content: runtimeBlock });
    }
  }

  const prefixDigest = sha256Hex(canonicalJson({ system: rawSystem.trim(), tools: sortedTools }));
  const promptCacheKey = `cm_pk_${prefixDigest.slice(0, 16)}`;
  const prefixTokens = estimateTokens(rawSystem) + estimateTokens(sortedTools);
  const roi = calculateCacheRoi({
    dailyCalls,
    prefixTokens: Math.max(1500, prefixTokens),
    hitRateBefore: Object.keys(hoistedRuntime).length > 0 ? 0.05 : 0.45,
    hitRateAfter: 0.93,
    model,
  });

  return {
    ok: true,
    promptCacheKey,
    prefixSha256: prefixDigest,
    estimatedPrefixTokens: prefixTokens,
    hoistedFieldsCount: Object.keys(hoistedRuntime).length,
    hoistedRuntime,
    anthropicPayload: {
      system: anthropicSystem,
      tools: anthropicTools,
      messages: normalizedMessages,
    },
    openaiPayload: {
      prompt_cache_key: promptCacheKey,
      messages: [{ role: "system", content: rawSystem.trim() }, ...normalizedMessages],
      tools: sortedTools,
    },
    roiProjection: roi,
  };
}

export function evaluateLoopTrace({
  trace = [],
  policy = {},
} = {}) {
  const maxSteps = Math.max(1, Number(policy.maxSteps) || 8);
  const maxRepeatCalls = Math.max(2, Number(policy.maxRepeatCalls) || 2);
  const maxCostUsd = Math.max(0.01, Number(policy.maxCostUsd) || 0.25);
  const blockDestructive = policy.blockDestructive !== false;
  const destructiveRegex = /(delete|drop|destroy|terminate|truncate|rm|wipe|purge)/i;

  const seenCounts = new Map();
  let cumulativeUsd = 0;
  let tripAtStep = null;
  let tripReason = null;
  let repeatedSignature = null;
  const inspected = [];

  for (let i = 0; i < trace.length; i++) {
    const step = trace[i] || {};
    const stepNum = Number(step.step ?? i + 1);
    const tool = String(step.tool || "unknown_tool");
    const args = step.args ?? {};
    const sig = sha256Hex(`${tool}:${canonicalJson(args)}`).slice(0, 16);
    const count = (seenCounts.get(sig) || 0) + 1;
    seenCounts.set(sig, count);

    const profile = MODEL_CACHE_PROFILES[step.model] || MODEL_CACHE_PROFILES["claude-sonnet-4"];
    const inTok = Number(step.inputTokens) || 4000;
    const cacheReadTok = Number(step.cacheReadTokens) || 0;
    const uncachedIn = Math.max(0, inTok - cacheReadTok);
    const outTok = Number(step.outputTokens) || 450;
    const stepCost =
      (uncachedIn / 1e6) * profile.inputPer1M +
      (cacheReadTok / 1e6) * profile.cacheReadPer1M +
      (outTok / 1e6) * profile.outputPer1M;
    cumulativeUsd += stepCost;

    let stepVerdict = "ALLOW";
    if (blockDestructive && destructiveRegex.test(tool) && step.approved !== true) {
      stepVerdict = "BLOCK_DESTRUCTIVE";
      if (!tripAtStep) {
        tripAtStep = stepNum;
        tripReason = `Unapproved destructive tool '${tool}' blocked before execution.`;
      }
    } else if (count >= maxRepeatCalls) {
      stepVerdict = "TRIP_REPEAT_LOOP";
      if (!tripAtStep) {
        tripAtStep = stepNum;
        repeatedSignature = sig;
        tripReason = `Tool '${tool}' repeated identical canonical args ${count}x (limit ${maxRepeatCalls - 1}).`;
      }
    } else if (stepNum > maxSteps) {
      stepVerdict = "TRIP_MAX_STEPS";
      if (!tripAtStep) {
        tripAtStep = stepNum;
        tripReason = `Exceeded maxSteps ceiling (${maxSteps}).`;
      }
    } else if (cumulativeUsd > maxCostUsd) {
      stepVerdict = "TRIP_MAX_COST";
      if (!tripAtStep) {
        tripAtStep = stepNum;
        tripReason = `Cumulative loop cost $${cumulativeUsd.toFixed(4)} exceeded maxCostUsd $${maxCostUsd.toFixed(2)}.`;
      }
    }

    inspected.push({
      step: stepNum,
      tool,
      callSignature: sig,
      repeatCount: count,
      stepCostUsd: Number(stepCost.toFixed(5)),
      cumulativeUsd: Number(cumulativeUsd.toFixed(5)),
      stepVerdict,
    });
  }

  const costAtTrip = tripAtStep
    ? inspected.find((x) => x.step === tripAtStep)?.cumulativeUsd || 0
    : cumulativeUsd;
  const savedIfTrippedUsd = Math.max(0, cumulativeUsd - costAtTrip);

  return {
    ok: true,
    verdict: tripAtStep ? "TRIP_FUSE" : "ALLOW",
    stepsEvaluated: inspected.length,
    tripAtStep,
    tripReason,
    repeatedSignature,
    totalRunCostUsd: Number(cumulativeUsd.toFixed(4)),
    savedIfTrippedUsd: Number(savedIfTrippedUsd.toFixed(4)),
    policy: { maxSteps, maxRepeatCalls, maxCostUsd, blockDestructive },
    inspected,
  };
}

export function getSampleAudit(scenario = "busted_timestamp_and_unsorted_tools") {
  if (scenario === "clean_pinned_prefix") {
    return lintPromptCache({
      codeText: `
const promptCacheKey = "cm_pk_prod_support_v2";
const tools = registry.sort((a, b) => a.name.localeCompare(b.name));
const res = await anthropic.messages.create({
  model: "claude-sonnet-4-20250514",
  max_tokens: 2048,
  system: [{ type: "text", text: STATIC_SYSTEM_DOCS.repeat(40), cache_control: { type: "ephemeral" } }],
  tools,
  messages: [{ role: "user", content: userQuery + "\\n<runtime_context>...</runtime_context>" }]
});
console.log(res.usage.cache_read_input_tokens);
`,
      system: "You are a deterministic billing & compliance copilot. ".repeat(110),
      tools: [{ name: "check_invoice" }, { name: "verify_receipt" }],
      maxTokens: 2048,
    });
  }

  return lintPromptCache({
    codeText: `
while (true) {
  const sys = \`Today is \${new Date().toISOString()} | req=\${crypto.randomUUID()} | memory=\${user_memory}\`;
  const res = await openai.chat.completions.create({
    model: "gpt-4o",
    tools: Object.values(dynamicTools),
    messages: [{ role: "system", content: sys }, { role: "user", content: JSON.stringify(toolResult) }]
  });
}
`,
    system: "Today is 2026-12-29T11:45:00Z | req=550e8400-e29b-41d4-a716-446655440000 | user_profile=vip",
    tools: [{ name: "zeta_refund" }, { name: "alpha_lookup" }],
  });
}

export function getSampleCanonicalize() {
  return canonicalizePromptPayload({
    system:
      "You are an enterprise billing & security assistant. Current time: 2026-12-29T11:45:00Z. Request: 550e8400-e29b-41d4-a716-446655440000.\n" +
      "Follow strict refund, tax, and PCI compliance checklists for every API call. ".repeat(65),
    tools: [
      {
        name: "zeta_issue_refund",
        description: "Issue partial refund",
        input_schema: { type: "object", properties: { reason: { type: "string" }, amountCents: { type: "number" } } },
      },
      {
        name: "alpha_get_invoice",
        description: "Lookup invoice",
        input_schema: { type: "object", properties: { invoiceId: { type: "string" }, includeTax: { type: "boolean" } } },
      },
    ],
    messages: [{ role: "user", content: "Check invoice inv_9021 and advise." }],
    userContext: { tenantId: "acct_acme", plan: "pro" },
    model: "claude-sonnet-4",
    dailyCalls: 25000,
  });
}

export function getSampleLoopCheck() {
  return evaluateLoopTrace({
    policy: { maxSteps: 6, maxRepeatCalls: 2, maxCostUsd: 0.25, blockDestructive: true },
    trace: [
      { step: 1, tool: "aws_list_buckets", args: { region: "us-east-1" }, inputTokens: 8000, cacheReadTokens: 0, outputTokens: 320, model: "claude-sonnet-4" },
      { step: 2, tool: "aws_delete_bucket", args: { bucket: "prod-ledger-db", force: true }, inputTokens: 8500, cacheReadTokens: 0, outputTokens: 280, model: "claude-sonnet-4" },
      { step: 3, tool: "aws_delete_bucket", args: { force: true, bucket: "prod-ledger-db" }, inputTokens: 9000, cacheReadTokens: 0, outputTokens: 280, model: "claude-sonnet-4" },
      { step: 4, tool: "aws_delete_bucket", args: { bucket: "prod-ledger-db", force: true }, inputTokens: 9500, cacheReadTokens: 0, outputTokens: 280, model: "claude-sonnet-4" },
      { step: 5, tool: "aws_delete_bucket", args: { bucket: "prod-ledger-db", force: true }, inputTokens: 10000, cacheReadTokens: 0, outputTokens: 280, model: "claude-sonnet-4" },
      { step: 6, tool: "aws_delete_bucket", args: { bucket: "prod-ledger-db", force: true }, inputTokens: 10500, cacheReadTokens: 0, outputTokens: 280, model: "claude-sonnet-4" },
    ],
  });
}

export function generateCacheFixtures() {
  return {
    ok: true,
    fixturesCount: 4,
    auditFailureSample: getSampleAudit("busted_timestamp_and_unsorted_tools"),
    canonicalizeSample: getSampleCanonicalize(),
    loopBreakerSample: getSampleLoopCheck(),
    roiBenchmark: calculateCacheRoi({ dailyCalls: 25000, prefixTokens: 4500, hitRateBefore: 0.08, hitRateAfter: 0.92, model: "claude-sonnet-4" }),
  };
}
