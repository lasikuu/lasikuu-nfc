import { extractUrls, isSubresourceUrl, parseDeclarations, parseStyleSheet } from './css.mjs';
import { documentRenderedText, findAll, findByTag, parseHtml } from './html.mjs';
import { decodeUtf8Strict, readPublic } from './site.mjs';

const cache = new Map();

export function loadHtml(name) {
  if (!cache.has(name)) cache.set(name, analyse(name));
  return cache.get(name);
}

function analyse(name) {
  const bytes = readPublic(name);
  const source = decodeUtf8Strict(bytes);
  const root = parseHtml(source);
  const styleElements = findByTag(root, 'style');
  const sheets = styleElements.map((el) => parseStyleSheet(el.children.map((c) => c.text).join('')));
  const rules = sheets.flatMap((sheet) => sheet.rules);
  const statements = sheets.flatMap((sheet) => sheet.statements);
  const inlineStyles = findAll(root, (el) => el.attrs.style !== undefined).map((element) => ({
    element,
    declarations: parseDeclarations(element.attrs.style),
  }));
  return {
    name,
    bytes,
    source,
    root,
    rendered: documentRenderedText(root),
    styleElements,
    rules,
    statements,
    inlineStyles,
  };
}

export function allDeclarations(doc) {
  const fromRules = doc.rules.map((rule) => ({ origin: rule.selector, declarations: rule.declarations }));
  const fromAttributes = doc.inlineStyles.map(({ element, declarations }) => ({
    origin: `style attribute of <${element.tag}>`,
    declarations,
  }));
  return [...fromRules, ...fromAttributes].flatMap(({ origin, declarations }) =>
    declarations.map((declaration) => ({ origin, ...declaration })),
  );
}

export function presentationColourAttributes(doc) {
  const found = [];
  for (const element of findAll(doc.root, () => true)) {
    for (const property of ['fill', 'stroke', 'color', 'stop-color']) {
      if (element.attrs[property] !== undefined) {
        found.push({ origin: `<${element.tag} ${property}>`, property, value: element.attrs[property] });
      }
    }
  }
  return found;
}

export function subresourceFetches(doc) {
  const fetches = [];
  const note = (kind, value, detail = '') => {
    if (isSubresourceUrl(value)) fetches.push({ kind, value, detail });
  };

  for (const element of findAll(doc.root, () => true)) {
    if (element.attrs.src !== undefined) note('src', element.attrs.src, `<${element.tag}>`);
    if (element.tag === 'link' && element.attrs.href !== undefined) {
      note('link href', element.attrs.href, `rel=${element.attrs.rel ?? ''}`);
    }
    for (const [attribute, value] of Object.entries(element.attrs)) {
      if (attribute === 'style' || attribute === 'src' || attribute === 'href') continue;
      for (const url of extractUrls(value)) note('url() in attribute', url, `${attribute} of <${element.tag}>`);
    }
  }
  for (const { origin, value } of allDeclarations(doc)) {
    for (const url of extractUrls(value)) note('url()', url, origin);
  }
  for (const statement of doc.statements) {
    if (/^@import\b/i.test(statement.text)) note('@import', statement.text);
  }
  return fetches;
}
