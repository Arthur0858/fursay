import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GUIDES, GUIDE_SLUGS } from '../scripts/fursay-editorial-content.mjs';
import { HANDWRITTEN_GUIDE_SLUGS, SITEMAP_PENDING_GUIDE_SLUGS, editorialSitemapEntries } from '../scripts/fursay-editorial-pages.mjs';

test('tone marks guide answers the question and is registered in each locale', () => {
  const slug = 'do-you-write-tone-marks';
  assert.ok(GUIDES.some(g => g.slug === slug));
  assert.ok(GUIDE_SLUGS.includes(slug) && HANDWRITTEN_GUIDE_SLUGS.has(slug));
  const entries = editorialSitemapEntries((url) => url);
  assert.equal(SITEMAP_PENDING_GUIDE_SLUGS.has(slug), false);
  const answers = [/Yes: when an adult writes Pinyin as a pronunciation note/, /要：若成人把拼音寫成發音備忘/, /نعم: عندما يكتب البالغ البينيين كملاحظة للنطق/];
  for (const [i, prefix] of ['', 'zh/', 'ar/'].entries()) {
    const path = `${prefix}guides/${slug}`;
    const html = readFileSync(`fursay-optimized-site/${path}.html`, 'utf8');
    assert.match(html, answers[i]);
    assert.equal(entries.includes(`https://fursay.com/${path}`), true);
    for (const related of ['pinyin-and-tones-for-parents', 'three-chinese-words-a-day', 'three-minute-chinese-routine']) assert.ok(html.includes(`/${prefix}guides/${related}`));
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1]);
    assert.equal(schema['@graph'][0].mainEntityOfPage['@id'], `https://fursay.com/${path}`);
    assert.ok(html.includes(`data-guide-slug="${slug}"`));
  }
});
