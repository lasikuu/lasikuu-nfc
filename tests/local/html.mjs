const VOID_ELEMENTS = new Set([
  'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr',
]);
const RAW_TEXT_ELEMENTS = new Set(['script', 'style']);
const RCDATA_ELEMENTS = new Set(['title', 'textarea']);
const CLOSES_PARAGRAPH = new Set([
  'address', 'article', 'aside', 'blockquote', 'details', 'div', 'dl', 'fieldset', 'figure', 'footer',
  'form', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'header', 'hr', 'main', 'nav', 'ol', 'p', 'pre', 'section',
  'table', 'ul',
]);
export const NOT_RENDERED = new Set(['style', 'script', 'svg', 'head', 'title', 'template']);

const NAMED_ENTITIES = {
  amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', copy: '©', reg: '®', deg: '°',
  middot: '·', bull: '•', hellip: '…', ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“',
  rdquo: '”', laquo: '«', raquo: '»', times: '×', rarr: '→', larr: '←', excl: '!', num: '#',
  semi: ';', colon: ':', comma: ',', period: '.', lpar: '(', rpar: ')', lbrace: '{', rbrace: '}',
  lcub: '{', rcub: '}', lsqb: '[', rsqb: ']', sol: '/', equals: '=', lowbar: '_', quest: '?',
  plus: '+', ast: '*', percnt: '%', dollar: '$', commat: '@', hyphen: '‐', Hat: '^', grave: '`',
  verbar: '|', vert: '|', bsol: '\\', zwj: '\u200d', zwnj: '\u200c', thinsp: '\u2009', ensp: '\u2002',
  emsp: '\u2003',
};
const LEGACY_WITHOUT_SEMICOLON = new Set(['amp', 'lt', 'gt', 'quot', 'nbsp', 'copy', 'reg', 'deg', 'middot']);

export function decodeEntities(input, { inAttribute = false } = {}) {
  return input.replace(
    /&(?:#(\d+)|#[xX]([0-9a-fA-F]+)|([A-Za-z][A-Za-z0-9]*))(;?)/g,
    (match, decimal, hex, name, semicolon, offset, whole) => {
      if (decimal !== undefined || hex !== undefined) {
        const codePoint = decimal !== undefined ? Number(decimal) : parseInt(hex, 16);
        if (codePoint === 0 || codePoint > 0x10ffff) return '\ufffd';
        return String.fromCodePoint(codePoint);
      }
      if (semicolon === ';') {
        if (!(name in NAMED_ENTITIES)) {
          throw new Error(`Test HTML parser does not know the character reference ${match}`);
        }
        return NAMED_ENTITIES[name];
      }
      if (LEGACY_WITHOUT_SEMICOLON.has(name)) {
        const next = whole[offset + match.length];
        if (inAttribute && next !== undefined && /[=A-Za-z0-9]/.test(next)) return match;
        return NAMED_ENTITIES[name];
      }
      return match;
    },
  );
}

function createElement(tag, attrs, parent) {
  return { type: 'element', tag, attrs, children: [], parent };
}

function parseAttributes(source) {
  const attrs = {};
  const pattern = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const match of source.matchAll(pattern)) {
    const name = match[1].toLowerCase();
    if (name in attrs) continue;
    const raw = match[2] ?? match[3] ?? match[4] ?? '';
    attrs[name] = decodeEntities(raw, { inAttribute: true });
  }
  return attrs;
}

function findTagEnd(source, from) {
  let quote = null;
  for (let i = from; i < source.length; i += 1) {
    const ch = source[i];
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'") {
      quote = ch;
    } else if (ch === '>') {
      return i;
    }
  }
  throw new Error(`Unterminated tag starting at offset ${from}`);
}

