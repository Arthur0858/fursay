import { createServer } from "node:http";
import { existsSync, statSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { extname, resolve } from "node:path";
import { chromium } from "playwright";

const SITE_DIR = resolve(process.cwd(), "fursay-optimized-site");
const DEFAULT_OUT = "/tmp/fursay-localized-cta-contract";
// Arthur 2026-12-23: no email-related parts on public webpages. Subscribe
// CTAs are free-sample anchors; any email UI in the live DOM is a failure.
const EMAIL_UI_SELECTOR = '#subscribeModal, #subscribeForm, form[data-subscribe-placement], .inline-subscribe, [data-open-subscribe], [data-signup-source], [data-close-subscribe], input[type="email"], a[href^="mailto:"]';
const PAGES = [
  {
    path: "/",
    lang: "en",
    kind: "home",
    sampleCounts: { koko: 2, noor: 1 },
    samples: {
      koko: {
        path: "/product-samples/koko-printable",
        sourceId: "home_koko_sample_preview",
        creator: "fursay",
        placement: "home_weekly_pack",
      },
      noor: "/product-samples/noor-worksheet",
    },
  },
  {
    path: "/zh/",
    lang: "zh-TW",
    kind: "home",
    sampleCounts: { koko: 2, noor: 1 },
    samples: {
      koko: {
        path: "/product-samples/koko-printable",
        sourceId: "zh_home_koko_sample_preview",
        creator: "fursay",
        placement: "home_weekly_pack",
      },
      noor: "/product-samples/noor-worksheet",
    },
  },
  {
    path: "/ar/",
    lang: "ar",
    dir: "rtl",
    kind: "home",
    sampleCounts: { koko: 2, noor: 1 },
    samples: {
      koko: {
        path: "/product-samples/koko-printable",
        sourceId: "ar_home_koko_sample_preview",
        creator: "fursay",
        placement: "home_weekly_pack",
      },
      noor: "/product-samples/noor-worksheet",
    },
  },
  {
    path: "/koko",
    lang: "en",
    kind: "koko",
    sampleCounts: { koko: 3 },
  },
  {
    path: "/zh/koko",
    lang: "zh-TW",
    kind: "koko",
    sampleCounts: { koko: 3 },
  },
  {
    path: "/ar/koko",
    lang: "ar",
    dir: "rtl",
    kind: "koko",
    sampleCounts: { koko: 3 },
  },
  {
    path: "/arabic",
    lang: "en",
    kind: "noor",
    sampleCounts: { noor: 4 },
  },
  {
    path: "/zh/arabic",
    lang: "zh-TW",
    kind: "noor",
    sampleCounts: { noor: 4 },
  },
  {
    path: "/ar/arabic",
    lang: "ar",
    dir: "rtl",
    kind: "noor",
    sampleCounts: { noor: 4 },
  },
];

function parseArgs() {
  const args = process.argv.slice(2);
  const parsed = { outDir: DEFAULT_OUT, baseUrl: "" };
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === "--out-dir") parsed.outDir = args[++i];
    if (args[i] === "--base-url") parsed.baseUrl = args[++i].replace(/\/$/, "");
  }
  return parsed;
}

function contentType(path) {
  const ext = extname(path).toLowerCase();
  if (ext === ".html") return "text/html; charset=utf-8";
  if (ext === ".js") return "text/javascript; charset=utf-8";
  if (ext === ".css") return "text/css; charset=utf-8";
  if (ext === ".json") return "application/json; charset=utf-8";
  if (ext === ".webp") return "image/webp";
  if (ext === ".avif") return "image/avif";
  if (ext === ".png") return "image/png";
  if (ext === ".svg") return "image/svg+xml";
  return "application/octet-stream";
}

