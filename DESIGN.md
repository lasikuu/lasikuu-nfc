---
name: tap.lasikuu.jp
description: Marko Leinikka's NFC contact card in the lasikuu.jp lunar-instrument world, in deeper blue.
colors:
  ink-950: "oklch(0.13 0.03 262)"
  ink-900: "oklch(0.16 0.035 260)"
  ink-800: "oklch(0.21 0.035 258)"
  ink-700: "oklch(0.31 0.035 258)"
  moon: "oklch(0.86 0.06 245)"
  moon-bright: "oklch(0.94 0.04 240)"
  moon-dim: "oklch(0.55 0.1 255)"
  text: "oklch(0.95 0.01 250)"
  text-muted: "oklch(0.76 0.02 250)"
typography:
  display:
    fontFamily: "Geist, Hiragino Sans, Noto Sans JP, system-ui, sans-serif"
    fontSize: "clamp(2.75rem, 12.6vw, 4.25rem)"
    fontWeight: 700
    lineHeight: 1.14
    letterSpacing: "-0.03em"
  headline:
    fontFamily: "Geist, Hiragino Sans, Noto Sans JP, system-ui, sans-serif"
    fontSize: "clamp(1.5rem, 6.6vw, 2.125rem)"
    fontWeight: 600
    lineHeight: 1.18
    letterSpacing: "-0.02em"
  body:
    fontFamily: "Geist, Hiragino Sans, Noto Sans JP, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.6
  label:
    fontFamily: "Geist Mono, ui-monospace, Menlo, monospace"
    fontSize: "0.6875rem"
    fontWeight: 500
    letterSpacing: "0.14em"
    fontFeature: "tnum"
  reading:
    fontFamily: "Hiragino Sans, Noto Sans JP, system-ui, sans-serif"
    fontSize: "0.6875rem"
    fontWeight: 400
    letterSpacing: "0.08em"
  wordmark:
    fontFamily: "Oxanium, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    letterSpacing: "0.06em"
rounded:
  control: "0.3rem"
spacing:
  gutter: "clamp(1.25rem, 5vw, 2.5rem)"
  row: "3.5rem"
  section: "clamp(3.75rem, 14vw, 5.5rem)"
components:
  button-primary:
    backgroundColor: "{colors.moon}"
    textColor: "{colors.ink-950}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: "3.5rem"
    padding: "0 1.25rem"
  button-primary-hover:
    backgroundColor: "{colors.moon-bright}"
  button-ghost:
    textColor: "{colors.text}"
    typography: "{typography.label}"
    rounded: "{rounded.control}"
    height: "3rem"
    padding: "0 1.25rem"
  ledger-row:
    textColor: "{colors.text}"
    height: "{spacing.row}"
---

# Design System: tap.lasikuu.jp

## Overview

**Creative North Star: "The Lunar Almanac"**

The page is one entry in an almanac kept at night: the lasikuu.jp world of a rendered moon treated as a precision
object, deep ink, and a strict hairline-ruled grid, pushed toward a deeper blue. It speaks in the brand's voice:
precise, nocturnal, quietly Nordic. Everything a visitor needs sits on a measured row; the only things that glow are
the moon and the one action.

English leads. Japanese appears only as small readings over names, the way furigana sits over a name on a Japanese
business card. The moon is not decoration: it is the brand's own rendered object, ported to static SVG and moving
only once on arrival and then breathing slowly.

**Key Characteristics:**

- Deep navy ink ground with moonlight pooling from the top right.
- The rendered moon (true terminator, maria, craters, rim glint) heads the page.
- Large Geist display name; Geist Mono for every label, key, index and coordinate.
- Content as a ledger: hairline rules, mono keys on the left, values on the right.
- One filled moonlight button per screen; everything else is a rule or an outline.
- No JavaScript: motion is CSS only and stops entirely under reduced motion.

## Colors

A restrained night palette: tinted blue ink neutrals and a single cold moonlight accent.

### Primary

- **Moonlight** (`moon`): the one filled control (Save contact, Back to the card), section index numbers, the row
  arrows, and the services line. **Moonlight Bright** (`moon-bright`) is its hover and pressed state and the
  selection text. **Dim Moon** (`moon-dim`) is the hover rule under a ledger row, never text.

### Neutral

- **Deep Ink** (`ink-950`): the bottom of the page gradient, the html ground, and the text on moonlight buttons.
- **Night Ink** (`ink-900`): the page ground.
- **Raised Ink** (`ink-800`): secondary text on the moonlight button (the "vCard" note).
- **Hairline Ink** (`ink-700`): every rule and outline.
- **Moon-white Text** (`text`): names, headings, values.
- **Muted Text** (`text-muted`): keys, readings, supporting copy, footer.

### Named Rules

**The One Glow Rule.** Only the moon and the primary button carry light. Nothing else gets a glow, a gradient fill
or a coloured background.

**The No Pure Values Rule.** No `#000`, `#fff`, `black` or `white` anywhere; every neutral is tinted toward hue
250 to 262.

## Typography

**Display Font:** Geist (with Hiragino Sans, Noto Sans JP, system-ui)
**Body Font:** Geist
**Label/Mono Font:** Geist Mono (with ui-monospace, Menlo, monospace)
**Wordmark:** Oxanium SemiBold, the letters of LASIKUU only

