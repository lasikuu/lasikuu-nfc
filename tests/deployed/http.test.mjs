import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { FONT_FILES, GLOBAL_HEADERS, VCARD_CONTENT_TYPE, WOFF2_CONTENT_TYPE } from '../local/spec.mjs';
import { readPublic } from '../local/site.mjs';

const BASE = new URL(process.env.TAP_BASE_URL ?? 'https://tap.lasikuu.jp');
const REQUEST_TIMEOUT_MS = 5000;
const REDIRECT_STATUSES = [301, 302, 303, 307, 308];

async function get(url) {
  const response = await fetch(url, { redirect: 'manual', signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) });
  const body = Buffer.from(await response.arrayBuffer());
  return { response, body };
}

const at = (path) => new URL(path, BASE).href;

describe(`deployed site ${BASE.origin} (criteria 14-17)`, () => {
  describe('criterion 14: HTTPS and the root page', () => {
    test('certificate verification is not disabled for this run', () => {
      assert.notEqual(process.env.NODE_TLS_REJECT_UNAUTHORIZED, '0');
      assert.equal(BASE.protocol, 'https:', 'TAP_BASE_URL must be an https URL');
    });

    test('GET / returns 200 with no redirect and a text/html content type', async () => {
      const { response } = await get(at('/'));
      assert.equal(response.status, 200, `status ${response.status}, location ${response.headers.get('location')}`);
      assert.equal(response.headers.get('location'), null);
      assert.match(response.headers.get('content-type') ?? '', /^text\/html/i);
    });

    test('GET / serves the page in public/index.html', async () => {
      const { body } = await get(at('/'));
      assert.ok(body.equals(readPublic('index.html')), 'deployed body differs from public/index.html');
    });

    test('http:// redirects to the https root', async () => {
      const insecure = new URL('/', BASE);
      insecure.protocol = 'http:';
      const { response } = await get(insecure.href);
      assert.ok(REDIRECT_STATUSES.includes(response.status), `status ${response.status}`);
      assert.equal(new URL(response.headers.get('location'), insecure).href, at('/'));
    });
  });

  describe('criterion 15: unknown paths', () => {
    for (const path of ['/nope', '/1']) {
      test(`GET ${path} returns 404 with the body of 404.html`, async () => {
        const { response, body } = await get(at(path));
        assert.equal(response.status, 404);
        assert.ok(body.equals(readPublic('404.html')), `body of ${path} differs from public/404.html`);
      });
    }
  });

  describe('criterion 16: response headers', () => {
    for (const path of ['/', '/nope']) {
      for (const [name, expected] of Object.entries(GLOBAL_HEADERS)) {
        test(`GET ${path} carries ${name} exactly`, async () => {
          const { response } = await get(at(path));
          assert.equal(response.headers.get(name), expected);
        });
      }
    }

    test('GET /fonts/geist-400.woff2 returns 200 with Content-Type font/woff2', async () => {
      const { response } = await get(at('/fonts/geist-400.woff2'));
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('content-type'), WOFF2_CONTENT_TYPE);
    });

    for (const font of FONT_FILES) {
      test(`GET /${font} is served byte for byte as public/${font}`, async () => {
        const { body } = await get(at(`/${font}`));
        assert.ok(body.equals(readPublic(font)), `deployed ${font} differs from the repository file`);
      });
    }
  });

  describe('criterion 17: the vCard', () => {
    test('returns 200 with Content-Type text/vcard; charset=utf-8', async () => {
      const { response } = await get(at('/marko-leinikka.vcf'));
      assert.equal(response.status, 200);
      assert.equal(response.headers.get('content-type'), VCARD_CONTENT_TYPE);
    });

    test('has no Content-Disposition attachment', async () => {
      const { response } = await get(at('/marko-leinikka.vcf'));
      assert.doesNotMatch(response.headers.get('content-disposition') ?? '', /attachment/i);
    });

    test('is served byte for byte as public/marko-leinikka.vcf', async () => {
      const { body } = await get(at('/marko-leinikka.vcf'));
      assert.ok(body.equals(readPublic('marko-leinikka.vcf')), 'deployed vCard differs from the repository file');
    });
  });
});
