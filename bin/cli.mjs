#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline";
import {
  calculateCacheRoi,
  canonicalizePromptPayload,
  generateCacheFixtures,
  getSampleAudit,
  getSampleCanonicalize,
  getSampleLoopCheck,
  lintPromptCache,
} from "../src/cacheEngine.js";
import { handleMcpRequest } from "../src/mcp.js";

const args = process.argv.slice(2);

function getArg(flag, fallback = null) {
  const idx = args.indexOf(flag);
  if (idx !== -1 && args[idx + 1] && !args[idx + 1].startsWith("--")) return args[idx + 1];
  return fallback;
}

if (args.includes("--stdio")) {
  const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
  rl.on("line", async (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const rpc = JSON.parse(trimmed);
      const reply = await handleMcpRequest(rpc);
      if (reply !== null) process.stdout.write(`${JSON.stringify(reply)}\n`);
    } catch (err) {
      process.stdout.write(
        `${JSON.stringify({ jsonrpc: "2.0", id: null, error: { code: -32700, message: err.message } })}\n`
      );
    }
  });
} else if (args.includes("--scan-dir")) {
  const rootDir = path.resolve(getArg("--scan-dir", "."));
  const files = [];
  function walk(dir) {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (["node_modules", ".git", ".next", "dist"].includes(ent.name)) continue;
      const p = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(p);
      else if (/\.(js|mjs|ts|tsx|jsx)$/.test(ent.name)) files.push(p);
    }
  }
  if (fs.existsSync(rootDir)) walk(rootDir);
  const combined = files.slice(0, 60).map((f) => fs.readFileSync(f, "utf8")).join("\n");
  const out = lintPromptCache({ codeText: combined });
  console.log(JSON.stringify({ scannedFiles: files.length, ...out }, null, 2));
  if (out.verdict === "BLOCK") process.exitCode = 1;
} else if (args.includes("--audit")) {
  const target = getArg("--audit");
  if (args.includes("--sample") || !target) {
    const out = getSampleAudit("busted_timestamp_and_unsorted_tools");
    console.log(JSON.stringify(out, null, 2));
    if (out.verdict === "BLOCK") process.exitCode = 1;
  } else {
    const text = fs.existsSync(target) ? fs.readFileSync(target, "utf8") : target;
    const out = lintPromptCache({ codeText: text });
    console.log(JSON.stringify(out, null, 2));
    if (out.verdict === "BLOCK") process.exitCode = 1;
  }
} else if (args.includes("--canonicalize")) {
  if (args.includes("--sample")) {
    console.log(JSON.stringify(getSampleCanonicalize(), null, 2));
  } else {
    const sysText = getArg("--system", "You are a deterministic agent at 2026-12-29T12:00:00Z");
    console.log(JSON.stringify(canonicalizePromptPayload({ system: sysText }), null, 2));
  }
} else if (args.includes("--loop-check")) {
  const out = getSampleLoopCheck();
  console.log(JSON.stringify(out, null, 2));
  if (out.verdict === "TRIP_FUSE") process.exitCode = 1;
} else if (args.includes("--roi")) {
  console.log(
    JSON.stringify(
      calculateCacheRoi({
        dailyCalls: Number(getArg("--calls", "25000")),
        prefixTokens: Number(getArg("--tokens", "4500")),
        model: getArg("--model", "claude-sonnet-4"),
      }),
      null,
      2
    )
  );
} else if (args.includes("--fixtures")) {
  console.log(JSON.stringify(generateCacheFixtures(), null, 2));
} else {
  console.log(`CacheMint x402 CLI (https://cachemint.psyverse.fun)
Usage:
  cachemint-x402 --stdio
  cachemint-x402 --audit --sample
  cachemint-x402 --scan-dir .
  cachemint-x402 --canonicalize --sample
  cachemint-x402 --loop-check --sample
  cachemint-x402 --roi --calls 25000 --tokens 4500 --model claude-sonnet-4
`);
}
