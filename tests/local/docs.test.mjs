import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { relative } from 'node:path';
import { describe, test } from 'node:test';
import { isTextBuffer, looksLikePasswordAssignment } from './secrets.mjs';
import { ROOT_DIR, readRootText, walkFiles } from './site.mjs';

const prose = (text) =>
  text
    .toLowerCase()
    .replace(/[*`_()[\]|]/g, ' ')
    .replace(/\s+/g, ' ');

const README_FACTS = {
  'Pages project is named lasikuu-tap':
    /project(?: name)?\W*(?:(?:is|called|named) )?lasikuu-tap(?![.\w-])|lasikuu-tap(?![.\w-]) (?:pages )?project/,
  'production branch is main': /production branch\W*(?:(?:is|=) ?)?main\b/,
  'framework preset is None': /framework preset\W*(?:(?:is|=) ?)?none\b/,
  'build command is empty':
    /empty build command|no build command|build command\W*(?:(?:is|left|leave it|kept|set to) )?(?:empty|blank|unset|none)\b|(?:leave|keep) (?:the )?build command (?:empty|blank)/,
  'output directory is public': /output directory\W*(?:(?:is|=) ?)?public\b/,
  'Web Analytics is off':
    /web analytics[^.\n]{0,40}\b(?:off|disabled)\b|\b(?:disable|disabled|turn(?:ed)? off|keep off|off)\b[^.\n]{0,20}web analytics/,
  'custom domain is tap.lasikuu.jp':
    /custom domain[\s\S]{0,80}tap\.lasikuu\.jp|tap\.lasikuu\.jp[\s\S]{0,80}custom domain/,
  'HE.net CNAME targets lasikuu-tap.pages.dev': /cname[\s\S]{0,120}lasikuu-tap\.pages\.dev/,
  'final TTL is 3600': /ttl[\s\S]{0,200}3600|3600[\s\S]{0,200}ttl/,
};

describe('README.md (criterion 12)', () => {
  for (const [fact, pattern] of Object.entries(README_FACTS)) {
    test(`records that ${fact}`, () => {
      const text = prose(readRootText('README.md'));
      assert.match(text, pattern);
    });
  }

  test('records the pyftsubset command for the wordmark subset', () => {
    const joined = readRootText('README.md').replace(/\\\r?\n/g, ' ');
    const line = joined.split(/\r?\n/).find((candidate) => candidate.includes('pyftsubset'));
    assert.ok(line, 'no line mentions pyftsubset');
    assert.match(line, /--text=["']LASIKU["']/);
    assert.match(line, /--flavor=woff2/);
  });

  test('states that favicon.svg and the inline mark are proprietary and excluded from any open licence', () => {
    const text = prose(readRootText('README.md'));
    const at = text.indexOf('proprietary');
    assert.ok(at >= 0, 'README does not say "proprietary"');
    const window = text.slice(Math.max(0, at - 400), at + 400);
    assert.match(window, /favicon\.svg/);
    assert.match(window, /inline/);
    assert.match(window, /licen[cs]e/);
    assert.match(window, /exclud|not covered|not licen[cs]ed|not under|reserved|must not|not be placed|except/);
  });
});

describe('AGENTS.md (criterion 13)', () => {
  test('states that the infrastructure-as-code rule does not apply', () => {
    const text = prose(readRootText('AGENTS.md'));
    assert.match(
      text,
      /(?:infrastructure[ -]as[ -]code|\biac\b)[^.]{0,120}\b(?:does not apply|do not apply|doesn't apply|is exempt|are exempt|not applicable|not required|waived)|\b(?:exempt from|waives?)\b[^.]{0,60}(?:infrastructure[ -]as[ -]code|\biac\b)/,
    );
  });

  test('justifies it with one Cloudflare Pages project', () => {
    assert.match(prose(readRootText('AGENTS.md')), /\bone cloudflare pages project\b/);
  });

  test('justifies it with one HE.net CNAME', () => {
    assert.match(prose(readRootText('AGENTS.md')), /\bone (?:he\.net |hurricane electric |dns )?cname\b/);
  });

  test('justifies it as re-creatable from the README', () => {
    assert.match(
      prose(readRootText('AGENTS.md')),
      /(?:re-?creat\w*|rebuil\w*|reproduc\w*)[^.]{0,60}readme|readme[^.]{0,60}(?:re-?creat\w*|rebuil\w*|reproduc\w*)/,
    );
  });
});

describe('no NFC tag password in the repository (criterion 24)', () => {
  test('no text file contains a password assignment', () => {
    const offenders = [];
    for (const file of walkFiles(ROOT_DIR)) {
      const buffer = readFileSync(file);
      if (!isTextBuffer(buffer)) continue;
      buffer
        .toString('utf8')
        .split(/\r?\n/)
        .forEach((line, index) => {
          if (looksLikePasswordAssignment(line)) offenders.push(`${relative(ROOT_DIR, file)}:${index + 1}`);
        });
    }
    assert.deepEqual(offenders, [], 'lines that look like a password assignment (values withheld)');
  });
});
