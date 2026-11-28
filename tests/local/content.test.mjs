import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { loadHtml } from './document.mjs';
import { deepestElementsContaining, describeElement, findAll, findByTag, nearestLang, renderedText } from './html.mjs';
import {
  CERTIFICATIONS,
  CERTIFICATION_CODES,
  FORBIDDEN_HREF_PATTERNS,
  INDEX_CONTENT_ORDER,
  INDEX_FORBIDDEN_STRINGS,
  INDEX_HREFS_IN_ORDER,
  INDEX_JAPANESE_STRINGS,
  INDEX_MARKERS_IN_ORDER,
  INDEX_RENDERED_STRINGS,
  LANGUAGES_STRINGS,
  LOCATION_READINGS,
  NOT_FOUND_JAPANESE,
  NOT_FOUND_STRINGS,
  PAGE_LANGUAGE,
  READING_LANGUAGE,
  REACH_HREFS,
  STUDIO_LINK_HREF,
  VCARD_HREF,
} from './spec.mjs';

const anchors = (doc) => findByTag(doc.root, 'a');
const hrefsOf = (doc) =>
  findAll(doc.root, (el) => el.attrs.href !== undefined || el.attrs['xlink:href'] !== undefined).map(
    (el) => el.attrs.href ?? el.attrs['xlink:href'],
  );
const ancestor = (element, tag) => {
  for (let current = element.parent; current; current = current.parent) if (current.tag === tag) return current;
  return null;
};
const insideTag = (element, tag) => {
  for (let current = element; current; current = current.parent) if (current.tag === tag) return true;
  return false;
};
const rootElement = (doc) => doc.root.children.find((child) => child.type === 'element');

function wrongLang(doc, text, { inRt = false } = {}) {
  const holders = deepestElementsContaining(doc.root, text);
  assert.ok(holders.length > 0, 'string not found in the body');
  return holders
    .filter((holder) => nearestLang(holder) !== READING_LANGUAGE || (inRt && !insideTag(holder, 'rt')))
    .map((holder) => `${describeElement(holder)} has nearest lang ${JSON.stringify(nearestLang(holder))}, inside <rt>: ${insideTag(holder, 'rt')}`);
}

describe('index.html rendered text (criterion 6)', () => {
  for (const expected of INDEX_RENDERED_STRINGS) {
    test(`contains ${JSON.stringify(expected)}`, () => {
      assert.ok(loadHtml('index.html').rendered.includes(expected), 'string missing from rendered text');
    });
  }

  test('the markers appear in the specified order', () => {
    const { rendered } = loadHtml('index.html');
    const positions = INDEX_MARKERS_IN_ORDER.map((marker) => rendered.indexOf(marker));
    const missing = INDEX_MARKERS_IN_ORDER.filter((_, index) => positions[index] < 0);
    assert.deepEqual(missing, [], 'markers missing from rendered text');
    assert.deepEqual(positions, [...positions].sort((a, b) => a - b), `positions of ${JSON.stringify(INDEX_MARKERS_IN_ORDER)}`);
  });

  test('the location, Studio and Record content follows the page order', () => {
    const { rendered } = loadHtml('index.html');
    const positions = INDEX_CONTENT_ORDER.map((marker) => rendered.indexOf(marker));
    const missing = INDEX_CONTENT_ORDER.filter((_, index) => positions[index] < 0);
    assert.deepEqual(missing, [], 'markers missing from rendered text');
    const misplaced = INDEX_CONTENT_ORDER.filter((_, index) => index > 0 && positions[index] <= positions[index - 1]);
    assert.deepEqual(misplaced, [], 'markers that do not come after the previous one');
  });

  for (const certification of CERTIFICATIONS) {
    const expected = CERTIFICATION_CODES[certification] ? `${certification} ${CERTIFICATION_CODES[certification]}` : certification;
    test(`${JSON.stringify(expected)} is a list item of its own`, () => {
      const items = findByTag(loadHtml('index.html').root, 'li').filter((li) => renderedText(li) === expected);
      assert.equal(items.length, 1, 'expected exactly one <li> holding exactly this text');
    });
  }

  test('the Languages row sits beside the lasikuu.jp link', () => {
    const doc = loadHtml('index.html');
    const [holder] = deepestElementsContaining(doc.root, LANGUAGES_STRINGS.value);
    assert.ok(holder, `${LANGUAGES_STRINGS.value} not found`);
    const row = holder.tag === 'li' ? holder : ancestor(holder, 'li');
    assert.ok(row, 'languages value is not inside a list item');
    assert.ok(renderedText(row).includes(LANGUAGES_STRINGS.label), `row text: ${renderedText(row)}`);
    const link = anchors(doc).find((a) => a.attrs.href === STUDIO_LINK_HREF);
    assert.ok(link, 'lasikuu.jp link missing');
    assert.equal(ancestor(link, 'ul'), ancestor(row, 'ul'), 'row and link are not in the same list');
  });

  for (const forbidden of INDEX_FORBIDDEN_STRINGS) {
    test(`does not contain ${JSON.stringify(forbidden)}`, () => {
      const { rendered } = loadHtml('index.html');
      const at = rendered.indexOf(forbidden);
      assert.equal(at, -1, `found near: ${rendered.slice(Math.max(0, at - 20), at + 30)}`);
    });
  }

  test('Latin apostrophe in "Let\'s connect." is ASCII U+0027', () => {
    assert.ok(!loadHtml('index.html').rendered.includes('Let\u2019s connect.'));
  });
});

