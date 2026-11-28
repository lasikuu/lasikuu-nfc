import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { brotliCompressSync } from 'node:zlib';
import {
  compositeOver,
  contrastRatio,
  effectiveBackground,
  oklchToSrgb,
  parseCssColour,
  relativeLuminance,
} from './colour.mjs';
import {
  extractUrls,
  isColourProperty,
  isSubresourceUrl,
  parseDeclarations,
  parseStyleSheet,
  valueTokens,
} from './css.mjs';
import {
  decodeEntities,
  deepestElementsContaining,
  documentRenderedText,
  findByTag,
  nearestLang,
  parseHtml,
} from './html.mjs';
import { looksLikePasswordAssignment } from './secrets.mjs';
import { woff2CodePoints } from './woff2.mjs';

describe('HTML helper', () => {
  test('rendered text drops tags without inserting spaces and collapses whitespace', () => {
    const root = parseHtml('<body><p>a<b>b</b>c</p>\n\n   <p>d\te</p></body>');
    assert.equal(documentRenderedText(root), 'abc d e');
  });

  test('rendered text excludes style, script and svg contents and the head', () => {
    const root = parseHtml(
      '<html><head><title>T</title><style>p{}</style></head><body>x<svg><text>S</text></svg><script>j</script><style>q{}</style>y</body></html>',
    );
    assert.equal(documentRenderedText(root), 'xy');
  });

  test('decodes named and numeric character references', () => {
    assert.equal(decodeEntities('a&amp;b &lt;-c &mdash; &excl; &#33; &#x2014; &copy; &nbsp;'), 'a&b <-c — ! ! — © \u00a0');
  });

  test('refuses character references it does not know instead of guessing', () => {
    assert.throws(() => decodeEntities('&notarealentity;'), /does not know/);
  });

  test('leaves a bare ampersand before a query-string key alone in attributes', () => {
    const root = parseHtml('<a href="https://x.example/?a=1&utm_medium=nfc&amp;b=2">x</a>');
    assert.equal(findByTag(root, 'a')[0].attrs.href, 'https://x.example/?a=1&utm_medium=nfc&b=2');
  });

  test('parses quoted, single-quoted, unquoted and valueless attributes', () => {
    const root = parseHtml('<meta charset=utf-8><a href=\'/x\' class="a b" download>t</a>');
    assert.equal(findByTag(root, 'meta')[0].attrs.charset, 'utf-8');
    assert.deepEqual(findByTag(root, 'a')[0].attrs, { href: '/x', class: 'a b', download: '' });
  });

  test('a start tag that cannot close a paragraph keeps it open, a block tag closes it', () => {
    const root = parseHtml('<body><p>one<div>two</div></body>');
    const [div] = findByTag(root, 'div');
    assert.equal(div.parent.tag, 'body');
  });

  test('nearestLang walks up to the closest lang attribute', () => {
    const root = parseHtml('<html lang="ja"><body><p>ja<span lang="en"><b>en</b></span></p></body></html>');
    assert.equal(nearestLang(findByTag(root, 'b')[0]), 'en');
    assert.equal(nearestLang(findByTag(root, 'p')[0]), 'ja');
  });

  test('deepestElementsContaining returns the innermost holder, or the common ancestor for split text', () => {
    const root = parseHtml('<body><div><span>hello <i>big</i> world</span></div></body>');
    assert.deepEqual(deepestElementsContaining(root, 'hello big world').map((el) => el.tag), ['span']);
    assert.deepEqual(deepestElementsContaining(root, 'big').map((el) => el.tag), ['i']);
  });

  test('raw-text elements keep markup-like content verbatim', () => {
    const root = parseHtml('<style>a > b::before { content: "<p>"; }</style><p>x</p>');
    assert.equal(findByTag(root, 'p').length, 1);
    assert.equal(findByTag(root, 'style')[0].children[0].text, 'a > b::before { content: "<p>"; }');
  });
});

