# Warehouse exposition (draft)

`expositions/warehouse.html` explains the warehouse-floor research in
`larsbx/traffic-theory-research` as one argument: storage is bought with depth,
and depth is paid for in picks. It is `status: draft` in
`data/expositions.json`, so it renders with the draft note, cannot be cited by
an outline's `builds_on`, and needs the full exposition review gate (human
review of mathematical fidelity and teaching quality) before promotion.

## Reader and point

- **Reader:** comfortable with grids, graphs and averages; no operations
  research or queueing theory.
- **Point:** depth is the single quantity behind every result. Proofs bound how
  little aisle a floor can have (W1, W5, Theorem E); simulations price depth in
  picks and show how traffic rules, a reservation controller and robots on top
  of stacks change that price.

The earlier standalone page combined three separate studies whose headlines
contradicted each other: a 2/3 storage ceiling against an 8/9 comb, one-way
traffic as a loss and as a win, and stack-grid numbers without lift time. The
exposition removes each contradiction by stating its scope:

| apparent conflict | resolution in the text |
| --- | --- |
| 2/3 ceiling vs 8/9 | W1's 2/3 is for cells of depth one; elongated cells (Theorem E, the comb) exceed it |
| hexagons best vs hexagons tie | hexagons shorten travel on open floor (W2), not aisle per bin (W1); in aisle rows they tie, on a stack top they pay |
| one-way loses vs wins | decided by control: local rules with costly passing favour the loop; a reservation controller favours two-way aisles |
| stack grid always wins | with lift time, 16-bin stacks pick about a third of the best aisle floor; 4-bin stacks match it |

## Evidence kinds

- **Proved (prose, upstream notes):** W1, W2, W3, W5, Theorem E and the comb's
  exact share. None is in Lean or the theorem register; each topic links its
  note on the pinned branch through the `notes` field, rendered as
  *Research note, not in the theorem register*.
- **Exact (site kernel):** every layout frame. `scripts/warehouse-model.mjs`
  computes accessibility, W1's neighbour count on each lattice, and the comb's
  coverage, κ = 2k + 1 and share 2k/(2k + 1) on a 4 × 3 torus of periods. The
  scene builders throw if a specimen stops showing its point.
- **Simulated (snapshot):** every pick rate, copied from the upstream data files
  listed in `data/warehouse-specimens.json` at the pinned revision. Every frame
  and fallback table that shows a pick rate says so.

## Files

| file | role |
| --- | --- |
| `data/warehouse-specimens.json` | floors, lattices, comb depths and the simulation snapshot, with the source pin |
| `scripts/warehouse-model.mjs` | pure kernel: `accessible`, `unserved`, `charge`, `combFacts`, `tileGraph` |
| `scripts/warehouse-scenes.mjs` | builds every frame and description from the kernel and the snapshot |
| `scripts/reading_expositions.py` | no-JavaScript fallback tables from the same JSON; the `notes` field |

## Verification

- `tests/warehouse.test.mjs`:
  - accessibility on hand-built floors and 500 seeded random floors;
  - W1's finite form |S| ≤ 2(|A| − 1) + 4 on every accessible layout of the
    2 × 2, 3 × 2, 2 × 3, 3 × 3 and 4 × 2 square floors, exhaustively;
  - k = Δ − 2 − t on the square, hexagonal and triangular lattices;
  - the comb for k = 1 to 6: every brick touches a bar, κ = 2k + 1, exact share,
    and the torus tiles cover every cell once;
  - the snapshot's monotone trade-offs, scene shape, purity and labels.
- `tests/test_exposition.py`: the draft's figures, notes, pin agreement and
  simulation labels in the fallback; a bad note path is rejected.
- `tests/psc_animation_browser.py` runs the per-frame player audit on this
  exposition like every other.

These checks establish the layout facts drawn and the player's mechanics. They
do not review the prose as teaching, re-run the simulations, or check the
upstream proofs.
