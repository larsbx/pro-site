# Fujimoto folding exposition (draft)

`expositions/fujimoto.html` hosts the white paper *What folding paper computes*
(published separately as a claude.ai artifact) as the third animated
exposition. It has `status: draft` in `data/expositions.json`: it is labelled
as a draft wherever it appears and cannot be cited by an outline's `builds_on`.
Promotion to `reviewed` needs the full exposition review gate.

**Reader.** Comfortable with fractions and coordinates; no origami, continued
fractions or Lean assumed. **Point.** Fujimoto's paper-division methods are one
map, φ(a) = 1/(1 + a), and its arithmetic decides what folding can and cannot do.

## Evidence boundary

Upstream merged `open-questions` into `main`. On 2026-12-18 the Fujimoto
programme was re-pinned from `3d7762ff` to main at
`05750caa3aa48a98fc6dfe1af6da400b9c70e7b3`, which has a successful Lean run
(Actions run 49950303067):

- `data/projects.json`: the project revision and the `calibration` source move
  to `05750ca` (only an appended follow-up paragraph changed; the cited line
  ranges are unchanged). The Lean-build source points at the new run. New
  sources `twist-regime` (`research/finite-regime.md`, §6 D) and
  `twist-junctions` (`research/spectre-fujimoto.md`, §2) back one new theorem
  claim, *Twist folds: local flatness, layer orders and gluing*.
- `data/upstream/theorem-sources.json`: the two calibration files and six twist
  files are snapshotted at `05750ca`, each hashing to its Git blob.
- `data/theorems.json`: five draft-reviewed records with source-bound notes in
  `data/theorem-exposition.json`:

  | record | Lean declarations (all sorry-free at the pin) |
  | --- | --- |
  | `T-fujimoto-twist-kawasaki` | `twist_vertex_flat_gen`, `twist_vertex_flat`, `twist_parallelogram` |
  | `T-fujimoto-twist-layer-orders` | `flat_A_iff`, `flat_B_iff`, `flat_C_iff`, `flat_D_iff`, `flat_classification`, `flat_maekawa`, `twist_folded_state`, `twist_mv` |
  | `T-fujimoto-twist-shift-law` | `pleat_width_gen`, `pleat_width`, `perpendicular_pleat`, `zure_radial` |
  | `T-fujimoto-twist-gluing` | `edges_uniform`, `twist_gluable_iff`, `triangle_twist_obstruction`, `twist_gluable_of_le` |
  | `T-fujimoto-tessellation-half` | `reversed_edgeMark_iff`, `HexCarrier.all_complements_iff_half` |

  `scripts/theorems.py` now resolves nested `namespace` blocks, so
  `Fujimoto.HexCarrier.…` is checked against `namespace Fujimoto` /
  `namespace HexCarrier`; every earlier record still validates.
- `data/research-updates.json`: Fujimoto's baseline and observed head are both
  `05750ca`, so its *Latest developments* section is gone; the two receipt
  claims it listed remain on the project record.
- The exposition's `upstream` pin is main at `05750ca`. The 39 unregistered
  `lean` references of the first ten topics were re-checked at that tree (each
  declaration starts at its cited line) and are now labelled *upstream main …;
  not yet in this site's theorem register*.

Open upstream, and not claimed here: the whole-sheet layer order (D1‴, SAT
evidence only), physical tessellation, and the mixed-cost conjecture beyond the
checked range.

Fujimoto quotations are English translations (marked *our translation*) of
*ねじり折り (I)* (1981; repr. 2007), cited by page.

## One source of values

| file | role |
| --- | --- |
| `data/fold-specimens.json` | each scene's inputs and the values it claims (crossings, chains, ratios, rounded angle errors) |
| `scripts/fold-model.mjs` | pure kernel: exact reduced fractions; division, halving, tree, chains, rounds, golden chain, angle atlas, mixed-cost search |
| `scripts/fold-scenes.mjs` | builds every frame and description from the kernel; throws if a specimen stops showing its point |
| `scripts/reading_expositions.py` | renders the no-JavaScript fallback tables from the same JSON |

## Scenes

