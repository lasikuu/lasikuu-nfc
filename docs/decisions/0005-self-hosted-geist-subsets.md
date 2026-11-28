# 0005 — The tap page self-hosts Geist and Geist Mono Latin subsets beside the inline Oxanium wordmark

**Status:** Proposed (supersedes ADR 0004 once accepted)
**Date:** 2026-11-28
**Deciders:** Marko Leinikka
**Proposal:** [0002 — Redesign of the tap page in the lasikuu.jp world](../proposals/0002-tap-page-redesign.md)

## Context

ADR 0004 kept every font except the wordmark on the system stack, because the brief was "very light, minimal bundle
size" and every line was bilingual, so a Latin-only web font would have mixed two typefaces on each line. It named
two triggers for revisiting: a relaxed weight budget, or Japanese coverage.

Both have changed. Marko asked for the page to be redesigned closer to lasikuu.jp, said the design "does not have to
be too minimalistic to just be smaller", with no JavaScript as the only hard limit, and made English the main
language, with Japanese only as small ruby readings over names. lasikuu.jp sets headings and body in Geist and
labels in Geist Mono, so on the system stack the two sites read as different typography.

Measured Latin subsets (woff2, 2026-11-28, from `../branding/fonts/geist/`): Geist 400 11,692 bytes, Geist 600
12,016, Geist 700 12,104, Geist Mono 500 9,652. About 45 KB in total.

## Decision

We serve Latin subsets of Geist (400, 600, 700) and Geist Mono (500) as WOFF2 files from `public/fonts/`, loaded with
`@font-face` and `font-display: swap`, and preload the three faces used in the first screen. The Oxanium wordmark
stays inline as a `data:` URI. Japanese ruby text falls back to the platform's Japanese system font. The CSP allows
`font-src 'self' data:`.

## Alternatives considered

### Keep the system stack (ADR 0004)

The smallest option, but on iOS and Android the name, headings and labels would not match lasikuu.jp, which is the
point of the redesign.

### Inline the Geist subsets as `data:` URIs

No extra requests, but about 60 KB of base64 in the HTML, which breaks criterion 3's 40,000-byte limit, cannot be
cached separately from the page, and blocks first render on the whole file.

### Geist as a single variable font

One file instead of three, but the variable subset was not smaller than the three static weights the page uses, and
the static files match lasikuu.jp's `@fontsource` setup.

## Consequences

**Accepted costs**

- About 45 KB and up to four font requests on a first visit, on event networks. The first screen renders in the
  fallback font until the preloaded faces arrive.
- iOS Lockdown Mode blocks web fonts; there the page falls back to system fonts.
- Japanese readings and Latin text use different typefaces, as on lasikuu.jp.

**Constraints created**

- `public/` gains a `fonts/` directory, and the CSP must keep `font-src 'self' data:`.
- The subsets must be regenerated (commands in the README) if the page starts using characters outside them.

**Revisit when**

- First-visit load time from Kyoto or the event venue misses criterion 18 because of the fonts.
- lasikuu.jp changes its typefaces.
