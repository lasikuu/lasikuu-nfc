# 0003 — This repository's infrastructure is configured by hand, exempt from the IaC rule

**Status:** Accepted
**Date:** 2026-11-28
**Deciders:** Marko Leinikka
**Proposal:** [0001 — NFC tap contact page at tap.lasikuu.jp](../proposals/0001-nfc-tap-contact-page.md)

## Context

The shared engineering standards require infrastructure as code (OpenTofu, Terraform or CDK, with pinned
providers, remote locked state and standard tags), unless a project overrides this in its own
`AGENTS.md` and states the justification.

This project's entire infrastructure is two resources: one Cloudflare Pages project and one CNAME at
Hurricane Electric. Hurricane Electric has no first-party Terraform provider. The deadline is about two
days.

## Decision

We configure the Cloudflare Pages project and the Hurricane Electric CNAME by hand. We record their
exact settings in `README.md`, and state the override and its justification in this repository's
`AGENTS.md`.

## Alternatives considered

### OpenTofu with the Cloudflare provider

It would need an IaC project, a remote state backend with locking, and tagging conventions for one
Pages project. The CNAME would stay manual anyway, since there is no first-party Hurricane Electric
provider. The IaC would be larger than the site it manages, and re-creating the setup by hand from the
README takes minutes.

## Consequences

**Accepted costs**

- No drift detection: a dashboard change does not show up in a plan, so the README can go stale.
- Re-creation depends on a person following the README correctly.

**Constraints created**

- The README is the source of truth for the Pages settings (production branch, empty build command,
  output directory `public`, Web Analytics off) and for the DNS record. Any dashboard change updates the
  README in the same change.
- The override covers only these two resources.

**Revisit when**

- The infrastructure grows beyond these two resources. Any new resource, such as a Worker, a Pages
  Function, a logging pipeline or a second hostname, ends this exemption unless a new ADR extends it.
- The `lasikuu.jp` zone moves to a DNS provider with a maintained IaC provider.
