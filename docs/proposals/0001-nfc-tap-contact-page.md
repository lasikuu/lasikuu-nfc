# 0001 — NFC tap contact page at tap.lasikuu.jp

**Status:** Accepted (2026-11-28, by Marko Leinikka)
**Date:** 2026-11-28
**Author:** Drafted by the agent for Marko Leinikka (decision owner)

## Problem

When someone meets Marko in person, the only way to get LASIKUU's details onto their phone is the
paper card's QR code. That code opens `https://lasikuu.jp/?utm_source=bcard&utm_medium=qr&utm_campaign=1`:
the full marketing homepage, which is 80,848 bytes of HTML (measured 2026-11-28) plus a JavaScript bundle,
built for a founder reading on a laptop. From Kyoto, its first byte takes about 0.92 s because the
server is in Helsinki.

That homepage does not give a person standing in a conversation the thing they need. They need to know,
within a second or two on a congested event network, who they just met, and to be left with a lasting
way to reach him. There is no one-tap way to save Marko as a contact. The back of the card
(tagline, academics) exists only on paper.

Marko has ten unwritten NTAG215 NFC stickers. The first will go on his cloth business-card holder, which he
will hold out to people at AWS re:Invent 2026 (Las Vegas, 30 Nov – 4 Dec 2026) and at later events,
mostly in Japan. Today nothing exists for a tag to point to.

## Constraints

