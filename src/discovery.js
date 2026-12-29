import {
  BASE_USDC_ADDRESS,
  CACHEMINT_GUIDES,
  CANONICAL_URL,
  GITHUB_REPO_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAY_TO_ADDRESS,
  PRICING,
  SERVICE_ID,
  SERVICE_NAME,
  SERVICE_VERSION,
} from "./config.js";
import {
  calculateCacheRoi,
  generateCacheFixtures,
  getSampleAudit,
  getSampleCanonicalize,
  getSampleLoopCheck,
} from "./cacheEngine.js";

function buildAccept(amountAtomic, description, resourceUrl) {
  return [
    {
      scheme: "exact",
      network: "eip155:8453",
      amount: String(amountAtomic),
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      maxTimeoutSeconds: 120,
      extra: {
        name: "USD Coin",
        version: "2",
        resource: resourceUrl,
        description,
      },
    },
  ];
}

export function buildX402Catalog(baseUrl = CANONICAL_URL) {
  const endpoints = [
    {
      method: "POST",
      url: `${baseUrl}/api/cache/audit`,
      pricing: "$0.002 USDC (Base)",
      description:
        "10-rule LLM prompt-prefix cache-miss & runaway loop audit catching system timestamps, UUIDs, unsorted tools[] & missing cache_control ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.auditAtomic,
        "10-Rule Prompt Prefix Cache & Agent Loop Audit ($0.002 Base USDC)",
        `${baseUrl}/api/cache/audit`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/cache/canonicalize`,
      pricing: "$0.003 USDC (Base)",
      description:
        "Deterministically hoist volatile runtime vars to trailing user turn, sort tools[] & schemas, pin Anthropic cache_control & OpenAI prompt_cache_key ($0.003 Base USDC)",
      accepts: buildAccept(
        PRICING.canonicalizeAtomic,
        "Prompt Prefix Canonicalizer & Cache Pinning Engine ($0.003 Base USDC)",
        `${baseUrl}/api/cache/canonicalize`
      ),
    },
    {
      method: "POST",
      url: `${baseUrl}/api/cache/loop-check`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Evaluate agent tool-call trace with SHA-256 canonical repeat-call fuse, maxSteps/maxCostUsd breaker & unapproved destructive-verb shield ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.loopCheckAtomic,
        "Agent Loop-Breaker & Destructive Action Fuse ($0.002 Base USDC)",
        `${baseUrl}/api/cache/loop-check`
      ),
    },
    {
      method: "GET",
      url: `${baseUrl}/api/cache/fixtures`,
      pricing: "$0.002 USDC (Base)",
      description:
        "Generate calibrated prompt-cache failure fixtures, canonicalized payloads, loop traces & Claude/OpenAI/DeepSeek ROI benchmarks ($0.002 Base USDC)",
      accepts: buildAccept(
        PRICING.fixturesAtomic,
        "Calibrated Prompt-Cache & Agent Loop Fixtures ($0.002 Base USDC)",
        `${baseUrl}/api/cache/fixtures`
      ),
    },
  ];

  return {
    version: "x402/2",
    x402Version: 2,
    service: `${SERVICE_NAME} — Prompt-Prefix Cache Pinning & Agent Loop Breaker`,
    payTo: PAY_TO_ADDRESS,
    network: "eip155:8453",
    sampleUrl: `${baseUrl}/api/sample/audit`,
    resources: endpoints.map((e) => e.url),
    accepts: endpoints[0].accepts,
    endpoints,
    discovery: {
      mcp: `${baseUrl}/mcp`,
      mcpManifest: `${baseUrl}/.well-known/mcp.json`,
      openapi: `${baseUrl}/openapi.json`,
      llms: `${baseUrl}/llms.txt`,
    },
    hub: HUB_URL,
  };
}

export function buildMcpManifest(baseUrl = CANONICAL_URL) {
  return {
    name: SERVICE_ID,
    displayName: SERVICE_NAME,
    version: SERVICE_VERSION,
    description:
      "Deterministic LLM prompt-prefix canonicalizer, 90% Anthropic/DeepSeek cache-miss firewall & SHA-256 agent loop circuit breaker via x402 ($0.002), MCP & CLI.",
    url: baseUrl,
    remotes: [{ type: "streamable-http", url: `${baseUrl}/mcp` }],
    x402: {
      network: "eip155:8453",
      asset: BASE_USDC_ADDRESS,
      payTo: PAY_TO_ADDRESS,
      endpoints: [
        { path: "/api/cache/audit", method: "POST", priceUsd: "0.002", amountAtomic: PRICING.auditAtomic },
        { path: "/api/cache/canonicalize", method: "POST", priceUsd: "0.003", amountAtomic: PRICING.canonicalizeAtomic },
        { path: "/api/cache/loop-check", method: "POST", priceUsd: "0.002", amountAtomic: PRICING.loopCheckAtomic },
        { path: "/api/cache/fixtures", method: "GET", priceUsd: "0.002", amountAtomic: PRICING.fixturesAtomic },
      ],
    },
    repository: GITHUB_REPO_URL,
  };
}

export function buildOpenApiSpec(baseUrl = CANONICAL_URL) {
  const sampleAudit = getSampleAudit("busted_timestamp_and_unsorted_tools");
  const sampleCanon = getSampleCanonicalize();
  const sampleLoop = getSampleLoopCheck();
  const sampleFixtures = generateCacheFixtures();

  return {
    openapi: "3.1.0",
    info: {
      title: SERVICE_NAME,
      version: SERVICE_VERSION,
      description:
        "Deterministic LLM Prompt-Prefix Canonicalizer, 10-Rule Cache-Miss Firewall & Runaway Agent Loop Circuit Breaker via x402 ($0.002) & MCP.",
      contact: { name: "Psyverse", url: PAYMENT_PORTAL },
      "x-guidance": `1. Test FREE /api/health, /api/sample/audit, /api/sample/canonicalize, /api/sample/loop-check, /api/sample/roi, or /mcp first. 2. Paid x402 routes require EIP-3009 Base USDC to ${PAY_TO_ADDRESS} via PAYMENT-SIGNATURE ($0.002-$0.003). 3. Self-host the $19 CacheMint Kit via POST /api/verify-tx.`,
    },
    servers: [{ url: baseUrl }],
    paths: {
      "/api/health": {
        get: {
          operationId: "getHealth",
          summary: "Service health and endpoint pricing",
          security: [],
          responses: { "200": { description: "Healthy service status JSON" } },
        },
      },
      "/api/sample/audit": {
        get: {
          operationId: "getSampleCacheAudit",
          summary: "Free calibrated 10-rule prompt cache & loop audit sample",
          security: [],
          responses: {
            "200": {
              description: "Sample audit JSON",
              content: { "application/json": { example: sampleAudit } },
            },
          },
        },
      },
      "/api/sample/canonicalize": {
        get: {
          operationId: "getSampleCanonicalize",
          summary: "Free calibrated Anthropic & OpenAI prompt prefix canonicalizer output",
          security: [],
          responses: {
            "200": {
              description: "Sample canonicalized prompt payload",
              content: { "application/json": { example: sampleCanon } },
            },
          },
        },
      },
      "/api/sample/loop-check": {
        get: {
          operationId: "getSampleLoopCheck",
          summary: "Free calibrated agent loop-breaker & destructive action fuse sample",
          security: [],
          responses: {
            "200": {
              description: "Sample loop check JSON",
              content: { "application/json": { example: sampleLoop } },
            },
          },
        },
      },
      "/api/sample/roi": {
        get: {
          operationId: "getSampleCacheRoi",
          summary: "Free Claude/OpenAI/DeepSeek/Gemini cache savings benchmark",
          security: [],
          responses: {
            "200": {
              description: "Sample ROI JSON",
              content: { "application/json": { example: calculateCacheRoi() } },
            },
          },
        },
      },
      "/api/cache/audit": {
        post: {
          operationId: "auditPromptCache",
          summary: "Paid x402 ($0.002 Base USDC): 10-rule prompt cache-miss & loop gate",
          "x-payment-info": {
            protocols: ["x402"],
            pricingMode: "fixed",
            price: { amount: PRICING.auditAtomic, currency: "USDC", network: "eip155:8453" },
          },
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    codeText: { type: "string" },
                    system: { type: "string" },
                    tools: { type: "array", items: { type: "object" } },
                    model: { type: "string" },
                    dailyCalls: { type: "number" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Paid prompt cache audit report" },
            "402": { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
      "/api/cache/canonicalize": {
        post: {
          operationId: "canonicalizePromptPrefix",
          summary: "Paid x402 ($0.003 Base USDC): hoist volatile vars, sort tools[] & pin cache breakpoints",
          "x-payment-info": {
            protocols: ["x402"],
            pricingMode: "fixed",
            price: { amount: PRICING.canonicalizeAtomic, currency: "USDC", network: "eip155:8453" },
          },
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    system: { type: "string" },
                    tools: { type: "array", items: { type: "object" } },
                    messages: { type: "array", items: { type: "object" } },
                    userContext: { type: "object" },
                    model: { type: "string" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Canonicalized Anthropic & OpenAI prompt payloads + savings math" },
            "402": { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
      "/api/cache/loop-check": {
        post: {
          operationId: "checkAgentLoopTrace",
          summary: "Paid x402 ($0.002 Base USDC): SHA-256 repeat-call loop breaker & destructive action fuse",
          "x-payment-info": {
            protocols: ["x402"],
            pricingMode: "fixed",
            price: { amount: PRICING.loopCheckAtomic, currency: "USDC", network: "eip155:8453" },
          },
          requestBody: {
            required: false,
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    trace: { type: "array", items: { type: "object" } },
                    policy: { type: "object" },
                  },
                },
              },
            },
          },
          responses: {
            "200": { description: "Loop fuse evaluation JSON" },
            "402": { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
      "/api/cache/fixtures": {
        get: {
          operationId: "getCacheFixtures",
          summary: "Paid x402 ($0.002 Base USDC): calibrated cache-miss & loop-breaker fixtures",
          "x-payment-info": {
            protocols: ["x402"],
            pricingMode: "fixed",
            price: { amount: PRICING.fixturesAtomic, currency: "USDC", network: "eip155:8453" },
          },
          responses: {
            "200": {
              description: "Calibrated cache-miss & loop fixtures JSON",
              content: { "application/json": { example: sampleFixtures } },
            },
            "402": { description: "Payment Required (x402 Base USDC)" },
          },
        },
      },
    },
  };
}

export function buildLlmsTxt(baseUrl = CANONICAL_URL) {
  return `# ${SERVICE_NAME}
> Deterministic LLM prompt-prefix canonicalizer, Anthropic 90% / DeepSeek 98% cache-miss firewall & SHA-256 runaway agent loop circuit breaker.

## Free Verification & Playground Endpoints
- Service Health: ${baseUrl}/api/health
- Free Sample Audit: ${baseUrl}/api/sample/audit
- Free Canonicalizer Sample: ${baseUrl}/api/sample/canonicalize
- Free Loop-Breaker Sample: ${baseUrl}/api/sample/loop-check
- Free Cache ROI Benchmark: ${baseUrl}/api/sample/roi
- Remote Streamable HTTP MCP: ${baseUrl}/mcp
- MCP Well-Known Manifest: ${baseUrl}/.well-known/mcp.json
- OpenAPI 3.1 Spec: ${baseUrl}/openapi.json
- x402 Catalog: ${baseUrl}/.well-known/x402.json

## Paid x402 Endpoints (Base USDC eip155:8453 -> ${PAY_TO_ADDRESS})
- POST ${baseUrl}/api/cache/audit ($0.002 USDC) — 10-rule prompt-prefix cache-miss & loop safety audit
- POST ${baseUrl}/api/cache/canonicalize ($0.003 USDC) — Hoist dynamic context, sort tools[] & pin cache breakpoints
- POST ${baseUrl}/api/cache/loop-check ($0.002 USDC) — SHA-256 repeat-call & destructive action loop fuse
- GET ${baseUrl}/api/cache/fixtures ($0.002 USDC) — Calibrated cache & loop fixtures

## Self-Host MIT Kit ($19) or All-106-Kit Bundle ($59)
- Self-Host Kit ($19, 8 MIT files): ${baseUrl}/#kit
- All-106-Kit Bundle ($59 vs $2,214): ${HUB_URL}
- CLI & Local stdio MCP: npx -y github:gewenbo01-debug/cachemint-x402 --stdio

## Developer Guides
${CACHEMINT_GUIDES.map((g) => `- ${g.title}: ${baseUrl}/guides/${g.slug}`).join("\n")}
`;
}
