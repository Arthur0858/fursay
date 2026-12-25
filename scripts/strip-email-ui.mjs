const VOID_ELEMENTS = new Set([
  'area',
  'base',
  'br',
  'col',
  'embed',
  'hr',
  'img',
  'input',
  'link',
  'meta',
  'param',
  'source',
  'track',
  'wbr',
]);

const RAW_TEXT_ELEMENTS = new Set(['script', 'style', 'textarea', 'title']);

const BUTTON_ONLY_ATTRS = new Set([
  'type',
  'disabled',
  'form',
  'formaction',
  'formenctype',
  'formmethod',
  'formnovalidate',
  'formtarget',
  'name',
  'value',
  'popovertarget',
  'popovertargetaction',
  'data-open-subscribe',
  'onclick',
  'href',
]);

const CSS_GROUP_AT_RULES = new Set([
  'media',
  'supports',
  'layer',
  'document',
  'container',
  'scope',
]);

const SUBSCRIBE_ID_RE = /^subscribe(?:modal|form)$/i;
const INLINE_SUBSCRIBE_CLASS_RE = /^inline-subscribe$/i;
const INLINE_SUBSCRIBE_ANY_RE = /inline[-_]?subscribe/i;
const SUBSCRIPTION_NOTE_RE = /^subscription[-_]?note$/i;
const TURNSTILE_SUBSCRIBE_RE = /turnstile[-_]?subscribe/i;
const MAILTO_RE = /^\s*mailto:/i;
const JSON_LD_TYPE_RE = /^\s*application\/ld\+json(?:\s*;.*)?$/i;
const VISIBLE_EMAIL_RE =
  /([ \t]*)(?<![a-zA-Z0-9._%+-])(?:[a-zA-Z0-9._%+-]+(?:@|&#64;|&#x40;)(?:[a-zA-Z0-9-]+\.)+[a-zA-Z]{2,})(?![a-zA-Z0-9._%+-])([ \t]*)/g;

function findTagEnd(html, start) {
  let quote = '';
  for (let i = start + 1; i < html.length; i++) {
    const ch = html[i];
    if (quote) {
      if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '>') {
      return i;
    }
  }
  return -1;
}

function findCommentEnd(html, start) {
  const end = html.indexOf('-->', start + 4);
  return end === -1 ? html.length : end + 3;
}

function findRawTextClose(html, start, tagName) {
  const re = new RegExp(`</${tagName}(?=[\\s/>])`, 'gi');
  re.lastIndex = start;
  const match = re.exec(html);
  if (!match) {
    return { closeStart: html.length, closeEnd: html.length };
  }
  const gt = html.indexOf('>', match.index + match[0].length);
  return {
    closeStart: match.index,
    closeEnd: gt === -1 ? html.length : gt + 1,
  };
}

function parseAttributes(str) {
  const attrs = [];
  let i = 0;
  const len = str.length;

  while (i < len) {
    while (i < len && /[\s/]/.test(str[i])) i++;
    if (i >= len) break;

    const nameStart = i;
    while (i < len && !/[\s=/>]/.test(str[i])) i++;
    const rawName = str.slice(nameStart, i);
    if (!rawName) {
      i++;
      continue;
    }

    const name = rawName.toLowerCase();
    while (i < len && /\s/.test(str[i])) i++;

    let hasValue = false;
    let value = '';
    let quote = '';

    if (i < len && str[i] === '=') {
      hasValue = true;
      i++;
      while (i < len && /\s/.test(str[i])) i++;
      if (i < len && (str[i] === '"' || str[i] === "'")) {
        quote = str[i++];
        const valStart = i;
        while (i < len && str[i] !== quote) i++;
        value = str.slice(valStart, i);
        if (i < len && str[i] === quote) i++;
      } else {
        const valStart = i;
        while (i < len && !/[\s>]/.test(str[i])) i++;
        value = str.slice(valStart, i);
      }
    }

    attrs.push({ name, rawName, hasValue, value, quote });
  }

  return attrs;
}

function parseOpenTag(rawTag) {
  const inner = rawTag.slice(1, -1);
  const nameMatch = /^([a-zA-Z][a-zA-Z0-9:-]*)/.exec(inner);
  if (!nameMatch) return null;

  const tagName = nameMatch[1].toLowerCase();
  let attrsRaw = inner.slice(nameMatch[1].length);
  let selfClosing = VOID_ELEMENTS.has(tagName);

  if (/(?:^|[\s"'])\/\s*$/.test(attrsRaw)) {
    selfClosing = true;
    attrsRaw = attrsRaw.replace(/\/\s*$/, '');
  }

  const attrs = parseAttributes(attrsRaw);
  return { tagName, attrsRaw, attrs, selfClosing };
}

function getAttr(attrs, name) {
  for (let i = 0; i < attrs.length; i++) {
    if (attrs[i].name === name) return attrs[i].value;
  }
  return undefined;
}

function hasAttr(attrs, name) {
  for (let i = 0; i < attrs.length; i++) {
    if (attrs[i].name === name) return true;
  }
  return false;
}

function getClassList(attrs) {
  const cls = getAttr(attrs, 'class');
  if (!cls) return [];
  return cls.trim().split(/\s+/).filter(Boolean);
}

function hasClassMatching(attrs, re) {
  const list = getClassList(attrs);
  for (let i = 0; i < list.length; i++) {
    if (re.test(list[i])) return true;
  }
  return false;
}

function findBalancedElementEnd(html, openEnd, tagName, selfClosing) {
  if (selfClosing || VOID_ELEMENTS.has(tagName)) {
    return { closeStart: openEnd + 1, closeEnd: openEnd + 1 };
  }

  if (RAW_TEXT_ELEMENTS.has(tagName)) {
    return findRawTextClose(html, openEnd + 1, tagName);
  }

  let depth = 1;
  let pos = openEnd + 1;
  const len = html.length;

  while (pos < len) {
    const lt = html.indexOf('<', pos);
    if (lt === -1) {
      return { closeStart: len, closeEnd: len };
    }

    if (html.startsWith('<!--', lt)) {
      pos = findCommentEnd(html, lt);
      continue;
    }

    if (html.startsWith('<![CDATA[', lt)) {
      const cdataEnd = html.indexOf(']]>', lt + 9);
      pos = cdataEnd === -1 ? len : cdataEnd + 3;
      continue;
    }

    if (html.startsWith('<!', lt) || html.startsWith('<?', lt)) {
      const gt = findTagEnd(html, lt);
      pos = gt === -1 ? len : gt + 1;
      continue;
    }

    if (html[lt + 1] === '/') {
      const gt = findTagEnd(html, lt);
      if (gt === -1) return { closeStart: len, closeEnd: len };
      const closeMatch = /^<\/\s*([a-zA-Z][a-zA-Z0-9:-]*)/.exec(
        html.slice(lt, gt + 1)
      );
      if (closeMatch && closeMatch[1].toLowerCase() === tagName) {
        depth--;
        if (depth === 0) {
          return { closeStart: lt, closeEnd: gt + 1 };
        }
      }
      pos = gt + 1;
      continue;
    }

    if (!/^<[a-zA-Z]/.test(html.slice(lt, lt + 2))) {
      pos = lt + 1;
      continue;
    }

    const gt = findTagEnd(html, lt);
    if (gt === -1) return { closeStart: len, closeEnd: len };

    const child = parseOpenTag(html.slice(lt, gt + 1));
    if (!child) {
      pos = gt + 1;
      continue;
    }

    if (RAW_TEXT_ELEMENTS.has(child.tagName) && !child.selfClosing) {
      const rawEnd = findRawTextClose(html, gt + 1, child.tagName);
      pos = rawEnd.closeEnd;
      continue;
    }

    if (
      child.tagName === tagName &&
      !child.selfClosing &&
      !VOID_ELEMENTS.has(child.tagName)
    ) {
      depth++;
    }

    pos = gt + 1;
  }

  return { closeStart: len, closeEnd: len };
}

function formHasEmailInput(innerHtml) {
  let pos = 0;
  const len = innerHtml.length;

  while (pos < len) {
    const lt = innerHtml.indexOf('<', pos);
    if (lt === -1) return false;

    if (innerHtml.startsWith('<!--', lt)) {
      pos = findCommentEnd(innerHtml, lt);
      continue;
    }

    if (innerHtml.startsWith('<![CDATA[', lt)) {
      const end = innerHtml.indexOf(']]>', lt + 9);
      pos = end === -1 ? len : end + 3;
      continue;
    }

    if (
      innerHtml[lt + 1] === '/' ||
      innerHtml[lt + 1] === '!' ||
      innerHtml[lt + 1] === '?'
    ) {
      const gt = findTagEnd(innerHtml, lt);
      pos = gt === -1 ? len : gt + 1;
      continue;
    }

    if (!/^<[a-zA-Z]/.test(innerHtml.slice(lt, lt + 2))) {
      pos = lt + 1;
      continue;
    }

    const gt = findTagEnd(innerHtml, lt);
    if (gt === -1) return false;

    const tag = parseOpenTag(innerHtml.slice(lt, gt + 1));
    if (!tag) {
      pos = gt + 1;
      continue;
    }

    if (RAW_TEXT_ELEMENTS.has(tag.tagName) && !tag.selfClosing) {
      pos = findRawTextClose(innerHtml, gt + 1, tag.tagName).closeEnd;
      continue;
    }

    if (tag.tagName === 'input') {
      const typeVal = getAttr(tag.attrs, 'type');
      if (typeVal && typeVal.trim().toLowerCase() === 'email') {
        return true;
      }
    }

    pos = gt + 1;
  }

  return false;
}

function stripTagsToText(html) {
  let out = '';
  let pos = 0;
  while (pos < html.length) {
    const lt = html.indexOf('<', pos);
    if (lt === -1) {
      out += html.slice(pos);
      break;
    }
    out += html.slice(pos, lt);
    if (html.startsWith('<!--', lt)) {
      pos = findCommentEnd(html, lt);
    } else {
      const gt = findTagEnd(html, lt);
      pos = gt === -1 ? html.length : gt + 1;
    }
  }
  return out;
}

function pickKokoOrNoor(text) {
  const kokoMatch = /\bkoko\b/i.exec(text);
  const noorMatch = /\bnoor\b/i.exec(text);
  if (noorMatch && !kokoMatch) return '/sample/noor';
  if (kokoMatch && !noorMatch) return '/sample/koko';
  if (noorMatch && kokoMatch) {
    return noorMatch.index < kokoMatch.index ? '/sample/noor' : '/sample/koko';
  }
  return null;
}

function resolvePageDefaultSampleHref(html) {
  const priorityChunks = [];
  let pos = 0;
  const len = html.length;

  while (pos < len) {
    const lt = html.indexOf('<', pos);
    if (lt === -1) break;
    if (html.startsWith('<!--', lt)) {
      pos = findCommentEnd(html, lt);
      continue;
    }
    if (!/^<[a-zA-Z]/.test(html.slice(lt, lt + 2))) {
      pos = lt + 1;
      continue;
    }
    const gt = findTagEnd(html, lt);
    if (gt === -1) break;
    const tag = parseOpenTag(html.slice(lt, gt + 1));
    if (!tag) {
      pos = gt + 1;
      continue;
    }

    if (tag.tagName === 'link') {
      const rel = (getAttr(tag.attrs, 'rel') || '').toLowerCase();
      if (rel.split(/\s+/).includes('canonical')) {
        priorityChunks.push(getAttr(tag.attrs, 'href') || '');
      }
      pos = gt + 1;
      continue;
    }

    if (tag.tagName === 'meta') {
      const prop = (
        getAttr(tag.attrs, 'property') ||
        getAttr(tag.attrs, 'name') ||
        ''
      ).toLowerCase();
      if (prop === 'og:url' || prop === 'og:title') {
        priorityChunks.push(getAttr(tag.attrs, 'content') || '');
      }
      pos = gt + 1;
      continue;
    }

    if (tag.tagName === 'title' || tag.tagName === 'h1') {
      const end = findBalancedElementEnd(html, gt, tag.tagName, tag.selfClosing);
      priorityChunks.push(stripTagsToText(html.slice(gt + 1, end.closeStart)));
      pos = end.closeEnd;
      continue;
    }

    if (RAW_TEXT_ELEMENTS.has(tag.tagName) && !tag.selfClosing) {
      pos = findRawTextClose(html, gt + 1, tag.tagName).closeEnd;
      continue;
    }

    pos = gt + 1;
  }

  for (let i = 0; i < priorityChunks.length; i++) {
    const picked = pickKokoOrNoor(priorityChunks[i]);
    if (picked) return picked;
  }

  const noorMatches = html.match(/\bnoor\b/gi);
  const kokoMatches = html.match(/\bkoko\b/gi);
  const noorCount = noorMatches ? noorMatches.length : 0;
  const kokoCount = kokoMatches ? kokoMatches.length : 0;
  return noorCount > kokoCount ? '/sample/noor' : '/sample/koko';
}

function resolveSampleHref(attrs, innerHtml, pageDefault) {
  const direct = getAttr(attrs, 'data-open-subscribe') || '';
  if (direct) {
    const directPick = pickKokoOrNoor(direct);
    if (directPick) return directPick;
    if (/noor/i.test(direct) && !/koko/i.test(direct)) return '/sample/noor';
    if (/koko/i.test(direct) && !/noor/i.test(direct)) return '/sample/koko';
  }

  const hintParts = [stripTagsToText(innerHtml)];
  for (let i = 0; i < attrs.length; i++) {
    const { name, value } = attrs[i];
    if (
      name.startsWith('data-') ||
      name === 'id' ||
      name === 'class' ||
      name === 'aria-label' ||
      name === 'title'
    ) {
      hintParts.push(value);
    }
  }

  const hintPick = pickKokoOrNoor(hintParts.join(' '));
  return hintPick || pageDefault;
}

function escapeAttrValue(value) {
  return value.replace(/"/g, '&quot;');
}

function buildAnchorFromButton(attrs, innerHtml, href) {
  let attrStr = ` href="${href}"`;
  for (let i = 0; i < attrs.length; i++) {
    const attr = attrs[i];
    if (BUTTON_ONLY_ATTRS.has(attr.name)) continue;
    if (attr.name === 'role' && attr.value.trim().toLowerCase() === 'button') {
      continue;
    }
    if (!attr.hasValue) {
      attrStr += ` ${attr.rawName}`;
    } else if (attr.quote) {
      attrStr += ` ${attr.rawName}=${attr.quote}${attr.value}${attr.quote}`;
    } else {
      attrStr += ` ${attr.rawName}="${escapeAttrValue(attr.value)}"`;
    }
  }
  return `<a${attrStr}>${innerHtml}</a>`;
}

function stripVisibleEmails(text) {
  return text.replace(VISIBLE_EMAIL_RE, (full, lead, trail, offset, str) => {
    const before = offset > 0 ? str[offset - 1] : '';
    const after = str[offset + full.length] ?? '';
    if (
      lead &&
      trail &&
      before &&
      !/[\r\n]/.test(before) &&
      after &&
      !/[\r\n.,;:!?)\]]/.test(after)
    ) {
      return ' ';
    }
    return '';
  });
}

function isContactPointNode(node) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return false;
  const typeVal = node['@type'];
  if (typeof typeVal === 'string') {
    return typeVal.toLowerCase() === 'contactpoint';
  }
  if (Array.isArray(typeVal)) {
    return typeVal.some(
      (t) => typeof t === 'string' && t.toLowerCase() === 'contactpoint'
    );
  }
  return false;
}

function isSubscribeActionNode(node) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return false;
  const typeVal = node['@type'];
  if (typeof typeVal === 'string') {
    return typeVal.toLowerCase() === 'subscribeaction';
  }
  if (Array.isArray(typeVal)) {
    return typeVal.some(
      (t) => typeof t === 'string' && t.toLowerCase() === 'subscribeaction'
    );
  }
  return false;
}

function stripJsonLdNode(node, state) {
  if (Array.isArray(node)) {
    const out = [];
    for (let i = 0; i < node.length; i++) {
      const item = node[i];
      if (isContactPointNode(item) || isSubscribeActionNode(item)) {
        state.changed = true;
        continue;
      }
      out.push(stripJsonLdNode(item, state));
    }
    return out;
  }

  if (node && typeof node === 'object') {
    const out = {};
    for (const key of Object.keys(node)) {
      const lower = key.toLowerCase();
      if (lower === 'email' || lower === 'contactpoint') {
        state.changed = true;
        continue;
      }
      if (lower === 'potentialaction') {
        const val = node[key];
        if (isSubscribeActionNode(val)) {
          state.changed = true;
          continue;
        }
        if (Array.isArray(val)) {
          const filtered = val
            .filter((item) => !isSubscribeActionNode(item))
            .map((item) => stripJsonLdNode(item, state));
          if (filtered.length !== val.length) {
            state.changed = true;
          }
          if (filtered.length === 0) {
            continue;
          }
          out[key] = filtered;
          continue;
        }
      }
      out[key] = stripJsonLdNode(node[key], state);
    }
    return out;
  }

  return node;
}

function detectJsonIndent(raw) {
  const match = /\n([ \t]+)"/.exec(raw);
  if (!match) return 0;
  return match[1].startsWith('\t') ? '\t' : match[1].length;
}

function stripJsonLdScript(innerHtml) {
  const leadMatch = /^(\s*)/.exec(innerHtml);
  const trailMatch = /(\s*)$/.exec(innerHtml);
  const lead = leadMatch ? leadMatch[1] : '';
  const trail = trailMatch ? trailMatch[1] : '';
  const body = innerHtml.slice(lead.length, innerHtml.length - trail.length);
  if (!body) return { changed: false, removeElement: false, content: innerHtml };

  let parsed;
  try {
    parsed = JSON.parse(body);
  } catch {
    return { changed: false, removeElement: false, content: innerHtml };
  }

  if (isContactPointNode(parsed) || isSubscribeActionNode(parsed)) {
    return { changed: true, removeElement: true, content: '' };
  }

  const state = { changed: false };
  const cleaned = stripJsonLdNode(parsed, state);
  if (!state.changed) {
    return { changed: false, removeElement: false, content: innerHtml };
  }

  const indent = detectJsonIndent(body);
  const serialized = JSON.stringify(cleaned, null, indent || undefined).replace(
    /<\/script/gi,
    '<\\/script'
  );
  return {
    changed: true,
    removeElement: false,
    content: `${lead}${serialized}${trail}`,
  };
}

function findCssBlockEnd(css, openBrace) {
  let depth = 1;
  let i = openBrace + 1;
  const len = css.length;

  while (i < len && depth > 0) {
    const ch = css[i];
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      i = end === -1 ? len : end + 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const q = ch;
      i++;
      while (i < len) {
        if (css[i] === '\\') {
          i += 2;
          continue;
        }
        if (css[i] === q) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (ch === '{') depth++;
    else if (ch === '}') depth--;
    i++;
  }

  return i;
}

function splitCssSelectors(selectorText) {
  const parts = [];
  let start = 0;
  let parenDepth = 0;
  let bracketDepth = 0;
  let i = 0;
  const len = selectorText.length;

  while (i < len) {
    const ch = selectorText[i];
    if (ch === '/' && selectorText[i + 1] === '*') {
      const end = selectorText.indexOf('*/', i + 2);
      i = end === -1 ? len : end + 2;
      continue;
    }
    if (ch === '"' || ch === "'") {
      const q = ch;
      i++;
      while (i < len) {
        if (selectorText[i] === '\\') {
          i += 2;
          continue;
        }
        if (selectorText[i] === q) {
          i++;
          break;
        }
        i++;
      }
      continue;
    }
    if (ch === '(') parenDepth++;
    else if (ch === ')' && parenDepth > 0) parenDepth--;
    else if (ch === '[') bracketDepth++;
    else if (ch === ']' && bracketDepth > 0) bracketDepth--;
    else if (ch === ',' && parenDepth === 0 && bracketDepth === 0) {
      parts.push(selectorText.slice(start, i));
      start = i + 1;
    }
    i++;
  }

  parts.push(selectorText.slice(start));
  return parts;
}

function hasCssContent(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, '').trim().length > 0;
}

function stripInlineSubscribeCss(css) {
  let out = '';
  let changed = false;
  let i = 0;
  const len = css.length;

  while (i < len) {
    if (/\s/.test(css[i])) {
      const wsStart = i;
      while (i < len && /\s/.test(css[i])) i++;
      out += css.slice(wsStart, i);
      continue;
    }

    if (css[i] === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      const commentEnd = end === -1 ? len : end + 2;
      const comment = css.slice(i, commentEnd);
      if (INLINE_SUBSCRIBE_ANY_RE.test(comment)) {
        changed = true;
      } else {
        out += comment;
      }
      i = commentEnd;
      continue;
    }

    const preludeStart = i;
    let terminator = '';
    while (i < len) {
      const ch = css[i];
      if (ch === '/' && css[i + 1] === '*') {
        const end = css.indexOf('*/', i + 2);
        i = end === -1 ? len : end + 2;
        continue;
      }
      if (ch === '"' || ch === "'") {
        const q = ch;
        i++;
        while (i < len) {
          if (css[i] === '\\') {
            i += 2;
            continue;
          }
          if (css[i] === q) {
            i++;
            break;
          }
          i++;
        }
        continue;
      }
      if (ch === '{' || ch === ';') {
        terminator = ch;
        break;
      }
      i++;
    }

    if (!terminator) {
      out += css.slice(preludeStart);
      break;
    }

    if (terminator === ';') {
      const stmt = css.slice(preludeStart, i + 1);
      if (INLINE_SUBSCRIBE_ANY_RE.test(stmt)) {
        changed = true;
      } else {
        out += stmt;
      }
      i++;
      continue;
    }

    const prelude = css.slice(preludeStart, i);
    const blockEnd = findCssBlockEnd(css, i);
    const blockInner = css.slice(i + 1, blockEnd - 1);
    const fullRule = css.slice(preludeStart, blockEnd);
    const trimmedPrelude = prelude.trim();

    if (trimmedPrelude.startsWith('@')) {
      const atMatch = /^@([a-zA-Z-]+)/.exec(trimmedPrelude);
      const atName = atMatch ? atMatch[1].toLowerCase() : '';

      if (INLINE_SUBSCRIBE_ANY_RE.test(prelude)) {
        changed = true;
      } else if (CSS_GROUP_AT_RULES.has(atName)) {
        const innerRes = stripInlineSubscribeCss(blockInner);
        if (innerRes.changed) {
          changed = true;
          if (hasCssContent(innerRes.css)) {
            out += `${prelude}{${innerRes.css}}`;
          }
        } else {
          out += fullRule;
        }
      } else {
        out += fullRule;
      }
    } else if (INLINE_SUBSCRIBE_ANY_RE.test(prelude)) {
      const selectors = splitCssSelectors(prelude);
      const kept = selectors.filter((sel) => !INLINE_SUBSCRIBE_ANY_RE.test(sel));
      if (kept.length !== selectors.length) {
        changed = true;
        if (kept.length > 0) {
          const leadWs = /^(\s*)/.exec(prelude)?.[1] ?? '';
          const trailWs = /(\s*)$/.exec(prelude)?.[1] ?? '';
          const joined = kept.map((s) => s.trim()).filter(Boolean).join(', ');
          if (joined) {
            out += `${leadWs}${joined}${trailWs}{${blockInner}}`;
          }
        }
      } else {
        out += fullRule;
      }
    } else {
      out += fullRule;
    }

    i = blockEnd;
  }

  if (!changed) {
    return { changed: false, css };
  }

  return { changed: true, css: out };
}

function isTurnstileSubscribeScript(attrs, attrsRaw, innerHtml) {
  const src = getAttr(attrs, 'src') || '';
  const id = getAttr(attrs, 'id') || '';
  if (TURNSTILE_SUBSCRIBE_RE.test(src) || TURNSTILE_SUBSCRIBE_RE.test(id)) {
    return true;
  }
  if (TURNSTILE_SUBSCRIBE_RE.test(attrsRaw)) {
    return true;
  }
  const type = getAttr(attrs, 'type') || '';
  if (!JSON_LD_TYPE_RE.test(type) && TURNSTILE_SUBSCRIBE_RE.test(innerHtml)) {
    return true;
  }
  return false;
}

function transformHtml(html, pageDefault) {
  let out = '';
  let pos = 0;
  const len = html.length;

  while (pos < len) {
    const lt = html.indexOf('<', pos);
    if (lt === -1) {
      out += stripVisibleEmails(html.slice(pos));
      break;
    }

    if (lt > pos) {
      out += stripVisibleEmails(html.slice(pos, lt));
    }

    if (html.startsWith('<!--', lt)) {
      const end = findCommentEnd(html, lt);
      out += html.slice(lt, end);
      pos = end;
      continue;
    }

    if (html.startsWith('<![CDATA[', lt)) {
      const cdataEnd = html.indexOf(']]>', lt + 9);
      const end = cdataEnd === -1 ? len : cdataEnd + 3;
      out += html.slice(lt, end);
      pos = end;
      continue;
    }

    if (html.startsWith('<!', lt) || html.startsWith('<?', lt)) {
      const gt = findTagEnd(html, lt);
      const end = gt === -1 ? len : gt + 1;
      out += html.slice(lt, end);
      pos = end;
      continue;
    }

    if (html[lt + 1] === '/') {
      const gt = findTagEnd(html, lt);
      const end = gt === -1 ? len : gt + 1;
      out += html.slice(lt, end);
      pos = end;
      continue;
    }

    if (!/^<[a-zA-Z]/.test(html.slice(lt, lt + 2))) {
      out += '<';
      pos = lt + 1;
      continue;
    }

    const gt = findTagEnd(html, lt);
    if (gt === -1) {
      out += stripVisibleEmails(html.slice(lt));
      break;
    }

    const openTagRaw = html.slice(lt, gt + 1);
    const parsed = parseOpenTag(openTagRaw);
    if (!parsed) {
      out += openTagRaw;
      pos = gt + 1;
      continue;
    }

    const { tagName, attrs, attrsRaw, selfClosing } = parsed;
    const id = (getAttr(attrs, 'id') || '').trim();

    if (
      SUBSCRIBE_ID_RE.test(id) ||
      hasClassMatching(attrs, INLINE_SUBSCRIBE_CLASS_RE) ||
      /^inline[-_]?subscribe$/i.test(id) ||
      hasClassMatching(attrs, SUBSCRIPTION_NOTE_RE) ||
      (tagName === 'p' && SUBSCRIPTION_NOTE_RE.test(id))
    ) {
      const end = findBalancedElementEnd(html, gt, tagName, selfClosing);
      pos = end.closeEnd;
      continue;
    }

    if (tagName === 'form') {
      const end = findBalancedElementEnd(html, gt, tagName, selfClosing);
      const innerHtml = selfClosing ? '' : html.slice(gt + 1, end.closeStart);
      if (formHasEmailInput(innerHtml)) {
        pos = end.closeEnd;
        continue;
      }
      out += openTagRaw;
      pos = gt + 1;
      continue;
    }

    if (tagName === 'a') {
      const href = getAttr(attrs, 'href') || '';
      if (MAILTO_RE.test(href)) {
        const end = findBalancedElementEnd(html, gt, tagName, selfClosing);
        pos = end.closeEnd;
        continue;
      }
      if (hasAttr(attrs, 'data-open-subscribe')) {
        const end = findBalancedElementEnd(html, gt, tagName, selfClosing);
        const innerHtml = selfClosing ? '' : html.slice(gt + 1, end.closeStart);
        const targetHref = resolveSampleHref(attrs, innerHtml, pageDefault);
        const cleanedInner = transformHtml(innerHtml, pageDefault);
        out += buildAnchorFromButton(attrs, cleanedInner, targetHref);
        pos = end.closeEnd;
        continue;
      }
    }

    if (tagName === 'button' && hasAttr(attrs, 'data-open-subscribe')) {
      const end = findBalancedElementEnd(html, gt, tagName, selfClosing);
      const innerHtml = selfClosing ? '' : html.slice(gt + 1, end.closeStart);
      const targetHref = resolveSampleHref(attrs, innerHtml, pageDefault);
      const cleanedInner = transformHtml(innerHtml, pageDefault);
      out += buildAnchorFromButton(attrs, cleanedInner, targetHref);
      pos = end.closeEnd;
      continue;
    }

    if (tagName === 'link') {
      const href = getAttr(attrs, 'href') || '';
      if (
        INLINE_SUBSCRIBE_ANY_RE.test(href) ||
        INLINE_SUBSCRIBE_ANY_RE.test(id)
      ) {
        pos = gt + 1;
        continue;
      }
      out += openTagRaw;
      pos = gt + 1;
      continue;
    }

    if (tagName === 'script') {
      const end = findBalancedElementEnd(html, gt, tagName, selfClosing);
      const innerHtml = selfClosing ? '' : html.slice(gt + 1, end.closeStart);

      if (isTurnstileSubscribeScript(attrs, attrsRaw, innerHtml)) {
        pos = end.closeEnd;
        continue;
      }

      const type = getAttr(attrs, 'type') || '';
      if (!selfClosing && JSON_LD_TYPE_RE.test(type)) {
        const res = stripJsonLdScript(innerHtml);
        if (res.removeElement) {
          pos = end.closeEnd;
          continue;
        }
        if (res.changed) {
          out +=
            openTagRaw +
            res.content +
            html.slice(end.closeStart, end.closeEnd);
          pos = end.closeEnd;
          continue;
        }
      }

      out += html.slice(lt, end.closeEnd);
      pos = end.closeEnd;
      continue;
    }

    if (tagName === 'style') {
      const end = findBalancedElementEnd(html, gt, tagName, selfClosing);
      if (INLINE_SUBSCRIBE_ANY_RE.test(attrsRaw)) {
        pos = end.closeEnd;
        continue;
      }
      const innerHtml = selfClosing ? '' : html.slice(gt + 1, end.closeStart);
      const res = stripInlineSubscribeCss(innerHtml);
      if (res.changed) {
        if (hasCssContent(res.css)) {
          out +=
            openTagRaw + res.css + html.slice(end.closeStart, end.closeEnd);
        }
      } else {
        out += html.slice(lt, end.closeEnd);
      }
      pos = end.closeEnd;
      continue;
    }

    if (tagName === 'textarea' || tagName === 'title') {
      const end = findBalancedElementEnd(html, gt, tagName, selfClosing);
      const innerHtml = selfClosing ? '' : html.slice(gt + 1, end.closeStart);
      out +=
        openTagRaw +
        stripVisibleEmails(innerHtml) +
        html.slice(end.closeStart, end.closeEnd);
      pos = end.closeEnd;
      continue;
    }

    out += openTagRaw;
    pos = gt + 1;
  }

  return out;
}

export function stripEmailUi(html) {
  if (typeof html !== 'string' || html.length === 0) {
    return typeof html === 'string' ? html : '';
  }
  const pageDefault = resolvePageDefaultSampleHref(html);
  return transformHtml(html, pageDefault);
}

export default stripEmailUi;
