# Coverage gaps and exposition outlines — 2026-12-14

**Scope:** public repositories reachable from this review session, compared
with the catalogue pinned on 2026-12-09 and the research observations of
2026-12-12. Private repositories are outside the public site and are not
listed here.

## 1. Programmes added

| ID | Programme | Pinned revision | Maturity | Note |
| --- | --- | --- | --- | --- |
| 13.12 | Taymiyyan logic (`larsbx/taymiyyan-logic-research`) | `a0018cfa99d5` | Prototype / design | Hosted cold Lean replay passed ([run 49197520774](https://github.com/larsbx/taymiyyan-logic-research/actions/runs/49197520774)). |
| 17.14 | Finite group tensor geometry (`larsbx/finite-group-tensor-geometry`) | `8f0f20769fbb` | Finite certificate | Hosted verify on the pinned commit **failed** ([run 49253957036](https://github.com/larsbx/finite-group-tensor-geometry/actions/runs/49253957036)); Lean results are the recorded local replay. |

Each has one source-bound theorem record with LaTeX statement, pinned Lean
declarations and a reviewed preview/key idea:

- `T-finite-group-tensor-geometry-hurwitz-noninvariance` (Counterexample):
  for t = (a, b, b, a) in S₃ with a = (2 3), b = (1 2), the balanced-cut
  intersection orders change from {1,6,6} to {2,6,6} under σ₁; the 24-tuple
  orbit splits 12/12. Lean decides list computations; that list closure equals
  the generated subgroup is checked by fixed-point controls, not a Lean theorem.
- `T-taymiyyan-logic-observational-soundness`: a positive guarded check gives
  feature consistency on the admitted observations; the reused upstream
  `dawaran_not_unique` witness shows non-identification. Synthetic cases only.

Neither record asserts novelty. The FGT novelty audit cites its classical
precedents; the Nielsen-cut application has no identified direct precedent from
a focused search, which is not evidence of priority.

## 2. Coverage reclassification

`fibonacci-hamiltonian-research`, `deontic-ops` and `carwel` were *empty* on
2026-12-09; each now holds a one-line README and is recorded as a
*placeholder* at its inspected revision. Totals: 61 public repositories —
51 included, 3 empty, 5 placeholders, 1 superseded, 1 portfolio source.

## 3. Upstream changes not yet reflected (follow-up)

Compared pinned or last observed revision with the default branch on
2026-12-14. These are **observations, not reviewed content**; each needs a
source-bound research-update review before the site changes.
The PSC and S-adic rows were reviewed the same day; see
[the PSC and S-adic source review](research-update-2026-12-14.md).
Mandelbrot, Hawala and Biz-kit were reviewed in
[a second same-day review](research-update-2026-12-14b.md).

| Programme | Site baseline | Upstream head | Commits ahead of site baseline | Unreviewed since |
| --- | --- | --- | --- | --- |
| pisot | observed `5c0212065a09` | `fd23f3c080c2` | 68 (117 since catalogue pin) | PRs #715–#731 (renewal certificate, native G1 Lean 4.36 repairs, PaperLib correspondence, Best–Peres binding) |
| s-adic-pisot | observed `17feb1388fe6` | `e7d8d9cdad27` | 17 (25 since catalogue pin) | PRs #23–#30 (AR4 dual coincidence, AR45 carrier spectrum, unbounded window rank, Brun block-window certificates) |
| mandelbrot | pinned `6b3e213ef66a` | `6bd0babc1697` | 2 | PR #60 (atlas structure certificates v1) |
| fujimoto | observed `f55215556db2` | `f55215556db2` | — | already reviewed 2026-12-12 |
| hawala | pinned `cb252830d9f9` | `9910e30a4b91` | 6 | not in the research reading index |
| biz-kit | pinned `0cd44cfde415` | `b03f0510daff` | 82 | not in the research reading index |

Twenty-one other included programmes were identical to their pins. Twenty-two
included repositories could not be compared from this session and remain
*not checked* (arithmetic-bicycle, chord-diagram-symbols, estate,
euler-powers, even-cycle-calculus, isnad-graph, julia-oracles, langlands,
lean-goose, lean-ocaml, lean-rust, math-vizops, school-ops, semantic-oracle,
senad-multisig, spruce-goose, sprucegoose-platform, tclmesh, the-bridge,
tui-story, ida, workflo). No status was promoted from these observations.

## 4. Exposition outlines per area of study

`data/exposition-plans.json` holds one outline per contents-page area (seven
mathematics areas, Pedagogy, Formalized Islamic Sciences). Every programme in
an area is placed in at least one section; theorem citations must belong to the
section's programmes. The existing reviewed PSC exposition remains the only
reviewed exposition; the substitution-dynamics outline continues it for the
s-adic programme.

Checks enforced in the build and tests: one outline per area; no unplaced
programme; questions end in “?”; banned assurance phrases rejected; word
limits on title, reader, point, question and example; unknown or out-of-scope
theorem references rejected at render; outline pages carry no theorem
statement markup.

**Not established:** the outlines are planning scaffolds. Their example
values (e.g. the fifth-power identity, the x² + 1 orbit mod 11) were checked
by hand while drafting but have not had independent review; no section has
been reviewed for pedagogical quality or mathematical fidelity.

## Verification run

`npm ci`, `npm test` (74 Node tests), Python unittest (83), `npm run build`,
`verify_astro.py`, `verify_pedagogy.py`, `build.py --check`,
`visual_previews.js --check`, `verify_links.py dist`, Chromium
`visual_launch_browser.py` and `psc_animation_browser.py` (1440, 390 and
320 px), Worker build and `verify_blog_worker.mjs`, hosted link audit,
`verify_reading_site.py dist/client`, and deterministic rebuild comparison.
A mechanical check is not evidence of mathematical correctness or
pedagogical success. No deployment was made.
