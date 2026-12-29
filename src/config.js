export const PORT = Number(process.env.PORT || 3000);
export const SERVICE_ID = "io.github.gewenbo01-debug/cachemint-x402";
export const SERVICE_NAME = "CacheMint x402";
export const SERVICE_VERSION = "1.0.0";
export const CANONICAL_URL = "https://cachemint.psyverse.fun";
export const HUB_URL = "https://sovereign-ai.psyverse.fun";
export const PAYMENT_PORTAL = "https://psyverse.fun/payment";
export const PAYPAL_URL = "https://paypal.me/gewenbo888/19";
export const GITHUB_REPO_URL = "https://github.com/gewenbo01-debug/cachemint-x402";
export const GLAMA_CONNECTOR_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/cachemint-x402";
export const GLAMA_BADGE_URL = "https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/cachemint-x402/badges/score.svg";

export const PAY_TO_ADDRESS = "0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C";
export const BASE_USDC_ADDRESS = "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913";
export const FACILITATOR_URL = process.env.X402_FACILITATOR_URL || "https://facilitator.payai.network";

export const CACHE_SIGNING_SECRET =
  process.env.CACHE_SIGNING_SECRET || "cachemint-x402-v1-hmac-signing-key-gewenbo";

export const PRICING = {
  auditUsd: 0.002,
  auditAtomic: "2000",
  canonicalizeUsd: 0.003,
  canonicalizeAtomic: "3000",
  loopCheckUsd: 0.002,
  loopCheckAtomic: "2000",
  fixturesUsd: 0.002,
  fixturesAtomic: "2000",
  kitUsd: 19,
};

