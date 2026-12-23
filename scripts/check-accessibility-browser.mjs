import assert from "node:assert/strict";
import { createServer } from "node:http";
import { mkdir, readFile, stat, writeFile } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { chromium } from "playwright";

const SITE = resolve(import.meta.dirname, "../fursay-optimized-site");
const PAGES = [
  ...["", "zh/", "ar/"].flatMap((prefix) => ["", "koko", "arabic"].map((slug) => ({
    path: `/${prefix}${slug}`, dialog: true,
    lang: prefix === "zh/" ? "zh-TW" : prefix === "ar/" ? "ar" : "en",
  }))),
  ...["", "zh/", "ar/"].map((prefix) => ({
    path: `/${prefix}privacy`, dialog: false,
    lang: prefix === "zh/" ? "zh-TW" : prefix === "ar/" ? "ar" : "en",
  })),
];
const TYPES = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp", ".json": "application/json" };

// Deliberately local-only: no remote base URL, Worker, credentials, or API forwarding.
async function startServer() {
  const server = createServer(async (req, res) => {
    try {
      const path = decodeURIComponent(new URL(req.url, "http://127.0.0.1").pathname);
      if (req.method !== "GET" || path.startsWith("/api/")) {
        res.writeHead(405).end();
        return;
      }
      const base = resolve(SITE, `.${path}`);
      if (base !== SITE && !base.startsWith(`${SITE}${sep}`)) {
        res.writeHead(403).end();
        return;
      }
      for (const candidate of [base, `${base}.html`, resolve(base, "index.html")]) {
        if (await stat(candidate).then((entry) => entry.isFile(), () => false)) {
          res.writeHead(200, { "content-type": TYPES[extname(candidate)] || "application/octet-stream" });
          res.end(await readFile(candidate));
          return;
        }
      }
      res.writeHead(404).end();
    } catch {
      res.writeHead(500).end();
    }
  });
  await new Promise((done, reject) => {
    server.once("error", reject);
    server.listen(0, "127.0.0.1", done);
  });
  return { server, origin: `http://127.0.0.1:${server.address().port}` };
}

async function focused(locator) {
  await locator.page().waitForFunction((element) => document.activeElement === element, await locator.elementHandle());
}

async function frames(page) {
  await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));
}

