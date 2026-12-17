# Biz-kit owned-software review (2026-12-17 UTC)

**Reader:** someone following Biz-kit who wants to know what the owned-software
and marketplace work establishes, and what it does not yet.

**Point:** the decision is written down, its eight components are each linked
to a checked model, and three of its five phase gates pass as in-process
tests. Nothing yet runs across separately running installations.

| Programme | Site pin before | Reviewed head | Merges read | Treatment |
| --- | --- | --- | --- | --- |
| Biz-kit | `0cd44cfde415` | `a5d177697c24` | #508–#547 | Dated claims on the record; catalogue pin unchanged, because two theorem records are pinned there |

## What changed upstream

| Change | Evidence at `a5d1776` | Site |
| --- | --- | --- |
| The owned-software decision: a licence paid once, a membership for the network, a marketplace open to any buyer | `docs/architecture/2026-12-09-owned-software-membership-marketplace.md` | Design contract |
| Eight components at stage I6: licence, membership, entitlement, listing, packaging, payment, storefront, guidance | Formal-link registry (twelve links, ten at I6); Formal links passed (run 50130805031) | Implementation |
| Three phase-gate tests: a lapsed home keeps its local commands; a listing sold and installed by a second home; a standalone sale to a buyer with no Biz-kit | `apps/storefront_host/test/phases/`; the storefront host workflow passed (run 50130804912) | Observed hosted check |
| The offline-release gate and the federation gate | Not on the reviewed head (the first is an open pull request) | Open obligation |

At `a5d1776` every core workflow passed; the one failure was a Dependabot
dependency update for the desktop app, which the site makes no claim about.

## What the new claims do not show

- Stage I6 means the real code was replayed through the model's committed
  traces and hand mutants were caught. It is not a proof that the code refines
  the model on every history; signatures are assumed unforgeable.
- The phase-gate tests run the homes as separate states in one process.
- Payments use a test adapter and demo keys. No live provider, hosted
  storefront or real sale is claimed.

## Not done

- No upstream build or proof was re-run; hosted outcomes are as observed.
- The theorem records stay pinned at `0cd44cfde415`; their sources were not
  re-reviewed here.
- The interactive storefront preview is not vendored: it does not yet exist
  in the Biz-kit repository, so it has no source to pin.
