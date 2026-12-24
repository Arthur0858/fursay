import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const SITE = "fursay-optimized-site";
const HELPER = "/js/turnstile-subscribe-20261110-v1.js";
const TAG = `<script src="${HELPER}" defer></script>`;

function htmlFiles(dir, prefix = "") {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.isDirectory()) return htmlFiles(join(dir, entry.name), rel);
    return entry.name.endsWith(".html") ? [rel] : [];
  });
}

test("no public page contains subscribe UI, loads the Turnstile helper, or hardcodes Turnstile", () => {
  const pages = htmlFiles(SITE);
  assert.ok(pages.length >= 60, `expected at least 60 HTML pages, got ${pages.length}`);
  for (const rel of pages) {
    const html = readFileSync(join(SITE, rel), "utf8");
    assert.equal(html.includes('id="subscribeModal"'), false, `${rel} must not contain id="subscribeModal"`);
    assert.equal(html.includes("data-subscribe-placement="), false, `${rel} must not contain data-subscribe-placement=`);
    assert.equal(html.includes(TAG), false, `${rel} must not load the Turnstile helper script tag`);
    assert.equal(html.includes(HELPER), false, `${rel} must not reference the Turnstile helper`);
    assert.equal(html.includes("challenges.cloudflare.com"), false, `${rel} must not hardcode the Turnstile api.js`);
  }
});

test("the helper uses the Fursay newsletter sitekey, explicit render, and the subscribe action", () => {
  const js = readFileSync(join(SITE, HELPER), "utf8");
  assert.match(js, /var SITEKEY = '0x4[A-Za-z0-9_-]{10,}';/);
  assert.match(js, /if \(!SITEKEY \|\| !window\.fetch/);
  assert.match(js, /turnstile\/v0\/api\.js\?render=explicit&onload=onFursayTurnstileLoad/);
  assert.match(js, /var ACTION = 'subscribe';/);
  assert.match(js, /'cf-turnstile-response'/);
  assert.match(js, /\.reset\(id\)/);
  assert.equal(/secret/i.test(js.replace(/TURNSTILE_SECRET_KEY/g, "")), false);
  assert.ok(Buffer.byteLength(js) < 6000);
});
