import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  calculateCacheRoi,
  canonicalizePromptPayload,
  evaluateLoopTrace,
  getSampleAudit,
  lintPromptCache,
} from "../src/cacheEngine.js";
import { routeRequest } from "../src/router.js";
import { buildZipBuffer, evaluateTransferReceipt, signKitToken, verifyKitToken } from "../src/txVerifier.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, "..");

async function runTests() {
  // 1. Deterministic 10-rule audit catches timestamps, UUIDs, unsorted tools & unbounded loops
  const bad = getSampleAudit("busted_timestamp_and_unsorted_tools");
  assert.equal(bad.verdict, "BLOCK");
  assert.ok(bad.findings.some((f) => f.id === "CACHE-01"));
  assert.ok(bad.findings.some((f) => f.id === "CACHE-02"));
  assert.ok(bad.findings.some((f) => f.id === "CACHE-03"));
  assert.ok(bad.findings.some((f) => f.id === "CACHE-06"));

  const clean = getSampleAudit("clean_pinned_prefix");
  assert.equal(clean.verdict, "PASS");
  assert.equal(clean.readinessScore, 100);

  // 2. Canonicalizer sorts tools, hoists timestamps/UUIDs, and generates deterministic promptCacheKey
  const c1 = canonicalizePromptPayload({
    system: "System prompt 2026-12-29T10:00:00Z id=550e8400-e29b-41d4-a716-446655440000 " + "rule ".repeat(300),
    tools: [
      { name: "z_pay", input_schema: { type: "object", properties: { b: { type: "string" }, a: { type: "number" } } } },
      { name: "a_read", input_schema: { type: "object", properties: { z: { type: "string" }, m: { type: "boolean" } } } },
    ],
    messages: [{ role: "user", content: "Check" }],
    userContext: { tenant: "acme" },
  });
  assert.equal(c1.anthropicPayload.tools[0].name, "a_read");
  assert.equal(c1.anthropicPayload.tools[1].cache_control.type, "ephemeral");
  assert.ok(c1.promptCacheKey.startsWith("cm_pk_"));
  assert.ok(c1.anthropicPayload.messages[0].content.includes("<runtime_context>"));

  // 3. Agent Loop Breaker detects repeat identical canonical calls & destructive verbs
  const loopRes = evaluateLoopTrace({
    policy: { maxSteps: 6, maxRepeatCalls: 2, maxCostUsd: 0.25, blockDestructive: true },
    trace: [
      { step: 1, tool: "read_file", args: { a: 1, b: 2 }, inputTokens: 4000 },
      { step: 2, tool: "read_file", args: { b: 2, a: 1 }, inputTokens: 4000 },
    ],
  });
  assert.equal(loopRes.verdict, "TRIP_FUSE");
  assert.equal(loopRes.tripAtStep, 2);

  const roi = calculateCacheRoi({ dailyCalls: 25000, prefixTokens: 4500, model: "claude-sonnet-4" });
  assert.ok(roi.monthlySavingsUsd > 7000);

  // 4. ZIP packaging & extracted MIT kit self-test
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cachemint-zip-"));
  const zipPath = path.join(tmpDir, "kit.zip");
  fs.writeFileSync(zipPath, buildZipBuffer());
  execFileSync("unzip", ["-oq", zipPath, "-d", tmpDir]);
  execFileSync("node", [path.join(tmpDir, "cachemint-prefix-kit", "self-test.mjs")]);

  // 5. 5-chain USDC/USDT verification & HMAC kit token
  const arbUsdtReceipt = {
    status: "0x1",
    transactionHash: "0x" + "a".repeat(64),
    logs: [
      {
        address: "0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9",
        topics: [
          "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef",
          "0x" + "0".repeat(24) + "1".repeat(40),
          "0x" + "0".repeat(24) + "240C74A953Fc04Fe8cD713c68b53e94d9b449F8C".toLowerCase(),
        ],
        data: "0x" + (19_000_000).toString(16).padStart(64, "0"),
      },
    ],
  };
  assert.equal(evaluateTransferReceipt({ receipt: arbUsdtReceipt, chainKey: "arbitrum", minUsd: 19 }).ok, true);
  const token = signKitToken({ txHash: "0x" + "a".repeat(64), chain: "arbitrum", symbol: "USDT", amountUsd: 19 });
  assert.equal(verifyKitToken(token).valid, true);

  // 6. Live HTTP server endpoints + 402-first + MCP
  const server = http.createServer((req, res) => routeRequest(req, res));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const port = server.address().port;
  const base = `http://127.0.0.1:${port}`;
  try {
    for (const p of ["/", "/icon.svg", "/robots.txt", "/sitemap.xml", "/llms.txt", "/openapi.json", "/.well-known/x402.json", "/.well-known/mcp.json", "/api/health", "/api/sample/audit", "/api/sample/canonicalize", "/api/sample/loop-check", "/api/sample/roi", "/report", "/badge.svg", "/guides/anthropic-prompt-caching-90-percent-fix"]) {
      const r = await fetch(`${base}${p}`);
      assert.equal(r.status, 200, `Expected 200 for ${p}`);
      const h = await fetch(`${base}${p}`, { method: "HEAD" });
      assert.equal(h.status, 200, `Expected HEAD 200 for ${p}`);
    }

    for (const paid of [
      ["POST", "/api/cache/audit"],
      ["POST", "/api/cache/canonicalize"],
      ["POST", "/api/cache/loop-check"],
      ["GET", "/api/cache/fixtures"],
    ]) {
      const r = await fetch(`${base}${paid[1]}`, {
        method: paid[0],
        headers: paid[0] === "POST" ? { "Content-Type": "application/json" } : {},
        body: paid[0] === "POST" ? JSON.stringify({}) : undefined,
      });
      assert.equal(r.status, 402, `Expected 402 for ${paid[1]}`);
      assert.ok(r.headers.get("payment-required"));
    }

    const mcpList = await fetch(`${base}/mcp`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }),
    }).then((r) => r.json());
    assert.equal(mcpList.result.tools.length, 4);
    assert.ok(mcpList.result.tools.every((t) => t.annotations?.readOnlyHint === true));
  } finally {
    server.close();
  }

  // 7. stdio CLI test
  const stdioOut = await new Promise((resolve, reject) => {
    const child = spawn("node", [path.join(ROOT_DIR, "bin", "cli.mjs"), "--stdio"]);
    let out = "";
    child.stdout.on("data", (d) => {
      out += d.toString();
      if (out.includes("\n")) child.kill();
    });
    child.on("close", () => resolve(out));
    child.on("error", reject);
    child.stdin.write(JSON.stringify({ jsonrpc: "2.0", id: 9, method: "tools/list" }) + "\n");
  });
  assert.ok(stdioOut.includes("audit_prompt_cache"));

  console.log("All CacheMint x402 tests passed!");
}

runTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
