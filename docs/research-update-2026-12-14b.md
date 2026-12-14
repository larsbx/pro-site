# Mandelbrot, Hawala and Biz-kit source review (2026-12-14 UTC)

This review covers the remaining three drift rows of the
[14 December gap review](coverage-and-exposition-outlines-2026-12-14.md).
The record type decides how each change appears on the site:

| Programme | Site pin before | Reviewed head | Merges read | Treatment |
| --- | --- | --- | --- | --- |
| Mandelbrot | `6b3e213ef66a` | `6bd0babc1697` | #60 | "Latest developments" section; catalogue pin unchanged |
| Hawala | `cb252830d9f9` | `9910e30a4b91` | #38, #62, #66 | **Re-pinned** to the reviewed head (no theorem records depend on it) |
| Biz-kit | `0cd44cfde415` | `b03f0510daff` | 22 merges, #459–#530 | Dated claims on the record; catalogue pin unchanged, because two theorem records are pinned there |

## Mandelbrot

#60 adds a certificate emitter for the named-structure atlas, separate from
the existing atlas. It covers 12 of the 30 named entries with scoped finite
witnesses:
- eight hyperbolic components of periods one to four;
- three rational Misiurewicz parameters;
- four period-doubling levels.

The upstream document records that this changes no verdict, theorem import or
C1 status. It also records that the witnesses are not geometric
identifications. The core audit passed all six jobs at `6bd0bab`
(run 49100268112). The site shows the result as Finite evidence.

The site's atlas lab does not yet surface these witnesses. That is a possible
follow-up, not done here.

## Hawala

| Change | Evidence | Site |
| --- | --- | --- |
| #66 repaired the `TransportFaultFence` Lean proof and the Java version used by the Quint (Apalache) job | "Lean and Quint safety proofs" passed at `9910e30` (run 48369481939). It **failed** at the previous pin. | "Partial hosted evidence" replaced by "Hosted checks at inspected main". The scope note, boundary and next step no longer say the proof gate failed. They state that hosted success is not independent review or operational acceptance. |
| #62 private Plaid/Teller sandbox balance predicate | `docs/BANK_SANDBOX_V1.md`; Rust tests passed | New Implementation claim. Synthetic or sandbox only; no provenance, ZK proof, settlement, authority or Biz-kit link. |
| #38 test-only V4L2 single-frame capture | Docs and tests | Not surfaced. It is test tooling with no authority, and the boundary already excludes hardware integration. |

The ledger source is byte-identical at the new pin. The README source was
re-pinned to its new blob. The workflow sources now point to the runs at the
reviewed head.

## Biz-kit

The default branch moved during this review. The site reviews `b03f0510`,
whose hosted checks had completed. `0fd796df` (#531, guidance core) merged
afterwards with its checks queued, and was **not reviewed**.

- **Theorem sources unchanged:** the files behind the two
  AssistantEffects theorem records are byte-identical at `b03f0510`, so
  those records stand:
  - `QUINT-BODIES.md`
  - `QUINT-BOUNDARY.md`
  - `BizKitQuintAssistantBodyCertified.lean`
  - `formal/link/README.md`
- **Formal links extended:** the formal-link registry grew from four to
  eleven modules. Each of the seven new modules adds a Quint obligation, a
  Lean twin and a Lean agreement module. #459 adds a pure Lean model of the
  FieldWitness consent transition, with no claim of Elixir equivalence.
  Shown as Implementation.
- **Checks at `b03f0510`:** Formal links passed (run 49294840990). Four
  workflows failed:
  - CommerceCore extraction (49294840563);
  - Proof Bank conformance probes (49294840939);
  - Portable cores — independent consumers;
  - Eatsbot OTP 26 compatibility.

  Three workflows were still running. Shown as Observed hosted check.

The rest of the range is product and UI work: storefront, listing and payment
cores, interface themes, dispatch and dependency bumps. It carries no claim
the site makes, so it is not itemized.

## Not done

- No upstream build or proof was re-run; hosted outcomes are as observed.
- Biz-kit #531 and later merges are unreviewed.
- Mandelbrot's catalogue pin and its theorem-free record were left as they
  were. The atlas visual does not consume the new certificates.
