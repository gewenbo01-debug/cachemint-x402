import { CANONICAL_URL, PRICING, SERVICE_ID, SERVICE_NAME, SERVICE_VERSION } from "./config.js";
import {
  calculateCacheRoi,
  canonicalizePromptPayload,
  evaluateLoopTrace,
  getSampleAudit,
  getSampleCanonicalize,
  getSampleLoopCheck,
  lintPromptCache,
  validateCacheInput,
} from "./cacheEngine.js";
import { buildPaymentRequiredBody, extractPaymentHeader, verifyAndSettleX402 } from "./x402.js";

const TOOL_LIST = [
  {
    name: "audit_prompt_cache",
    description:
      "Deterministic 10-rule LLM prompt-prefix cache-miss and agent loop CI gate catching system timestamps, UUIDs, unsorted tools[], missing cache_control breakpoints, and unbounded loops.",
    annotations: {
      title: "10-Rule Prompt Cache & Loop Audit",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        codeText: { type: "string", maxLength: 524288, description: "LLM wrapper or prompt assembly source snippet" },
        system: { type: "string", maxLength: 262144, description: "System prompt string to inspect" },
        tools: { type: "array", description: "Tool definitions array to check ordering and determinism" },
        model: { type: "string", description: "Target model profile (claude-sonnet-4, gpt-4o, deepseek-flash, gemini-2.5-flash)" },
        dailyCalls: { type: "number", minimum: 1, description: "Daily API call volume for ROI estimate" },
        sample: { type: "boolean", description: "Return calibrated cache-miss failure sample" },
      },
    },
  },
  {
    name: "canonicalize_prompt_prefix",
    description:
      "Deterministically hoist volatile timestamps, UUIDs, and userContext into the trailing user turn, sort tools[] and JSON Schema keys, and emit Anthropic cache_control and OpenAI prompt_cache_key payloads.",
    annotations: {
      title: "Prompt Prefix Canonicalizer & Cache Pinning",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        system: { type: "string", maxLength: 262144, description: "System prompt text" },
        tools: { type: "array", description: "Tool definitions array" },
        messages: { type: "array", description: "Conversation messages array" },
        userContext: { type: "object", description: "Volatile per-request metadata to hoist to trailing turn" },
        model: { type: "string", description: "Model ID for savings calculation" },
        dailyCalls: { type: "number", minimum: 1, description: "Daily call count" },
        sample: { type: "boolean", description: "Return calibrated canonicalization sample" },
      },
    },
  },
  {
    name: "check_agent_loop_trace",
    description:
      "Evaluate an AI agent tool-call trace with SHA-256 canonical repeat-call detection, maxSteps/maxCostUsd circuit breaker, unapproved destructive-verb shield, or calculate prompt cache monthly ROI.",
    annotations: {
      title: "Agent Loop Circuit Breaker & Cache ROI",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {
        trace: { type: "array", description: "Array of tool-call trace steps { step, tool, args, inputTokens, outputTokens }" },
        policy: { type: "object", description: "Loop policy { maxSteps, maxRepeatCalls, maxCostUsd, blockDestructive }" },
        prefixTokens: { type: "number", minimum: 100, description: "Static prefix tokens for standalone ROI estimate" },
        dailyCalls: { type: "number", minimum: 1, description: "Daily API calls for standalone ROI estimate" },
        model: { type: "string", description: "Target model profile" },
        sample: { type: "boolean", description: "Return calibrated runaway loop fuse sample" },
      },
    },
  },
  {
    name: "get_cachemint_health",
    description: "Check CacheMint x402 service health, Base USDC treasury address & prompt-cache engine status.",
    annotations: {
      title: "CacheMint Service Health",
      readOnlyHint: true,
      destructiveHint: false,
      idempotentHint: true,
      openWorldHint: false,
    },
    inputSchema: {
      type: "object",
      additionalProperties: false,
      properties: {},
    },
  },
];

export const MCP_TOOLS = TOOL_LIST;

function jsonRpcResult(id, result) {
  return { jsonrpc: "2.0", id: id ?? null, result };
}

function jsonRpcError(id, code, message) {
  return { jsonrpc: "2.0", id: id ?? null, error: { code, message } };
}