function resolveAsset(pathname) {
  const clean = pathname === "/" ? "/index.html" : pathname;
  const candidates = [
    resolve(SITE_DIR, `.${clean}/index.html`),
    resolve(SITE_DIR, `.${clean}.html`),
    resolve(SITE_DIR, `.${clean}`),
  ];
  return candidates.find((candidate) => (
    candidate.startsWith(SITE_DIR)
    && existsSync(candidate)
    && statSync(candidate).isFile()
  ));
}

function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url || "/", "http://127.0.0.1");
      if (url.pathname === "/api/subscribe") {
        res.writeHead(405, { "content-type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ success: false, message: "disabled in contract check" }));
        return;
      }
      const asset = resolveAsset(url.pathname);
      if (!asset) {
        res.writeHead(404, { "content-type": "text/plain; charset=utf-8" });
        res.end("not found");
        return;
      }
      res.writeHead(200, { "content-type": contentType(asset) });
      res.end(await readFile(asset));
    } catch (error) {
      res.writeHead(500, { "content-type": "text/plain; charset=utf-8" });
      res.end(error instanceof Error ? error.message : String(error));
    }
  });
  return new Promise((resolveServer) => {
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      resolveServer({ server, baseUrl: `http://127.0.0.1:${address.port}` });
    });
  });
}

