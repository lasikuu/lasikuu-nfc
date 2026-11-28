# lasikuu-nfc

Static contact page for NFC tags, served at `https://tap.lasikuu.jp/`. Design and acceptance criteria:
`docs/proposals/0001-nfc-tap-contact-page.md`. Decisions: `docs/decisions/`.

## Hard rules

- The site is static files in `public/` and nothing else. Cloudflare Pages deploys the directory as-is.
- No build step, no package manifest, no runtime dependencies.
- No client JavaScript: no `<script>`, no `on*=` attributes, no `javascript:` URLs. The CSP in
  `public/_headers` enforces this in the browser.
- No Pages Functions and no Workers.
- No `Content-Disposition: attachment` on the vCard, so iOS Safari opens the contact import sheet.
- The only web font is the inline Oxanium wordmark subset (ADR 0004). Everything else uses system fonts.
- Brand: palette from `lasikuu.jp/DESIGN.md`, no `#000` or `#fff`, no em dashes and no `!` in rendered text.
- Never put the NFC tag password or any other secret in this repository.

## Tests

Node.js built-ins and headless Chromium (`/usr/sbin/chromium`, or `TAP_CHROMIUM`) only. No npm
dependencies; test code stays outside `public/`.

- `node --test tests/local/`: the file criteria and rendering at 320 and 390 px. Run before every change.
  `TAP_PUBLIC_DIR` (or `TAP_ROOT_DIR`) points the suite at a copy, to prove a test fails on a mutated file
  without touching the real one.
- `node --test tests/deployed/`: headers and status codes of the live site (`TAP_BASE_URL`, default
  `https://tap.lasikuu.jp`). Run after a deploy.
- `tests/manual/README.md`: latency, phone and NFC tag checks.

## Infrastructure as code override

The infrastructure-as-code rule in the shared engineering standards does not apply to this repository.

The only infrastructure is one Cloudflare Pages project and one HE.net CNAME, created once by hand and
re-creatable in minutes from the README. An IaC setup would be larger than the site it manages, and the
CNAME would stay manual anyway because Hurricane Electric has no first-party Terraform provider.

The decision is recorded in `docs/decisions/0003-manual-infrastructure-exempt-from-iac.md`. The exemption
ends when the infrastructure grows past these two resources (for example a Worker, a Pages Function, a
logging pipeline or a second hostname).

## README is the source of truth

`README.md` holds the exact Cloudflare Pages and DNS settings. With no drift detection, any dashboard
change must update `README.md` in the same change.
