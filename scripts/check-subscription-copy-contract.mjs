#!/usr/bin/env node
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';

const siteDirIndex = process.argv.indexOf('--site-dir');
if (siteDirIndex !== -1 && !process.argv[siteDirIndex + 1]) throw new Error('--site-dir requires a path');
const root = siteDirIndex === -1 ? 'fursay-optimized-site' : process.argv[siteDirIndex + 1].replace(/\/$/, '');
const baseUrlIndex = process.argv.indexOf('--base-url');
if (baseUrlIndex !== -1 && !process.argv[baseUrlIndex + 1]) throw new Error('--base-url requires a URL');
const baseUrl = baseUrlIndex === -1 ? '' : process.argv[baseUrlIndex + 1].replace(/\/$/, '');
const failures = [];
async function readResource(file) {
  if (!baseUrl) return readFile(file, 'utf8');
  const path = relative(root, file).split(sep).map(encodeURIComponent).join('/');
  const response = await fetch(`${baseUrl}/${path}`);
  if (!response.ok) throw new Error(`${response.status} ${response.statusText}`);
  return response.text();
}
async function checkedRead(file) {
  try { return await readResource(file); }
  catch (error) { failures.push(`${file}: unable to read: ${error.message}`); return ''; }
}
async function files(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map(e => e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]))).flat();
}
const pages = (await files(root)).filter(p => p.endsWith('.html'));
let forms = 0;
for (const page of pages) {
  const html = await checkedRead(page);
  for (const match of html.matchAll(/<form\b[^>]*(?:subscribeForm|subscribe-form|data-subscribe-placement)[^>]*>[\s\S]*?<\/form>/gi)) {
    forms++;
    const form = match[0], note = form.match(/<p class="subscription-note">[\s\S]*?<\/p>/)?.[0] || '';
    const lang = (html.match(/<html\b[^>]*\blang=["'](zh|ar)/i)?.[1] || 'en').toLowerCase();
    const cadence = { en: /occasional, at most one email a week/i, zh: /不定期，最多每週一封/, ar: /رسائل غير منتظمة، بحد أقصى رسالة واحدة في الأسبوع/ }[lang];
    const privacy = { en: '/privacy', zh: '/zh/privacy', ar: '/ar/privacy' }[lang];
    if (!/18\+/.test(note) || !cadence.test(note) || !note.includes(`href="${privacy}"`) || form.indexOf(note) > form.search(/<button\b[^>]*type="submit"/i)) failures.push(`${page}: missing subscription note before submit`);
    if (lang === 'en' && !/chinese only|no English newsletter/i.test(note)) failures.push(`${page}: missing Chinese-only newsletter disclosure`);
    if (lang === 'zh' && !/電子報郵件僅以中文寄送/.test(note)) failures.push(`${page}: missing Chinese-only newsletter disclosure`);
    if (lang === 'ar' && !/رسائل النشرة البريدية باللغة الصينية فقط/.test(note)) failures.push(`${page}: missing Chinese-only newsletter disclosure`);
    const samplePromise = { en: /first email[^.]*sample[^.]*confirm/i, zh: /確認訂閱後[^。]*第一封[^。]*樣本/, ar: /الرسالة الأولى[^.]*نموذج قصير[^.]*تأكيد الاشتراك/ }[lang];
    if (samplePromise.test(note)) failures.push(`${page}: sample email promise in subscription note`);
  }
  if (/mailto:|type="email"|contact@fursay\.com|data-open-subscribe|inline-subscribe/.test(html)) failures.push(`${page}: email UI must not appear on public pages`);
  if (/"@type"\s*:\s*"SubscribeAction"|\bSubscribeAction\b/.test(html)) failures.push(`${page}: SubscribeAction schema must not appear`);
  // Inspect human-readable text, JSON-LD and descriptive attributes, not tracking IDs, URLs, or YouTube subscribe copy.
  const ldText = [...html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).join('\n');
  const htmlWithoutNonLdScripts = html
    .replace(/<script\b(?![^>]*type=["']application\/ld\+json["'])[^>]*>[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ');
  const copy = (
    [...htmlWithoutNonLdScripts.matchAll(/>([^<>]+)</g)].map(m => m[1]).join('\n')
    + '\n'
    + ldText
    + '\n'
    + [...html.matchAll(/\b(?:content|aria-label|title|alt)="([^"]*)"/g)].map(m => m[1]).join('\n')
  )
    .replace(/https?:\/\/\S+/g, '')
    .replace(/(?:^|[\s"'(\[])\/[a-z0-9._~/?#&=%-]+/gi, ' ')
    .replace(/\b[a-z0-9]+(?:_[a-z0-9]+)+\b/gi, '')
    .replace(/Subscribe on YouTube/gi, '')
    .replace(/Subscribe to [A-Za-z0-9@ _-]+ on YouTube/gi, '')
    .replace(/YouTube\s+subscribe/gi, '')
    .replace(/在\s*YouTube\s*訂閱/g, '')
    .replace(/訂閱\s*YouTube/g, '')
    .replace(/اشتركوا على YouTube/g, '')
    .replace(/اشتركوا في قناة YouTube/g, '')
    .replace(/اشترك على YouTube/g, '')
    .replace(/اشتركوا على يوتيوب/g, '');
  if (/\bweekly\s+(?:email|newsletter|story pack|pack)|\b(?:email|newsletter|story pack|pack)s?\s+(?:every week|weekly)|每週(?:收到|寄|故事|陪讀|雙語|一封)|(?:الحزمة|حزمة القصة|رسالتنا)\s+الأسبوعية|حزم أسبوعية|مواد أسبوعية|مرة أسبوعيًا|بحد أقصى رسالة واحدة في الأسبوع/i.test(copy)) failures.push(`${page}: weekly delivery promise`);
  if (/email|newsletter|unsubscribe|inbox|sign[ -]?up|subscribe|send me|when the next pack is ready|you will receive a short|mailerlite|📬|📧|電子郵件|電子報|信箱|寄給我|寄到|寄至|郵件|退訂|收信|寄信|訂閱|信件|共讀信|共看信|寄出|寄送|نشرة|بريد|أرسلوا لي|اشترك|إلغاء\s*الاشتراك|رسائل\s*حزمة|SubscribeAction/i.test(copy)) failures.push(`${page}: visible email copy must not appear`);
}
for (const file of (await files(join(root, 'js'))).filter(p => p.endsWith('.js'))) {
  const copy = await checkedRead(file);
  if (/weekly story pack|حزمة القصص الأسبوعية|pack (?:has been|was) delivered/i.test(copy)) failures.push(`${file}: invalid subscription copy`);
}
// Arthur 2026-12-23: no email-related parts on public webpages.
if (forms) failures.push(`signup forms must not appear on public pages: ${forms}`);
console.log(JSON.stringify({ ok: !failures.length, mode: baseUrl ? 'live' : 'local', pages: pages.length, forms, failures }, null, 2));
if (failures.length) process.exitCode = 1;