describe('CSS helper', () => {
  test('declarations split on semicolons outside parentheses and strings', () => {
    const declarations = parseDeclarations('src: url(data:font/woff2;base64,AAAA) format("woff2"); color: red !important;');
    assert.deepEqual(declarations, [
      { property: 'src', value: 'url(data:font/woff2;base64,AAAA) format("woff2")' },
      { property: 'color', value: 'red' },
    ]);
  });

  test('custom property names keep their case, others are lowercased', () => {
    assert.deepEqual(parseDeclarations('--Ink: 1; COLOR: red').map((d) => d.property), ['--Ink', 'color']);
  });

  test('style sheets expose nested at-rules, @font-face and statements, and ignore comments', () => {
    const sheet = parseStyleSheet(
      '/* c */ @import "x.css"; @font-face { font-family: F; src: url(data:a;b) } @media (min-width: 1px) { a { color: red } } b, i { margin: 0 }',
    );
    assert.deepEqual(sheet.statements.map((s) => s.text), ['@import "x.css"']);
    assert.deepEqual(
      sheet.rules.map((r) => [r.atRule ?? r.selector, r.context.length]),
      [['font-face', 0], ['a', 1], ['b, i', 0]],
    );
  });

  test('url() extraction handles quoted and unquoted values', () => {
    assert.deepEqual(extractUrls('url(a.png), url("b.png"), URL( \'c.png\' ), url(data:x;y)'), [
      'a.png',
      'b.png',
      'c.png',
      'data:x;y',
    ]);
  });

  test('data: and fragment URLs are not subresource fetches, everything else is', () => {
    assert.equal(isSubresourceUrl('data:image/png;base64,AA'), false);
    assert.equal(isSubresourceUrl('DATA:text/plain,x'), false);
    assert.equal(isSubresourceUrl('#g'), false);
    assert.equal(isSubresourceUrl('/favicon.svg'), true);
    assert.equal(isSubresourceUrl('https://example.com/a.css'), true);
  });

  test('colour-valued properties match the specified list and not look-alikes', () => {
    for (const property of ['color', 'background', 'background-color', 'border', 'border-top-color', 'outline', 'outline-color', 'fill', 'stroke', 'caret-color', 'accent-color', 'text-decoration-color', '--moon']) {
      assert.ok(isColourProperty(property), property);
    }
    for (const property of ['white-space', 'background-image', 'color-scheme', 'text-decoration', 'font-family']) {
      assert.ok(!isColourProperty(property), property);
    }
  });

  test('value tokens split on whitespace, commas, parentheses and slashes', () => {
    assert.deepEqual(valueTokens('1px solid White'), ['1px', 'solid', 'white']);
    assert.deepEqual(valueTokens('linear-gradient(to right, #FFF, oklch(0.2 0 0 / 50%))'), [
      'linear-gradient', 'to', 'right', '#fff', 'oklch', '0.2', '0', '0', '50%',
    ]);
  });
});

describe('colour helper', () => {
  const luminanceOf = (css) => relativeLuminance(parseCssColour(css).rgb);

  test('OKLCH lightness 1 and 0 are white and black', () => {
    assert.ok(Math.abs(luminanceOf('oklch(1 0 0)') - 1) < 1e-3);
    assert.ok(Math.abs(luminanceOf('oklch(0 0 0)')) < 1e-3);
  });

  test('OKLCH mid grey has the linear luminance L cubed', () => {
    assert.ok(Math.abs(luminanceOf('oklch(0.5 0 0)') - 0.125) < 1e-3);
  });

  test('the OKLCH coordinates of sRGB red convert back to red', () => {
    const [r, g, b] = oklchToSrgb(0.628, 0.2577, 29.23);
    assert.ok(r > 0.99 && g < 0.02 && b < 0.02, `${r} ${g} ${b}`);
  });

  test('out-of-gamut colours are clipped into 0..1', () => {
    const { rgb } = parseCssColour('oklch(0.7 0.4 150)');
    assert.ok(rgb.every((channel) => channel >= 0 && channel <= 1));
  });

  test('rgb(), rgba(), percentages, slash alpha and color(srgb) are understood', () => {
    assert.deepEqual(parseCssColour('rgb(255, 0, 0)'), { rgb: [1, 0, 0], alpha: 1 });
    assert.deepEqual(parseCssColour('rgba(0, 0, 0, 0)'), { rgb: [0, 0, 0], alpha: 0 });
    assert.deepEqual(parseCssColour('rgb(0 255 0 / 50%)'), { rgb: [0, 1, 0], alpha: 0.5 });
    assert.deepEqual(parseCssColour('color(srgb 1 0.5 0)'), { rgb: [1, 0.5, 0], alpha: 1 });
  });

  test('an unsupported colour function is an error, not a guess', () => {
    assert.throws(() => parseCssColour('lab(50 0 0)'), /Unsupported/);
  });

  test('black on white is 21:1 and the ratio is symmetric', () => {
    const black = luminanceOf('rgb(0 0 0)');
    const white = luminanceOf('rgb(255 255 255)');
    assert.ok(Math.abs(contrastRatio(black, white) - 21) < 1e-9);
    assert.equal(contrastRatio(black, white), contrastRatio(white, black));
  });

  test('compositing 50% white over black gives mid grey', () => {
    const result = compositeOver({ rgb: [1, 1, 1], alpha: 0.5 }, { rgb: [0, 0, 0], alpha: 1 });
    assert.deepEqual(result, { rgb: [0.5, 0.5, 0.5], alpha: 1 });
  });

  test('the effective background is the nearest opaque ancestor, skipping transparent ones', () => {
    const result = effectiveBackground(['rgba(0, 0, 0, 0)', 'rgb(10, 20, 30)', 'rgb(200, 200, 200)']);
    assert.deepEqual(result.rgb.map((c) => Math.round(c * 255)), [10, 20, 30]);
  });

  test('a translucent layer blends with the next one behind it', () => {
    const result = effectiveBackground(['rgba(255, 255, 255, 0.5)', 'rgb(0, 0, 0)']);
    assert.ok(Math.abs(result.rgb[0] - 0.5) < 1e-9 && result.alpha === 1);
  });

  test('no opaque layer anywhere resolves to null', () => {
    assert.equal(effectiveBackground(['rgba(0, 0, 0, 0)', 'transparent']), null);
  });
});