export function parseHtml(source) {
  const root = createElement('#document', {}, null);
  const stack = [root];
  const top = () => stack[stack.length - 1];
  const insideSvg = () => stack.some((el) => el.tag === 'svg');
  const addText = (text) => {
    if (text === '') return;
    top().children.push({ type: 'text', text, parent: top() });
  };

  let i = 0;
  while (i < source.length) {
    if (source[i] !== '<') {
      const next = source.indexOf('<', i);
      const end = next === -1 ? source.length : next;
      addText(decodeEntities(source.slice(i, end)));
      i = end;
      continue;
    }
    if (source.startsWith('<!--', i)) {
      const end = source.indexOf('-->', i + 4);
      if (end === -1) throw new Error('Unterminated comment');
      i = end + 3;
      continue;
    }
    if (source[i + 1] === '!' || source[i + 1] === '?') {
      i = findTagEnd(source, i + 2) + 1;
      continue;
    }
    if (source[i + 1] === '/') {
      const end = findTagEnd(source, i + 2);
      const name = source.slice(i + 2, end).trim().toLowerCase();
      const index = stack.map((el) => el.tag).lastIndexOf(name);
      if (index > 0) stack.length = index;
      i = end + 1;
      continue;
    }
    const nameMatch = /^<([A-Za-z][^\s/>]*)/.exec(source.slice(i, i + 64));
    if (!nameMatch) {
      addText('<');
      i += 1;
      continue;
    }
    const tag = nameMatch[1].toLowerCase();
    const end = findTagEnd(source, i + nameMatch[0].length);
    let attributeSource = source.slice(i + nameMatch[0].length, end);
    const selfClosing = attributeSource.trimEnd().endsWith('/');
    if (selfClosing) attributeSource = attributeSource.trimEnd().slice(0, -1);

    if (CLOSES_PARAGRAPH.has(tag) && top().tag === 'p') stack.pop();
    if (tag === 'li' && top().tag === 'li') stack.pop();
    if ((tag === 'dt' || tag === 'dd') && (top().tag === 'dt' || top().tag === 'dd')) stack.pop();
    if (tag === 'body' && top().tag === 'head') stack.pop();

    const element = createElement(tag, parseAttributes(attributeSource), top());
    top().children.push(element);
    i = end + 1;

    if (VOID_ELEMENTS.has(tag) || (selfClosing && insideSvg())) continue;
    if (selfClosing && tag === 'svg') continue;

    if (RAW_TEXT_ELEMENTS.has(tag) || RCDATA_ELEMENTS.has(tag)) {
      const closer = new RegExp(`</${tag}[\\s>]`, 'i');
      const rest = source.slice(i);
      const found = closer.exec(rest);
      if (!found) throw new Error(`Unterminated <${tag}>`);
      const content = rest.slice(0, found.index);
      element.children.push({
        type: 'text',
        text: RCDATA_ELEMENTS.has(tag) ? decodeEntities(content) : content,
        parent: element,
      });
      i += found.index;
      i = findTagEnd(source, i) + 1;
      continue;
    }
    stack.push(element);
  }
  return root;
}

export function walk(node, visit) {
  visit(node);
  if (node.type === 'element') for (const child of node.children) walk(child, visit);
}

export function findAll(root, predicate) {
  const found = [];
  walk(root, (node) => {
    if (node.type === 'element' && predicate(node)) found.push(node);
  });
  return found;
}

export function findByTag(root, tag) {
  return findAll(root, (el) => el.tag === tag);
}

export function nearestLang(element) {
  for (let current = element; current; current = current.parent) {
    if (current.type === 'element' && current.attrs.lang !== undefined) return current.attrs.lang;
  }
  return null;
}

export function collapseWhitespace(text) {
  return text.replace(/\s+/g, ' ').trim();
}

function collectRenderedText(node) {
  if (node.type === 'text') return node.text;
  if (NOT_RENDERED.has(node.tag)) return '';
  return node.children.map(collectRenderedText).join('');
}

export function renderedText(node) {
  return collapseWhitespace(collectRenderedText(node));
}

export function bodyOf(root) {
  return findByTag(root, 'body')[0] ?? root;
}

export function documentRenderedText(root) {
  const body = bodyOf(root);
  if (body === root) return collapseWhitespace(root.children.map(collectRenderedText).join(''));
  return renderedText(body);
}

export function deepestElementsContaining(root, needle) {
  const holds = (el) => renderedText(el).includes(needle);
  const found = [];
  walk(bodyOf(root), (node) => {
    if (node.type !== 'element' || NOT_RENDERED.has(node.tag)) return;
    if (!holds(node)) return;
    const childHolds = node.children.some((child) => child.type === 'element' && holds(child));
    if (!childHolds) found.push(node);
  });
  return found;
}

export function describeElement(element) {
  const id = element.attrs.id ? `#${element.attrs.id}` : '';
  const cls = element.attrs.class ? `.${element.attrs.class.trim().split(/\s+/).join('.')}` : '';
  return `<${element.tag}${id}${cls}>`;
}
