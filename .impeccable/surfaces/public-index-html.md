---
version: 1
slug: "public-index-html"
primary_target: "public/index.html"
related_targets: ["public/404.html"]
---

## Scope

`public/index.html` (tap.lasikuu.jp) and its sibling `public/404.html`. Visitor mode: Persuade. The visitor just met
Marko in person and tapped his NFC card holder; the one action is Save contact.

## Constraints

No JavaScript (CSP enforced). Static files only. English is the primary language; Japanese appears only as small
readings (ruby) over proper nouns. World pinned by the user: "closer to my lasikuu.jp design", lunar, professional,
darker blue. Must not read as link-in-bio, must not be over-decorated, must not be plain.

## Direction contract

THESIS: The card as one almanac page from lasikuu.jp: the rendered moon heads the page, and every fact about Marko is a measured, hairline-ruled entry. It refuses the link-in-bio stack of centred avatar plus pill buttons.

OWN-WORLD: Deep navy ink ground with cold moonlight pooling from the top; the lasikuu.jp rendered moon (true terminator, maria, rim glint) over a faint starfield; Geist for the name and headings, Geist Mono for indices, values and the moonlit instrument button; hairline ink rules; Oxanium only for the LASIKUU wordmark; Japanese only as small ruby readings.

STORY: The visitor sees the moon and a large "Marko Leinikka" with マルコ レイニッカ readings, reads "Founder, LASIKUU", "Forward-deployed engineer" and Kyoto, taps SAVE CONTACT. Below, 01 Reach lists four ways to write to him, 02 Studio says what LASIKUU is, 03 Record shows the academic record, and the page closes on "Let's connect."

FIRST VIEWPORT: Thin top bar with the Oxanium wordmark (ラシクウ reading) left and a mono "Software Solutions" right, hairline below. Rendered moon about 43% of the screen width (clamp(9rem, 43vw, 13rem)), top right, partly off the edge, glowing. Name at display scale bottom-left, directly below the moon (never over its lit limb, which would fail contrast), Founder, LASIKUU, a quieter "Forward-deployed engineer" line and the location under it, then the full-width moonlit SAVE CONTACT instrument button with an authored icon, inside the first 844 px at 390 wide.

FORM: Almanac ledger, position 4 of 7 on the grounded surface list, chosen by the user on the decision page. seed:852071cfd81866fe. World pinned by the user's steer: "Closer to my lasikuu.jp design. Also English needs to be the main choice for the language. Japanese as small addition (like small furigana on my name)."

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance

## Memorable moment

The moon arrives once on load (a short rise and glow from an already visible state) and then breathes slowly, exactly as on lasikuu.jp, with motion removed under prefers-reduced-motion.

## Unresolved

None.
