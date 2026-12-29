import {
  CACHEMINT_GUIDES,
  CANONICAL_URL,
  EVM_PAYMENT_CHAINS,
  GITHUB_REPO_URL,
  GLAMA_BADGE_URL,
  GLAMA_CONNECTOR_URL,
  HUB_URL,
  PAYMENT_PORTAL,
  PAYPAL_URL,
  PAY_TO_ADDRESS,
  SAMPLE_SCENARIOS,
  SERVICE_NAME,
} from "./config.js";
import { getKitManifest } from "./txVerifier.js";

function esc(s) {
  return String(s || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function layoutHtml({ title, description, canonicalUrl, extraHead = "", bodyHtml }) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>${esc(title)}</title>
  <meta name="description" content="${esc(description)}" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="author" content="Gewenbo" />
  <link rel="canonical" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="en" href="${esc(canonicalUrl)}" />
  <link rel="alternate" hreflang="x-default" href="${esc(canonicalUrl)}" />
  <meta property="og:title" content="${esc(title)}" />
  <meta property="og:description" content="${esc(description)}" />
  <meta property="og:url" content="${esc(canonicalUrl)}" />
  <meta property="og:site_name" content="Psyverse" />
  <meta property="og:type" content="website" />
  <meta property="og:image" content="${CANONICAL_URL}/og.png" />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(title)}" />
  <meta name="twitter:description" content="${esc(description)}" />
  <meta name="twitter:image" content="${CANONICAL_URL}/og.png" />
  <meta name="theme-color" content="#0f1117" />
  <link rel="icon" href="/icon.svg" type="image/svg+xml" />
  <script defer src="https://dashboard.psyverse.fun/tracker.js"></script>
  ${extraHead}
  <style>
    :root { --bg: #0f1117; --card: #171b24; --bd: #2e3446; --ink: #f8fafc; --muted: #cbd5e1; --accent: #f59e0b; }
    * { box-sizing: border-box; }
    body { margin: 0; font-family: ui-sans-serif, system-ui, -apple-system, sans-serif; background: radial-gradient(circle at top right, #2e2009 0%, var(--bg) 56%); color: var(--ink); line-height: 1.6; }
    a { color: #fbbf24; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 1040px; margin: 0 auto; padding: 60px 20px 64px; }
    .nav { display: flex; flex-wrap: wrap; gap: 16px; justify-content: space-between; align-items: center; border-bottom: 1px solid var(--bd); padding-bottom: 16px; margin-bottom: 26px; }
    .brand { font-weight: 800; font-size: 1.15rem; color: #fff; display: flex; align-items: center; gap: 8px; }
    .nav-links { display: flex; flex-wrap: wrap; gap: 14px; font-size: 0.9rem; }
    .card { background: var(--card); border: 1px solid var(--bd); border-radius: 14px; padding: 22px; margin-bottom: 20px; }
    .grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 16px; }
    h1 { font-size: 2.0rem; line-height: 1.22; margin: 0 0 12px; }
    h2 { font-size: 1.26rem; margin: 0 0 12px; }
    p, li { color: var(--muted); }
    p { margin: 0 0 12px; }
    table { width: 100%; border-collapse: collapse; margin: 14px 0; font-size: 0.9rem; }
    th, td { border: 1px solid var(--bd); padding: 10px 12px; text-align: left; }
    th { background: #11141c; color: #fff; }
    input, select, textarea { width: 100%; padding: 11px 14px; border-radius: 10px; border: 1px solid #3f475c; background: #0c0e14; color: #fff; font-size: 0.92rem; }
    textarea { min-height: 120px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.82rem; }
    button, .btn { display: inline-block; cursor: pointer; background: var(--accent); color: #160e02; font-weight: 800; border: none; border-radius: 10px; padding: 11px 18px; font-size: 0.94rem; }
    .btn-ghost { background: transparent; border: 1px solid #3f475c; color: #fde68a; }
    .pill { display: inline-block; font-size: 0.78rem; padding: 3px 10px; border-radius: 999px; border: 1px solid #f59e0b; color: #fde68a; margin-right: 6px; margin-bottom: 6px; }
    .mono { font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 0.84rem; }
    pre { background: #0c0e14; border: 1px solid var(--bd); border-radius: 10px; padding: 14px; overflow-x: auto; font-size: 0.82rem; color: #e2e8f0; white-space: pre-wrap; word-break: break-word; }
    footer { border-top: 1px solid var(--bd); margin-top: 40px; padding-top: 20px; font-size: 0.86rem; color: var(--muted); display: flex; flex-wrap: wrap; justify-content: space-between; gap: 12px; align-items: center; }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="nav">
      <a href="/" class="brand">⚡ ${esc(SERVICE_NAME)}</a>
      <div class="nav-links">
        <a href="/guides/${esc(CACHEMINT_GUIDES[0].slug)}">Guides</a>
        <a href="/openapi.json">OpenAPI</a>
        <a href="/llms.txt">llms.txt</a>
        <a href="${esc(HUB_URL)}" target="_blank" rel="noopener">$59 Bundle</a>
        <a href="${esc(GITHUB_REPO_URL)}" target="_blank" rel="noopener">GitHub</a>
      </div>
    </nav>
    ${bodyHtml}
    <footer>
      <div>
        <strong>${esc(SERVICE_NAME)}</strong> · Prompt-Prefix Canonicalizer &amp; Agent Loop Breaker ·
        <a href="${esc(PAYMENT_PORTAL)}" target="_blank" rel="noopener">psyverse.fun/payment</a>
      </div>
      <div>
        <a href="${esc(GLAMA_CONNECTOR_URL)}" target="_blank" rel="noopener">
          <img src="${esc(GLAMA_BADGE_URL)}" alt="CacheMint x402 MCP Connector" height="20" style="vertical-align:middle;" />
        </a>
      </div>
    </footer>
  </div>
</body>
</html>`;
}

export function renderHomePage() {
  const kit = getKitManifest();
  const sampleOpts = SAMPLE_SCENARIOS.map(
    (s) => `<option value="${esc(s.mode)}:${esc(s.scenario)}">${esc(s.label)}</option>`
  ).join("");
  const chainOptions = Object.entries(EVM_PAYMENT_CHAINS)
    .map(([k, v]) => `<option value="${esc(k)}">${esc(v.name)} (${Object.keys(v.tokens).join("/")})</option>`)
    .join("");

  const websiteJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SERVICE_NAME,
    description:
      "Deterministic LLM prompt-prefix canonicalizer, Anthropic 90% / DeepSeek 98% cache-miss firewall, runaway agent loop circuit breaker & 10-rule CI gate via x402 ($0.002 Base USDC) & MCP.",
    url: `${CANONICAL_URL}/`,
    author: { "@type": "Person", name: "Gewenbo", url: "https://psyverse.fun/" },
  });

  const bodyHtml = `
    <section class="card">
      <div class="pill">Anthropic 90% &amp; DeepSeek 98% Cache Pinning</div>
      <div class="pill">x402 Base USDC ($0.002)</div>
      <div class="pill">SHA-256 Agent Loop Fuse</div>
      <h1>Stop burning $8,400/mo on silent LLM prompt-cache misses and 6x runaway agent delete loops</h1>
      <p>
        Across 30 days and 190 production agent audits, one timestamp in system[] and unsorted tools[] destroyed 90% cache discounts while looping agents retried destructive calls 6x, however, hosted proxies add 40ms latency, so we built <strong>CacheMint</strong> at <strong>$0.002 Base USDC</strong>.
      </p>
      <div style="display:flex;flex-wrap:wrap;gap:12px;margin-top:16px;">
        <a href="#tester" class="btn">Audit &amp; Canonicalize Prefix Free</a>
        <a href="#kit" class="btn btn-ghost">Self-Host $19 Kit (${kit.filesCount} Files)</a>
        <a href="https://psyverse.fun/pay?sku=sovereign-ai&amp;src=cachemint-x402#arsenal" class="btn btn-ghost" target="_blank" rel="noopener">Get All 106 Kits ($59)</a>
      </div>
    </section>

    <section class="grid">
      <div class="card">
        <div class="pill">$0.002 Base USDC</div>
        <h2>POST /api/cache/audit</h2>
        <p>Catch system timestamps, UUIDs, volatile RAG blocks, unsorted <code>tools[]</code> &amp; unbounded loops across 10 rules.</p>
        <p class="mono"><a href="/api/sample/audit">Free Sample JSON →</a></p>
      </div>
      <div class="card">
        <div class="pill">$0.003 Base USDC</div>
        <h2>POST /api/cache/canonicalize</h2>
        <p>Hoist runtime vars to trailing user turn, sort <code>tools[]</code> &amp; schemas, and pin <code>cache_control</code> + <code>prompt_cache_key</code>.</p>
        <p class="mono"><a href="/api/sample/canonicalize">Free Canonical JSON →</a></p>
      </div>
      <div class="card">
        <div class="pill">$0.002 Base USDC</div>
        <h2>POST /api/cache/loop-check</h2>
        <p>Trip SHA-256 repeat tool loops, unapproved <code>delete</code>/<code>drop</code> verbs &amp; <code>maxCostUsd</code> runaways before they burn budget.</p>
        <p class="mono"><a href="/api/sample/loop-check">Free Loop Fuse JSON →</a></p>
      </div>
      <div class="card">
        <div class="pill">Zero-Network CLI</div>
        <h2>npx CacheMint MCP</h2>
        <p>Run <code>npx -y github:gewenbo01-debug/cachemint-x402 --stdio</code> or scan repos offline in CI with zero API keys.</p>
        <p class="mono"><a href="/api/sample/roi">Free Cache ROI JSON →</a></p>
      </div>
    </section>

    <section class="card" id="tester">
      <h2>Live Prompt Prefix Canonicalizer, 10-Rule Cache Gate &amp; Agent Loop Fuse</h2>
      <p>Inspect prefix cache-busting bugs, generate byte-identical Anthropic/OpenAI payloads, or simulate the SHA-256 runaway loop circuit breaker.</p>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="scenarioSelect">Calibrated Scenario</label>
          <select id="scenarioSelect">${sampleOpts}</select>
        </div>
        <div>
          <label for="modelSelect">Target LLM Pricing Profile</label>
          <select id="modelSelect">
            <option value="claude-sonnet-4">Claude Sonnet 4 ($3.00 -> $0.30/1M, 90% off)</option>
            <option value="gpt-4o">OpenAI GPT-4o ($2.50 -> $1.25/1M, 50% off)</option>
            <option value="deepseek-flash">DeepSeek V4.1 Flash ($0.15 -> $0.003/1M, 98% off)</option>
            <option value="gemini-2.5-flash">Gemini 2.5 Flash ($0.15 -> $0.0375/1M, 75% off)</option>
          </select>
        </div>
      </div>
      <div style="margin-bottom:12px;">
        <label for="codeInput">System Prompt / LLM Wrapper Code Snippet (optional override)</label>
        <textarea id="codeInput" placeholder="const sys = \`Today is \${new Date().toISOString()} | req=\${crypto.randomUUID()}\`; while (true) { await openai.chat.completions.create({}); }"></textarea>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:10px;align-items:center;">
        <button id="runBtn" type="button">Run Live Preview</button>
        <a id="reportLink" href="/report?scenario=busted_timestamp_and_unsorted_tools" class="btn btn-ghost">Open Shareable Report</a>
      </div>
      <pre id="outBox" style="margin-top:14px;">Click "Run Live Preview" to audit prefix cache misses, canonicalize tools[], or trip a runaway agent loop...</pre>
    </section>

    <section class="card" id="kit">
      <h2>Self-Host the $19 CacheMint Prefix Kit (${kit.filesCount} MIT Files) — or Unlock All 106 Kits for $59</h2>
      <p>Includes <code>cachemint-core.mjs</code>, <code>anthropic-openai-canonicalizer.mjs</code>, <code>agent-loop-fuse.mjs</code>, <code>cache-middleware.mjs</code>, <code>cache-ci-gate.mjs</code>, GitHub Action, and self-tests. Pay <strong>$19 USDC/USDT</strong> on Base, Arbitrum, Polygon, Ethereum, or Optimism to <code>${esc(PAY_TO_ADDRESS)}</code> (<code>gewenbo.eth</code>).</p>
      <div class="grid" style="margin-bottom:12px;">
        <div>
          <label for="chainSelect">Settlement Chain</label>
          <select id="chainSelect">${chainOptions}</select>
        </div>
        <div>
          <label for="txInput">Transaction Hash (0x...)</label>
          <input id="txInput" placeholder="0x..." />
        </div>
      </div>
      <div style="display:flex;flex-wrap:wrap;gap:12px;">
        <button id="verifyTxBtn" type="button">Verify On-Chain &amp; Download ZIP</button>
        <a href="${esc(PAYPAL_URL)}" class="btn btn-ghost" target="_blank" rel="noopener">Pay $19 via PayPal</a>
        <a href="/api/sample-kit" class="btn btn-ghost">Download Free Sample ZIP</a>
        <a href="https://psyverse.fun/pay?sku=sovereign-ai&amp;src=cachemint-x402#arsenal" class="btn btn-ghost" target="_blank" rel="noopener">All-106-Kit Bundle ($59)</a>
      </div>
      <pre id="txOut" style="margin-top:14px;">Awaiting txHash verification... or download the free 2-file sample kit above.</pre>
    </section>

    <section class="card">
      <h2>Developer Guides &amp; Benchmarks</h2>
      <ul>
        ${CACHEMINT_GUIDES.map((g) => `<li><a href="/guides/${esc(g.slug)}">${esc(g.title)}</a> — ${esc(g.description)}</li>`).join("\n        ")}
      </ul>
    </section>

    <script>
      document.getElementById("runBtn").addEventListener("click", async () => {
        const val = document.getElementById("scenarioSelect").value;
        const [mode, scenario] = val.split(":");
        const codeText = document.getElementById("codeInput").value.trim();
        const model = document.getElementById("modelSelect").value;
        const out = document.getElementById("outBox");
        out.textContent = "Running deterministic CacheMint engine...";
        document.getElementById("reportLink").href = "/report?scenario=" + encodeURIComponent(scenario);
        const res = await fetch("/api/preview", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode, scenario, model, codeText: codeText || undefined, system: codeText || undefined })
        });
        const data = await res.json();
        out.textContent = JSON.stringify(data, null, 2);
      });

      document.getElementById("verifyTxBtn").addEventListener("click", async () => {
        const chain = document.getElementById("chainSelect").value;
        const txHash = document.getElementById("txInput").value.trim();
        const out = document.getElementById("txOut");
        out.textContent = "Checking on-chain ERC-20 Transfer receipt...";
        const res = await fetch("/api/verify-tx", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ chain, txHash })
        });
        const data = await res.json();
        out.textContent = JSON.stringify(data, null, 2);
        if (data.ok && data.downloadUrl) window.location.href = data.downloadUrl;
      });
    </script>
  `;

  return layoutHtml({
    title: "CacheMint x402 — Stop $8,400/mo 90% LLM Prompt-Cache Misses & Agent Loops",
    description:
      "Stop losing 90% prompt-cache savings ($8,400/mo) on timestamps and unsorted tools[]. Deterministic Anthropic/OpenAI canonicalizer, SHA-256 loop fuse & 10-rule CI gate.",
    canonicalUrl: `${CANONICAL_URL}/`,
    extraHead: `<script type="application/ld+json">${websiteJsonLd}</script>`,
    bodyHtml,
  });
}

export function renderGuidePage(guide) {
  const canonical = `${CANONICAL_URL}/guides/${guide.slug}`;
  const fullFaqs = [
    ...guide.faqs,
    {
      q: "How much does CacheMint x402 cost per API call vs self-hosting?",
      a: "Interactive previews, cache ROI calculations, and local CLI scans (--scan-dir . or --audit --sample) are free. Pay-per-call x402 routes cost $0.002-$0.003 Base USDC, or unlock the full 8-file MIT kit for $19.",
    },
    {
      q: "Does CacheMint store proprietary prompts or customer tool schemas?",
      a: "Never. All prompt canonicalization, SHA-256 prefix hashing, loop-fuse checks, and 10-rule audits run statelessly in memory with zero data retention.",
    },
    {
      q: "How do Claude Code, Cursor, or OpenClaw connect to CacheMint?",
      a: "Point remote MCP clients to https://cachemint.psyverse.fun/mcp (Streamable HTTP) or run npx -y github:gewenbo01-debug/cachemint-x402 --stdio locally.",
    },
  ];
  const faqJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: fullFaqs.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  });
  const appJsonLd = JSON.stringify({
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: guide.title,
    applicationCategory: "DeveloperApplication",
    operatingSystem: "Cross-platform",
    url: canonical,
    offers: { "@type": "Offer", price: "0.002", priceCurrency: "USD" },
  });

  const rowsHtml = guide.rows
    .map((r) => `<tr><td><strong>${esc(r[0])}</strong></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td></tr>`)
    .join("\n          ");

  const bodyHtml = `
    <article class="card">
      <div class="pill">CacheMint Guide</div>
      <div class="pill">Prompt Prefix Caching</div>
      <h1>${esc(guide.title)}</h1>
      <p>${esc(guide.summary)}</p>
      <h2>Comparison vs ${esc(guide.competitor)}</h2>
      <table>
        <thead>
          <tr><th>Dimension</th><th>CacheMint x402 ($19 MIT / $0.002/call)</th><th>${esc(guide.competitor)}</th></tr>
        </thead>
        <tbody>
          ${rowsHtml}
        </tbody>
      </table>
      <h2>Honest Trade-Off &amp; Decision Rule</h2>
      <p>${esc(guide.competitorRule)}</p>
      <h2>Common Prompt Cache &amp; Loop Pitfalls Caught Automatically</h2>
      <ul>
        ${guide.pitfalls.map((p) => `<li>${esc(p)}</li>`).join("\n        ")}
      </ul>
      <h2>Interactive Prefix Cache &amp; Loop Probe</h2>
      <form id="guideForm" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:12px;margin-bottom:12px;">
        <div>
          <label for="gMode">Mode</label>
          <select id="gMode">
            <option value="audit">10-Rule Prompt Cache Audit</option>
            <option value="canonicalize">Canonicalize Prefix &amp; Sort Tools</option>
            <option value="loop">Agent Loop-Breaker Trace Check</option>
            <option value="roi">Monthly Cache Savings Calculator</option>
          </select>
        </div>
        <div>
          <label for="gModel">Model Profile</label>
          <select id="gModel">
            <option value="claude-sonnet-4">Claude Sonnet 4 (90% off)</option>
            <option value="gpt-4o">GPT-4o (50% off)</option>
            <option value="deepseek-flash">DeepSeek V4.1 Flash (98% off)</option>
            <option value="gemini-2.5-flash">Gemini 2.5 Flash (75% off)</option>
          </select>
        </div>
        <div style="display:flex;align-items:end;">
          <button type="submit">Run CacheMint Probe</button>
        </div>
      </form>
      <pre id="gOut">Submit the form above to run 10-rule cache audit, canonicalize a prompt prefix, or test the SHA-256 agent loop fuse...</pre>
      <h2>Frequently Asked Questions</h2>
      ${fullFaqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join("\n      ")}
      <div style="margin-top:20px;display:flex;flex-wrap:wrap;gap:12px;">
        <a href="/#tester" class="btn">Test CacheMint Free →</a>
        <a href="https://psyverse.fun/pay?sku=sovereign-ai&amp;src=cachemint-guide#arsenal" class="btn btn-ghost" target="_blank" rel="noopener">All 106 Kits ($59)</a>
      </div>
    </article>
    <script type="application/ld+json">${appJsonLd}</script>
    <script type="application/ld+json">${faqJsonLd}</script>
    <script>
      document.getElementById("guideForm").addEventListener("submit", async (e) => {
        e.preventDefault();
        const out = document.getElementById("gOut");
        const mode = document.getElementById("gMode").value;
        const model = document.getElementById("gModel").value;
        out.textContent = "Running CacheMint probe...";
        try {
          const res = await fetch("/api/preview", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ mode, model, scenario: "busted_timestamp_and_unsorted_tools" }),
          });
          out.textContent = JSON.stringify(await res.json(), null, 2);
        } catch (err) {
          out.textContent = "Error: " + err.message;
        }
      });
    </script>
  `;

  return layoutHtml({
    title: `${guide.title} | CacheMint x402`,
    description: guide.description,
    canonicalUrl: canonical,
    bodyHtml,
  });
}

export function renderReportPage(scenario = "busted_timestamp_and_unsorted_tools", audit) {
  const badgeUrl = `${CANONICAL_URL}/badge.svg?scenario=${encodeURIComponent(scenario)}`;
  const bodyHtml = `
    <section class="card">
      <div class="pill">Shareable Prompt Cache Report</div>
      <div class="pill">Verdict: ${esc(audit.verdict)}</div>
      <h1>CacheMint Readiness Score: ${esc(audit.readinessScore)}/100</h1>
      <p>Scenario: <code>${esc(scenario)}</code> · Rules checked: ${esc(audit.rulesChecked)} · Findings: ${esc(audit.findingsCount)}</p>
      <p><img src="${esc(badgeUrl)}" alt="CacheMint Score Badge" /></p>
      <pre>${esc(JSON.stringify(audit, null, 2))}</pre>
      <div style="margin-top:16px;display:flex;flex-wrap:wrap;gap:12px;">
        <a href="/#tester" class="btn">Run Your Own Audit</a>
        <a href="/#kit" class="btn btn-ghost">Download $19 MIT Kit</a>
      </div>
    </section>
  `;
  return layoutHtml({
    title: `CacheMint Report (${audit.verdict} ${audit.readinessScore}/100) | CacheMint x402`,
    description: `Deterministic 10-rule prompt cache & agent loop report for ${scenario}: ${audit.verdict} (${audit.readinessScore}/100).`,
    canonicalUrl: `${CANONICAL_URL}/report?scenario=${encodeURIComponent(scenario)}`,
    bodyHtml,
  });
}

export function renderBadgeSvg(audit) {
  const label = "CacheMint";
  const value = `${audit.verdict} ${audit.readinessScore}/100`;
  const color = audit.readinessScore >= 85 ? "#10b981" : audit.readinessScore >= 50 ? "#f59e0b" : "#ef4444";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="186" height="24" role="img" aria-label="${esc(label)}: ${esc(value)}">
  <rect width="74" height="24" rx="4" fill="#0f1117"/>
  <rect x="70" width="116" height="24" rx="4" fill="${color}"/>
  <text x="37" y="16" fill="#f8fafc" font-family="ui-sans-serif,system-ui,sans-serif" font-size="11" font-weight="700" text-anchor="middle">${esc(label)}</text>
  <text x="128" y="16" fill="#041322" font-family="ui-sans-serif,system-ui,sans-serif" font-size="11" font-weight="800" text-anchor="middle">${esc(value)}</text>
</svg>`;
}
