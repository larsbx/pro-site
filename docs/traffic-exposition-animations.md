# Traffic exposition animations (draft)

`expositions/traffic.html` is the second animated exposition, and the first
with `status: draft` in `data/expositions.json`. A draft renders with a visible
draft note, is tagged *draft* in the index and on the programme page, and
cannot be cited by an outline's `builds_on`. Promoting it to `reviewed` needs
the full exposition review gate: human review of mathematical fidelity and of
teaching quality.

## Source and semantics

Pinned to `larsbx/traffic-theory-research` at
`24f35bba5851bfc83b75b0ae7df80d60eceab966`, which is upstream main.

- A state assigns each cell at most one car, east (E) or north (N).
- Even ticks open the east gate and odd ticks the north gate.
- A car moves when its gate is open and its next cell was vacant at the start
  of the tick.
- `bml_even` and `bml_odd` (`formal/lean/BML/NetInstances.lean`) prove this
  net's ticks are exactly the BML half-steps.

## One source of states

| file | role |
| --- | --- |
| `data/traffic-specimens.json` | the five specimen states, rows listed top to bottom (the last row is y = 0) |
| `scripts/traffic-model.mjs` | pure kernel: `tick`, `run`, `audit`, `stuck`, `undelayed`, `blockerPath`, `leastStuck` |
| `scripts/traffic-scenes.mjs` | builds every frame, count and description from the kernel |
| `scripts/reading_expositions.py` | renders the no-JavaScript fallback table from the same JSON |

Each scene builder throws if its specimen stops showing its point, for example
if the free run is ever delayed or the column stops being stuck.

## Scenes

| figure | specimen | cited result |
| --- | --- | --- |
| `traffic-tick` | 4 × 4, 2 E + 2 N, six ticks with one block at tick 0 | class conservation |
| `traffic-stuck` | full east row, stuck; the same row plus a north car that only waits | gridlock criterion (window 2) |
| `traffic-blocker` | 9-car stuck state, walk from (3, 0) repeats at i = 1, j = 9 ≤ 9 | blocker cycle |
| `traffic-least` | 4 × 3: a 3-car column is stuck, a 4-car row is stuck, a 2-car column is not | MX-G with ℓ = 0 and no roundabouts |
| `traffic-free` | 8 cars, half of 4 × 4, back to the start after 8 = 2 × 4 ticks, never delayed | free recurrence |
| `traffic-roundabout` | one roundabout's cells a, c, b; then the RB-F construction with 4 E + 4 N on 4 × 2 (g = 2, m = 4), 8 = W·H cars, every car moving at every step and back at step 8 = 2·lcm(4, 2) | roundabout capacity and frontier |

The roundabout kernel (`rbStep`, `rbFreeWith`, `rbRun` in `scripts/traffic-model.mjs`)
follows `bml/roundabout.py`: cells a (south-west, east only), c (south-east, shared)
and b (north-east, north only); no gates; the merge into c admits exactly one car.
Its no-JavaScript fallback is a table of the three cells, not a state.

## Verification

- `tests/traffic.test.mjs`:
  - a hand-computed tick and wrap;
  - per-class conservation and immutability on 400 seeded random runs;
  - stuck ⇔ two unchanged ticks ⇔ never changes, on 800 runs;
  - the blocker repeat bound on every car of every random stuck state;
  - least jam = min(W, H) by exhaustive search on 2 × 2 through 4 × 3 (3¹² = 531,441 states);
  - every specimen claim, plus scene purity, bounds and descriptions.
- One-off cross-check (not part of CI): the kernel agreed with upstream
  `bml/model.py` (`step`, `is_fixed`) on 2,000 random states. Upstream
  `bml/mixed.min_gridlock` with no roundabouts returned min(W, H) for 3 × 3,
  4 × 3, 5 × 3 and 4 × 4.
- `tests/psc_animation_browser.py` runs the full per-frame player audit on every
  exposition: frame fit, contrast, controls, source anchors and the
  no-JavaScript fallback.

- `tests/fixtures/roundabout-upstream.json` was generated from upstream
  `bml/roundabout.py` at the pinned revision. It holds 160 random three-step runs
  under both merge priorities, and 216 `free_with` constructions (every point on
  the RB-F boundary for 2 ≤ W, H ≤ 5, plus a sample inside it), each one
  `is_free`. The node tests replay all of them.

These checks establish the finite specimen facts and the player's mechanics.
They do not review the prose as teaching.
