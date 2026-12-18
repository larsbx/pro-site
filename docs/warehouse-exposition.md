# Warehouse exposition (draft)

`expositions/warehouse.html` explains the warehouse-floor research in
`larsbx/traffic-theory-research` as one question: when does a stack grid store
more than racks along aisles without picking slower? It is `status: draft` in
`data/expositions.json`, so it renders with the draft note, cannot be cited by
an outline's `builds_on`, and needs the full exposition review gate (human
review of mathematical fidelity and teaching quality) before promotion.

## Reader and point

- **Reader:** comfortable with grids, graphs and averages; no operations
  research or queueing theory.
- **Point:** aisles cap single-cell storage at 2/3, so storing much more means
  reaching bins that are not at a face. Racks go up and never bury a bin; a
  square stack grid removes the aisles and digs. The draft compares the two from
  1 to 16 levels high, with static and dynamic slotting, and a laboratory shows
  the mechanism: where robot time goes as the height grows.

## Argument, topic by topic

| topic | claim | evidence |
| --- | --- | --- |
| layout | accessible layouts; every third row aisle gives 2/3 | exact |
| depth | single cells cap at 2/3; lanes k deep reach 2k/(2k + 1) | proved (W1, E); comb exact |
| dig-cost | deep lanes trade picks for bins badly; racks go up instead and are the benchmark | simulated |
| stack-grid | 1.61× the bins of racks; with static slotting the pick lead ends at about 8 high | simulated |
| index | dynamic slotting lifts the grid 5–39%; with it the grid leads to 8 high, racks from 12 (crossover about 10–11) | simulated |
| time | laboratory: vary the height; the grid's share of robot time at the bin grows, racks' barely; transfer to equal storage | simulated |
| scope | what is proved, checked, simulated and not modelled | — |

## Evidence kinds

- **Proved (prose, upstream notes):** W1, Theorem E and the comb's exact
  share. None is in Lean or the theorem register; each topic links its note on
  the pinned branch through the `notes` field, rendered as *Research note, not in
  the theorem register*.
- **Exact (site kernel):** every layout frame. `scripts/warehouse-model.mjs`
  computes accessibility and the comb's coverage, κ = 2k + 1 and share
  2k/(2k + 1) on a 4 × 3 torus of periods. The scene builders throw if a
  specimen stops showing its point.
- **Simulated (snapshot):** every pick rate, the mean of three seeds copied from
  the upstream data files listed in `data/warehouse-specimens.json` at the
  pinned revision, and the laboratory's time shares and robot snapshots, one
  seed per height. Every frame and fallback table that shows them says so.

## Files

| file | role |
| --- | --- |
| `data/warehouse-specimens.json` | floors, comb depths and the simulation snapshot, with the source pin |
| `scripts/warehouse-model.mjs` | pure kernel: `accessible`, `unserved`, `charge`, `combFacts`, `tileGraph` |
| `scripts/warehouse-scenes.mjs` | builds every frame and description from the kernel and the snapshot |
| `scripts/reading_expositions.py` | no-JavaScript fallback tables from the same JSON; the `notes` field |

## 3D layer

`assets/warehouse-3d.js` (built by `scripts/build_warehouse_3d.mjs` with vite from
`scripts/warehouse-3d.mjs`, three.js 0.170.0 as pinned in `package.json`) is
loaded only on this exposition. It is a progressive layer over the same player:

- Frames of `wh-access`, `wh-comb`, the first frame of `wh-stack` and the four
  height frames of `wh-time` carry a pure `model`. The player sets
  `figure.pscFrame` and dispatches `psc:frame`; the layer draws the model and
  hides the SVG. Frames without a model (charts, text panels) keep their SVG.
- `scripts/warehouse-3d-model.mjs` turns a model into instance lists without
  three.js, so `tests/warehouse.test.mjs` checks that every cell is drawn once
  and the comb's drawn share is exactly 2k/(2k + 1).
- Racks are drawn as translucent columns so robots in the aisles stay visible;
  stacks bin by bin. Highlighted cells are amber in both 3D and SVG.
- In `wh-time` the robots replay 120 recorded ticks
  (`data/warehouse-robots.json`, written by `scripts/sync_warehouse_robots.py`
  from the pinned upstream run); the first tick equals the specimen snapshot,
  and the test checks every tick puts no rack robot on storage. Motion starts
  paused under reduced motion and has its own Pause/Play button.
- Without WebGL, JavaScript, the replay file (e.g. over `file://`) or on any
  error, the SVG frames and descriptions remain unchanged.

## Verification

- `tests/warehouse.test.mjs`:
  - accessibility on hand-built floors and 500 seeded random floors;
  - W1's finite form |S| ≤ 2(|A| − 1) + 4 on every accessible layout of the
    small square floors, exhaustively, and k = Δ − 2 − t on three lattices;
  - the comb for k = 1 to 6: every brick touches a bar, κ = 2k + 1, exact share,
    and the torus tiles cover every cell once;
  - the snapshot's trade-offs, scene shape, purity and labels;
  - the laboratory: 64 robots per snapshot, none on rack storage, and the
    grid's share of time at the bin rising with height.
- `tests/test_exposition.py`: the draft's figures, notes, pin agreement and
  simulation labels in the fallback; a bad note path is rejected.
- `tests/psc_animation_browser.py` runs the per-frame player audit on this
  exposition like every other.

These checks establish the layout facts drawn and the player's mechanics. They
do not review the prose as teaching, re-run the simulations, or check the
upstream proofs.
