import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { loadHtml } from './document.mjs';
import {
  deepestElementsContaining,
  describeElement,
  findAll,
  findByTag,
  nearestLang,
  renderedText,
} from './html.mjs';
import {
  ENGLISH_STRINGS,
  INDEX_HREFS_IN_ORDER,
  INDEX_RENDERED_STRINGS,
  NOT_FOUND_STRINGS,
  PRIVACY_POLICY_URL,
} from './spec.mjs';

const anchors = (doc) => findByTag(doc.root, 'a');

describe('index.html rendered text (criterion 6)', () => {
  for (const expected of INDEX_RENDERED_STRINGS) {
    test(`contains ${JSON.stringify(expected)}`, () => {
      assert.ok(loadHtml('index.html').rendered.includes(expected), 'string missing from rendered text');
    });
  }

  test('Latin apostrophe in "Let\'s connect." is ASCII U+0027', () => {
    assert.ok(!loadHtml('index.html').rendered.includes('Let\u2019s connect.'));
  });
});

describe('index.html links (criterion 7)', () => {
  for (const href of INDEX_HREFS_IN_ORDER) {
    test(`has an <a> whose href is ${href}`, () => {
      const hrefs = anchors(loadHtml('index.html')).map((a) => a.attrs.href);
      assert.ok(hrefs.includes(href), `hrefs present: ${JSON.stringify(hrefs)}`);
    });
  }

  test('the specified links appear in page order: save, email, LinkedIn, GitHub, LINE, Telegram, lasikuu.jp', () => {
    const hrefs = anchors(loadHtml('index.html')).map((a) => a.attrs.href);
    const positions = INDEX_HREFS_IN_ORDER.map((href) => hrefs.indexOf(href));
    assert.ok(positions.every((position) => position >= 0), `missing links: ${JSON.stringify(positions)}`);
    assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
  });

  test('has exactly one primary action linking to the vCard', () => {
    const links = anchors(loadHtml('index.html')).filter((a) => a.attrs.href === '/marko-leinikka.vcf');
    assert.equal(links.length, 1);
    assert.match(renderedText(links[0]), /連絡先を保存/);
    assert.match(renderedText(links[0]), /Save contact/);
  });

  test('the vCard link does not force a download attribute', () => {
    const link = anchors(loadHtml('index.html')).find((a) => a.attrs.href === '/marko-leinikka.vcf');
    assert.ok(link, 'vCard link missing');
    assert.equal(link.attrs.download, undefined);
  });

  for (const name of ['index.html', '404.html']) {
    test(`${name} has no link to the privacy policy`, () => {
      const offenders = anchors(loadHtml(name))
        .map((a) => a.attrs.href ?? '')
        .filter((href) => href === PRIVACY_POLICY_URL || /privacy-policy/i.test(href));
      assert.deepEqual(offenders, []);
    });
  }
});

describe('language marking (criterion 7)', () => {
  test('the root element is <html lang="ja">', () => {
    const [html] = findByTag(loadHtml('index.html').root, 'html');
    assert.ok(html, 'no <html> element');
    assert.equal(html.attrs.lang, 'ja');
  });

  for (const [name, strings] of Object.entries(ENGLISH_STRINGS)) {
    for (const expected of strings) {
      test(`${name}: ${JSON.stringify(expected)} sits in an element whose nearest lang is en`, () => {
        const holders = deepestElementsContaining(loadHtml(name).root, expected);
        assert.ok(holders.length > 0, 'string not found in the body');
        const wrong = holders
          .filter((holder) => nearestLang(holder) !== 'en')
          .map((holder) => `${describeElement(holder)} has nearest lang ${JSON.stringify(nearestLang(holder))}`);
        assert.deepEqual(wrong, []);
      });
    }
  }

  test('mixed card labels stay whole under the page language', () => {
    const doc = loadHtml('index.html');
    for (const label of ['代表・CEO', '京都・Kyoto', '学歴・Academics']) {
      const holders = deepestElementsContaining(doc.root, label);
      assert.ok(holders.length > 0, `${label} not found`);
      for (const holder of holders) {
        assert.equal(nearestLang(holder), 'ja', `${label} sits under lang ${nearestLang(holder)}`);
      }
    }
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

describe('index.html structure (Design > Page content)', () => {
  test('sections follow the specified order', () => {
    const { rendered } = loadHtml('index.html');
    const markers = [
      'ITソリューション',
      '代表・CEO',
      '連絡先を保存',
      '相談・設計・開発・支援',
      'Solving complex challenges',
      '学歴・Academics',
      '35.0116°N',
    ];
    const positions = markers.map((marker) => rendered.indexOf(marker));
    assert.ok(positions.every((position) => position >= 0), `missing markers: ${JSON.stringify(positions)}`);
    assert.deepEqual(positions, [...positions].sort((a, b) => a - b));
  });

  test('academics list institution then role, Japanese line above English line, in card order', () => {
    const { rendered } = loadHtml('index.html');
    const order = [
      '京都大学 特別聴講学生',
      'Kyoto University Special Auditor',
      'ヘルシンキ大学 コンピュータサイエンス',
      'University of Helsinki CS',
    ].map((entry) => rendered.indexOf(entry));
    assert.ok(order.every((position) => position >= 0), `missing entries: ${JSON.stringify(order)}`);
    assert.deepEqual(order, [...order].sort((a, b) => a - b));
  });

  test('the mark is an inline SVG in the page body', () => {
    assert.ok(findByTag(loadHtml('index.html').root, 'svg').length >= 1);
  });

  test('the Go snippet is a <pre><code> block with coloured spans', () => {
    const doc = loadHtml('index.html');
    const pres = findByTag(doc.root, 'pre');
    assert.equal(pres.length, 1, 'expected exactly one <pre>');
    const codes = findAll(pres[0], (el) => el.tag === 'code');
    assert.equal(codes.length, 1, '<pre> must contain one <code>');
    assert.ok(findAll(codes[0], (el) => el.tag === 'span').length >= 1, '<code> has no <span> elements');
    assert.match(renderedText(pres[0]), /^c := make\(chan struct \{product any; e error\}, 1\) go Connect\(c\) /);
  });

  test('the Go snippet uses the corrected receive <-c and not the card\'s undeclared ch', () => {
    const [pre] = findByTag(loadHtml('index.html').root, 'pre');
    assert.ok(pre, 'no <pre>');
    const text = renderedText(pre);
    assert.ok(text.includes('<-c'));
    assert.ok(!/<-\s*ch\b/.test(text), 'snippet still receives from ch');
  });

  test('the snippet is in plain ASCII', () => {
    const [pre] = findByTag(loadHtml('index.html').root, 'pre');
    assert.ok(pre, 'no <pre>');
    const nonAscii = [...renderedText(pre)].filter((char) => char.charCodeAt(0) > 0x7f);
    assert.deepEqual(nonAscii, []);
  });

  test('monospace text uses ui-monospace, Menlo, monospace', () => {
    const declarations = loadHtml('index.html')
      .rules.flatMap((rule) => rule.declarations)
      .filter((declaration) => declaration.property === 'font-family')
      .map((declaration) => declaration.value.replace(/\s+/g, ' ').toLowerCase());
    assert.ok(
      declarations.some((value) => value.includes('ui-monospace, menlo, monospace')),
      `font-family declarations: ${JSON.stringify(declarations)}`,
    );
  });
});
