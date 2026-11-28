# lasikuu-nfc

The page behind the NFC tag on Marko Leinikka's business-card holder: `https://tap.lasikuu.jp/`. A single
bilingual (Japanese and English) static page with a vCard download, contact links, and the back of the paper
card. No build step, no client JavaScript.

```
public/
  index.html            page: inline CSS, inline SVG mark, inline wordmark font
  404.html
  marko-leinikka.vcf    vCard 3.0, CRLF line endings
  favicon.svg           the LASIKUU mark
  _headers              Cloudflare Pages response headers (CSP, nosniff, noindex, vCard content type)
```

Run it locally with any static server, for example `python3 -m http.server -d public 8000`. A plain static
server does not answer unknown paths with `404.html`; open `/404.html` directly to see it.

Tests need Node.js and Chromium, nothing else: `node --test tests/local/` before a change,
`node --test tests/deployed/` against the live site after a deploy. Manual checks: `tests/manual/README.md`.

## Hosting: Cloudflare Pages

Configured by hand (ADR 0003). This section is the source of truth: change it together with the dashboard.

| Setting | Value |
|---|---|
| Project name | `lasikuu-nfc` |
| Source | Connect to Git, GitHub repository of this project |
| Production branch | `main` |
| Framework preset | None |
| Build command | empty |
| Build output directory | `public` |
| Web Analytics | off (it injects JavaScript) |
| Custom domain | `tap.lasikuu.jp` |

The proposal's Delivery order names the project `lasikuu-tap`; the project was created as `lasikuu-nfc`, and
`lasikuu-tap.pages.dev` does not belong to it.

## DNS: Hurricane Electric (`lasikuu.jp` zone)

| Name | Type | Target | TTL |
|---|---|---|---|
| `tap.lasikuu.jp` | CNAME | `lasikuu-nfc.pages.dev` | 300 at creation, raised to 3600 once the domain is active in Pages |

Order matters: attach `tap.lasikuu.jp` as a custom domain in the Pages project first, then create the CNAME.
Pages validates the domain through that record.

## Wordmark font

`index.html` embeds a subset of Oxanium SemiBold containing only the letters of `LASIKU` (1,272 bytes) as
base64 in its single `@font-face`. Regenerate it from this repository's root, with the `branding` repository
checked out beside it:

```sh
pyftsubset ../branding/fonts/oxanium/Oxanium-SemiBold.ttf --text="LASIKU" --flavor=woff2 --output-file=/tmp/oxanium-wordmark.woff2
```

Then base64-encode the resulting `.woff2` into the `data:font/woff2;base64,` URI.

## NFC tag procedure (NFC Tools)

The tag holds one URI record, `https://tap.lasikuu.jp/`, and is write-protected with a password. The password
lives in Marko's password manager and never in this repository.

First write:

1. Write one URL record, `https://tap.lasikuu.jp/`.
2. Read it back.
3. **Other → Set password**.

Rewrite later:

1. **Other → Remove password** (enter the password).
2. Write the new URL record and read it back.
3. **Other → Set password** again.
4. Confirm that a write without the password fails.

Never use **Lock tag**: it is permanent. The password must protect writing only, so reading stays open. Leave
the attempt limit (AUTHLIM) disabled, so failed guesses by strangers cannot permanently disable password access.

## Licence

`public/favicon.svg` and the inline SVG mark in `public/index.html` are the LASIKUU logo. They are proprietary
to LASIKUU and excluded from any open licence that may be applied to the rest of this repository.

## Docs

- `docs/proposals/0001-nfc-tap-contact-page.md`: design and acceptance criteria.
- `docs/decisions/`: architecture decision records.