**Character:** an engineered grotesk at heavy weight for the name and statements, and a measured mono for anything
that reads as data. Japanese readings fall back to the platform's Japanese face.

### Hierarchy

- **Display** (700, clamp(2.75rem, 12.6vw, 4.25rem), 1.14): the name, and "Let's connect." at a slightly smaller
  clamp.
- **Headline** (600, clamp(1.5rem, 6.6vw, 2.125rem), 1.18): the studio statement.
- **Body** (400, 1rem, 1.6): values in rows and supporting copy, measure capped at 34rem; the role line is 1.1875rem,
  with a quieter muted line under it ("Forward-deployed engineer").
- **Label** (Geist Mono 500, 0.6875rem to 0.875rem, 0.1em to 0.18em, uppercase): section headings, row keys, the
  top-bar tag, buttons, footer. Tabular numerals.
- **Reading** (0.6875rem, or 1rem over the name, muted, left-aligned to the word, 0.3em clear of it): Japanese ruby
  over proper nouns only.

### Named Rules

**The Reading Rule.** Japanese is never a second line of copy. It is a `lang="ja"` ruby reading over a proper noun
(a name, a place, an institution), small and muted.

**The Wordmark Rule.** Oxanium sets the word LASIKUU and nothing else.

## Layout

A single column, max 40rem, with a fluid gutter (clamp(1.25rem, 5vw, 2.5rem)). The hero reserves the moon's full
height above the name so text never sits on the lit limb; the moon sits top right at clamp(9rem, 43vw, 13rem), partly off the
edge, clipped by the viewport. Sections follow at clamp(3.75rem, 14vw, 5.5rem). Rows are at least 3.5rem tall. The
first screen at 390 × 844 always holds the bar, the moon, the name, the role and the primary button. Below 22rem,
ledger entries with a long key stack the key under the value.

### Named Rules

**The Ledger Rule.** Every fact is a row: a mono key (with a small stroke icon on contact and studio rows), a value,
an optional arrow, a hairline below. Secondary facts, such as certifications, sit as a quieter list inside one row. Sections open
with a mono index and name in one heading line whose rule runs to the right edge.

## Elevation & Depth

Flat surfaces separated by hairlines. Depth comes from light, not from layered cards: the moonlight pooling at the
top of the page, the moon's own glow, and one soft offset shadow under the primary button.

### Shadow Vocabulary

- **Moonlit lift** (`box-shadow: 0 12px 32px -14px oklch(0.86 0.06 245 / 0.6)`): under the primary button at rest.
- **Moonlit lift, hover** (`box-shadow: 0 0 0 1px var(--moon-bright) inset, 0 14px 40px -12px oklch(0.86 0.06 245 /
  0.75)`): on hover-capable devices only.

## Shapes

Square and ruled. Controls have barely softened corners (0.3rem). Rows and sections have no corners at all, only
1px hairlines. The only round forms are the moon and the mark.

## Components

### Buttons

- **Shape:** barely softened (0.3rem).
- **Primary:** moonlight fill, deep-ink mono label in uppercase, an authored stroke icon on the left, 3.5rem tall,
  full width.
- **Hover / Focus / Pressed:** hover brightens to Moonlight Bright with the lift shadow, only under
  `@media (hover: hover)`; pressed moves down 1px; focus is a 2px Moonlight Bright outline 3px out; tap highlight off.
- **Ghost:** hairline outline, text-colour mono label, moonlight icon; the border turns moonlight on hover or press.

### Ledger rows

- **Style:** grid of a 6.25rem mono key (a 1rem Lucide stroke icon, 1.5 stroke, then the label), a body value, and a
  moonlight arrow; hairline below.
- **States:** hover (hover-capable only) brightens the value, tints the rule Dim Moon and nudges the arrow up-right;
  pressed brightens the value; focus uses the shared outline.

### Navigation

A thin top bar, at least 4.5rem tall, with a hairline below: the mark and the Oxanium wordmark with its ラシクウ
reading on the left, a muted mono tag on the right. No links.

### The rendered moon

A static SVG port of lasikuu.jp's moon component at phase 0.62 (waning gibbous): spherical shading, soft maria,
five craters, earthshine on the dark side, a faint limb and a rim glint. Its blur filters use sRGB interpolation.
It rises once on load (1.8s, expo-out, from 1.5rem lower and 60% brightness) and then breathes (9s); the glow
breathes with it for three cycles and a few stars twinkle six times, then both rest, so an open page stops
repainting. The 404 page uses the new moon: the dark face only, with no glint.

## Do's and Don'ts

### Do:

- **Do** keep text off the moon's lit side; reserve its full height above the name.
- **Do** give every link and button at least 44 × 44 px, and gate hover styles behind `@media (hover: hover)`.
- **Do** stop every animation under `prefers-reduced-motion: reduce`.
- **Do** keep Japanese as `lang="ja"` ruby readings over proper nouns.

### Don't:

- **Don't** add JavaScript; the CSP forbids it.
- **Don't** put a small label above a heading; the section heading line carries its own index.
- **Don't** add a second filled button to a screen, or glow to anything but the moon and the primary button.
- **Don't** use Oxanium beyond the wordmark, or any face outside Geist, Geist Mono and the Japanese system fallback.
- **Don't** use `#000`, `#fff`, em dashes or `!` in rendered text.