| figure | frames | shows | cited |
| --- | ---: | --- | --- |
| `fold-crease` | 12 | the physical folds: a 3 : 2 sheet creased E→B, then F→C, then square to the base through P; each flap turns over its crease and lands on its exact mirror image | `OnCrease`, `increasing` |
| `fold-divide` | 8 | creases E→B, F→C on a 3 : 2 sheet for a = 1/2, 1/4, 3/4; square and half-turn (method II) | `innerPoint`, `innerPoint_eq_fortyFive`, … |
| `fold-tree` | 6 | division tree to depth 4, unique path to 3/7 | `phiReach_of_coprime`, `phiReach_unique` |
| `fold-cost` | 7 | 1 → 1/2 → 2/3 → 3/5 → 5/8 → 5/13, cost [2; 1, 1, 2] → 5 | `phiReach_count`, `phiReach_unit_iff` |
| `fold-converge` | 8 | Fujimoto thirds from 9/10, error × 1/4 per round, exact | `run_normal`, … |
| `fold-rates` | 8 | thirds, Fujimoto fifths, binary AABB over 12 folds; 81× | register: binary-mark-error, matched-fifths; `rate_ge`, `fifths_comparison` |
| `fold-golden` | 9 | cobweb of φ from 0, Fibonacci ratios within gⁿ⁺¹ | `phi_iterate_error`, `fib_ratio_error`, … |
| `fold-angles` | 6 | side division p. 46: 5-, 6-, 7-gon errors with bounds, octagon exact | `pentagon_error`, `hexagon_error`, `heptagon_error` |
| `fold-atlas` | 4 | all 14 table constructions: 5 under, 6 over, 3 exact | `line_five_error`, …, `nonagon_square` |
| `fold-mixed` | 7 | 1/11 in 5 halving/division steps vs 10; cost chart to q = 64 | `mixReach_unit`, `mixReach_unit_lower` |
| `twist-vertex` | 11 | hexagon twist pattern (r = 1/3), parallelogram pleats; one inner vertex, a test point reflected in creases a, b, c, d and back; r = 1/2, 1/4 | register: twist-kawasaki |
| `twist-collapse` | 7 | paper view: the hexagon twist collapses, mountains solid and valleys dashed; folded for r = 1/3, 1/2, 1/4 | register: twist-layer-orders, twist-shift-law |
| `twist-layers` | 8 | the folded cross-section of one vertex for orders A–D at β = 120°, 90°, 45°, with the piercing crease; ranges and counts | register: twist-layer-orders |
| `twist-zure` | 7 | paper view: pleats square to the outer edges as the centre turns φ = 0°…30°; the ずれ collapse and the basic twist compared | register: twist-shift-law |
| `twist-gluing` | 7 | triangle twist at β = 90°: edge types forced round the cycle until they clash; square glues; chart for n = 3…8 | register: twist-gluing |
| `twist-tessellation` | 5 | three mutually adjacent hexagonal twists; exit marks meet iff r + s = 1; only ½ satisfies all three | register: tessellation-half |

## Twist part

The last six topics follow *Twist Origami I* pp. 6–14. `scripts/twist-model.mjs`
is a separate kernel, because twist coordinates involve e^{2πi/n}:

- the pattern (outer Aₖ = ωᵏ, inner Bₖ = r·u·ωᵏ, pleat directions at sector
  angle β) and its 2n + 1 convex faces, clipped from the outer polygon;
- the folded map of every face as a plane isometry (centre fixed, pleat k
  reflected in its inner edge, wedge k = pleat k ∘ reflection in crease a);
  going round a vertex the other way gives the same map, which is Kawasaki;
- the folded cross-section model of `TwistFolding.lean` (`Flat`, crease
  piercing and crossing) in exact degrees, enumerated over all 24 stackings;
- gluing by brute force over valid orders round an n-cycle; edge marks and
  the axial hexagonal carrier.

Plane geometry is floating point and checked to 1e-9 (in practice ~1e-15).
The layer order of a folded face is order A at each inner vertex (centre on
top: centre 4, pleat k − 1 3, wedge 2, pleat k 1), interpolated along a pleat
between its two vertices; only the vertex orders are proved.

## Paper view (three.js)

`fold-crease`, `fold-divide` and `fold-converge` fold paper, so where WebGL is
available they are shown as paper: a kami sheet (coloured front, white back, fibre grain and a
bump map) on a cutting mat, lit by a low sun with soft shadows. Flaps turn
continuously about their crease lines; each crease of `fold-divide` is made by
folding over and back, and its last step spins the square half a turn. In `fold-converge` a strip is folded end onto
the last mark and back, Fujimoto's trial division of thirds; the newest crease
is red, earlier creases stay, and each folded end lands exactly on the previous
mark (tested). A scene may set `three.view`, the camera direction; the strip
uses a more frontal view than the sheets. Creases
are pressed into both faces of the paper, pencil marks sit on the front, and
labels follow the corners and marks.