describe('index.html links (criterion 7)', () => {
  test('the first occurrences of the specified hrefs appear in the specified order', () => {
    const hrefs = anchors(loadHtml('index.html')).map((a) => a.attrs.href);
    const positions = INDEX_HREFS_IN_ORDER.map((href) => hrefs.indexOf(href));
    const missing = INDEX_HREFS_IN_ORDER.filter((_, index) => positions[index] < 0);
    assert.deepEqual(missing, [], `hrefs present: ${JSON.stringify(hrefs)}`);
    assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
  });

  test('the Save contact link goes to the vCard without a download attribute', () => {
    const link = anchors(loadHtml('index.html')).find((a) => a.attrs.href === VCARD_HREF);
    assert.ok(link, 'vCard link missing');
    assert.match(renderedText(link), /Save contact/);
    assert.equal(link.attrs.download, undefined);
  });

  for (const name of ['index.html', '404.html']) {
    for (const pattern of FORBIDDEN_HREF_PATTERNS) {
      test(`${name} has no href matching ${pattern}`, () => {
        assert.deepEqual(
          hrefsOf(loadHtml(name)).filter((href) => pattern.test(href)),
          [],
        );
      });
    }
  }
});

describe('language marking (criterion 7)', () => {
  for (const name of ['index.html', '404.html']) {
    test(`${name}: the root element is <html lang="${PAGE_LANGUAGE}">`, () => {
      const root = rootElement(loadHtml(name));
      assert.equal(root?.tag, 'html');
      assert.equal(root.attrs.lang, PAGE_LANGUAGE);
    });
  }

  for (const expected of INDEX_JAPANESE_STRINGS) {
    test(`index.html: ${expected} sits inside an <rt> whose nearest lang is ${READING_LANGUAGE}`, () => {
      assert.deepEqual(wrongLang(loadHtml('index.html'), expected, { inRt: true }), []);
    });
  }

  for (const reading of LOCATION_READINGS) {
    test(`index.html: ${reading} is the complete text of an <rt> whose nearest lang is ${READING_LANGUAGE}`, () => {
      const readings = findByTag(loadHtml('index.html').root, 'rt').filter((rt) => renderedText(rt) === reading);
      assert.ok(readings.length > 0, `no <rt> holds exactly ${reading}`);
      assert.deepEqual(
        readings.filter((rt) => nearestLang(rt) !== READING_LANGUAGE).map(describeElement),
        [],
      );
    });
  }

  test(`404.html: ${NOT_FOUND_JAPANESE} sits in an element whose nearest lang is ${READING_LANGUAGE}`, () => {
    assert.deepEqual(wrongLang(loadHtml('404.html'), NOT_FOUND_JAPANESE), []);
  });

  test('the <h1> of index.html contains Marko and Leinikka', () => {
    const headings = findByTag(loadHtml('index.html').root, 'h1');
    assert.equal(headings.length, 1, 'expected exactly one <h1>');
    const text = renderedText(headings[0]);
    assert.ok(text.includes('Marko'), `<h1> text: ${text}`);
    assert.ok(text.includes('Leinikka'), `<h1> text: ${text}`);
  });
});

describe('404.html (criterion 10)', () => {
  for (const expected of NOT_FOUND_STRINGS) {
    test(`rendered text contains ${JSON.stringify(expected)}`, () => {
      assert.ok(loadHtml('404.html').rendered.includes(expected));
    });
  }

  test('has an <a> whose href is /', () => {
    const hrefs = anchors(loadHtml('404.html')).map((a) => a.attrs.href);
    assert.ok(hrefs.includes('/'), `hrefs present: ${JSON.stringify(hrefs)}`);
  });
});

describe('index.html structure (Page content)', () => {
  test('the mark is an inline SVG in the page body', () => {
    assert.ok(findByTag(loadHtml('index.html').root, 'svg').length >= 1);
  });
});

describe('index.html icons', () => {
  const useTarget = (use) => use.attrs.href ?? use.attrs['xlink:href'];

  test('every <use> points at a <symbol> defined in the same document', () => {
    const { root } = loadHtml('index.html');
    const symbolIds = new Set(findByTag(root, 'symbol').map((symbol) => symbol.attrs.id));
    const uses = findByTag(root, 'use');
    assert.ok(uses.length > 0, 'no <use> element found');
    const dangling = uses
      .map(useTarget)
      .filter((target) => !(target?.startsWith('#') && symbolIds.has(target.slice(1))));
    assert.deepEqual(dangling, []);
  });

  test('each Reach row link has an icon <use> of its own, not shared with the other rows', () => {
    const links = REACH_HREFS.map((href) => anchors(loadHtml('index.html')).find((a) => a.attrs.href === href));
    assert.deepEqual(
      REACH_HREFS.filter((_, index) => !links[index]),
      [],
      'Reach links missing',
    );
    const targets = links.map((link) => new Set(findByTag(link, 'use').map(useTarget)));
    const withoutOwnIcon = REACH_HREFS.filter(
      (_, index) => ![...targets[index]].some((target) => targets.every((other, otherIndex) => otherIndex === index || !other.has(target))),
    );
    assert.deepEqual(withoutOwnIcon, []);
  });
});