Fixed (requirements or Marko's decisions):

- **Deadline:** live and verified before re:Invent opens on 30 Nov 2026 (Pacific time), which is
  1 Dec early morning in Japan. That leaves about two days.
- **No client-side JavaScript** and a minimal page weight.
- **v1 is one page** at the base URL, `https://tap.lasikuu.jp/`. The card-holder tag holds exactly that
  URL, with no per-tag ID.
- **Tap counting is deferred to the per-tag work** (see "Later: per-tag URLs"). v1 does not count taps
  and makes no change to the Helsinki server.
- **Future per-tag URLs** will be `https://tap.lasikuu.jp/1` to `/10`, with **no leading zeros**. This is
  recorded here so v1 does not block it; v1 does not build it.
- **Tags:** NTAG215, 504 bytes of user memory, plain stickers (not on-metal). They are protected with a
  write password and **not** permanently locked, so the card-holder tag can be rewritten once per-tag
  URLs exist.
- **Content:** bilingual on one page, Japanese and English side by side as on the card. The page must
  cover four things: save contact, reach Marko directly, understand LASIKUU, and the back of the card.
- **Contact channels:**
  - Email `contact@lasikuu.jp`
  - LinkedIn `https://www.linkedin.com/in/marko-leinikka/`
  - GitHub `https://github.com/CrescentKohana`
  - LINE `https://lin.ee/qXW81U0`
  - Telegram (business) `https://t.me/lasikuu`
- **Hostname and DNS:**
  - The hostname is `tap.lasikuu.jp`.
  - The `lasikuu.jp` zone is on Hurricane Electric DNS (`ns1–5.he.net`).
  - There are no CAA records, `tap.lasikuu.jp` does not resolve today, and there is no wildcard record.
- **HTTPS:** the tag holds an `https://` URL, so the host must serve valid HTTPS for `tap.lasikuu.jp`.
  `lasikuu.jp` also sends HSTS with `includeSubdomains`, which binds browsers that have visited it before.
- **Hosting setup:**
  - Deploy is through Cloudflare Pages Git integration from GitHub, as Marko already does for two other
    sites.
  - Infrastructure is **exempt from the IaC rule** in this repository (Marko's decision). The override
    lives in this repository's `AGENTS.md`.
- **Theme:** dark, following lasikuu.jp and the card's back.
- **Privacy policy:** no change to `lasikuu.jp/privacy-policy`, and the page does not link to it (Marko's decision).
- **Audience location:** Las Vegas next week, mostly Japan afterwards.
  - Las Vegas → Helsinki is about 148 ms round trip, datacentre to datacentre (WonderNetwork, 2026-11-23).
  - Kyoto → Helsinki measured about 305 ms TCP connect and 0.92 s to first byte.
  - Kyoto → a Cloudflare Pages site measured 21 ms connect and 65 ms to first byte.
- **Phones:**
  - iPhone background tag reading only acts on NDEF **URI** records. It shows a notification, and the
    visitor taps it to open Safari.
  - Android opens URI records directly in the browser.
- **Brand:**
  - `lasikuu.jp/DESIGN.md` and `PRODUCT.md`: the dark ink and moonlight OKLCH palette, no `#000` or `#fff`,
    Oxanium for the wordmark only, the "precise, nocturnal, quietly Nordic" voice, and no em dashes or
    exclamation marks.
  - The LASIKUU mark is proprietary and must not be placed under an open licence.

Brand fonts beyond the wordmark are dropped for weight (decision D2).

## Options considered

All options serve the **same page** (see Design). They differ in where it is hosted and what that costs.
Option D is the smallest change.

### A. Static files on Cloudflare Pages (recommended)

- **How it works:**
  - A `public/` directory with the finished files (no build step) is deployed by Cloudflare Pages Git
    integration on the free plan.
  - HE.net gets one record, `CNAME tap.lasikuu.jp → <project>.pages.dev`. Pages supports custom
    *subdomains* on external DNS through a CNAME; the domain must be attached in Pages before the CNAME
    is created.
- **Cost:**
  - A few hours to write the page.
  - A Cloudflare Pages project and one DNS record, both configured by hand, with the exact settings
    recorded in the README.
- **New failure modes:**
  - A Cloudflare Pages outage takes the page down.
  - Moving the DNS record away from Pages and back breaks the custom domain until Pages re-validates it.
- **What it forecloses:**
  - Little. The page is plain static files, and moving host is a DNS change.
  - Cloudflare is steering new projects towards Workers, but a Worker custom domain needs the zone on
    Cloudflare. That move is not made here and is not needed.

### B. Same files on the existing Helsinki nginx

- **How it works:** a new nginx vhost `tap.lasikuu.jp`, an A record on HE.net, and a certificate from the
  server's existing ACME setup.
- **Cost:** no new vendor, and a server Marko already runs. It is a similar amount of hand configuration.
- **Why it loses to A:** the page is about 10 KB, so its speed depends on round trips, not bytes.
  A cold HTTPS load is DNS plus three round trips (TCP, TLS 1.3, request).
  - From Las Vegas that is at least 3 × 148 ms ≈ 0.45 s before conference Wi-Fi or cellular latency,
    against a nearby US-West edge at tens of milliseconds.
  - From Kyoto it is measured: 0.92 s to first byte, against 0.065 s from Cloudflare.

  Most taps after re:Invent will happen in Japan, so the gap stays. With counting deferred, B's other
  advantage, built-in access logs, is not needed in v1.

### C. AWS S3 + CloudFront

- **How it works:**
  - A private S3 bucket behind CloudFront with Origin Access Control.
  - An ACM certificate in `us-east-1`, validated through a CNAME on HE.net.
  - A CNAME for `tap` pointing at the distribution.
- **Cost:** by hand, a bucket, a bucket policy, Origin Access Control, a certificate, a distribution and
  content-type metadata. That is about five resources against A's two, within a two-day window.
- **Advantages:** the same edge latency as A. Native request logs (useful for later counting). It also
  fits a re:Invent conversation.
- **Why it loses to A:** v1 needs neither the logs nor AWS. If Marko later wants everything in one AWS
  account, this is the migration target, and the tag URL does not change.

### D. Do nothing new: point the tag at the existing site (smallest change)

- **How it works:** write a `lasikuu.jp` URL with UTM parameters to the tag. The existing Shynet setup
  attributes the visits. Zero code, and it can be done today.
- **Why it is not sufficient:**
  - It fails the explicit brief: about 80 KB of HTML plus JavaScript, served from Helsinki, with no
    "save contact" and no card-back content.
  - It sends a person mid-conversation to a laptop-oriented marketing page.
  - Stickers that leave Marko's hands would carry `lasikuu.jp` URLs he cannot change, and he has chosen
    `tap.lasikuu.jp`.
- **Still useful:** it is the shape of both deadline fallbacks (see Delivery order).

### Considered and dropped

- **A vCard record written directly on the tag, with no web page.** iPhone background reading ignores
  MIME/vCard records, so iPhone users would get nothing.
- **A plain HTML file in `lasikuu.jp/static/`.** SvelteKit copies it as-is, so no shell change is needed.
  But it is served from Helsinki (B's latency), it is not on the `tap.lasikuu.jp` hostname Marko chose,
  and it ties the page to the main site's release process.

## Recommendation

**Option A.** Against B, the deciding factor is latency where the taps happen. Because the page is tiny,
server location is almost all of the load time. A Helsinki server costs at least 0.45 s in Las Vegas and
measured 0.92 s to first byte in Kyoto. A Cloudflare edge measured 0.065 s from Kyoto. Against C, A gets
the same latency with about two resources instead of five.

The A-versus-B call would be close only if "no new vendor" weighed heavily. Marko already runs two sites
on Cloudflare Pages, so it does not.

**What would change this decision:**

- If Marko wants all infrastructure in AWS anyway, C replaces A at the same URL.
- If acceptance criterion 18 (measured from Las Vegas) shows Cloudflare is not at least 150 ms faster than
  Helsinki, B wins.

## Design

### Repository layout (this repository, `lasikuu-nfc`)

```
public/                      Pages build output directory; deployed as-is, no build command
  index.html                 the page (inline CSS, inline SVG mark, inline wordmark font)
  404.html
  marko-leinikka.vcf
  favicon.svg                the LASIKUU mark (proprietary)
  _headers
AGENTS.md                    project conventions, including the IaC override and its justification
README.md                    deploy and DNS settings, font-subset command, licence note for the mark
docs/proposals/
```

`404.html` is required. Without it, Pages treats the site as a single-page app and answers every
unknown path with `index.html` and a 200, so `/1` would wrongly appear to exist before per-tag pages do.

`AGENTS.md` states the override required by the engineering standards, in substance:

> The infrastructure-as-code rule does not apply. The only infrastructure is one Cloudflare Pages
> project and one HE.net CNAME, created once by hand and re-creatable in minutes from the README; an IaC
> setup would be larger than the site.

The wordmark font is a subset generated once, embedded as base64 in `index.html`. The generating command
is recorded in the README:

```sh
pyftsubset ../branding/fonts/oxanium/Oxanium-SemiBold.ttf --text="LASIKU" --flavor=woff2
```

That subset measured 1,272 bytes (1,696 as base64).

### Document head (both HTML files)

- `<meta charset="utf-8">`
- `<meta name="viewport" content="width=device-width, initial-scale=1">`
- A `<title>`: `Marko Leinikka · LASIKUU` for `index.html`, `404 · LASIKUU` for `404.html`.
- `<link rel="icon" href="/favicon.svg">`
- One inline `<style>`.

### Page content (`index.html`)

One column, mobile first, Japanese and English paired. `<html lang="ja">`. Every English-only segment
(listed in criterion 7) sits inside an element marked `lang="en"`. Mixed labels taken from the card
(`代表・CEO`, `京都・Kyoto`, `学歴・Academics`) stay whole under the page language. In order:

1. **Header:**
   - The LASIKUU mark as inline SVG: the 3,278-byte logo, 1,666 bytes gzipped, optimised further if possible.
   - ラシクウ / LASIKUU, with the wordmark in the Oxanium subset.
   - ITソリューション / Software Solutions.
2. **Person:** 代表・CEO, レイニッカ マルコ, MARKO LEINIKKA, 京都・Kyoto.
3. **Primary action:** one button, 連絡先を保存 / Save contact, linking to `/marko-leinikka.vcf`.
4. **Reach me:** links to Email, LinkedIn, GitHub, LINE and Telegram, in that order, with the URLs from
   Constraints.
5. **About LASIKUU:**
   - 相談・設計・開発・支援 / consult · design · develop · support
   - 日本・京都を拠点とする独立系ソフトウェアスタジオ。 / Independent software studio based in Kyoto, Japan.
   - ガラスの月 · ソフトウェアスタジオ / Glass Moon · software studio
   - A link to `https://lasikuu.jp/?utm_source=tap&utm_medium=nfc`.

   All copy is reused verbatim from the card and `lasikuu.jp/src/locales`.
6. **The back of the card,** set in monospace on a darker panel:
   - "Solving complex challenges with tailored software solutions." and "Let's connect."
   - The Go snippet in a `<pre><code>` with palette-coloured spans, in plain ASCII (`<-`, `==`), no
     ligatures. The `<pre>` scrolls horizontally inside itself (`overflow-x: auto`) at a monospace size of
     at least 13 px, rather than wrapping or shrinking. The card's version receives from an undeclared
     `ch`; the page uses the corrected `<-c` (decision D1):
     ```
     c := make(chan struct {product any; e error}, 1)
     go Connect(c)
     if res := <-c; res.e == nil {
         log.Println("delivering", res.product)
     }
     ```
   - 学歴・Academics as two entries in card order, institution then role, Japanese line above English line:
     - 京都大学 特別聴講学生 / Kyoto University Special Auditor
     - ヘルシンキ大学 コンピュータサイエンス / University of Helsinki CS
7. **Footer:** © LASIKUU（ラシクウ） and 35.0116°N 135.7681°E. There is no privacy-policy link (decision D4).

`404.html` shows `ページが見つかりません` / `Page not found` and a link to `/`, with the same styling rules.

### Styling

- No external stylesheet.
- The only web font is the inline wordmark subset, declared in one `@font-face` and applied only to the
  wordmark element.
- Body uses the system stack: Hiragino Sans / SF on iOS, Noto Sans CJK / Roboto on Android. Monospace uses
  `ui-monospace, Menlo, monospace`. This departs from DESIGN.md's Geist / Geist Mono for weight reasons
  (decision D2).
- Palette custom properties copy `DESIGN.md` values exactly:
  - `--ink-900: oklch(0.17 0.018 255)`
  - `--ink-800: oklch(0.21 0.02 255)`
  - `--ink-700: oklch(0.30 0.02 255)`
  - `--moon: oklch(0.86 0.06 245)`
  - `--moon-bright: oklch(0.94 0.04 240)`
  - `--text: oklch(0.95 0.01 250)`
  - `--text-muted: oklch(0.72 0.015 250)`

  Also `color-scheme: dark`. The press-kit page of lasikuu.jp already shows the mark on this dark
  background.
- No animation and no rendered moon (that is JavaScript and canvas on the main site).

### vCard (`marko-leinikka.vcf`, vCard 3.0, UTF-8, CRLF line endings)

```
BEGIN:VCARD
VERSION:3.0
N:Leinikka;Marko;;;
FN:Marko Leinikka
X-PHONETIC-LAST-NAME:レイニッカ
X-PHONETIC-FIRST-NAME:マルコ
ORG:LASIKUU
TITLE:CEO
EMAIL;TYPE=INTERNET,WORK:contact@lasikuu.jp
URL:https://lasikuu.jp
ADR;TYPE=WORK:;;;Kyoto;;;Japan
X-SOCIALPROFILE;TYPE=linkedin:https://www.linkedin.com/in/marko-leinikka/
X-SOCIALPROFILE;TYPE=github:https://github.com/CrescentKohana
END:VCARD
```

- 3.0 is used because iOS Contacts imports it reliably. The phonetic fields let Japanese phones sort the
  name correctly.
- `X-SOCIALPROFILE` is shown by iOS. Android contact apps may drop it; the page carries the same links.
  This is accepted.
- Lines over 75 octets are folded (CRLF followed by one space). There is no phone number and no photo,
  matching the paper card.

### Headers (`public/_headers`, literal)

Amended by proposal 0002: the CSP now has `font-src 'self' data:` for the self-hosted Geist fonts.

```
/*
  Content-Security-Policy: default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src 'self' data:; base-uri 'none'; form-action 'none'; frame-ancestors 'none'
  X-Robots-Tag: noindex
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin

/marko-leinikka.vcf
  Content-Type: text/vcard; charset=utf-8
```

- `/*` covers every response, including the 404 page, Pages preview deployments, and the `.vcf` and
  `.svg` files. That is intended.
- `script-src` falls back to `'none'`, so the browser itself enforces the no-JS rule.
- The vCard has no `Content-Disposition: attachment`, so iOS Safari opens the contact import sheet
  instead of a download prompt.
- `X-Robots-Tag: noindex` keeps the page out of search results (decision D3).

### Delivery order

1. **Hosting first (Marko, before any page work):**
   - Push this repository to GitHub with a placeholder `public/index.html`.
   - Create the Cloudflare Pages project `lasikuu-tap` with Connect to Git: production branch `main`,
     framework preset None, build command empty, output directory `public`, Web Analytics **off**
     (it injects JavaScript).
   - Attach the custom domain `tap.lasikuu.jp` in Pages, **then** add the HE.net record
     `CNAME tap.lasikuu.jp → <project>.pages.dev` with TTL 300, raised to 3600 once active.
   - Verify criterion 14 against the placeholder.
2. **Tag (Marko, once step 1 passes):** write and protect the card-holder tag (procedure below), and
   verify criteria 22 to 24 against the placeholder.
3. **Page (through `lasikuu-build`):** all remaining criteria.

Deadline fallbacks, checked at **29 Nov 2026 23:00 JST**:

- **Hosting works, but the page fails criteria 6, 7, 10 or 17:** commit `public/_redirects` containing
  `/ https://lasikuu.jp/?utm_source=tap&utm_medium=nfc&utm_campaign=fallback 302`. Pages follows
  redirects even when `index.html` exists. The tag stays untouched. Remove the file at launch.
- **Hosting fails criterion 14:** rewrite the card-holder tag, with its password, to
  `https://lasikuu.jp/?utm_source=tap&utm_medium=nfc&utm_campaign=fallback`. Restore
  `https://tap.lasikuu.jp/` once criterion 14 passes, then re-check criteria 22 and 24. This needs the
  tag and a phone with NFC Tools, not a laptop.

### NFC writing procedure (manual, NFC Tools)

- **First write:**
  1. Write one URL record, `https://tap.lasikuu.jp/`.
  2. Read it back.
  3. Use **Other → Set password**, with the password kept in Marko's password manager (never in this
     repository).
- **Rewrite later:**
  1. **Other → Remove password** (enter the password).
  2. Write the new URL record and read it back.
  3. **Other → Set password** again.
  4. Confirm a write without the password fails.
- **Never** use **Lock tag**, which is permanent.
- The password must protect writing only. Reading must stay open, otherwise phones cannot read the tag.
- Leave the attempt limit (AUTHLIM) disabled, so failed guesses by strangers cannot permanently disable
  password access.

### Failure handling

| Failure | Effect | Handling |
|---|---|---|
| Missed deadline | See Delivery order | Two fallbacks, one per cause |
| Cloudflare Pages outage | Page down everywhere | Accepted downtime. No warm standby exists. The tag can be repointed with the password, as in the hosting fallback |
| Unknown path (e.g. `/1` in v1) | 404 page with a link to `/` | `404.html` |
| Tag overwritten by a stranger | Prevented by the password | Rewrite with the password |
| Password lost | Tag cannot be rewritten | It still reads and works, same as a locked tag |

### Later: per-tag URLs (not built in v1; a separate proposal)

- Format: `https://tap.lasikuu.jp/1` to `/10`, no leading zeros, IDs never reused. The card-holder tag is
  rewritten to its ID with the password.
- Ways to record taps without client JavaScript, to be compared then:
  - A per-tag page carrying a pixel with the ID, logged on the Helsinki nginx.
  - A Pages Function `_middleware` that records the path on the server side. `_headers` does not apply
    to Function responses, and it adds Workers usage.
  - The ingest of whichever analytics product Marko chooses.

## Acceptance criteria

Definition used below: the **rendered text** of an HTML file is the text of its `<body>`, with
`<style>`, `<script>` and `<svg>` element contents excluded, tags removed, character entities decoded and
whitespace runs collapsed to one space.

Files:

1. `public/` contains exactly `index.html`, `404.html`, `marko-leinikka.vcf`, `favicon.svg` and `_headers`.
   The only exception is a temporary `_redirects` while the content fallback is live.
2. Neither HTML file matches, case-insensitively, `<script`, an attribute matching `\son[a-z]+=`, or
   `javascript:`.
3. Each HTML file is at most 14,000 bytes after `gzip -9` and at most 40,000 bytes raw.
4. The only subresource fetch in either HTML file is `<link rel="icon" href="/favicon.svg">`. A
   subresource fetch means any `src` attribute, any `<link>` `href`, or any CSS `url()`, unless the value
   starts with `data:` or `#`.
5. Both HTML files have:
   - `<meta charset="utf-8">`;
   - `<meta name="viewport" content="width=device-width, initial-scale=1">`;
   - a `<title>` equal to `Marko Leinikka · LASIKUU` (`index.html`) or `404 · LASIKUU` (`404.html`).
6. The rendered text of `index.html` contains every one of these strings:
   - Header: `ラシクウ`, `LASIKUU`, `ITソリューション`, `Software Solutions`
   - Person: `代表・CEO`, `レイニッカ マルコ`, `MARKO LEINIKKA`, `京都・Kyoto`
   - Primary action: `連絡先を保存`, `Save contact`
   - About: `相談・設計・開発・支援`, `consult · design · develop · support`,
     `日本・京都を拠点とする独立系ソフトウェアスタジオ。`, `Independent software studio based in Kyoto, Japan.`,
     `ガラスの月 · ソフトウェアスタジオ`, `Glass Moon · software studio`
   - Card back: `Solving complex challenges with tailored software solutions.`, `Let's connect.` (ASCII
     apostrophe), `c := make(chan struct {product any; e error}, 1)`, `go Connect(c)`,
     `if res := <-c; res.e == nil {`, `log.Println("delivering", res.product)`
   - Academics: `学歴・Academics`, `京都大学 特別聴講学生`, `Kyoto University Special Auditor`,
     `ヘルシンキ大学 コンピュータサイエンス`, `University of Helsinki CS`
   - Footer: `© LASIKUU（ラシクウ）`, `35.0116°N 135.7681°E`
7. `index.html` has `<a>` elements whose parsed `href` equals each of:
   - `/marko-leinikka.vcf`
   - `mailto:contact@lasikuu.jp`
   - `https://www.linkedin.com/in/marko-leinikka/`
   - `https://github.com/CrescentKohana`
   - `https://lin.ee/qXW81U0`
   - `https://t.me/lasikuu`
   - `https://lasikuu.jp/?utm_source=tap&utm_medium=nfc`

   No `<a>` in either HTML file links to `https://lasikuu.jp/privacy-policy`.

   The root element is `<html lang="ja">`. Each of these strings sits inside an element whose nearest
   `lang` ancestor is `en`: `MARKO LEINIKKA`, `Software Solutions`, `Save contact`,
   `consult · design · develop · support`, `Independent software studio based in Kyoto, Japan.`,
   `Glass Moon · software studio`, `Solving complex challenges with tailored software solutions.`,
   `Let's connect.`, `Kyoto University Special Auditor`, `University of Helsinki CS`, and in `404.html`,
   `Page not found`.
8. Brand rules:
   - The rendered text of both HTML files contains no `—` (U+2014) and no `!`.
   - The CSS defines each palette property listed in Design › Styling with exactly the value given there.
   - No colour-valued declaration has a value of `#000`, `#000000`, `#fff`, `#ffffff`, `black` or
     `white`. Colour-valued declarations are `color`, `background`, `background-color`, `border*`,
     `outline*`, `fill`, `stroke`, `caret-color`, `accent-color`, `text-decoration-color` and custom
     properties. Non-colour values such as `white-space` are not affected.
9. Each HTML file has at most one `@font-face`. Its `src` is a single `data:font/woff2;base64,` URI, and
   its `font-family` is referenced only by the wordmark element's rule.
10. The rendered text of `404.html` contains `ページが見つかりません` and `Page not found`, and the file has an
    `<a>` whose `href` is `/`.
11. `marko-leinikka.vcf`:
    - is valid UTF-8 with CRLF line endings;
    - has every physical line at most 75 octets, longer logical lines folded as CRLF followed by one space;
    - after unfolding, consists of exactly the lines given in Design › vCard, in that order.
12. `README.md` records:
    - the Pages project name, the Git integration settings (production branch `main`, framework preset
      None, empty build command, output directory `public`) and that Web Analytics is off;
    - the custom domain, plus the HE.net CNAME target and its final TTL (3600);
    - the `pyftsubset` command;
    - that `public/favicon.svg` and the inline mark are proprietary and excluded from any open licence.
13. `AGENTS.md` exists at the repository root and states that the infrastructure-as-code rule does not
    apply to this repository, with the justification given in Design › Repository layout.

Deployed (HTTP):

14. `https://tap.lasikuu.jp/` returns 200 over valid TLS with no redirect, and its `Content-Type` starts
    with `text/html`. `http://tap.lasikuu.jp/` redirects to `https://tap.lasikuu.jp/`.
15. `https://tap.lasikuu.jp/nope` and `https://tap.lasikuu.jp/1` return 404 with the body of `404.html`.
16. Responses for `/` and `/nope` carry:
    - `Content-Security-Policy` exactly as in Design › Headers (it includes `default-src 'none'` and no
      `script-src`);
    - `X-Content-Type-Options: nosniff`;
    - `Referrer-Policy: strict-origin-when-cross-origin`;
    - `X-Robots-Tag: noindex`.
17. `https://tap.lasikuu.jp/marko-leinikka.vcf` returns 200 with `Content-Type: text/vcard; charset=utf-8`
    and no `Content-Disposition: attachment` header.
18. Latency, measured two ways:
    - **Kyoto:** from Marko's connection, the median of 10 runs of
      `curl -s -o /dev/null -w '%{time_starttransfer}' https://tap.lasikuu.jp/`, each run a new
      connection, is at most 0.200 s.
    - **Las Vegas:** run one Globalping HTTP GET measurement of `https://tap.lasikuu.jp/` from location
      `Las Vegas` with `limit` 10. If it returns fewer than 3 probes, use location `Nevada`, then
      `California`. Then run `https://lasikuu.jp/robots.txt` (a tiny file on the Helsinki server) on the
      **same probes**, by passing the first measurement's ID as the location. The median `timings.total`
      for `tap.lasikuu.jp` must be at least 150 ms lower.

Rendering and devices (runtime or manual verification):

19. At 320 px and 390 px viewport widths with mobile emulation:
    - the document has no horizontal scroll (`document.documentElement.scrollWidth` ≤ the viewport width);
    - the Go snippet's `<pre>` may scroll inside itself, and its computed font size is at least 13 px;
    - every link and button target is at least 44×44 CSS px.
20. Body text contrast is at least 4.5:1 against its background, and text 24 px or larger at least
    3:1, computed from the palette values used.
21. On Marko's iPhone 16 (iOS 27.0.1) in Safari, tapping "Save contact" opens the contact import sheet
    showing Marko Leinikka and LASIKUU. On his Pixel 9 Pro XL in Chrome, it downloads the `.vcf`, and opening it
    offers to add the contact.

NFC (manual, results recorded in the pull request):

22. The card-holder tag, read with NFC Tools, contains exactly one NDEF record, of type URI, with value
    `https://tap.lasikuu.jp/`.
23. With the tag on the cloth holder:
    - **iPhone 16** (iOS 27.0.1, screen on and unlocked): a notification for `tap.lasikuu.jp` appears, and
      tapping it opens `https://tap.lasikuu.jp/` in Safari.
    - **Pixel 9 Pro XL** (unlocked, NFC on): `https://tap.lasikuu.jp/` opens in the default browser.
24. On the card-holder tag:
    - a read without the password succeeds;
    - a write without the password fails;
    - the rewrite procedure succeeds. Afterwards criterion 22 holds and a write without the password
      fails again.

    No password appears anywhere in the repository.

## Risks and decisions

Risks:

- **The deadline is about two days.** Mitigation: Delivery order puts hosting and the tag first, and has
  one fallback per cause.
- **Reading range through the holder.** The stickers are 25 mm plain NTAG215 stickers, not on-metal. Metal
  in or behind the holder, or a thick phone case, shortens or blocks reads. Criterion 23 tests the real
  holder. If it fails, move the sticker or use a different holder; no design change is needed.
- **iPhone limits and visitor behaviour.** iPhone shows a notification, not the page, and the visitor must
  tap it. Background reading does not run while the camera or Wallet is open. Accepted: Marko
  demonstrates in person; a printed cue is out of scope.
- **Cloudflare Pages product direction.** Cloudflare is steering new projects towards Workers. Accepted:
  the page is host-agnostic static files.
- **Logo licensing.** The mark is proprietary. Mitigation: criterion 12 (the README licence note).

Settled by Marko:

- Hosting: Cloudflare Pages through Git integration.
- Exempt from infrastructure as code.
- Dark theme.
- No privacy-policy change.
- Personal LinkedIn and GitHub; business Telegram.

Decided at acceptance (2026-11-28):

- **D1. Go snippet:** fixed. The card receives from an undeclared `ch`; the page uses
  `if res := <-c; res.e == nil {`.
- **D2. Fonts:** system fonts for body and monospace. Geist and Geist Mono subsets (9,280 and 9,164 bytes,
  measured) were rejected: each adds a request, and neither covers Japanese.
- **D3. Search indexing:** kept out of search results with `X-Robots-Tag: noindex`.
- **D4. Privacy policy:** none. The page does not link to a privacy policy, and the lasikuu.jp policy is
  unchanged.
- **D5. Availability:** Marko does Delivery order steps 1 and 2 before travelling. The test devices are an
  iPhone 16 (iOS 27.0.1) and a Pixel 9 Pro XL.

## Out of scope

- Per-tag URLs, tags 2 to 10, and any tap counting or analytics. These are recorded under
  "Later: per-tag URLs" for a separate proposal.
- Any change to the `lasikuu.jp` site source, its Helsinki server or its privacy policy.
- A Finnish version, a light theme, animation, the rendered moon, a photo of Marko, or a phone number.
- Printed "tap here" labels or other physical changes to the card holder.
- Moving the `lasikuu.jp` DNS zone to Cloudflare.