async function runWithOptionalX402({ headers, baseUrl, pathname, amountAtomic, description, runner }) {
  const paymentPayload = extractPaymentHeader(headers);
  if (paymentPayload) {
    const resourceUrl = `${baseUrl}${pathname}`;
    const settled = await verifyAndSettleX402({ paymentPayload, amountAtomic, resourceUrl, description });
    if (!settled.ok) {
      return {
        isError: true,
        content: [{ type: "text", text: JSON.stringify(buildPaymentRequiredBody({ amountAtomic, resourceUrl, description })) }],
      };
    }
  }
  const output = await runner();
  return {
    content: [{ type: "text", text: JSON.stringify(output, null, 2) }],
  };
}

const SUPPORTED_PROTOCOL_VERSIONS = ["2026-07-28", "2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
const SERVER_INSTRUCTIONS =
  "Use get_cachemint_health, audit_prompt_cache, canonicalize_prompt_prefix, and check_agent_loop_trace to catch prompt-cache misses and runaway agent loops. Free sample inputs work anonymously; paid x402 verification headers settle via Base USDC.";

export async function handleMcpRequest(rpc, { baseUrl = CANONICAL_URL, headers = {} } = {}) {
  if (!rpc || typeof rpc !== "object") {
    return jsonRpcError(null, -32600, "Invalid JSON-RPC request");
  }

  const { id, method, params } = rpc;

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return null;
  }

  if (method === "initialize") {
    const requested = typeof params?.protocolVersion === "string" ? params.protocolVersion.trim() : "";
    const negotiated = SUPPORTED_PROTOCOL_VERSIONS.includes(requested) ? requested : SUPPORTED_PROTOCOL_VERSIONS[0];
    return jsonRpcResult(id, {
      protocolVersion: negotiated,
      capabilities: { tools: { listChanged: false } },
      serverInfo: { name: SERVICE_ID, title: SERVICE_NAME, version: SERVICE_VERSION },
      instructions: SERVER_INSTRUCTIONS,
    });
  }

  if (method === "ping") {
    return jsonRpcResult(id, {});
  }

  if (method === "tools/list") {
    return jsonRpcResult(id, { tools: TOOL_LIST });
  }

  if (method === "tools/call") {
    const toolName = params?.name;
    const args = params?.arguments || {};

    if (toolName === "get_cachemint_health") {
      return jsonRpcResult(id, {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              { ok: true, service: SERVICE_NAME, version: SERVICE_VERSION, canonicalUrl: CANONICAL_URL, pricing: PRICING },
              null,
              2
            ),
          },
        ],
      });
    }

    if (toolName === "audit_prompt_cache") {
      const err = validateCacheInput(args);
      if (err) return jsonRpcResult(id, { isError: true, content: [{ type: "text", text: err }] });
      const res = await runWithOptionalX402({
        headers,
        baseUrl,
        pathname: "/api/cache/audit",
        amountAtomic: PRICING.auditAtomic,
        description: "10-Rule Prompt Cache & Loop Audit ($0.002 Base USDC)",
        runner: async () =>
          args.codeText || args.system || args.tools
            ? lintPromptCache(args)
            : getSampleAudit("busted_timestamp_and_unsorted_tools"),
      });
      return jsonRpcResult(id, res);
    }

    if (toolName === "canonicalize_prompt_prefix") {
      const err = validateCacheInput(args);
      if (err) return jsonRpcResult(id, { isError: true, content: [{ type: "text", text: err }] });
      const res = await runWithOptionalX402({
        headers,
        baseUrl,
        pathname: "/api/cache/canonicalize",
        amountAtomic: PRICING.canonicalizeAtomic,
        description: "Prompt Prefix Canonicalizer ($0.003 Base USDC)",
        runner: async () =>
          args.system || args.tools || args.messages
            ? canonicalizePromptPayload(args)
            : getSampleCanonicalize(),
      });
      return jsonRpcResult(id, res);
    }

    if (toolName === "check_agent_loop_trace") {
      const err = validateCacheInput(args);
      if (err) return jsonRpcResult(id, { isError: true, content: [{ type: "text", text: err }] });
      const res = await runWithOptionalX402({
        headers,
        baseUrl,
        pathname: "/api/cache/loop-check",
        amountAtomic: PRICING.loopCheckAtomic,
        description: "Agent Loop Circuit Breaker ($0.002 Base USDC)",
        runner: async () => {
          if (args.prefixTokens && !args.trace) return calculateCacheRoi(args);
          if (Array.isArray(args.trace) && args.trace.length > 0) return evaluateLoopTrace(args);
          return getSampleLoopCheck();
        },
      });
      return jsonRpcResult(id, res);
    }

    return jsonRpcError(id, -32601, `Unknown tool: ${toolName}`);
  }

  return jsonRpcError(id, -32601, `Method not found: ${method}`);
}
