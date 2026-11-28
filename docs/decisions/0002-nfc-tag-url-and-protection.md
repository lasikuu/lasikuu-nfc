# 0002 — NFC tags carry one tap.lasikuu.jp URL, password-protected and never locked

**Status:** Accepted
**Date:** 2026-11-28
**Deciders:** Marko Leinikka
**Proposal:** [0001 — NFC tap contact page at tap.lasikuu.jp](../proposals/0001-nfc-tap-contact-page.md)

## Context

Marko has ten NTAG215 stickers (504 bytes of user memory). One goes on his cloth card holder now; the
other nine have no placement yet. A URL written to a sticker that leaves Marko's hands cannot be changed
afterwards, so the URL format is the hardest part of the design to reverse. Marko wants a per-tag
identifier eventually, but builds only the base page now. Tap counting is deferred.

iPhone background reading only acts on NDEF URI records, so the tag must carry a URL rather than a
vCard. An unprotected tag can be overwritten by anyone with an NFC app.

## Decision

Each tag carries exactly one NDEF URI record:

- Now: the base URL `https://tap.lasikuu.jp/` on the card-holder tag.
- Later: per-tag URLs `https://tap.lasikuu.jp/1` to `/10`, with no leading zeros. IDs are never reused.

Tags are write-protected with an NTAG215 password, with reads left open and the attempt limit disabled.
They are never permanently locked.

## Alternatives considered

### Per-tag IDs from the start

This was rejected for v1 by Marko: the per-tag pages and the counting that gives the IDs meaning are not
built yet. The password makes the card-holder tag cheap to rewrite once they are.

### Leading-zero IDs (`/01`)

Rejected by Marko. Plain integers are shorter and read naturally.

### A vCard record on the tag instead of a URL

iPhone background reading ignores MIME/vCard records, so iPhone users would get nothing.

### Permanently locking the tags

Locking prevents tampering, but the URL could then never change, ruling out the later move to per-tag
URLs and any re-hosting.

### Leaving the tags unprotected

Anyone with an NFC app could repoint Marko's tag to any URL.

## Consequences

**Accepted costs**

- The card-holder tag must be rewritten (remove password, write, set password) when per-tag URLs arrive.
- The password lives in Marko's password manager. If it is lost, the tag becomes effectively locked: it
  still reads and works but cannot change.
- The NTAG215 password is 32 bits: enough against casual overwrites, not against a determined attacker
  with time and the tag in hand.

**Constraints created**

- `tap.lasikuu.jp/` and every per-tag path once issued must keep serving for as long as stickers exist.
- Until per-tag pages exist, paths like `/1` must return 404, not the page. That is why the site ships
  a `404.html`.
- Never use NFC Tools' "Lock tag".

**Revisit when**

- Per-tag URLs are built (a separate proposal). This record then gains a successor only if the format
  itself changes.
- A tag is found overwritten despite the password.
