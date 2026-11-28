import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { isColourProperty, valueTokens } from './css.mjs';
import { allDeclarations, loadHtml, presentationColourAttributes, subresourceFetches } from './document.mjs';
import { findAll, findByTag } from './html.mjs';
import { gzipSize } from './site.mjs';
import {
  FORBIDDEN_COLOUR_VALUES,
  MAX_GZIP_BYTES,
  MAX_RAW_BYTES,
  PALETTE,
  TITLES,
  VIEWPORT_CONTENT,
} from './spec.mjs';

const HTML_FILES = ['index.html', '404.html'];
const collapse = (value) => value.replace(/\s+/g, ' ').trim();

function fontFaces(doc) {
  return doc.rules.filter((rule) => rule.atRule === 'font-face');
}

function declarationValue(rule, property) {
  return rule.declarations.find((declaration) => declaration.property === property)?.value;
}

function unquote(value) {
  return value.trim().replace(/^["']|["']$/g, '');
}

for (const name of HTML_FILES) {
  describe(`${name}: no client JavaScript (criterion 2)`, () => {
    const raw = () => loadHtml(name).bytes.toString('latin1');

    test('has no <script, case-insensitively', () => {
      assert.doesNotMatch(raw(), /<script/i);
    });

    test('has no on* event handler attribute', () => {
      const match = /\son[a-z]+=/i.exec(raw());
      assert.equal(match, null, `event handler attribute found: ${match?.[0]}`);
    });

    test('has no javascript: URL', () => {
      assert.doesNotMatch(raw(), /javascript:/i);
    });
  });

  describe(`${name}: size budget (criterion 3)`, () => {
    test(`is at most ${MAX_GZIP_BYTES} bytes after gzip -9`, () => {
      const size = gzipSize(loadHtml(name).bytes);
      assert.ok(size <= MAX_GZIP_BYTES, `${size} bytes gzipped exceeds ${MAX_GZIP_BYTES}`);
    });

    test(`is at most ${MAX_RAW_BYTES} bytes raw`, () => {
      const size = loadHtml(name).bytes.length;
      assert.ok(size <= MAX_RAW_BYTES, `${size} bytes raw exceeds ${MAX_RAW_BYTES}`);
    });
  });

  describe(`${name}: subresources (criterion 4)`, () => {
    test('the only subresource fetch is <link rel="icon" href="/favicon.svg">', () => {
      const fetches = subresourceFetches(loadHtml(name)).map(
        ({ kind, value, detail }) => `${kind} ${value} (${detail})`,
      );
      assert.deepEqual(fetches, ['link href /favicon.svg (rel=icon)']);
    });
  });

  describe(`${name}: document head (criterion 5)`, () => {
    test('starts with an HTML5 doctype', () => {
      assert.match(loadHtml(name).source, /^<!doctype html>/i);
    });

    test('declares <meta charset="utf-8"> within the first 1024 bytes', () => {
      const doc = loadHtml(name);
      const metas = findByTag(doc.root, 'meta').filter((meta) => meta.attrs.charset !== undefined);
      assert.equal(metas.length, 1, 'expected exactly one <meta charset>');
      assert.equal(metas[0].attrs.charset.toLowerCase(), 'utf-8');
      const offset = doc.bytes.toString('latin1').search(/<meta\s+charset/i);
      assert.ok(offset >= 0 && offset < 1024, `<meta charset> found at byte ${offset}`);
    });

    test('declares the viewport meta exactly', () => {
      const viewports = findByTag(loadHtml(name).root, 'meta').filter((meta) => meta.attrs.name === 'viewport');
      assert.equal(viewports.length, 1, 'expected exactly one viewport meta');
      assert.equal(viewports[0].attrs.content, VIEWPORT_CONTENT);
    });

    test('has the specified <title>', () => {
      const titles = findByTag(loadHtml(name).root, 'title');
      assert.equal(titles.length, 1, 'expected exactly one <title>');
      assert.equal(titles[0].children.map((child) => child.text).join(''), TITLES[name]);
    });

    test('links the favicon with rel="icon" href="/favicon.svg"', () => {
      const icons = findByTag(loadHtml(name).root, 'link').filter((link) => link.attrs.rel === 'icon');
      assert.equal(icons.length, 1, 'expected exactly one <link rel="icon">');
      assert.equal(icons[0].attrs.href, '/favicon.svg');
    });

    test('has exactly one inline <style>', () => {
      assert.equal(loadHtml(name).styleElements.length, 1);
    });
  });

  describe(`${name}: brand rules (criterion 8)`, () => {
    test('rendered text has no U+2014 em dash', () => {
      assert.ok(!loadHtml(name).rendered.includes('\u2014'));
    });

    test('rendered text has no exclamation mark', () => {
      const { rendered } = loadHtml(name);
      const index = rendered.indexOf('!');
      assert.equal(index, -1, `"!" found near: ${rendered.slice(Math.max(0, index - 20), index + 20)}`);
    });

    test('every palette property it defines has exactly the specified value', () => {
      const declarations = allDeclarations(loadHtml(name));
      const wrong = declarations
        .filter((declaration) => declaration.property in PALETTE)
        .filter((declaration) => collapse(declaration.value) !== PALETTE[declaration.property])
        .map((declaration) => `${declaration.property}: ${declaration.value} (expected ${PALETTE[declaration.property]})`);
      assert.deepEqual(wrong, []);
    });

    test('declares every palette property exactly once', () => {
      const declared = allDeclarations(loadHtml(name)).map((declaration) => declaration.property);
      const counts = Object.keys(PALETTE).map((property) => [property, declared.filter((p) => p === property).length]);
      assert.deepEqual(counts.filter(([, count]) => count !== 1), []);
    });

    test('declares color-scheme: dark', () => {
      const values = allDeclarations(loadHtml(name))
        .filter((declaration) => declaration.property === 'color-scheme')
        .map((declaration) => collapse(declaration.value));
      assert.ok(values.includes('dark'), `color-scheme declarations: ${JSON.stringify(values)}`);
    });

    test('no colour-valued CSS declaration uses #000, #fff, black or white', () => {
      const offenders = allDeclarations(loadHtml(name))
        .filter((declaration) => isColourProperty(declaration.property))
        .filter((declaration) => {
          const tokens = valueTokens(declaration.value.replace(/url\([^)]*\)/gi, ''));
          return tokens.some((token) => FORBIDDEN_COLOUR_VALUES.includes(token));
        })
        .map((declaration) => `${declaration.origin} { ${declaration.property}: ${declaration.value} }`);
      assert.deepEqual(offenders, []);
    });

    test('no fill, stroke or color presentation attribute uses #000, #fff, black or white', () => {
      const offenders = presentationColourAttributes(loadHtml(name))
        .filter(({ value }) => valueTokens(value).some((token) => FORBIDDEN_COLOUR_VALUES.includes(token)))
        .map(({ origin, value }) => `${origin}="${value}"`);
      assert.deepEqual(offenders, []);
    });

    test('has no animation, transition or keyframes', () => {
      const doc = loadHtml(name);
      const animated = allDeclarations(doc)
        .filter((declaration) => /^(animation|transition)/.test(declaration.property))
        .map((declaration) => `${declaration.origin} { ${declaration.property} }`);
      assert.deepEqual(animated, []);
      assert.ok(!doc.rules.some((rule) => rule.context.some((context) => /^@keyframes/i.test(context))));
    });
  });

  describe(`${name}: wordmark font (criterion 9)`, () => {
    test('has at most one @font-face', () => {
      assert.ok(fontFaces(loadHtml(name)).length <= 1);
    });

    test('its src is a single data:font/woff2;base64 URI holding a woff2 font', () => {
      for (const face of fontFaces(loadHtml(name))) {
        const src = declarationValue(face, 'src');
        assert.ok(src, '@font-face has no src');
        const match = /^url\(\s*["']?data:font\/woff2;base64,([A-Za-z0-9+/=]+)["']?\s*\)(\s*format\(\s*["']?woff2["']?\s*\))?$/i.exec(
          src.trim(),
        );
        assert.ok(match, `src is not a single woff2 data URI: ${src.slice(0, 80)}`);
        const font = Buffer.from(match[1], 'base64');
        assert.ok(font.length > 0, 'font data is empty');
        assert.equal(font.subarray(0, 4).toString('latin1'), 'wOF2', 'font data is not woff2');
      }
    });

    test('its font-family is referenced by exactly one rule and no inline style', () => {
      const doc = loadHtml(name);
      for (const face of fontFaces(doc)) {
        const family = unquote(declarationValue(face, 'font-family') ?? '').toLowerCase();
        assert.ok(family, '@font-face has no font-family');
        const mentions = (value) => value.toLowerCase().includes(family);
        const rulesUsing = doc.rules
          .filter((rule) => !rule.atRule)
          .filter((rule) => rule.declarations.some((declaration) => mentions(declaration.value)));
        assert.equal(
          rulesUsing.length,
          1,
          `font-family "${family}" is referenced by ${rulesUsing.length} rules: ${rulesUsing.map((rule) => rule.selector).join(' | ')}`,
        );
        const inline = findAll(doc.root, (el) => el.attrs.style !== undefined && mentions(el.attrs.style));
        assert.equal(inline.length, 0, 'font-family is referenced from a style attribute');
      }
    });
  });
}

describe('index.html: embeds the wordmark subset (Design, ADR 0004)', () => {
  test('has exactly one @font-face', () => {
    assert.equal(fontFaces(loadHtml('index.html')).length, 1);
  });
});
