# 0004 — The tap page uses system fonts, with only the wordmark in an inline Oxanium subset

**Status:** Accepted
**Date:** 2026-11-28
**Deciders:** Marko Leinikka
**Proposal:** [0001 — NFC tap contact page at tap.lasikuu.jp](../proposals/0001-nfc-tap-contact-page.md)

## Context

The brand system (`lasikuu.jp/DESIGN.md`) sets Oxanium for the wordmark, Geist Sans for headings and
body, and Geist Mono for data and labels. The tap page's brief is "very light, no JS, minimal bundle
size", and every line on the page is bilingual Japanese and English.

Measured subsets (woff2, 2026-11-28):

- Oxanium SemiBold, letters of "LASIKUU" only: 1,272 bytes.
- Geist Regular, Latin only: 9,280 bytes.
- Geist Mono Regular, Latin only: 9,164 bytes.

The Geist subsets cover no Japanese.

## Decision

We embed the Oxanium wordmark subset as an inline base64 `@font-face` used only by the wordmark. All
other text uses the platform's system fonts: Hiragino Sans or SF on iOS, Noto Sans CJK or Roboto on
Android, and `ui-monospace` for monospace. The page makes no font requests.

## Alternatives considered

### Geist and Geist Mono as Latin subsets, as in DESIGN.md

These would add about 18 KB and one or two requests, roughly doubling page weight. Each line would
still mix two typefaces, because the Japanese half falls back to the system font anyway.

### No web font at all, wordmark included

It saves 1.7 KB, but loses the one typographic element that identifies LASIKUU. Oxanium is the existing
identity, kept by PRODUCT.md.

## Consequences

**Accepted costs**

- The page's body and code typography differs from lasikuu.jp and varies by platform.
- iOS Lockdown Mode blocks web fonts, so there the wordmark falls back to a system font.

**Constraints created**

- No font files, no external font requests, and at most one `@font-face` (a `data:` URI) on the page.
- The wordmark subset must be regenerated (command in the README) if the wordmark's letters change.

**Revisit when**

- A Geist build with Japanese coverage becomes available at a size comparable to the page itself.
- The page's weight budget is relaxed.
