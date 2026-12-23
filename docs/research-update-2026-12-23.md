# Biz-kit separately running homes (2026-12-23 UTC)

**Reader:** someone following Biz-kit who read the 17 December review and
wants to know whether the two open marketplace gates have closed.

**Point:** they have. All five phase gates now start each home as its own
process and pass in the storefront host's workflow. Everything still runs on
one machine, with a test payment adapter and demo keys.

| Programme | Site pin before | Reviewed head | Merges read | Treatment |
| --- | --- | --- | --- | --- |
| Biz-kit | `a5d177697c24` (marketplace claims) | `1d3cbf6d7fd9` | #548–#554 for the marketplace; #546–#574 read for overlap | The open claim becomes an observed hosted check; a new open claim; catalogue pin unchanged |

## What changed upstream

| Change | Evidence at `1d3cbf6` | Site |
| --- | --- | --- |
| A packaged release installs, checks its licence and runs with networking off | `scripts/home-release-offline.sh`; job `c0-offline-release` passed (run 51333825109) | Observed hosted check |
| A lapsed home keeps its local commands; a listing is sold and installed by a second home; a buyer with no Biz-kit buys a standalone product and checks it with the downloaded verifier page | `scripts/c1-separate-homes.sh`, `scripts/marketplace-separate-homes.sh`; jobs `c1-separate-homes`, `c2-c3-separate-homes` passed | Observed hosted check |
| Two homes discover and buy from each other through signed feeds; an impostor seller under the wrong key is refused | `scripts/federation-two-homes.sh`; job `c4-federation` passed | Observed hosted check |
| A home proves membership to another with a vendor-signed certificate | `apps/storefront_host/lib/storefront_host/member_cert.ex` | Open obligation: the vendor key is a demo key, and early revocation is undecided |

The other merges since 17 December (domain port, written specifications and
their approval, restaurant stock, the Halaqa bridge) change no marketplace
code. The open pull request on extension activation (#575) is related but not
merged, so the site says nothing about it.

## What the new claims do not show

- "Separately running" means separate operating-system processes on one CI
  machine. Homes that talk do so over loopback HTTP; the lapsed-home gate
  runs each command as its own process on files. No two machines, no hosted
  storefront.
- The membership certificate is signed by a demo vendor key. Who issues real
  certificates, and when one can be revoked early, are open questions for the
  owner in the decision record.
- Payments still use a test adapter: no live provider and no real sale.

## Not done

- No upstream build or proof was re-run; hosted outcomes are as observed.
- The theorem records stay pinned at `0cd44cfde415`, and the 17 December
  claims stay pinned at `a5d177697c24`.
