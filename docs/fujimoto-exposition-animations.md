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

The white paper's results are formalized on the upstream branch
`open-questions` at `4ae07b592d24e3afdff94a2028bc26ae29237980`, which is not
merged into upstream `main`. The site's theorem register pins the Fujimoto
programme to main at `3d7762ff`, so these results are **not** admitted to the
register here. Instead:

- the entry carries an `upstream` pin `{repository, revision, ref}`;
- each topic lists its declarations as `lean: [{path, line, name}]`, rendered as
  commit-pinned links under *Unregistered formalization (… not merged upstream
  or reviewed here)*, in a separate `upstream-line` paragraph;
- only the two reviewed calibration theorems (`binary-mark-error`,
  `matched-fifths`) are cited through `theorems`.

All 33 names were checked once against the pinned tree (each declaration starts
at the cited line; no `sorry` in `FujimotoOrigami/`). CI checks the shape of the
pins, not the upstream bytes. Admitting the results to the register requires
upstream to merge `open-questions`, a pin refresh, source-bound theorem notes and
review; nothing here promotes them.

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
| `scripts/fold-3d.js` | the three.js stage: procedural paper and mat textures, lighting, camera framing, labels |
| `scripts/build_fold3d.mjs` | bundles it with three.js (already a site dependency) into the classic script `assets/fold-3d.js` via rolldown; deterministic, loads from file://, no external requests |
| `scripts/fold-scenes.mjs` | each paper scene carries `three.states`, one per drawn frame, built from the same exact values; `step` is its Play interval |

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
- `tests/test_exposition.py`: draft status, registered vs branch evidence,
  pin and reference shape mutations, fallback values.
- `scripts/verify_reading_site.py`: each topic's branch links are exactly the
  pinned URLs; `tests/psc_animation_browser.py` audits every frame (fit,
  contrast, controls, no-JS fallback) as for the other expositions, and the
  paper views at every step and viewport (canvas shows paper, labels on the
  canvas, panel present), their motion with and without reduced motion, and
  loading from file://.

These checks establish the specimen arithmetic and the player's mechanics.
They do not review the prose as teaching, and they do not re-check the Lean.
