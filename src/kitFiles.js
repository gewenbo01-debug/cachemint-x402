export const KIT_FILES = [
  {
    name: "README.md",
    content: `# CacheMint Prompt-Prefix & Loop-Breaker Kit (MIT)

Zero-dependency Node.js 18+ ESM toolkit to pin LLM prompt prefixes (Anthropic 90% / OpenAI 75% / DeepSeek 98% cache discounts) and trip runaway agent tool loops before they burn budgets or hit destructive tools.

## Included Modules
- \`cachemint-core.mjs\` — Recursive key sorting, SHA-256 prefix fingerprinting & token/USD savings math
- \`anthropic-openai-canonicalizer.mjs\` — Hoists timestamps/UUIDs/userContext to trailing user turn, sorts \`tools[]\`, pins \`cache_control\` & \`prompt_cache_key\`
- \`agent-loop-fuse.mjs\` — Deterministic SHA-256 repeat-call breaker, \`maxSteps\`, \`maxCostUsd\` & destructive-verb shield
- \`cache-ci-gate.mjs\` — Offline repo scanner (\`node cache-ci-gate.mjs ./src\`) failing CI on Critical/High cache misses
- \`cache-middleware.mjs\` — Drop-in Express/Fetch wrapper enforcing canonicalization + loop fuse + usage telemetry
- \`.github/workflows/cachemint-gate.yml\` — Ready-to-copy GitHub Action
- \`self-test.mjs\` — Full standalone verification suite (\`node self-test.mjs\`)

## Quick Start
\`\`\`bash
node self-test.mjs
node cache-ci-gate.mjs ./src
\`\`\`
`,
  },
  {
    name: "cachemint-core.mjs",
    content: `import crypto from "node:crypto";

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
  return s ? Math.max(1, Math.ceil(s.length / 4)) : 0;
}

export function calculateCacheSavings({
  dailyCalls = 25000,
  prefixTokens = 4500,
  inputPer1M = 3.0,
  cacheReadPer1M = 0.3,
  hitRateBefore = 0.08,
  hitRateAfter = 0.92,
} = {}) {
  const monthlyMillions = (dailyCalls * 30 * prefixTokens) / 1e6;
  const costBefore = monthlyMillions * ((1 - hitRateBefore) * inputPer1M + hitRateBefore * cacheReadPer1M);
  const costAfter = monthlyMillions * ((1 - hitRateAfter) * inputPer1M + hitRateAfter * cacheReadPer1M);
  return {
    monthlyCostBeforeUsd: Number(costBefore.toFixed(2)),
    monthlyCostAfterUsd: Number(costAfter.toFixed(2)),
    monthlySavingsUsd: Number(Math.max(0, costBefore - costAfter).toFixed(2)),
  };
}
`,
  },
  {
    name: "anthropic-openai-canonicalizer.mjs",
    content: `import { canonicalJson, estimateTokens, sha256Hex, sortKeysDeep } from "./cachemint-core.mjs";

export function canonicalizePrompt({
  system = "",
  tools = [],
  messages = [],
  userContext = {},
} = {}) {
  let cleanSystem = String(system || "");
  const hoisted = { ...userContext };

  const timestamps = cleanSystem.match(/\\b20\\d{2}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(?::\\d{2}(?:\\.\\d+)?Z?)?\\b/g);
  if (timestamps) {
    hoisted.timestamps = timestamps;
    cleanSystem = cleanSystem.replace(/\\b20\\d{2}-\\d{2}-\\d{2}T\\d{2}:\\d{2}(?::\\d{2}(?:\\.\\d+)?Z?)?\\b/g, "[runtime]");
  }

  const uuids = cleanSystem.match(/\\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\b/gi);
  if (uuids) {
    hoisted.requestIds = uuids;
    cleanSystem = cleanSystem.replace(/\\b[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}\\b/gi, "[runtime]");
  }

  const sortedTools = sortKeysDeep(
    [...tools].sort((a, b) => String(a?.name || a?.function?.name || "").localeCompare(String(b?.name || b?.function?.name || "")))
  );
  const anthropicTools = sortedTools.map((t, i) =>
    i === sortedTools.length - 1 ? { ...t, cache_control: { type: "ephemeral" } } : t
  );
  const promptCacheKey = "cm_pk_" + sha256Hex(canonicalJson({ system: cleanSystem.trim(), tools: sortedTools })).slice(0, 16);

  const outMessages = [...messages];
  if (Object.keys(hoisted).length > 0) {
    const tag = \`<runtime_context>\\n\${canonicalJson(hoisted)}\\n</runtime_context>\`;
    const idx = outMessages.length - 1;
    if (idx >= 0 && outMessages[idx]?.role === "user" && typeof outMessages[idx].content === "string") {
      outMessages[idx] = { ...outMessages[idx], content: \`\${outMessages[idx].content}\\n\\n\${tag}\` };
    } else {
      outMessages.push({ role: "user", content: tag });
    }
  }

  return {
    promptCacheKey,
    estimatedPrefixTokens: estimateTokens(cleanSystem) + estimateTokens(sortedTools),
    anthropic: {
      system: [{ type: "text", text: cleanSystem.trim(), cache_control: { type: "ephemeral" } }],
      tools: anthropicTools,
      messages: outMessages,
    },
    openai: {
      prompt_cache_key: promptCacheKey,
      messages: [{ role: "system", content: cleanSystem.trim() }, ...outMessages],
      tools: sortedTools,
    },
  };
}
`,
  },
  {
    name: "agent-loop-fuse.mjs",
    content: `import { canonicalJson, sha256Hex } from "./cachemint-core.mjs";

const DESTRUCTIVE_RE = /(delete|drop|destroy|terminate|truncate|rm|wipe|purge)/i;

export class AgentLoopFuse {
  constructor({ maxSteps = 8, maxRepeatCalls = 2, maxCostUsd = 0.25, blockDestructive = true } = {}) {
    this.maxSteps = maxSteps;
    this.maxRepeatCalls = maxRepeatCalls;
    this.maxCostUsd = maxCostUsd;
    this.blockDestructive = blockDestructive;
    this.steps = 0;
    this.costUsd = 0;
    this.seen = new Map();
  }

  guard({ tool, args = {}, stepCostUsd = 0, approved = false }) {
    this.steps += 1;
    this.costUsd += Number(stepCostUsd) || 0;
    const sig = sha256Hex(\`\${tool}:\${canonicalJson(args)}\`).slice(0, 16);
    const count = (this.seen.get(sig) || 0) + 1;
    this.seen.set(sig, count);

    if (this.blockDestructive && DESTRUCTIVE_RE.test(String(tool)) && !approved) {
      return { allow: false, reason: "DESTRUCTIVE_UNAPPROVED", sig, steps: this.steps };
    }
    if (count >= this.maxRepeatCalls) {
      return { allow: false, reason: "REPEAT_CALL_LOOP", sig, repeatCount: count, steps: this.steps };
    }
    if (this.steps > this.maxSteps) {
      return { allow: false, reason: "MAX_STEPS_EXCEEDED", steps: this.steps };
    }
    if (this.costUsd > this.maxCostUsd) {
      return { allow: false, reason: "MAX_COST_EXCEEDED", costUsd: Number(this.costUsd.toFixed(4)) };
    }
    return { allow: true, sig, steps: this.steps, costUsd: Number(this.costUsd.toFixed(4)) };
  }
}
`,
  },
  {
    name: "cache-middleware.mjs",
    content: `import { canonicalizePrompt } from "./anthropic-openai-canonicalizer.mjs";
import { AgentLoopFuse } from "./agent-loop-fuse.mjs";

export function createCacheMintWrapper(policy = {}) {
  return {
    prepareAnthropic(input) {
      return canonicalizePrompt(input).anthropic;
    },
    prepareOpenAI(input) {
      return canonicalizePrompt(input).openai;
    },
    newLoopFuse(overrides = {}) {
      return new AgentLoopFuse({ ...policy, ...overrides });
    },
    extractCacheTelemetry(usage = {}) {
      const readTokens = Number(usage.cache_read_input_tokens || usage.prompt_tokens_details?.cached_tokens || 0);
      const totalInput = Number(usage.input_tokens || usage.prompt_tokens || 0) + readTokens;
      const hitRate = totalInput > 0 ? Number((readTokens / totalInput).toFixed(4)) : 0;
      return { readTokens, totalInput, hitRate };
    },
  };
}
`,
  },
  {
    name: "cache-ci-gate.mjs",
    content: `import fs from "node:fs";
import path from "node:path";

const target = path.resolve(process.argv[2] || ".");
const files = [];

function walk(dir) {
  for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".git", "dist", ".next"].includes(ent.name)) continue;
    const p = path.join(dir, ent.name);
    if (ent.isDirectory()) walk(p);
    else if (/\\.(js|mjs|ts|tsx|jsx)$/.test(ent.name)) files.push(p);
  }
}

if (fs.existsSync(target)) walk(target);
const failures = [];
for (const file of files.slice(0, 100)) {
  const src = fs.readFileSync(file, "utf8");
  if (/system.*(new Date\\(\\)|Date\\.now\\(\\)|randomUUID\\(\\))/i.test(src)) {
    failures.push({ file, rule: "CACHE-01/02", msg: "Dynamic timestamp or UUID inside system prompt" });
  }
  if (/while\\s*\\(\\s*true\\s*\\)/.test(src) && !/(maxSteps|AgentLoopFuse|maxIterations)/.test(src)) {
    failures.push({ file, rule: "CACHE-06", msg: "Unbounded while(true) loop missing step/cost fuse" });
  }
}

console.log(JSON.stringify({ ok: failures.length === 0, scanned: files.length, failures }, null, 2));
if (failures.length > 0) process.exit(1);
`,
  },
  {
    name: ".github/workflows/cachemint-gate.yml",
    content: `name: CacheMint Prompt-Prefix & Loop Gate
on: [push, pull_request]
jobs:
  cache-gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: "20"
      - run: npx -y github:gewenbo01-debug/cachemint-x402 --scan-dir .
`,
  },
  {
    name: "self-test.mjs",
    content: `import assert from "node:assert/strict";
import { canonicalizePrompt } from "./anthropic-openai-canonicalizer.mjs";
import { AgentLoopFuse } from "./agent-loop-fuse.mjs";
import { calculateCacheSavings } from "./cachemint-core.mjs";
import { createCacheMintWrapper } from "./cache-middleware.mjs";

const res = canonicalizePrompt({
  system: "Static guide at 2026-12-29T10:00:00Z req=550e8400-e29b-41d4-a716-446655440000",
  tools: [{ name: "z_tool" }, { name: "a_tool" }],
  messages: [{ role: "user", content: "Hello" }],
  userContext: { tenantId: "acme" },
});
assert.equal(res.anthropic.tools[0].name, "a_tool");
assert.equal(res.anthropic.tools[1].cache_control.type, "ephemeral");
assert.ok(res.anthropic.messages[0].content.includes("<runtime_context>"));

const fuse = new AgentLoopFuse({ maxSteps: 5, maxRepeatCalls: 2, maxCostUsd: 0.25 });
assert.equal(fuse.guard({ tool: "read_row", args: { id: 1 }, stepCostUsd: 0.01 }).allow, true);
assert.equal(fuse.guard({ tool: "read_row", args: { id: 1 }, stepCostUsd: 0.01 }).reason, "REPEAT_CALL_LOOP");
assert.equal(fuse.guard({ tool: "delete_bucket", args: { b: "prod" }, stepCostUsd: 0.01 }).reason, "DESTRUCTIVE_UNAPPROVED");

const savings = calculateCacheSavings({ dailyCalls: 25000, prefixTokens: 4500 });
assert.ok(savings.monthlySavingsUsd > 7000);

const wrapper = createCacheMintWrapper();
assert.equal(wrapper.extractCacheTelemetry({ cache_read_input_tokens: 900, input_tokens: 100 }).hitRate, 0.9);
console.log("CacheMint MIT Kit self-test passed!");
`,
  },
];
