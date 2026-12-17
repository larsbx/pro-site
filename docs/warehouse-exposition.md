# Warehouse exposition (draft)

`expositions/warehouse.html` explains the warehouse-floor research in
`larsbx/traffic-theory-research` as one question: which designs can compete
with racks along aisles? It is `status: draft` in `data/expositions.json`, so it
renders with the draft note, cannot be cited by an outline's `builds_on`, and
needs the full exposition review gate (human review of mathematical fidelity
and teaching quality) before promotion.

## Reader and point

- **Reader:** comfortable with grids, graphs and averages; no operations
  research or queueing theory.
- **Point:** aisles cap single-cell storage at 2/3, so a challenger must store
  bins behind or above others and make that depth cheap. Racks do it by going
  up; the draft compares two challengers, stack grids (hexagonal and square)
  and puzzle storage, with racks of the same height on the same footprint, fleet
  and lift speed.

## Argument, topic by topic

| topic | claim | evidence |
| --- | --- | --- |
| layout | accessible layouts; every third row aisle gives 2/3 | exact |
| depth | single cells cap at 2/3 whatever the shape; lanes k deep reach 2k/(2k + 1) | proved (W1, W5, E); comb exact |
| dig-cost | deep floor lanes trade picks for bins badly | simulated |
| standard | racks L levels high: more bins, no digging | simulated |
| stack-grid | 1.65× the bins of racks at every height; pick lead shrinks to a tie at 8 high | simulated |
| shape | hexagons pick 3–6% faster than squares on a stack grid, less than W2's 13% | proved (W2) and simulated |
| puzzle | more bins than one-level racks at 89% of the picks; loses to the 1-high stack grid | simulated |
| frontier | only hexagonal stack grids are not beaten on both counts | simulated |
| scope | what is proved, checked, simulated, not modelled and withdrawn | — |

An earlier version of this draft used hexagon aisle rows as the aisle
baseline and drew a basketweave. Neither is a warehouse design; both are
withdrawn, and the scope topic says so.

## Evidence kinds

- **Proved (prose, upstream notes):** W1, W2, W5, Theorem E and the comb's exact
  share. None is in Lean or the theorem register; each topic links its note on
  the pinned branch through the `notes` field, rendered as *Research note, not in
  the theorem register*.
- **Exact (site kernel):** every layout frame. `scripts/warehouse-model.mjs`
  computes accessibility and the comb's coverage, κ = 2k + 1 and share
  2k/(2k + 1) on a 4 × 3 torus of periods. The scene builders throw if a
  specimen stops showing its point.
- **Simulated (snapshot):** every pick rate, the mean of three seeds copied from
  `docs/research/data/2026-12-17-warehouse-challengers.json` at the pinned
  revision. Every frame and fallback table that shows a pick rate says so. The
  puzzle figure is a trace from the simulator: it checks that bins and empty
  cells are conserved and that the target ends at the port.

## Files

| file | role |
| --- | --- |
| `data/warehouse-specimens.json` | floors, comb depths, the puzzle trace and the simulation snapshot, with the source pin |
| `scripts/warehouse-model.mjs` | pure kernel: `accessible`, `unserved`, `charge`, `combFacts`, `tileGraph` |
| `scripts/warehouse-scenes.mjs` | builds every frame and description from the kernel and the snapshot |
| `scripts/reading_expositions.py` | no-JavaScript fallback tables from the same JSON; the `notes` field |

## Verification

- `tests/warehouse.test.mjs`:
  - accessibility on hand-built floors and 500 seeded random floors;
  - W1's finite form |S| ≤ 2(|A| − 1) + 4 on every accessible layout of the
    small square floors, exhaustively, and k = Δ − 2 − t on three lattices;
  - the comb for k = 1 to 6: every brick touches a bar, κ = 2k + 1, exact share,
    and the torus tiles cover every cell once;
  - the snapshot's trade-offs, scene shape, purity and labels.
- `tests/test_exposition.py`: the draft's figures, notes, pin agreement and
  simulation labels in the fallback; a bad note path is rejected.
- `tests/psc_animation_browser.py` runs the per-frame player audit on this
  exposition like every other.

These checks establish the layout facts drawn and the player's mechanics. They
do not review the prose as teaching, re-run the simulations, or check the
upstream proofs.
