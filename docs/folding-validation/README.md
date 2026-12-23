# Checking the folding workbook

**Reader:** maintains the [folding workbook](../folding-workbook.md) and wants
to know how far its pictures can be trusted. **Point:** of the 162 states marked
“drawn”, computation now settles 20; the rest need paper, and nobody has
folded one for this record yet.

## Three kinds of evidence

| kind | what it says | where it is |
| --- | --- | --- |
| computed | an unstretched, untorn state exists on these creases; for flat states, with a possible layer order | [`inventory.md`](inventory.md), checks marked `exact` or `numerical` |
| physical | what someone's paper did, in a named round, on a date | [`observations.json`](observations.json), empty so far |
| approximate | a movement between two states, or a state in which paper must bend | class “Between two states” |

None follows from another. A computed state may still be impossible to reach by
hand, because the checks ignore thickness, stiffness and the way there. Paper
that reaches a shape does not show that the drawing's proportions are right.

## The drawn states

| class | states | finals | what is left to do |
| --- | --- | --- | --- |
| Already computed | 7 | 3 | nothing to compute: the label “drawn” is out of date |
| Now computed | 4 | 2 | fang of shark 7 and 9, concave tetrahedron 14, grapes 19: could replace the drawings |
| Between two states | 6 | 0 | exactly impossible without stretch; the picture can only suggest the movement |
| Creases disagree | 3 | 1 | Gepetto 10, six-pointed star 8, concave cube 11: the printed creases need correcting |
| Computed base, drawn finish | 65 | 15 | the last computed state is rechecked; the finishing folds exist only as words |
| Figure only | 77 | 16 | no crease data leads there |

[`inventory.md`](inventory.md) has one row per state with its checks and the
question a folder should answer. The classes are assigned by hand; the code
refuses a drawn state without a class, and a class whose checks fail.

## What the checks found

Differences between the workbook and its own creases. The pages are unchanged.

1. **Stale labels.** Box 13–15, hexagonal box 14–15, coffee cup 12 and empty can
   10 are computed. `collapse` in `kernel.mjs` copies the `drawn` flag of the
   step before.
2. **Gepetto, step 8.** With the hands as printed, square E cannot stay flat and
   twist flat: its four pleats would each have to lie over the next. The same
   twist works when E is turned 45°. That pattern is ours, not the booklet's.
3. **Six-pointed star, step 7.** The creases named there cannot fold by
   themselves. With the long diagonal of step 5 they can, but not with the
   mountains and valleys shown.
4. **Concave cube, step 8.** The renewed creases form three runs of four edges. To
   draw the twelve edges of a cube once takes at least four runs.
5. **Pinocchio, step 5.** The text puts the pentagon's point under a corner of the
   square; the picture puts it under the middle of an edge.
6. **Grapes, step 10.** The grid has room for 4½ triangles along the sheet; a berry
   needs five.
7. **Wraps.** The square, hexagon and octagon are exactly regular. The pentagon is
   off by 0.43° in one angle, as its page says. For the heptagon the text's
   creases meet at 126.87°, the animation's at 128.57°.

Items 2–4 concern our redrawn creases. They do not show an error in Fujimoto's
booklet, which was not consulted for this work.

## How it is computed

| file in `scripts/folding/validation/` | role |
| --- | --- |
| `exact.mjs` | exact numbers: fractions and nested square roots |
| `geometry.mjs` | the checker: lengths, joins, cover, layer order. It shares no code with `kernel.mjs` |
| `checks.mjs` | the named checks and the newly computed states |
| `inventory.mjs` | the class of every drawn state |
| `protocol.mjs` | what the fold tests print, ask and measure; the form of an observation |
| `sheets.mjs`, `render.mjs` | the booklet and its PDFs |
| `build.mjs` | writes `inventory.md` and `inventory.json` |

The kernel proposes a state; the checker recognises its corners as exact numbers,
places every face again by reflection, and tests the result. An exact check
therefore does not rest on the kernel's rounding or on its search. A check that
says a pattern *cannot* fold rests on the argument in its claim; where it also
asks the kernel, that is a second opinion. The tests feed the checker stretched,
torn and wrongly stacked paper to show that it can fail.

The layer-order condition is the one used by `twist_global.py` in the
[Fujimoto research](https://github.com/larsbx/fujimoto-oragami-theory-research).
Its solver was run once by hand on seven of the twists used here: it also finds a
valid order for each, with the same number of overlapping pairs. That run is not
part of the tests.

**Not covered.** The heptagon twist is numerical only. For solids the checks cover
lengths and joins, not collisions between parts. Movements, thickness and
finishing folds are not checked. The workbook's 0.618 for the golden ratio lets
one layer overrun a crease slightly in two models; paper will not notice.

## Fold tests

[`fold-tests-a4.pdf`](fold-tests-a4.pdf) and
[`fold-tests-letter.pdf`](fold-tests-letter.pdf) hold the same 34 pages for the
five wraps, Pinocchio, Gepetto and the six-pointed star. Print at 100 % and check
the 100 mm bar.

| round | paper | a failure points to |
| --- | --- | --- |
| A | plain square, instructions only | the words or pictures |
| B | the workbook's creases, printed | the crease pattern |
| C | our control pattern, Gepetto only | the folding itself, not the workbook |

Predictions are on the last pages, to be read after measuring. In Pinocchio's
round B the pentagon is turned to match the text.

### Recording a result

Add one entry per person, model and round to `observations.json`, then rebuild:

```json
{
  "model": "gepetto", "round": "B",
  "folder": "initials", "date": "YYYY-MM-DD", "paper": "copy paper, 80 g/m², 180 mm",
  "steps": [{"step": 10, "outcome": "stuck", "note": "what happened"}],
  "measures": [{"id": "e-b", "value": 26.5}]
}
```

`outcome` is `as shown`, `differs`, `stuck` or `not tried`. The measure ids are on
the record sheets; give the longest and the shortest as two entries. Round C is
kept but never counts for a step of the workbook. Entries for other models are
accepted without measures. The tests check the form only: enter nothing that was
not folded.

## Rebuilding

```sh
node scripts/folding/validation/build.mjs
NODE_PATH=$(npm root -g) node scripts/folding/validation/render.mjs   # needs Playwright
node --test tests/folding-validation.test.mjs
```

The test fails when the inventory or the PDFs are older than the source. These
files stay in `docs/`; the site build does not publish them. Whether instructions
for whole booklet models may be published is still open from the workbook's own review.
