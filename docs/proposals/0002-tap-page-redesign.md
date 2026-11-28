# 0002: Redesign of the tap page in the lasikuu.jp world

**Status:** Proposed. The design decisions below are Marko Leinikka's, made in the 2026-11-28 design rounds; this
written spec awaits his acceptance.
**Date:** 2026-11-28
**Amends:** [0001: NFC tap contact page](0001-nfc-tap-contact-page.md). Everything in 0001 not changed here still holds:
hosting, DNS, the vCard (except its title, now `TITLE:Founder & Technical Consultant`), the NFC procedure, the
deployed and manual criteria.

## Problem

The first page shipped as a compact bilingual card. Marko wants it redesigned:

- closer to the lasikuu.jp design: lunar, professional, a darker blue;
- English as the main language, with Japanese only as a small reading over names (like furigana);
- simple words such as Founder left untranslated;
- the Go snippet, the LINE link and the "Glass Moon" line removed;
- not stripped down only to save bytes. The one hard limit is no JavaScript.

## Decisions

- **D6. World:** the lasikuu.jp lunar-instrument world: deep navy ink, the rendered moon, hairline rules, Geist and
  Geist Mono, the Oxanium wordmark. The page is laid out as an almanac ledger: the moon heads the page, then the name
  and Save contact, then numbered sections 01 Reach, 02 Studio, 03 Record, and a closing "Let's connect."
- **D7. Language:** `<html lang="en">`. Japanese appears only as `<ruby>` readings over proper nouns, each marked
  `lang="ja"`: ラシクウ over LASIKUU, マルコ over Marko, レイニッカ over Leinikka, 京都 over Kyoto, 京都大学 over
  Kyoto University, ヘルシンキ大学 over University of Helsinki.
- **D8. Fonts:** Geist (400, 600, 700) and Geist Mono (500) as Latin subsets served from `public/fonts/`, plus the
  inline Oxanium wordmark subset. This supersedes ADR 0004 (see ADR 0005).
- **D9. Content removed:** the Go snippet, the LINE link, the "Glass Moon" lines, and the Japanese duplicates of the
  English copy.

## Page content (`index.html`)

In order:

1. **Top bar:** the LASIKUU mark (inline SVG) and the Oxanium wordmark `LASIKUU` with the reading ラシクウ; on the
   right, `Software Solutions`.
2. **Hero:** the rendered moon (inline SVG, decorative); `<h1>` `Marko Leinikka` with readings マルコ and レイニッカ;
   `Founder, LASIKUU`; the location `Kyoto, Japan / Helsinki, Finland` with the reading 京都 over Kyoto, Helsinki
   shown as the secondary location; the primary action `Save contact` linking to `/marko-leinikka.vcf`.
3. **01 Reach:** Email `contact@lasikuu.jp`, LinkedIn `marko-leinikka`, GitHub `CrescentKohana`, Telegram `@lasikuu`,
   in that order, each a full-width row link with a small stroke icon (Lucide, ISC).
4. **02 Studio:** `Solving complex challenges with tailored software solutions.` as the section's statement, then
   `Independent software studio based in Kyoto, Japan.`, `consult · design · develop · support`, a Languages row
   (`English, Japanese, Finnish`), and a row link to lasikuu.jp.
5. **03 Record:** `Kyoto University` (京都大学), `Special Auditor`; `University of Helsinki` (ヘルシンキ大学),
   `Computer Science`; a speaking entry, `AWS Amplify Conference 2026` linking to
   `https://aws-amplify-jp.github.io/conference/2026/`, with the talk title in English (`Keeping the “why” with ADRs:
   a pharmacy web questionnaire built on AWS Amplify`) and the key `Speaker`; then, smaller and quieter, Certifications: JLPT N1, AWS Certified Security – Specialty (SCS-C03),
   AWS Certified Solutions Architect – Associate (SAA-C03), AWS Certified Developer – Associate (DVA-C02), AWS
   Certified AI Business Strategist (AIB-C01), each exam code set small beside its name.
6. **Close:** `Let's connect.` with a second link to `mailto:contact@lasikuu.jp`.
7. **Footer:** `© LASIKUU` and `35.0116°N 135.7681°E`.

`404.html` shows `Page not found` with the reading-sized Japanese `ページが見つかりません` (`lang="ja"`) and a link
to `/`, in the same world.

## Acceptance criteria

These replace 0001's criteria 1 to 10, 16 and 19. Criteria 11 to 15, 17, 18 and 20 to 24 are unchanged.

Files:

1. `public/` contains exactly `index.html`, `404.html`, `marko-leinikka.vcf`, `favicon.svg`, `_headers`, and
   `fonts/geist-400.woff2`, `fonts/geist-600.woff2`, `fonts/geist-700.woff2`, `fonts/geist-mono-500.woff2`. The only
   exception is a temporary `_redirects` while the content fallback is live. Each font file is a valid WOFF2 file
   (starts with the bytes `wOF2`) of at most 16,000 bytes.
