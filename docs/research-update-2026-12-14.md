# PSC and S-adic source review (2026-12-14 UTC)

This review follows up on the drift recorded in the
[14 December gap review](coverage-and-exposition-outlines-2026-12-14.md).
It covers two programmes. Each was read at its public default-branch head,
starting from the last observed head:

| Programme | Previous observed head | Reviewed head | Merged PRs read |
| --- | --- | --- | --- |
| PSC | `5c0212065a09` | `fd23f3c080c2` | #715–#720, #722, #727–#731 (12) |
| S-adic Pisot | `17feb1388fe6` | `e7d8d9cdad27` | #23–#27, #29, #30 (7) |

`data/research-updates.json` now records these heads and replaces both
"Latest developments" sections. Each section carries its own
`review_date`; the other sections still show 2026-12-12. All new claims
are bound to blob- or run-pinned sources in `data/projects.json`.

Some things are unchanged:

- historical theorem records, source pins, MathML and catalogue revisions;
- maturity and status;
- earlier claims, which remain on the project pages outside the
  update section.

## PSC

Each claim's kind is the label shown on the site.

| Claim | Kind | Evidence observed |
| --- | --- | --- |
| #716 quantitative route reaches balanced words and C4 rank one | Recorded replay | Dedicated replay succeeded on main `fd23f3c` (run 49179475870). The uniform swap estimate is a hypothesis. |
| #720 Best–Peres source metric bound to native termination (#719 repair) | Recorded replay | Dedicated replay succeeded on main (run 49179475867). The upstream and native sides are separate kernel checks at different Lean versions, and four literature inputs are retained. |
| #717 native G1 from PaperLib | **Open obligation** | Merged before its required Lean 4.36 cross-source replay. Repairs #722, #727 and #730 followed. At review the "PaperLib native G1 source replay" workflow had **no successful run** in its history. Repair #733 was open with replays queued. |
| #729/#731 PaperLib chain and higher-moment crosswalk | Draft material | Both dedicated workflows had no successful run. #732, which corrects the #731 source pin, was open. |
| #718/#728 ordered renewal certificates and packet-premise reflection | Finite evidence | Dedicated replays succeeded at the merged PR heads `a8c7cfa0` and `452e9a89`. |
| Main checks at `fd23f3c` | Observed hosted check | The main research workflow failed (run 49179475927). `python-tests` rejected `evidence/renewal-certificate-2026-12-12/SHA256SUMS` ("an evidence packet pins exactly the files it holds"). `lean-proofs` was cancelled by a runner shutdown, which is not a proof failure. |
| #715 successor register and the updated obligations | Open obligation | Documentation only. The register adds no theorem. |

The upstream repository itself records the G1 and crosswalk merges as
external merges that preceded acceptance. The site repeats that boundary
and does not upgrade them.

## S-adic Pisot

The main checks at `e7d8d9c` succeeded (run 49248170564). All five jobs
passed, including the Lean proof and axiom audit.

| Claim | Kind | Boundary kept on the site |
| --- | --- | --- |
| A/B four-letter right Arnoux–Rauzy block directives (#23) | Finite evidence | Written proof with exact finite certificates. Berthé–Steiner–Thuswaldner (2019) and Avila–Delecroix are literature inputs, not proved in Lean. |
| All 24 / 120 permutation blocks, d = 4, 5 (#24–#26) | Finite evidence | Conditional on acceptance of the finite cone and carrier certificates. Only the integer lemmas are in Lean. |
| Origin cover for right Arnoux–Rauzy in every dimension (#27) | Recorded replay | The cover is Lean-checked. The spectral consequence needs an added uniform return-tail balance hypothesis. |
| Certified three-letter Brun windows (#29, #30) | Finite evidence | Fixed block and window family only. The integer steps are in Lean; the spectral step is cited. |
| Fixed families, not the general conjecture | Open obligation | No arbitrary Brun, other-dimension or general S-adic closure. |

Upstream's CLAIMS.md labels several of these "Repository-proved". The site
uses Finite evidence or Recorded replay instead, because the analytic
spectral step is cited rather than kernel-checked.

## Not done

- Theorem records were neither promoted nor added. Any record for the A/B
  four-letter family or the right Arnoux–Rauzy origin cover would need the
  exact-statement and exposition review that `theorems.json` requires.
- No upstream Lean, Python or Mojo was re-run here. Outcomes are the hosted
  results as observed.
- The PSC drift since the catalogue pin (`25d3a971`) is summarized only
  through the update section. The catalogue `revision` and `maturity` are
  unchanged.
- Recheck PSC once #733 and #732 resolve and the renewal checksum test is
  fixed upstream.
