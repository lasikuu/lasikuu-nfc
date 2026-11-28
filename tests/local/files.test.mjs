import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import {
  FONT_DIRECTORY,
  FONT_FILES,
  HEADERS_FILE,
  MAX_FONT_BYTES,
  PUBLIC_FILES,
  REDIRECTS_FALLBACK,
  VCARD_LINES,
  WOFF2_MAGIC,
} from './spec.mjs';
import { decodeUtf8Strict, listPublic, readPublic } from './site.mjs';

const MAX_PHYSICAL_LINE_OCTETS = 75;
const CRLF = Buffer.from('\r\n');

function physicalLines(bytes) {
  const lines = [];
  let start = 0;
  for (;;) {
    const index = bytes.indexOf(CRLF, start);
    if (index === -1) break;
    lines.push(bytes.subarray(start, index));
    start = index + CRLF.length;
  }
  return { lines, remainder: bytes.subarray(start) };
}

describe('public/ contents (criterion 1)', () => {
  test('contains exactly the specified files and only the fonts/ directory', () => {
    const entries = listPublic();
    const directories = entries.filter((entry) => !entry.isFile).map((entry) => entry.name);
    assert.deepEqual(directories, [FONT_DIRECTORY]);
    const files = entries.filter((entry) => entry.isFile).map((entry) => entry.name);
    assert.deepEqual(
      files.filter((name) => name !== '_redirects'),
      [...PUBLIC_FILES].sort(),
    );
  });

  for (const font of FONT_FILES) {
    test(`${font} is a WOFF2 file of at most ${MAX_FONT_BYTES} bytes`, () => {
      const bytes = readPublic(font);
      assert.equal(bytes.subarray(0, 4).toString('latin1'), WOFF2_MAGIC, 'file does not start with wOF2');
      assert.ok(bytes.length <= MAX_FONT_BYTES, `${bytes.length} bytes exceeds ${MAX_FONT_BYTES}`);
    });
  }

  test('a _redirects file is only the documented temporary content fallback', (t) => {
    const present = listPublic().some((entry) => entry.name === '_redirects');
    if (!present) {
      t.diagnostic('no _redirects file present');
      return;
    }
    const content = decodeUtf8Strict(readPublic('_redirects')).replace(/\r?\n$/, '');
    assert.equal(content, REDIRECTS_FALLBACK);
  });
});

describe('_headers (literal, Design > Headers)', () => {
  test('equals the specified block with LF line endings', () => {
    const text = decodeUtf8Strict(readPublic('_headers'));
    assert.ok(!text.includes('\r'), '_headers must not contain CR characters');
    assert.ok(
      text === HEADERS_FILE || text === `${HEADERS_FILE}\n`,
      `_headers differs from the specified block.\n--- actual ---\n${text}\n--- expected ---\n${HEADERS_FILE}`,
    );
  });
});

describe('marko-leinikka.vcf (criterion 11)', () => {
  test('is valid UTF-8 without a BOM', () => {
    const bytes = readPublic('marko-leinikka.vcf');
    decodeUtf8Strict(bytes);
    assert.notDeepEqual([...bytes.subarray(0, 3)], [0xef, 0xbb, 0xbf], 'file starts with a UTF-8 BOM');
  });

  test('every line, including END:VCARD, is terminated by CRLF and nothing else', () => {
    const bytes = readPublic('marko-leinikka.vcf');
    assert.ok(bytes.length > 0, 'file is empty');
    const { lines, remainder } = physicalLines(bytes);
    assert.equal(remainder.length, 0, 'file must end with CRLF');
    for (const line of lines) {
      assert.ok(
        !line.includes(0x0a) && !line.includes(0x0d),
        `bare CR or LF inside a line: ${JSON.stringify(line.toString())}`,
      );
    }
  });

  test('has no physical line longer than 75 octets', () => {
    const { lines } = physicalLines(readPublic('marko-leinikka.vcf'));
    const tooLong = lines
      .filter((line) => line.length > MAX_PHYSICAL_LINE_OCTETS)
      .map((line) => `${line.length} octets: ${line.toString()}`);
    assert.deepEqual(tooLong, []);
  });

  test('folding never starts with a continuation line and never splits a character', () => {
    const { lines } = physicalLines(readPublic('marko-leinikka.vcf'));
    assert.ok(lines.length > 0 && lines[0][0] !== 0x20 && lines[0][0] !== 0x09, 'first line is a continuation');
    for (const line of lines) decodeUtf8Strict(line);
  });

  test('unfolded content equals the specified lines, in order, with nothing else', () => {
    const { lines } = physicalLines(readPublic('marko-leinikka.vcf'));
    const logical = [];
    for (const line of lines) {
      const isContinuation = line[0] === 0x20 || line[0] === 0x09;
      if (isContinuation && logical.length > 0) {
        logical[logical.length - 1] = Buffer.concat([logical[logical.length - 1], line.subarray(1)]);
      } else {
        logical.push(line);
      }
    }
    assert.deepEqual(
      logical.map((line) => decodeUtf8Strict(line)),
      VCARD_LINES,
    );
  });
});