describe('password assignment detector', () => {
  const word = ['pass', 'word'].join('');
  const abbreviation = ['p', 'w', 'd'].join('');

  test('flags quoted, 4-byte hex and mixed alphanumeric assignments', () => {
    assert.ok(looksLikePasswordAssignment(`${word}: "hunter22"`));
    assert.ok(looksLikePasswordAssignment(`${abbreviation}=DEADBEEF`));
    assert.ok(looksLikePasswordAssignment(`${word} = 0x1A2B3C4D`));
    assert.ok(looksLikePasswordAssignment(`${word}: DE AD BE EF`));
    assert.ok(looksLikePasswordAssignment(`NTAG_${word.toUpperCase()}=abc12345x`));
  });

  test('ignores prose that merely mentions a password', () => {
    assert.ok(!looksLikePasswordAssignment(`Use Other, Set ${word}, with the ${word} kept in a manager.`));
    assert.ok(!looksLikePasswordAssignment(`The ${word} must protect writing only.`));
    assert.ok(!looksLikePasswordAssignment(`${word}: kept in the ${word} manager`));
    assert.ok(!looksLikePasswordAssignment('Reading must stay open.'));
  });
});

function uIntBase128(value) {
  const bytes = [value & 0x7f];
  for (let rest = value >> 7; rest > 0; rest >>= 7) bytes.unshift((rest & 0x7f) | 0x80);
  return Buffer.from(bytes);
}

function u16(...values) {
  const buffer = Buffer.alloc(values.length * 2);
  values.forEach((value, index) => buffer.writeUInt16BE(value, index * 2));
  return buffer;
}

function u32(...values) {
  const buffer = Buffer.alloc(values.length * 4);
  values.forEach((value, index) => buffer.writeUInt32BE(value, index * 4));
  return buffer;
}

function syntheticCmap() {
  const segments = 3;
  const format4 = Buffer.concat([
    u16(4, 0, 0, segments * 2, 0, 0, 0),
    u16(0x7a, 0x31, 0xffff),
    u16(0),
    u16(0x78, 0x30, 0xffff),
    u16((1 - 0x78) & 0xffff, 0, 1),
    u16(0, 4, 0),
    u16(5, 0),
  ]);
  const format12 = Buffer.concat([u16(12, 0), u32(16 + 12, 0, 1), u32(0x1f600, 0x1f601, 7)]);
  const header = Buffer.concat([u16(0, 2), u16(3, 1), u32(20), u16(3, 10), u32(20 + format4.length)]);
  return Buffer.concat([header, format4, format12]);
}

function syntheticWoff2(cmap) {
  const directory = Buffer.concat([
    Buffer.from([0x02]), uIntBase128(4),
    Buffer.from([0x0a]), uIntBase128(300), uIntBase128(6),
    Buffer.from([0x0b]), uIntBase128(20), uIntBase128(0),
    Buffer.from([0x00]), uIntBase128(cmap.length),
  ]);
  const stream = brotliCompressSync(Buffer.concat([Buffer.alloc(4, 1), Buffer.alloc(6, 2), cmap]));
  const header = Buffer.concat([
    Buffer.from('wOF2'), u32(0x00010000, 0), u16(4, 0), u32(0, stream.length), Buffer.alloc(24),
  ]);
  return Buffer.concat([header, directory, stream]);
}

describe('WOFF2 cmap reader', () => {
  const codePoints = woff2CodePoints(syntheticWoff2(syntheticCmap()));

  test('reads format 4 segments with and without a glyph id array, skipping glyph 0', () => {
    assert.deepEqual(
      [...codePoints].filter((code) => code < 0x100).sort((a, b) => a - b),
      [0x30, 0x78, 0x79, 0x7a],
    );
  });

  test('reads format 12 groups', () => {
    assert.ok(codePoints.has(0x1f600) && codePoints.has(0x1f601));
    assert.ok(!codePoints.has(0x1f602));
  });

  test('skips tables with transformed lengths before the cmap table', () => {
    assert.ok(codePoints.has(0x79));
  });

  test('rejects a file without the wOF2 signature', () => {
    assert.throws(() => woff2CodePoints(Buffer.alloc(64)), /not a WOFF2 file/);
  });
});
