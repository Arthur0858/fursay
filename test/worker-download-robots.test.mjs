import test from "node:test";
import assert from "node:assert/strict";
import worker from "../src/worker.js";

const origin = "http://localhost";
const env = {
  ASSETS: { fetch: async request => new Response(new URL(request.url).pathname, { headers: { "Content-Type": "application/pdf" } }) },
};

test("sample downloads retain their clean redirects and noindex header", async () => {
  for (const [slug, pdf] of [["koko-printable-sample", "koko-printable-sample.pdf"], ["noor-worksheet-sample", "noor-worksheet-sample.pdf"]]) {
    for (const query of ["", "?source_id=example&utm_source=campaign"]) {
      for (const method of ["GET", "HEAD"]) {
        const response = await worker.fetch(new Request(`${origin}/download/${slug}${query}`, { method }), env);
        assert.equal(response.status, 302);
        assert.equal(response.headers.get("location"), `${origin}/downloads/${pdf}`);
        assert.equal(response.headers.get("x-robots-tag"), "noindex, follow");
        const asset = await worker.fetch(new Request(response.headers.get("location")), env);
        assert.equal(asset.status, 200);
        assert.equal(await asset.text(), `/downloads/${pdf}`);
        assert.equal(asset.headers.get("x-robots-tag"), null);
      }
    }
  }
});

test("other download responses are covered without changing unrelated paths", async () => {
  const download = await worker.fetch(new Request(`${origin}/download/other?source_id=x`), env);
  assert.equal(download.status, 200);
  assert.equal(await download.text(), "/download/other");
  assert.equal(download.headers.get("x-robots-tag"), "noindex, follow");
  const other = await worker.fetch(new Request(`${origin}/downloaded/file`), env);
  assert.equal(other.headers.get("x-robots-tag"), null);
  const links = await worker.fetch(new Request(`${origin}/links`), env);
  assert.equal(links.headers.get("x-robots-tag"), "noindex, follow");
});