export const EVM_PAYMENT_CHAINS = {
  base: {
    id: "base",
    chainId: 8453,
    name: "Base Mainnet",
    rpc: process.env.BASE_RPC_URL || "https://base-rpc.publicnode.com",
    tokens: { USDC: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913" },
    decimals: 6,
    explorer: "https://basescan.org/tx/",
  },
  arbitrum: {
    id: "arbitrum",
    chainId: 42161,
    name: "Arbitrum One",
    rpc: process.env.ARBITRUM_RPC_URL || "https://arbitrum-one-rpc.publicnode.com",
    tokens: {
      USDC: "0xaf88d065e77c8cC2239327C5EDb3A432268e5831",
      USDT: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
    },
    decimals: 6,
    explorer: "https://arbiscan.io/tx/",
  },
  polygon: {
    id: "polygon",
    chainId: 137,
    name: "Polygon PoS",
    rpc: process.env.POLYGON_RPC_URL || "https://polygon-bor-rpc.publicnode.com",
    tokens: {
      USDC: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      USDT: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
    },
    decimals: 6,
    explorer: "https://polygonscan.com/tx/",
  },
  ethereum: {
    id: "ethereum",
    chainId: 1,
    name: "Ethereum Mainnet",
    rpc: process.env.ETH_RPC_URL || "https://ethereum-rpc.publicnode.com",
    tokens: {
      USDC: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      USDT: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
    },
    decimals: 6,
    explorer: "https://etherscan.io/tx/",
  },
  optimism: {
    id: "optimism",
    chainId: 10,
    name: "Optimism",
    rpc: process.env.OPTIMISM_RPC_URL || "https://mainnet.optimism.io",
    tokens: {
      USDC: "0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85",
      USDT: "0x94b008aA00579c1307B0EF2c499aD98a8ce58e58",
    },
    decimals: 6,
    explorer: "https://optimistic.etherscan.io/tx/",
  },
};

export const SAMPLE_SCENARIOS = [
  { mode: "audit", scenario: "busted_timestamp_and_unsorted_tools", label: "Timestamp + UUID in System Prompt + Unsorted Tools (BLOCK)" },
  { mode: "canonicalize", scenario: "busted_timestamp_and_unsorted_tools", label: "Canonicalize & Pin Prefix + Sort Tools + Hoist Runtime Context" },
  { mode: "loop", scenario: "runaway_destructive_loop", label: "Runaway Agent Loop + 6x Repeated Destructive Call (TRIP_FUSE)" },
  { mode: "audit", scenario: "clean_pinned_prefix", label: "Clean Canonicalized Prompt Prefix + Bounded Loop Guard (PASS)" },
  { mode: "roi", scenario: "claude_sonnet_scale", label: "Anthropic 90% / DeepSeek 98% Cache-Hit Monthly Savings Calculator" },
];

export const CACHEMINT_GUIDES = [
  {
    slug: "anthropic-prompt-caching-90-percent-fix",
    title: "Fix Anthropic 90% Prompt Cache Misses & Prefix Drift in Node.js",
    description:
      "Stop losing Anthropic's 90% cache_read_input_tokens discount to timestamps, UUIDs, and dynamic RAG blocks injected above cache_control breakpoints.",
    summary:
      "A single new Date().toISOString() or crypto.randomUUID() inside your system prompt invalidates the entire Anthropic KV-cache prefix on every call, turning $0.30/1M cached reads into $3.00/1M full-price input tokens.",
    competitor: "Managed LLM Proxy SaaS (Helicone / Portkey / LiteLLM Enterprise $50-$300+/mo)",
    competitorRule:
      "Choose a hosted proxy if you want centralized multi-team UI dashboards and log retention; choose CacheMint whenever you want deterministic <2ms local prefix canonicalization, zero proxy hops, and $0/mo fixed SaaS fees.",
    pitfalls: [
      "Injecting ISO timestamps, request IDs, or user session metadata into the top system block before static instructions and tools.",
      "Omitting cache_control: { type: 'ephemeral' } on the final static system/tool block or keeping the static prefix under 1,024 tokens.",
      "Placing dynamic RAG chunks ahead of fixed few-shot examples instead of hoisting volatile context into the trailing user turn.",
    ],
    rows: [
      ["Monthly Fixed SaaS Cost", "$0/mo self-hosted ($19 MIT kit or $0.002/call)", "$50-$300+/mo seat or volume tiers"],
      ["Added Network Latency", "<2ms local deterministic canonicalization", "15-60ms proxy hop per LLM request"],
      ["Anthropic Cache Savings", "Pins cache_control breakpoints & hoists timestamps", "Observability only unless custom middleware written"],
    ],
    faqs: [
      {
        q: "Why does one timestamp in my system prompt wipe out 90% cache savings?",
        a: "Prompt caching matches exact byte/token prefixes from token 0; any dynamic date, UUID, or user ID near the start forces full prefix recomputation from that index onward.",
      },
      {
        q: "What is the minimum token count required for Anthropic and OpenAI caching?",
        a: "Most Anthropic and OpenAI models require at least 1,024 tokens (2,048 on select Haiku/Sonnet tiers) in the static prefix before cache discounts activate.",
      },
    ],
  },
  {
    slug: "openai-prompt-cache-key-and-tool-sorting",
    title: "Why Unsorted tools[] Arrays Break OpenAI 75% Prompt Caching",
    description:
      "Sort tool definitions, canonicalize JSON Schema property keys, and derive deterministic prompt_cache_key hashes to lock in 50%-75% OpenAI cache hits.",
    summary:
      "Dynamic tool registries often emit tools[] in Map/plugin load order or stringify JSON schemas with shifting key order, silently dropping OpenAI cached_tokens to 0 across serverless instances.",
    competitor: "Manual JSON Normalization / Ad-hoc Prompt Builders",
    competitorRule:
      "Hand-rolled string templates work for single-prompt scripts; adopt CacheMint as soon as multiple plugins, MCP servers, or serverless workers assemble tools[] dynamically.",
    pitfalls: [
      "Appending MCP tools in async discovery order rather than sorting tools[] lexicographically by name.",
      "Serializing JSON Schema properties with non-deterministic object key order across workers.",
      "Omitting prompt_cache_key routing tags on high-concurrency multi-tenant workloads.",
    ],
    rows: [
      ["Tool Array Determinism", "Lexicographic sort + recursive schema key sort", "Insertion-order drift across serverless cold starts"],
      ["Multi-Tenant Routing", "Deterministic cm_pk_ SHA-256 promptCacheKey", "Cache evictions across shared prefix buckets"],
      ["Audit Speed", "<2ms pure-Node zero-dependency check", "Manual inspection of production OpenAI logs"],
    ],
    faqs: [
      {
        q: "Does sorting JSON Schema object keys change tool calling behavior?",
        a: "No. JSON objects are semantically unordered for schemas, while canonical key ordering keeps serialized token prefixes byte-identical across every worker.",
      },
      {
        q: "How does CacheMint generate promptCacheKey?",
        a: "It hashes the canonical static system + sorted tools payload with SHA-256 to produce a stable cm_pk_ identifier safe to pass without leaking secrets.",
      },
    ],
  },
  {
    slug: "deepseek-cache-hit-vs-miss-50x-spike",
    title: "DeepSeek 50x Cache Miss Penalty & Prefix Pinning Guide",
    description:
      "Protect margins against DeepSeek's 50x gap between cached reads ($0.003/1M) and uncached input ($0.15/1M+) plus peak-hour rate spikes.",
    summary:
      "DeepSeek's automatic disk/KV caching slashes input costs by up to 98% on cache hits, meaning prefix drift creates an immediate 50x bill shock—even before peak-hour multipliers hit.",
    competitor: "Raw Direct Provider Calls Without Prefix Guards",
    competitorRule:
      "Direct SDK calls are fine for one-off batch scripts; wrap multi-turn agents and coding loops with CacheMint so a minor metadata edit never triggers a 50x input cost spike.",
    pitfalls: [
      "Interpolating current_time or step_number inside system instructions on every agent turn.",
      "Mutating tool_choice mid-conversation, invalidating downstream prefix hashes.",
      "Never monitoring cached_tokens vs prompt_tokens in production response usage objects.",
    ],
    rows: [
      ["Cache Miss Cost Impact", "Caught in CI & hoisted before API dispatch", "Silent 50x input bill jump until monthly invoice"],
      ["Context Relocation", "Moves volatile vars into trailing <runtime_context>", "Rebuilds full KV prefix on every single turn"],
      ["Self-Host Portability", "MIT ESM kit runs in Node, Bun, Cloudflare, Vercel", "Locked to provider-specific dashboards"],
    ],
    faqs: [
      {
        q: "Does DeepSeek require explicit cache_control tags like Anthropic?",
        a: "DeepSeek caches prefixes automatically, but it still requires strict prefix immutability—any timestamp or unsorted tool early in the prompt still triggers a full cache miss.",
      },
      {
        q: "Can CacheMint estimate savings across DeepSeek, Claude, GPT-4o, and Gemini?",
        a: "Yes. Both /api/roi and canonicalizePromptPayload compute monthly savings across all four model cost profiles.",
      },
    ],
  },
  {
    slug: "ai-agent-infinite-loop-circuit-breaker",
    title: "Stop Runaway AI Agent Loops & Destructive Retry Storms",
    description:
      "Deterministic SHA-256 tool-call loop fuse, maxSteps/maxCostUsd circuit breaker, and destructive-verb approval gate for autonomous agents.",
    summary:
      "Unbounded tool loops don't just burn $50-$500 overnight—an agent stuck retrying delete, drop, or terraform destroy can hit production infrastructure repeatedly unless tripped deterministically.",
    competitor: "Framework Built-In Recursion Limits (LangGraph / CrewAI max_iter)",
    competitorRule:
      "Use framework recursion caps for basic step counts; pair them with CacheMint's canonical SHA-256 repeat-call hash and destructive-verb fuse so identical failed tool calls trip in 2 repeats instead of 25 steps.",
    pitfalls: [
      "Using while(true) agent loops with no maxSteps or cumulative USD cost ceiling.",
      "Allowing identical (tool + args) retries to execute 5-10 times without canonical signature deduplication.",
      "Exposing delete/drop/rm/terminate tools without requiring an explicit approved: true policy flag.",
    ],
    rows: [
      ["Duplicate Call Detection", "SHA-256(tool + canonicalArgs) fuse trips on repeat", "Only counts total iterations, burning full budget"],
      ["Destructive Action Shield", "Blocks unapproved delete/drop/rm/destroy verbs", "Relies solely on fragile system prompt warnings"],
      ["Token Burn Cutoff", "Halts at maxCostUsd ceiling before runaway invoice", "Discovers cost spike hours later in billing email"],
    ],
    faqs: [
      {
        q: "How does CacheMint detect repeated tool calls when JSON keys differ?",
        a: "It recursively canonicalizes argument object keys before computing the SHA-256 call signature, catching semantic duplicates even when LLM key order changes.",
      },
      {
        q: "Does the loop fuse require Redis or an external database?",
        a: "No. The included AgentLoopFuse runs in-memory per run/session with zero external network dependencies.",
      },
    ],
  },
  {
    slug: "langchain-litellm-vs-cachemint-prefix-guard",
    title: "LiteLLM & LangChain Callbacks vs Zero-Dependency CacheMint",
    description:
      "Compare heavyweight Python/proxy stacks against a 15 KB zero-dependency ESM canonicalizer, CI gate, and x402/MCP microservice.",
    summary:
      "Adding a full Python proxy just to stabilize prompt prefixes and enforce loop budgets introduces Docker ops, latency, and new failure modes; CacheMint enforces both in <2ms pure ESM.",
    competitor: "LiteLLM Proxy / LangSmith / Heavy Agent Gateways",
    competitorRule:
      "Choose LiteLLM Proxy if your enterprise team needs unified auth and billing routing across 100+ model vendors; choose CacheMint whenever you want zero-dependency prefix pinning and loop safety inside your existing JS/TS runtime.",
    pitfalls: [
      "Routing latency-sensitive streaming turns through an extra proxy container just for cache hygiene.",
      "Shipping prompt edits to production with no CI check for dynamic timestamps or unsorted tools.",
      "Leaving max_tokens unset on retryable agent calls, multiplying output token exposure.",
    ],
    rows: [
      ["Runtime Footprint", "Zero-dependency Node.js 18+ ESM (<15 KB)", "Dockerized proxy + Postgres + Redis sidecar"],
      ["CI/CD Integration", "npx cachemint-x402 --scan-dir . exits non-zero", "Runtime-only after broken prompts already shipped"],
      ["Agent Pay-Per-Call", "$0.002 Base USDC via x402 or free local --stdio MCP", "Requires API key signup & recurring seat license"],
    ],
    faqs: [
      {
        q: "Can I run CacheMint in GitHub Actions without network calls?",
        a: "Yes. Run npx -y github:gewenbo01-debug/cachemint-x402 --scan-dir . --fail-on-high offline in CI.",
      },
      {
        q: "What comes inside the $19 MIT CacheMint Prefix Kit?",
        a: "8 zero-dependency ESM files: cachemint-core.mjs, anthropic-openai-canonicalizer.mjs, agent-loop-fuse.mjs, cache-middleware.mjs, cache-ci-gate.mjs, GitHub Action YAML, README, and self-test.mjs.",
      },
    ],
  },
];
