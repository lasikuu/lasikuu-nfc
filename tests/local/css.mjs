function splitTopLevel(text, separator) {
  const parts = [];
  let depth = 0;
  let quote = null;
  let start = 0;
  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '(' || ch === '[') {
      depth += 1;
    } else if (ch === ')' || ch === ']') {
      depth -= 1;
    } else if (ch === separator && depth === 0) {
      parts.push(text.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(text.slice(start));
  return parts;
}

export function parseDeclarations(body) {
  const declarations = [];
  for (const chunk of splitTopLevel(body, ';')) {
    const trimmed = chunk.trim();
    if (trimmed === '') continue;
    if (trimmed.includes('{')) throw new Error(`Test CSS parser does not support nested rules: ${trimmed}`);
    const colon = trimmed.indexOf(':');
    if (colon === -1) throw new Error(`Malformed CSS declaration: ${trimmed}`);
    const rawProperty = trimmed.slice(0, colon).trim();
    const property = rawProperty.startsWith('--') ? rawProperty : rawProperty.toLowerCase();
    const value = trimmed.slice(colon + 1).trim().replace(/\s*!important\s*$/i, '');
    declarations.push({ property, value });
  }
  return declarations;
}

function findBlockEnd(text, openIndex) {
  let depth = 0;
  let quote = null;
  for (let i = openIndex; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '{') {
      depth += 1;
    } else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return i;
    }
  }
  throw new Error('Unbalanced braces in CSS');
}

function findPreludeEnd(text, from) {
  let depth = 0;
  let quote = null;
  for (let i = from; i < text.length; i += 1) {
    const ch = text[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '(' || ch === '[') {
      depth += 1;
    } else if (ch === ')' || ch === ']') {
      depth -= 1;
    } else if ((ch === '{' || ch === ';') && depth === 0) {
      return i;
    }
  }
  return text.length;
}

const DECLARATION_AT_RULES = new Set(['font-face', 'page', 'property', 'counter-style']);

function parseRules(text, context, out) {
  let i = 0;
  while (i < text.length) {
    while (i < text.length && /\s/.test(text[i])) i += 1;
    if (i >= text.length) break;
    const end = findPreludeEnd(text, i);
    const prelude = text.slice(i, end).trim();
    if (end >= text.length || text[end] === ';') {
      if (prelude !== '') out.statements.push({ text: prelude, context });
      i = end + 1;
      continue;
    }
    const close = findBlockEnd(text, end);
    const body = text.slice(end + 1, close);
    i = close + 1;
    if (prelude.startsWith('@')) {
      const name = /^@([A-Za-z-]+)/.exec(prelude)[1].toLowerCase();
      if (DECLARATION_AT_RULES.has(name)) {
        out.rules.push({ atRule: name, selector: prelude, context, declarations: parseDeclarations(body) });
      } else {
        parseRules(body, [...context, prelude], out);
      }
    } else {
      out.rules.push({ selector: prelude, context, declarations: parseDeclarations(body) });
    }
  }
}

export function parseStyleSheet(source) {
  const text = source.replace(/\/\*[\s\S]*?\*\//g, '');
  const out = { rules: [], statements: [] };
  parseRules(text, [], out);
  return out;
}

export function extractUrls(value) {
  const urls = [];
  const pattern = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)]*?))\s*\)/gi;
  for (const match of value.matchAll(pattern)) urls.push((match[1] ?? match[2] ?? match[3]).trim());
  return urls;
}

export function isSubresourceUrl(value) {
  const trimmed = value.trim();
  return !(trimmed.toLowerCase().startsWith('data:') || trimmed.startsWith('#'));
}

const COLOUR_PROPERTY =
  /^(color|background|background-color|border[a-z-]*|outline[a-z-]*|fill|stroke|caret-color|accent-color|text-decoration-color|--.*)$/;

export function isColourProperty(property) {
  return COLOUR_PROPERTY.test(property);
}

export function valueTokens(value) {
  return value.toLowerCase().split(/[\s,()/]+/).filter(Boolean);
}
