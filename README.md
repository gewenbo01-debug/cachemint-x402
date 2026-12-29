# CacheMint x402 · Prompt-Prefix Canonicalizer & Agent Loop Breaker

[![MCP Connector](https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/cachemint-x402/badges/score.svg)](https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/cachemint-x402)
[![Indexed on TensorBlock MCP Index](https://mcp-index.tensorblock.co/v1/servers/github-gewenbo01-debug-cachemint-x402-692b0d48/badge.svg)](https://www.tensorblock.co/mcp/servers/github-gewenbo01-debug-cachemint-x402-692b0d48)


Stop burning **90% Anthropic**, **50%–75% OpenAI**, and **98% DeepSeek** prompt-cache savings on timestamps, UUIDs, and unsorted `tools[]` arrays—and trip runaway agent tool loops before they burn budgets or execute repeated destructive actions.

## Links

- **Live Web & Playground:** [https://cachemint.psyverse.fun](https://cachemint.psyverse.fun)
- **Remote Streamable HTTP MCP:** `https://cachemint.psyverse.fun/mcp`
- **Glama Connector:** [https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/cachemint-x402](https://glama.ai/mcp/connectors/io.github.gewenbo01-debug/cachemint-x402)
- **All-106-Kit Bundle ($59):** [https://sovereign-ai.psyverse.fun](https://sovereign-ai.psyverse.fun)
- **Treasury / Direct Settlement:** [https://psyverse.fun/payment](https://psyverse.fun/payment) (`0x240C74A953Fc04Fe8cD713c68b53e94d9b449F8C`, `gewenbo.eth`)

## Endpoints

| Route | Method | Price (Base USDC) | Purpose |
| :--- | :--- | :--- | :--- |
| `/api/cache/audit` | `POST` | `$0.002` | 10-rule prompt-prefix cache-miss & loop CI gate |
| `/api/cache/canonicalize` | `POST` | `$0.003` | Hoist runtime vars, sort `tools[]` & pin `cache_control` / `prompt_cache_key` |
| `/api/cache/loop-check` | `POST` | `$0.002` | SHA-256 repeat-call loop fuse & destructive-verb shield |
| `/api/cache/fixtures` | `GET` | `$0.002` | Calibrated cache-miss & loop-breaker fixtures |
| `/mcp` | `POST` | Free + x402 | 4 read-only Streamable HTTP MCP tools |

## Quick CLI & Local stdio MCP

```bash
npx -y github:gewenbo01-debug/cachemint-x402 --audit --sample
npx -y github:gewenbo01-debug/cachemint-x402 --canonicalize --sample
npx -y github:gewenbo01-debug/cachemint-x402 --roi --calls 25000 --tokens 4500 --model claude-sonnet-4
npx -y github:gewenbo01-debug/cachemint-x402 --stdio
```

## About

Part of the [Psyverse](https://psyverse.fun) & [Sovereign AI Hub](https://sovereign-ai.psyverse.fun) developer infrastructure stack by Gewenbo.