2. Neither HTML file matches, case-insensitively, `<script`, an attribute matching `\son[a-z]+=`, or `javascript:`.
3. Each HTML file is at most 14,000 bytes after `gzip -9` and at most 40,000 bytes raw.
4. Subresource fetches (any `src` attribute, any `<link>` `href`, any CSS `url()`, except values starting with
   `data:` or `#`) in either HTML file are only `/favicon.svg` (from `<link rel="icon">`) and files under `/fonts/`
   that exist in `public/fonts/`. A `<link rel="preload">` for a font has `as="font"`, `type="font/woff2"` and
   `crossorigin`.
5. Both HTML files have `<meta charset="utf-8">`, `<meta name="viewport" content="width=device-width,
   initial-scale=1">`, and the titles `Marko Leinikka · LASIKUU` (`index.html`) and `404 · LASIKUU` (`404.html`).
6. The rendered text of `index.html` (definition as in 0001) contains every one of: `LASIKUU`, `ラシクウ`,
   `Software Solutions`, `Marko`, `マルコ`, `Leinikka`, `レイニッカ`, `Founder, LASIKUU`, `Kyoto`, `京都`, `Save contact`,
   `Reach`, `Email`, `contact@lasikuu.jp`, `LinkedIn`, `marko-leinikka`, `GitHub`, `CrescentKohana`, `Telegram`,
   `@lasikuu`, `Studio`, `Independent software studio based in Kyoto, Japan.`, `consult · design · develop · support`,
   `Solving complex challenges with tailored software solutions.`, `lasikuu.jp`, `Record`, `Kyoto University`,
   `京都大学`, `Special Auditor`, `University of Helsinki`, `ヘルシンキ大学`, `Computer Science`, `Let's connect.`
   (ASCII apostrophe), `© LASIKUU`, `35.0116°N 135.7681°E`. These markers appear in this order:
   `Software Solutions`, `Leinikka`, `Save contact`, `Reach`, `Studio`, `Record`, `Let's connect.`, `35.0116°N`.
   It contains none of `Glass Moon`, `ガラスの月`, `LINE`, `chan struct`.
7. Links in `index.html`:
   - the first occurrences of these `href` values appear in this order: `/marko-leinikka.vcf`,
     `mailto:contact@lasikuu.jp`, `https://www.linkedin.com/in/marko-leinikka/`, `https://github.com/CrescentKohana`,
     `https://t.me/lasikuu`, `https://lasikuu.jp/?utm_source=tap&utm_medium=nfc`;
   - no `href` in either HTML file points at `lin.ee` or `https://lasikuu.jp/privacy-policy`;
   - the root element of both files is `<html lang="en">`;
   - each Japanese string listed in criterion 6, and `ページが見つかりません` in `404.html`, sits inside an element whose
     nearest `lang` ancestor is `ja`, inside an `<rt>` in `index.html`;
   - the `<h1>` of `index.html` contains `Marko` and `Leinikka`.
8. Brand rules:
   - the rendered text of both HTML files contains no `—` (U+2014) and no `!`;
   - the CSS of both files defines these custom properties with exactly these values:
     `--ink-950: oklch(0.13 0.03 262)`, `--ink-900: oklch(0.16 0.035 260)`, `--ink-800: oklch(0.21 0.035 258)`,
     `--ink-700: oklch(0.31 0.035 258)`, `--moon: oklch(0.86 0.06 245)`, `--moon-bright: oklch(0.94 0.04 240)`,
     `--moon-dim: oklch(0.55 0.1 255)`, `--text: oklch(0.95 0.01 250)`, `--text-muted: oklch(0.76 0.02 250)`;
   - no colour-valued declaration (as defined in 0001) is `#000`, `#000000`, `#fff`, `#ffffff`, `black` or `white`.
9. Fonts:
   - `index.html` has exactly one `@font-face` whose `src` is a `data:font/woff2;base64,` URI; its `font-family` is
     referenced only by the wordmark element's rule, and the wordmark element's text is only letters of `LASIKU`;
   - every other `@font-face` in either file has `font-family` `Geist` or `Geist Mono` and a single
     `url("/fonts/<name>.woff2") format("woff2")` source naming one of the four font files;
   - monospace stacks include the fallback `ui-monospace, Menlo, monospace`.
10. The rendered text of `404.html` contains `Page not found` and `ページが見つかりません`, and it has an `<a>` whose
    `href` is `/`.

Deployed:

16. Responses for `/` and `/nope` carry `Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline';
    font-src 'self' data:; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'`,
    `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` and `X-Robots-Tag: noindex`.
    `/fonts/geist-400.woff2` returns 200 with `Content-Type: font/woff2`.

Rendering (headless Chromium, mobile emulation):

19. At 320 px and 390 px wide:
    - the document has no horizontal scroll;
    - every link and button is at least 44×44 CSS px;
    - every font face in `document.fonts` reaches status `loaded`, with no failed requests and no CSP violations;
    - at 390×844 the bottom edge of the Save contact link is within the first 844 px of the page;
    - with `prefers-reduced-motion: reduce` emulated, `document.getAnimations()` is empty.

20. Body text contrast at least 4.5:1, text 24 px or larger at least 3:1 (unchanged).

## Out of scope

Unchanged from 0001, except that animation and the rendered moon are now in scope (D6), done in CSS and SVG only.
