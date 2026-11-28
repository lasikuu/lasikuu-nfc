# 0001 — We serve tap.lasikuu.jp as static files from Cloudflare Pages

**Status:** Accepted
**Date:** 2026-11-28
**Deciders:** Marko Leinikka
**Proposal:** [0001 — NFC tap contact page at tap.lasikuu.jp](../proposals/0001-nfc-tap-contact-page.md)

## Context

The NFC tag on Marko's card holder opens a contact page. It is first used at AWS re:Invent 2026 in
Las Vegas, and mostly in Japan afterwards. The page has no client-side JavaScript and is about 10 KB, so
its load time depends on network round trips to the server rather than on bytes. A cold HTTPS load
costs DNS plus three round trips.

The existing LASIKUU server is a single nginx host in Helsinki:

- Kyoto → Helsinki measured 0.92 s to first byte (2026-11-28).
- Las Vegas → Helsinki is about 148 ms round trip, datacentre to datacentre, so a cold load takes at
  least about 0.45 s before conference-network latency.
- Kyoto → a Cloudflare Pages site measured 0.065 s to first byte.

The `lasikuu.jp` zone is on Hurricane Electric DNS, and Marko already runs two other sites on Cloudflare
Pages.

## Decision

We deploy the page's `public/` directory as-is to a Cloudflare Pages project through Git integration,
with no build command. `tap.lasikuu.jp` points to it through a CNAME at Hurricane Electric; the DNS zone
stays where it is.

## Alternatives considered

### Same files on the existing Helsinki nginx

It needs no new account, and its access logs are free. It loses on the one thing that decides a 10 KB
page's speed: distance. Every visitor in Las Vegas or Japan pays a Helsinki round trip three times over,
measured at 0.92 s to first byte from Kyoto against 0.065 s from Cloudflare. Its log advantage does not
matter while tap counting is deferred.

### AWS S3 and CloudFront

The latency is the same as Pages, and it has native request logs. It needs about five hand-made
resources (bucket, bucket policy, origin access control, ACM certificate in `us-east-1`, distribution)
against two (Pages project, CNAME). That is too much setup inside a two-day window, for logs v1 does
not use.

### Pointing the tag at the existing lasikuu.jp homepage

It is zero work, but it fails the brief: about 80 KB of HTML plus JavaScript from Helsinki, no
"save contact", no card-back content. It survives only as the deadline fallback.

### Moving the lasikuu.jp zone to Cloudflare to use Workers

Cloudflare is steering new projects towards Workers, but a Worker custom domain requires the zone on
Cloudflare. Moving the zone that carries mail and the main site, for one static page, is a larger and
riskier change than this decision needs.

## Consequences

**Accepted costs**

- A Cloudflare Pages outage takes the page down; there is no warm standby.
- The free plan keeps no request logs, so counting taps later needs its own mechanism.
- Moving the CNAME away from Pages and back breaks the custom domain until Pages re-validates it.

**Constraints created**

- The site must stay plain static files under `public/`: no Pages Functions, so that `_headers` keeps
  applying to every response.
- The custom domain must be attached in Pages before the CNAME exists at Hurricane Electric.
- Cloudflare Web Analytics stays off, because it injects JavaScript.

**Revisit when**

- Measured median load from Las Vegas is not at least 150 ms faster than the Helsinki server
  (proposal criterion 18).
- Tap counting is designed, and its best mechanism needs a different host.
- Cloudflare deprecates Pages, or Marko consolidates infrastructure in AWS.
