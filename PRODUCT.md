# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

People Marko Leinikka has just met in person, at AWS re:Invent 2026 in Las Vegas and afterwards mostly at events
in Japan. They tap his NFC card holder with their phone while still in the conversation, often on congested
event Wi-Fi or cellular. Many read Japanese, many read English, some both.

## Product Purpose

`tap.lasikuu.jp` is the page an NFC tag opens. Within a second or two the visitor knows who they just met and
can save him as a contact in one tap. Reaching him directly, and reading more about LASIKUU, are secondary.
Success is a saved contact.

## Positioning

A personal contact card for the founder of LASIKUU, an independent software studio in Kyoto. It replaces
sending people to the full marketing site, which is heavy, slow from Japan, and built for laptop reading.

## Operating Context

- Opened on a phone held in one hand, mid-conversation, standing, often in bright or mixed venue light.
- iPhone shows a notification first and opens Safari when tapped; Android opens the browser directly.
- "Save contact" serves a vCard; iOS Safari opens the contact import sheet, Android downloads the file.

## Capabilities and Constraints

- Static files in `public/` deployed as-is by Cloudflare Pages. No build step, no client JavaScript, no
  Functions or Workers. The CSP enforces no scripts.
- Small page weight: each HTML file at most 14,000 bytes gzipped.
- No limit on page weight beyond the existing criteria; the user does not want it minimal only to be smaller.
- English is the main language, `<html lang="en">`. Japanese appears only as small `lang="ja"` readings over
  proper nouns, like furigana. Simple words such as Founder stay untranslated.
- Contact channels: Email, LinkedIn, GitHub, Telegram, plus a link to lasikuu.jp. LINE is no longer offered.
- Secondary content may be condensed or collapsed. The Go snippet from the card back is no longer required
  as readable code; it may survive only as a large background design element. The "Glass Moon" line is
  removed.
- No phone number, no photo, no analytics, no privacy-policy link.

## Brand Commitments

- The 月 LASIKUU mark (proprietary, never under an open licence) and the Oxanium LASIKUU wordmark must stay.
- Voice: precise, nocturnal, quietly Nordic. No em dashes and no exclamation marks in rendered text.
- The page follows the lasikuu.jp design: lunar, professional, in a darker blue (the user's direction).

## Evidence on Hand

- The paper business card's copy, reused verbatim except the title (代表・CEO on paper; Founder and Forward-deployed engineer on the
  page, Founder & Technical Consultant in the vCard): name, 京都・Kyoto, the services line,
  the tagline "Solving complex challenges with tailored software solutions." / "Let's connect.", academics.
- `public/marko-leinikka.vcf`, `public/favicon.svg` and the inline mark.
- No testimonials, clients or numbers are used on this page.

## Product Principles

1. The contact is saved before anything else competes for attention.
2. Every byte and round trip is felt on event networks; the page stays tiny and self-contained.
3. English leads; Japanese readings make the names pronounceable for Japanese visitors.
4. The build quality is the proof of the studio's craft.

## Accessibility & Inclusion

Text contrast at least 4.5:1 (3:1 from 24 px), every link and button at least 44×44 CSS px, no horizontal
scroll at 320 px.
