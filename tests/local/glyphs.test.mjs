import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { loadHtml } from './document.mjs';
import { NOT_RENDERED, bodyOf, nearestLang } from './html.mjs';
import { readPublic } from './site.mjs';
import { LATIN_TEXT_FONT, READING_LANGUAGE } from './spec.mjs';
import { woff2CodePoints } from './woff2.mjs';

const CONTEXT_CHARS = 15;

function latinText(node, found = []) {
  if (node.type === 'text') {
    if (nearestLang(node.parent) !== READING_LANGUAGE) found.push(node.text);
    return found;
  }
  if (NOT_RENDERED.has(node.tag) || node.tag === 'rt') return found;
  for (const child of node.children) latinText(child, found);
  return found;
}

describe(`index.html Latin text against the cmap of ${LATIN_TEXT_FONT}`, () => {
  test('every non-whitespace character outside <rt> and lang="ja" text has a glyph', () => {
    const covered = woff2CodePoints(readPublic(LATIN_TEXT_FONT));
    const missing = new Map();
    for (const text of latinText(bodyOf(loadHtml('index.html').root))) {
      for (const char of text) {
        if (/\s/u.test(char) || covered.has(char.codePointAt(0))) continue;
        const at = text.indexOf(char);
        missing.set(
          char,
          `U+${char.codePointAt(0).toString(16).toUpperCase().padStart(4, '0')} in ${JSON.stringify(text.slice(Math.max(0, at - CONTEXT_CHARS), at + CONTEXT_CHARS))}`,
        );
      }
    }
    assert.deepEqual([...missing.values()], []);
  });
});
