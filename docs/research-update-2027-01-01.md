# Biz-kit network gates N1–N4 (2027-01-01 UTC)

**Reader:** someone following Biz-kit's roadmap to a network product, who
wants to know how far it has got.

**Point:** four of the network product's gates are met. Homes now run as
separate packaged releases on a simulated network, and the trust the network
rests on, membership certificates, their revocation and each home's signing
key, has a custody and rotation procedure. Ledger-backed homes and real hosts
are next.

| Programme | Site pin before | Reviewed head | Merges read | Treatment |
| --- | --- | --- | --- | --- |
| Biz-kit | `f5eb39fd6b70` (roadmap claim) | `cbe254c36662` | #580, #581, #585, #587, #588, #592 | One new check claim and next step, pinned to the roadmap's and the custody guide's blobs and to the host workflow run; earlier claims unchanged |

## What changed upstream

| Change | Evidence at `cbe254c36662` | Site |
| --- | --- | --- |
| The owner decided the network product's scope and its six questions (D1–D6) | `docs/roadmap.md`, section "Owner decisions" | Check claim |
| N1: a seller home is served from its packaged release, keeps its key and sales on disk, and survives a killed process | `docs/roadmap.md`, gate N1; host workflow job `network-home` | Check claim |
| N2: three homes and a plain buyer, each in its own network namespace, survive a seller restart and a partition | `docs/roadmap.md`, gate N2; job `virtual-network` | Check claim |
| N3: a standalone product is downloaded over HTTP and installed with curl and Node | `docs/roadmap.md`, gate N3 | Check claim |
| N4: a vendor-signed revocation list ends a membership early for new sales only; the vendor key is kept outside the repository; a home rotates or recovers its key and buyers follow it only on the vendor's word | `docs/roadmap.md`, gate N4; `docs/n4-key-custody.md` | Check claim |

## What the new claim does not show

- The network is simulated with namespaces on one machine, not separate hosts.
- The gate scripts use the demo vendor key; the custody commands are covered
  by tests, not by the gate.
- A revocation reaches only buyers that sync with a peer carrying it, and an
  entitlement's date is the seller's own claim.
- The host workflow run is at the pull request's head, which merged unchanged
  as `cbe254c36662`.

## Not done

- No upstream build or proof was re-run here.
- The theorem records and the earlier dated claims keep their pins.