export async function checkPage(browser, origin, spec) {
  const context = await browser.newContext({ viewport: { width: spec.width || 1280, height: 900 }, serviceWorkers: "block" });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  const result = { ...spec, checks: [], failures: [], blockedExternal: 0, mockedEvents: 0, subscriptionRequests: 0 };
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  // Routing disables the HTTP cache. Every context starts with fresh cookies/storage.
  await context.route("**/*", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === "/api/subscribe") {
      result.subscriptionRequests += 1;
      await route.abort();
    } else if (url.origin !== origin) {
      result.blockedExternal += 1;
      await route.abort();
    } else if (url.pathname === "/api/event") {
      result.mockedEvents += 1;
      await route.fulfill({ status: 200, contentType: "application/json", body: '{"ok":true}' });
    } else if (request.method() !== "GET" || url.pathname.startsWith("/api/")) {
      errors.push(`Unexpected local request: ${request.method()} ${url.pathname}`);
      await route.abort();
    } else {
      await route.continue();
    }
  });
  await context.routeWebSocket("**/*", (socket) => socket.close());
  async function check(name, action) {
    try {
      await action();
      result.checks.push(name);
    } catch (error) {
      result.failures.push(`${name}: ${error.message}`);
      console.error(`  ${name}: ${error.message}`);
    }
  }
  try {
    assert.equal((await page.goto(`${origin}${spec.path}`, { waitUntil: "load" })).status(), 200);
    await check("locale and direction", async () => {
      assert.equal(await page.locator("html").getAttribute("lang"), spec.lang);
      assert.equal(await page.locator("html").evaluate((el) => getComputedStyle(el).direction), spec.lang === "ar" ? "rtl" : "ltr");
    });
    await check("skip-link keyboard focus and next Tab", async () => {
      await page.keyboard.press("Tab");
      const skip = page.locator("a.skip-link");
      await focused(skip);
      await page.waitForFunction((el) => {
        const box = el.getBoundingClientRect();
        return box.top >= 0 && box.left >= 0 && box.bottom <= innerHeight;
      }, await skip.elementHandle());
      const main = page.locator(await skip.getAttribute("href"));
      await page.keyboard.press("Enter");
      await focused(main);
      await page.keyboard.press("Tab");
      assert.ok(await main.evaluate((el) => {
        const first = [...document.querySelectorAll('a[href], button, input, select, textarea, [tabindex]')]
          .find((target) => (el.compareDocumentPosition(target) & Node.DOCUMENT_POSITION_FOLLOWING)
            && target.tabIndex >= 0 && !target.disabled && !target.closest("[inert]")
            && target.getClientRects().length && getComputedStyle(target).visibility !== "hidden");
        return Boolean(first) && document.activeElement === first;
      }), "Tab after skip must continue from main, including text-only main landmarks");
    });
    if (spec.dialog) {
      // Arthur 2026-12-23: no email UI on public pages; assert absence and
      // that the no-email free sample CTA is keyboard reachable instead.
      await check("no email dialog, sample CTA keyboard reachable", async () => {
        assert.equal(await page.locator("#subscribeModal, #subscribeForm, [data-open-subscribe], [data-signup-source], input[type=\"email\"], a[href^=\"mailto:\"]").count(), 0);
        assert.equal(await page.getByRole("dialog").count(), 0);
        const cta = page.locator('a[href="/sample/koko"], a[href="/sample/noor"]').first();
        assert.ok(await cta.count() >= 1, "free sample CTA present");
        await cta.focus();
        await focused(cta);
        assert.equal(await page.locator("body").evaluate((el) => el.style.overflow), "");
      });
    }
    await frames(page);
    await check("no subscription or runtime errors", async () => {
      assert.equal(result.subscriptionRequests, 0, "must never submit a subscription");
      assert.deepEqual(errors, []);
    });
  } catch (error) {
    result.failures.push(`page setup: ${error.message}`);
  } finally {
    await context.close();
  }
  return result;
}

async function main() {
  const args = process.argv.slice(2);
  assert.ok(args.length === 0 || (args.length === 2 && args[0] === "--out-dir" && args[1]), "Usage: node scripts/check-accessibility-browser.mjs [--out-dir PATH] (local only)");
  const outDir = resolve(args[1] || "/tmp/fursay-accessibility-browser");
  await mkdir(outDir, { recursive: true });
  const report = { ok: false, mode: "local", browser: "", pages: [], failures: [] };
  let server;
  let browser;
  try {
    const local = await startServer();
    server = local.server;
    browser = await chromium.launch({ headless: true });
    report.browser = browser.version();
    for (const spec of PAGES) {
      const result = await checkPage(browser, local.origin, spec);
      report.pages.push(result);
      report.failures.push(...result.failures.map((failure) => `${spec.path}: ${failure}`));
      console.log(`${result.failures.length ? "FAIL" : "PASS"} ${spec.path}: ${result.checks.length} checks`);
    }
    report.ok = report.failures.length === 0;
  } catch (error) {
    report.failures.push(error.message);
  } finally {
    if (browser) await browser.close();
    if (server) await new Promise((done) => server.close(done));
    await writeFile(resolve(outDir, "accessibility-browser.json"), `${JSON.stringify(report, null, 2)}\n`);
  }
  console.log(JSON.stringify({ ok: report.ok, pages: report.pages.length, failed: report.failures.length, outDir }));
  if (!report.ok) process.exitCode = 1;
}

if (resolve(process.argv[1] || "") === import.meta.filename) await main();