async function checkPage(browser, baseUrl, spec) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
  const apiCalls = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/subscribe") apiCalls.push(request.url());
  });
  await page.goto(`${baseUrl}${spec.path}`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForLoadState("networkidle", { timeout: 8000 }).catch(() => {});

  const data = await page.evaluate((emailUiSelector) => {
    const q = (selector) => [...document.querySelectorAll(selector)];
    const sampleCtas = q('a[href="/sample/koko"], a[href="/sample/noor"]').map((el) => ({
      pack: el.getAttribute("href").endsWith("/noor") ? "noor" : "koko",
      href: el.getAttribute("href") || "",
      text: el.textContent.trim().replace(/\s+/g, " "),
    }));
    const sampleLinks = q(".home-sample-link[data-home-sample-link]").map((el) => ({
      pack: el.getAttribute("data-home-sample-link") || "",
      href: el.getAttribute("href") || "",
    }));
    return {
      lang: document.documentElement.lang || "",
      dir: document.documentElement.dir || "",
      sampleCtas,
      sampleLinks,
      emailUiCount: q(emailUiSelector).length,
      hasContactEmail: document.body.textContent.includes("contact@fursay.com"),
    };
  }, EMAIL_UI_SELECTOR);

  const failures = [];
  if (data.lang !== spec.lang) failures.push(`bad_lang:${data.lang || "none"}`);
  if ((spec.dir || "") !== data.dir) failures.push(`bad_dir:${data.dir || "none"}`);
  if (data.emailUiCount) failures.push(`email_ui_present:${data.emailUiCount}`);
  if (data.hasContactEmail) failures.push("contact_email_present");
  for (const [pack, count] of Object.entries(spec.sampleCounts)) {
    const found = data.sampleCtas.filter((cta) => cta.pack === pack);
    if (found.length < count) failures.push(`missing_sample_cta:${pack}:${found.length}<${count}`);
    for (const cta of found) {
      if (cta.href !== `/sample/${pack}`) failures.push(`bad_sample_cta_href:${pack}:${cta.href || "none"}`);
      if (!cta.text) failures.push(`empty_sample_cta_text:${pack}`);
    }
  }

  if (spec.kind === "home") {
    for (const [pack, expected] of Object.entries(spec.samples || {})) {
      const link = data.sampleLinks.find((item) => item.pack === pack);
      if (!link) {
        failures.push(`missing_home_sample:${pack}`);
        continue;
      }
      const url = new URL(link.href, "https://fursay.com");
      if (typeof expected === "string") {
        if (url.pathname !== expected) failures.push(`bad_home_sample_path:${pack}:${url.pathname}`);
        if (url.searchParams.has("subscribe")) failures.push(`bad_home_sample_subscribe:${pack}`);
        if (url.searchParams.get("utm_source") !== "home") failures.push(`bad_home_sample_source:${pack}:${url.searchParams.get("utm_source") || "none"}`);
      } else {
        if (url.pathname !== expected.path) failures.push(`bad_home_sample_path:${pack}:${url.pathname}`);
        if (url.searchParams.get("source_id") !== expected.sourceId) failures.push(`bad_home_sample_source_id:${pack}:${url.searchParams.get("source_id") || "none"}`);
        if (url.searchParams.get("creator") !== expected.creator) failures.push(`bad_home_sample_creator:${pack}:${url.searchParams.get("creator") || "none"}`);
        if (url.searchParams.get("placement") !== expected.placement) failures.push(`bad_home_sample_placement:${pack}:${url.searchParams.get("placement") || "none"}`);
      }
    }
  }

  // Clicking a free-sample CTA must not open any email UI (navigation is
  // blocked in-page so the check stays on the localized landing page).
  for (const pack of Object.keys(spec.sampleCounts)) {
    const clicked = await page.evaluate((ctaPack) => {
      document.addEventListener("click", (event) => {
        if (event.target.closest?.('a[href^="/sample/"]')) event.preventDefault();
      }, { capture: true, once: true });
      const target = document.querySelector(`a[href="/sample/${ctaPack}"]`);
      if (!target) return false;
      target.click();
      return true;
    }, pack);
    if (!clicked) failures.push(`sample_cta_not_clickable:${pack}`);
    const afterClick = await page.evaluate((emailUiSelector) => ({
      emailUiCount: document.querySelectorAll(emailUiSelector).length,
      bodyLocked: document.body.style.overflow === "hidden",
    }), EMAIL_UI_SELECTOR);
    if (afterClick.emailUiCount) failures.push(`email_ui_after_sample_click:${pack}:${afterClick.emailUiCount}`);
    if (afterClick.bodyLocked) failures.push(`body_locked_after_sample_click:${pack}`);
  }

  // Legacy ?subscribe= deep links must land on the page with no email UI.
  await page.goto(`${baseUrl}${spec.path}?subscribe=${spec.kind === "noor" ? "noor" : "koko"}`, { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(250);
  const deepLink = await page.evaluate((emailUiSelector) => ({
    emailUiCount: document.querySelectorAll(emailUiSelector).length,
    sampleCtaCount: document.querySelectorAll('a[href="/sample/koko"], a[href="/sample/noor"]').length,
    bodyLocked: document.body.style.overflow === "hidden",
  }), EMAIL_UI_SELECTOR);
  if (deepLink.emailUiCount) failures.push(`deeplink_email_ui_present:${deepLink.emailUiCount}`);
  if (!deepLink.sampleCtaCount) failures.push("deeplink_missing_sample_cta");
  if (deepLink.bodyLocked) failures.push("deeplink_body_locked");
  if (apiCalls.length) failures.push("api_called_before_submit");

  await page.close();
  return { path: spec.path, ok: failures.length === 0, failures, data };
}

async function main() {
  const args = parseArgs();
  const local = args.baseUrl ? { server: null, baseUrl: args.baseUrl } : await startServer();
  const browser = await chromium.launch({ headless: true });
  const results = [];
  try {
    for (const spec of PAGES) results.push(await checkPage(browser, local.baseUrl, spec));
  } finally {
    await browser.close();
    if (local.server) local.server.close();
  }

  const failed = results.filter((result) => !result.ok);
  const report = {
    ok: failed.length === 0,
    mode: args.baseUrl ? "live" : "local",
    baseUrl: local.baseUrl,
    failed: failed.map((result) => ({ path: result.path, failures: result.failures })),
    results,
  };
  await mkdir(args.outDir, { recursive: true });
  await writeFile(resolve(args.outDir, "localized-cta-contract.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify({
    ok: report.ok,
    mode: report.mode,
    outDir: args.outDir,
    failed: failed.length,
    pages: results.length,
  }, null, 2));
  if (!report.ok) process.exit(1);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
