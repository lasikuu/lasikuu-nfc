import assert from 'node:assert/strict';
import { after, before, describe, test } from 'node:test';
import { launchChromium, openPage, startStaticServer } from './browser.mjs';
import { compositeOver, contrastRatio, effectiveBackground, parseCssColour, relativeLuminance } from './colour.mjs';
import { loadHtml } from './document.mjs';
import {
  FIRST_SCREEN_HEIGHT,
  FIRST_SCREEN_WIDTH,
  FONT_FILES,
  GLOBAL_HEADERS,
  LARGE_TEXT_PX,
  MIN_CONTRAST,
  MIN_LARGE_TEXT_CONTRAST,
  MIN_TARGET_PX,
  VCARD_HREF,
  VIEWPORT_WIDTHS,
  WOFF2_CONTENT_TYPE,
  WORDMARK_LETTERS,
} from './spec.mjs';

const PAGES = { 'index.html': '/', '404.html': '/nope' };
const LAYOUT_EPSILON_PX = 0.01;
const CHANNEL_TOLERANCE = 2;

async function measurePage({ wordmarkSelector, family, vcardHref }) {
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

  document.body.getBoundingClientRect();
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

  const saveContact = [...document.querySelectorAll('a')].find(
    (el) => el.getAttribute('href') === vcardHref && collapse(el.textContent).includes('Save contact'),
  );
  const saveContactBottom = saveContact ? saveContact.getBoundingClientRect().bottom + window.scrollY : null;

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
    saveContactBottom,
    wordmark: {
      matched: wordmarkElements.map((el) => ({ label: describeElement(el), text: el.textContent.trim() })),
      familyUsersOutsideWordmark,
    },
    fonts: [...document.fonts].map((face) => ({ family: face.family, status: face.status })),
    rasterised,
  };
}

async function measureMotion() {
  document.body.getBoundingClientRect();
  await document.fonts.ready;
  return {
    reduceMatches: matchMedia('(prefers-reduced-motion: reduce)').matches,
    animations: document.getAnimations().map((animation) => animation.animationName ?? animation.transitionProperty ?? 'unnamed'),
  };
}

function wordmarkInfo(name) {
  const doc = loadHtml(name);
  const face = doc.rules.find(
    (rule) => rule.atRule === 'font-face' && rule.declarations.some((d) => /data:/i.test(d.value)),
  );
  if (!face) return { vcardHref: VCARD_HREF };
  const family = face.declarations.find((d) => d.property === 'font-family')?.value.replace(/^["']|["']$/g, '');
  const user = doc.rules.find(
    (rule) => !rule.atRule && rule.declarations.some((d) => d.value.toLowerCase().includes(family.toLowerCase())),
  );
  return { family, wordmarkSelector: user?.selector, vcardHref: VCARD_HREF };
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

  async function visit(name, width, { reducedMotion = false } = {}) {
    const key = `${name}@${width}${reducedMotion ? ':reduced-motion' : ''}`;
    if (!measurements.has(key)) {
      measurements.set(
        key,
        (async () => {
          const page = await openPage(browser, `${server.origin}${PAGES[name]}`, { width, reducedMotion });
          try {
            if (reducedMotion) return await page.evaluate(measureMotion);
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

        test('every font face in document.fonts is loaded, with no failed requests or CSP violations', async () => {
          const measured = await visit(name, width);
          const declared = loadHtml(name).rules.filter((rule) => rule.atRule === 'font-face').length;
          assert.equal(measured.fonts.length, declared, `document.fonts: ${JSON.stringify(measured.fonts)}`);
          assert.deepEqual(
            measured.fonts.filter((face) => face.status !== 'loaded'),
            [],
            'faces that did not reach status loaded',
          );
          const fetched = measured.requests.filter((url) => !url.startsWith('data:'));
          const allowed = new Set([
            `${server.origin}${PAGES[name]}`,
            `${server.origin}/favicon.svg`,
            ...FONT_FILES.map((font) => `${server.origin}/${font}`),
          ]);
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

        test('no animation runs with prefers-reduced-motion: reduce', async () => {
          const measured = await visit(name, width, { reducedMotion: true });
          assert.equal(measured.reduceMatches, true, 'prefers-reduced-motion: reduce was not emulated');
          assert.deepEqual(measured.animations, [], 'document.getAnimations() is not empty');
        });
      });
    }
  }

  describe(`index.html at ${FIRST_SCREEN_WIDTH}x${FIRST_SCREEN_HEIGHT} (criterion 19)`, () => {
    test('the bottom edge of the Save contact link is within the first screen', async () => {
      const { saveContactBottom } = await visit('index.html', FIRST_SCREEN_WIDTH);
      assert.notEqual(saveContactBottom, null, 'no link to the vCard with the text Save contact');
      assert.ok(
        saveContactBottom <= FIRST_SCREEN_HEIGHT,
        `Save contact bottom edge is at ${saveContactBottom.toFixed(1)}px, below ${FIRST_SCREEN_HEIGHT}px`,
      );
    });
  });

  describe('index.html wordmark font in the browser', () => {
    test('the wordmark is the only element using the inline font, and it holds only letters of LASIKU', async () => {
      const { family, wordmarkSelector } = wordmarkInfo('index.html');
      assert.ok(family, 'index.html has no data: @font-face');
      assert.ok(wordmarkSelector, 'no rule references the font-family');
      const { wordmark } = await visit('index.html', FIRST_SCREEN_WIDTH);
      assert.ok(wordmark.matched.length >= 1, `selector ${wordmarkSelector} matches no element`);
      const notWordmark = wordmark.matched.filter((m) => !WORDMARK_LETTERS.test(m.text));
      assert.deepEqual(notWordmark, [], 'font is applied to text outside the subset LASIKU');
      assert.deepEqual(wordmark.familyUsersOutsideWordmark, []);
    });
  });

  describe('static test server', () => {
    test('serves a font file as font/woff2 with the _headers policy', async () => {
      const response = await fetch(`${server.origin}/${FONT_FILES[0]}`);
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('content-type'), WOFF2_CONTENT_TYPE);
      for (const [name, expected] of Object.entries(GLOBAL_HEADERS)) {
        assert.equal(response.headers.get(name), expected, name);
      }
      assert.equal((await response.arrayBuffer()).byteLength > 0, true);
    });
  });

  describe('unknown paths', () => {
    test('/nope is answered with status 404 and the 404 page', async () => {
      const measured = await visit('404.html', FIRST_SCREEN_WIDTH);
      assert.equal(measured.status, 404);
      assert.ok(measured.renderedText.includes('Page not found'));
    });
  });

  describe('test tooling agrees with the browser', () => {
    for (const name of Object.keys(PAGES)) {
      test(`${name}: parsed rendered text equals the DOM rendered text`, async () => {
        const measured = await visit(name, FIRST_SCREEN_WIDTH);
        assert.equal(loadHtml(name).rendered, measured.renderedText);
      });

      test(`${name}: colour conversion matches the browser's own rasterisation`, async () => {
        const { rasterised } = await visit(name, FIRST_SCREEN_WIDTH);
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
