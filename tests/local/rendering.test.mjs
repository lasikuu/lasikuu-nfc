import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { launchChromium, openPage, startStaticServer } from './browser.mjs';
import { compositeOver, contrastRatio, effectiveBackground, parseCssColour, relativeLuminance } from './colour.mjs';
import { loadHtml } from './document.mjs';
import {
  LARGE_TEXT_PX,
  MIN_CODE_FONT_PX,
  MIN_CONTRAST,
  MIN_LARGE_TEXT_CONTRAST,
  MIN_TARGET_PX,
  VIEWPORT_WIDTHS,
} from './spec.mjs';

const PAGES = { 'index.html': '/', '404.html': '/nope' };
const LAYOUT_EPSILON_PX = 0.01;
const CHANNEL_TOLERANCE = 2;

async function measurePage({ wordmarkSelector, family }) {
  const describeElement = (el) => {
    const id = el.id ? `#${el.id}` : '';
    const cls = el.classList.length ? `.${[...el.classList].join('.')}` : '';
    return `<${el.localName}${id}${cls}>`;
  };
  const isVisible = (el) => {
    const style = getComputedStyle(el);
    return style.display !== 'none' && style.visibility === 'visible' && el.getClientRects().length > 0;
  };
  const backgroundChain = (el) => {
    const chain = [];
    for (let node = el; node; node = node.parentElement) chain.push(getComputedStyle(node).backgroundColor);
    return chain;
  };
  const collapse = (text) => text.replace(/\s+/g, ' ').trim();
  const NOT_RENDERED = new Set(['style', 'script', 'svg', 'head', 'title', 'template']);
  const renderedText = (node) =>
    node.nodeType === 3
      ? node.textContent
      : node.nodeType === 1 && !NOT_RENDERED.has(node.localName.toLowerCase())
        ? [...node.childNodes].map(renderedText).join('')
        : '';

  await document.fonts.ready;

  const textElements = [];
  for (const el of [document.body, ...document.body.querySelectorAll('*')]) {
    if (el.closest('svg, style, script, template')) continue;
    const ownText = [...el.childNodes]
      .filter((node) => node.nodeType === 3)
      .map((node) => node.textContent)
      .join('');
    if (ownText.trim() === '' || !isVisible(el)) continue;
    const style = getComputedStyle(el);
    textElements.push({
      label: describeElement(el),
      text: collapse(ownText).slice(0, 40),
      color: style.color,
      fontSize: parseFloat(style.fontSize),
      fontFamily: style.fontFamily,
      backgrounds: backgroundChain(el),
    });
  }

  const pre = document.querySelector('pre');
  const code = pre?.querySelector('code');
  const preStyle = pre ? getComputedStyle(pre) : null;

  const wordmarkElements = wordmarkSelector ? [...document.querySelectorAll(wordmarkSelector)] : [];
  const familyNeedle = family ? family.toLowerCase() : null;
  const familyUsersOutsideWordmark = familyNeedle
    ? [...document.body.querySelectorAll('*')]
        .filter((el) => !wordmarkElements.some((mark) => mark === el || mark.contains(el)))
        .filter((el) => !el.closest('svg, style, script'))
        .filter((el) => getComputedStyle(el).fontFamily.toLowerCase().includes(familyNeedle))
        .map(describeElement)
    : [];

  const canvas = document.createElement('canvas');
  canvas.width = 1;
  canvas.height = 1;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const rasterise = (css) => {
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = '#010203';
    context.fillStyle = css;
    context.fillRect(0, 0, 1, 1);
    return [...context.getImageData(0, 0, 1, 1).data];
  };
  const uniqueColours = new Set(textElements.flatMap((entry) => [entry.color, ...entry.backgrounds]));
  const rasterised = {};
  for (const css of uniqueColours) rasterised[css] = rasterise(css);

  return {
    innerWidth: window.innerWidth,
    scrollWidth: document.documentElement.scrollWidth,
    status: performance.getEntriesByType('navigation')[0]?.responseStatus ?? null,
    renderedText: collapse(renderedText(document.body)),
    targets: [...document.querySelectorAll('a, button')].filter(isVisible).map((el) => {
      const rect = el.getBoundingClientRect();
      return { label: `${describeElement(el)} "${collapse(el.textContent).slice(0, 30)}"`, width: rect.width, height: rect.height };
    }),
    textElements,
    pre: pre && {
      overflowX: preStyle.overflowX,
      whiteSpace: preStyle.whiteSpace,
      fontSize: parseFloat(preStyle.fontSize),
      codeFontSize: code ? parseFloat(getComputedStyle(code).fontSize) : null,
      backgrounds: backgroundChain(pre),
    },
    pageBackgrounds: [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.documentElement).backgroundColor],
    wordmark: {
      matched: wordmarkElements.map((el) => ({ label: describeElement(el), text: el.textContent.trim() })),
      familyUsersOutsideWordmark,
    },
    fonts: [...document.fonts].map((face) => ({ family: face.family, status: face.status })),
    rasterised,
  };
}