| file | role |
| --- | --- |
| `scripts/fold3d-geometry.mjs` | pure: clipping a sheet at a crease, rigid turn about it (lands on the mirror image at 180°), spin, covered marks, timed transitions between states |
| `scripts/fold3d-paper.mjs` | procedural paper and mat textures, shared with the [folding workbook](folding-workbook.md) |
| `scripts/fold-3d.js` | the three.js stage: lighting, camera framing, labels |
| `scripts/build_fold3d.mjs` | bundles it with three.js (already a site dependency) into the classic script `assets/fold-3d.js` via rolldown; deterministic, loads from file://, no external requests |
| `scripts/fold-scenes.mjs` | each paper scene carries `three.states`, one per drawn frame, built from the same exact values; `step` is its Play interval |

`twist-collapse` and `twist-zure` use twist states
`{kind: 'twist', n, r, phi, beta, t}`. For a collapse parameter t each face is
placed by `place3d`: pleats turn under about their inner edge and wedges about
crease a, both mountain folds, by 180°·t; the sheet rests on its lowest point.
At t = 0 and t = 1 every face is exactly on its flat or folded position (tested);
real paper bends in between, so intermediate frames are illustrative and say so.
Transitions interpolate t, r, φ and β together. The paper is painted with the
pattern's creases, valleys red and dashed. Fibre textures are now drawn once per
size and copied, so repainting during a tween is cheap.

The drawn SVG frames stay the exact, tested record and the fallback: the player
mounts the paper view only when a scene has `three` states and WebGL is
available, and keeps the SVG (hidden) otherwise. Any one-step move animates the
paper unless the reader prefers reduced motion, which sets each state at once.
The flat and folded states agree with the kernel's rational landings to 1e-9;
in-between angles are rendering, not claims.

## Verification

- `tests/fold.test.mjs`:
  - `tests/fold3d.test.mjs`: paper landings match the exact landings, every
    fold is a rigid turn that tiles the sheet and rises off the table, and each
    step's motion ends on its state and finishes before Play moves on;
  - folds are exact reflections: the two landings, involution, the crease as
    perpendicular bisector (Lean `OnCrease`), and flaps that keep their
    vertices across frames so the player turns them smoothly;
  - inner point on EB and FC on several sheets, and the half-turn identity;
  - every fraction in the depth-9 tree appears once, at depth Σaᵢ − 1; all
    reduced p/q with q ≤ 40 have chain length Σaᵢ − 1; 1/q costs q − 1;
  - midpoint runs are (N + y)/2ᴸ; exact per-round ratios 1/4, 3/8, 1/16; 81;
  - Fibonacci ratios, alternation and the gⁿ⁺¹ bound for 20 steps;
  - angle signs, the proved degree bounds, sin β = 1/3;
  - **exhaustive breadth-first search**: the binary chain is the least mixed
    cost of 1/q for every q ≤ 64 (a one-off run of the same search confirmed
    q ≤ 127, matching the upstream report). This is finite evidence for the
    open conjecture, not a proof;
  - scene purity, bounds, distinct descriptions, motion keys, and refusal of
    eleven specimen mutations.
- `tests/twist.test.mjs`: parallelogram pleats and tiling by faces for ten
  pattern families; Kawasaki's reflection identity and agreement of both routes
  round each vertex; rigid, above-table collapse that ends on the folded maps;
  order A layers at each vertex; enumeration of the 24 stackings equal to
  Lean's `ValidOrder` for n ∈ {3, 4, 5, 6, 8, 9, 12} at every half degree, with
  #M − #V = ±2 and the MV words MMVM, MMMV, VMVV, MVVV; the piercing creases
  named in the Lean docstrings; brute-force gluing equal to `twist_gluable_iff`
  for n = 3…8 at every degree; reversed edge marks and the carrier triangle;
  transitions within the Play interval; refusal of twelve specimen mutations.
- `tests/test_exposition.py`: draft status, registered vs unregistered evidence,
  pin and reference shape mutations, fallback values.
- `scripts/verify_reading_site.py`: each topic's branch links are exactly the
  pinned URLs; `tests/psc_animation_browser.py` audits every frame (fit,
  contrast, controls, no-JS fallback) as for the other expositions, and the
  paper views at every step and viewport (canvas shows paper, labels on the
  canvas, panel present; twist views carry no pins), their motion with and
  without reduced motion for a fold and a twist collapse, and
  loading from file://.

These checks establish the specimen arithmetic and the player's mechanics.
They do not review the prose as teaching, and they do not re-check the Lean.