function wordmarkInfo(name) {
  const doc = loadHtml(name);
  const face = doc.rules.find((rule) => rule.atRule === 'font-face');
  if (!face) return {};
  const family = face.declarations.find((d) => d.property === 'font-family')?.value.replace(/^["']|["']$/g, '');
  const user = doc.rules.find(
    (rule) => !rule.atRule && rule.declarations.some((d) => d.value.toLowerCase().includes(family.toLowerCase())),
  );
  return { family, wordmarkSelector: user?.selector };
}

describe('rendering in headless Chromium with mobile emulation', () => {
  let server;
  let browser;
  const measurements = new Map();

  before(async () => {
    server = await startStaticServer();
    browser = await launchChromium();
  });

  after(async () => {
    const failures = [];
    for (const close of [() => browser?.close(), () => server?.close()]) {
      try {
        await close();
      } catch (error) {
        failures.push(error);
      }
    }
    assert.deepEqual(failures, [], 'cleanup failed');
  });

  async function visit(name, width) {
    const key = `${name}@${width}`;
    if (!measurements.has(key)) {
      measurements.set(
        key,
        (async () => {
          const page = await openPage(browser, `${server.origin}${PAGES[name]}`, { width });
          try {
            const measured = await page.evaluate(measurePage, wordmarkInfo(name));
            return { ...measured, requests: page.requests, failures: page.failures, issues: page.issues, consoleErrors: page.consoleErrors };
          } finally {
            await page.close();
          }
        })(),
      );
    }
    return measurements.get(key);
  }

  for (const name of Object.keys(PAGES)) {
    for (const width of VIEWPORT_WIDTHS) {
      describe(`${name} at ${width}px (criteria 19, 20)`, () => {
        test('the emulated layout viewport is the device width', async () => {
          const measured = await visit(name, width);
          assert.equal(measured.innerWidth, width, 'viewport meta or emulation did not give a device-width layout viewport');
        });

        test('the document has no horizontal scroll', async () => {
          const measured = await visit(name, width);
          assert.ok(
            measured.scrollWidth <= width,
            `documentElement.scrollWidth ${measured.scrollWidth} exceeds viewport ${width}`,
          );
        });

        test('every link and button is at least 44x44 CSS px', async () => {
          const { targets } = await visit(name, width);
          assert.ok(targets.length > 0, 'no links or buttons found');
          const small = targets
            .filter((t) => t.width < MIN_TARGET_PX - LAYOUT_EPSILON_PX || t.height < MIN_TARGET_PX - LAYOUT_EPSILON_PX)
            .map((t) => `${t.label} is ${t.width.toFixed(1)}x${t.height.toFixed(1)}`);
          assert.deepEqual(small, []);
        });

        test('text contrast is at least 4.5:1, or 3:1 from 24px', async () => {
          const { textElements } = await visit(name, width);
          assert.ok(textElements.length > 0, 'no text-bearing elements found');
          const offenders = [];
          for (const entry of textElements) {
            const background = effectiveBackground(entry.backgrounds);
            if (!background) {
              offenders.push(`${entry.label} "${entry.text}": no opaque background-color on any ancestor`);
              continue;
            }
            const foreground = compositeOver(parseCssColour(entry.color), background);
            const ratio = contrastRatio(relativeLuminance(foreground.rgb), relativeLuminance(background.rgb));
            const required = entry.fontSize >= LARGE_TEXT_PX ? MIN_LARGE_TEXT_CONTRAST : MIN_CONTRAST;
            if (ratio < required) {
              const paint = entry.backgrounds.find((css) => parseCssColour(css).alpha > 0);
              offenders.push(
                `${entry.label} "${entry.text}": ${ratio.toFixed(2)}:1 < ${required}:1 (${entry.fontSize}px, ${entry.color} on ${paint})`,
              );
            }
          }
          assert.deepEqual(offenders, []);
        });
      });
    }
  }

  for (const width of VIEWPORT_WIDTHS) {
    describe(`index.html Go snippet at ${width}px (criterion 19)`, () => {
      test('the <pre> scrolls inside itself and does not wrap', async () => {
        const { pre } = await visit('index.html', width);
        assert.ok(pre, 'no <pre> element');
        assert.ok(['auto', 'scroll'].includes(pre.overflowX), `computed overflow-x is ${pre.overflowX}`);
        assert.equal(pre.whiteSpace, 'pre', `computed white-space is ${pre.whiteSpace}`);
      });

      test('its monospace size is at least 13px', async () => {
        const { pre } = await visit('index.html', width);
        assert.ok(pre, 'no <pre> element');
        assert.ok(pre.fontSize >= MIN_CODE_FONT_PX, `<pre> font-size ${pre.fontSize}px`);
        assert.ok(pre.codeFontSize >= MIN_CODE_FONT_PX, `<code> font-size ${pre.codeFontSize}px`);
      });
    });
  }

  describe('index.html design checks in the browser', () => {
    test('the card-back panel is darker than the page background', async () => {
      const { pre, pageBackgrounds } = await visit('index.html', 390);
      assert.ok(pre, 'no <pre> element');
      const panel = effectiveBackground(pre.backgrounds);
      const page = effectiveBackground(pageBackgrounds);
      assert.ok(panel && page, 'panel or page has no opaque background');
      assert.ok(
        relativeLuminance(panel.rgb) < relativeLuminance(page.rgb),
        `panel luminance ${relativeLuminance(panel.rgb).toFixed(4)} is not below page ${relativeLuminance(page.rgb).toFixed(4)}`,
      );
    });

    test('the wordmark is the only element using the inline font, and the font decodes', async () => {
      const { family, wordmarkSelector } = wordmarkInfo('index.html');
      assert.ok(family, 'index.html has no @font-face');
      assert.ok(wordmarkSelector, 'no rule references the font-family');
      const { wordmark, fonts } = await visit('index.html', 390);
      assert.ok(wordmark.matched.length >= 1, `selector ${wordmarkSelector} matches no element`);
      const notWordmark = wordmark.matched.filter((m) => !/^[LASIKU]+$/.test(m.text));
      assert.deepEqual(notWordmark, [], 'font is applied to text outside the subset LASIKU');
      assert.deepEqual(wordmark.familyUsersOutsideWordmark, []);
      assert.ok(fonts.length === 1 && fonts[0].status === 'loaded', `document.fonts: ${JSON.stringify(fonts)}`);
    });
  });

  for (const name of Object.keys(PAGES)) {
    describe(`${name} served with the _headers policy`, () => {
      test('loads only its own document and the favicon, with no failures or CSP violations', async () => {
        const measured = await visit(name, 390);
        const fetched = measured.requests.filter((url) => !url.startsWith('data:'));
        const allowed = new Set([`${server.origin}${PAGES[name]}`, `${server.origin}/favicon.svg`]);
        assert.deepEqual(fetched.filter((url) => !allowed.has(url)), []);
        assert.deepEqual(measured.failures, []);
        assert.deepEqual(
          measured.issues.filter((issue) => issue.code === 'ContentSecurityPolicyIssue'),
          [],
        );
        const documentUrl = `${server.origin}${PAGES[name]}`;
        assert.deepEqual(
          measured.consoleErrors.filter((entry) => entry.url !== documentUrl),
          [],
        );
      });
    });
  }

  describe('unknown paths', () => {
    test('/nope is answered with status 404 and the 404 page', async () => {
      const measured = await visit('404.html', 390);
      assert.equal(measured.status, 404);
      assert.ok(measured.renderedText.includes('Page not found'));
    });
  });

  describe('test tooling agrees with the browser', () => {
    for (const name of Object.keys(PAGES)) {
      test(`${name}: parsed rendered text equals the DOM rendered text`, async () => {
        const measured = await visit(name, 390);
        assert.equal(loadHtml(name).rendered, measured.renderedText);
      });

      test(`${name}: colour conversion matches the browser's own rasterisation`, async () => {
        const { rasterised } = await visit(name, 390);
        const entries = Object.entries(rasterised);
        assert.ok(entries.length > 0, 'no colours sampled');
        const mismatches = [];
        for (const [css, bytes] of entries) {
          const parsed = parseCssColour(css);
          if (parsed.alpha === 0) continue;
          const expected = parsed.rgb.map((channel) => channel * 255);
          const off = expected.some((channel, i) => Math.abs(channel - bytes[i]) > CHANNEL_TOLERANCE);
          if (off) mismatches.push(`${css}: parsed ${expected.map(Math.round)} vs browser ${bytes.slice(0, 3)}`);
        }
        assert.deepEqual(mismatches, []);
      });
    }
  });
});
