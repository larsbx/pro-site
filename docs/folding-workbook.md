# Folding workbook

`folding.html` and `folding/<model>.html` teach every model and construction in
Shuzo Fujimoto, *創造性を開発する ねじり折り (2)* (Twist Origami 2, 1983),
booklet pages 2–52. **Reader:** can fold a sheet in half; knows no twist
folding. **Point:** each model can be folded from its page alone.

## What a page claims

- A state is **computed** when it comes from the crease pattern. The kernel
  checks that no part of the sheet is stretched or torn and, for flat states,
  that the layers have an order without crossings. Otherwise it throws.
- A state is **drawn** when it follows the booklet's figure. It is marked on the
  page and is a guide to the shape only.
- The movement between two states is approximate. Paper bends on the way.
- Where a construction is not exact (the pentagon wrap, for example), the page
  says by how much. The polygon wraps fold one flap after another in the
  animation, where the paper closes them as pleats.

The instructions are written anew and the diagrams are redrawn. The scans are
not in the repository. Designs remain their authors'; each page names its source.

## Source

| file in `scripts/folding/` | role |
| --- | --- |
| `kernel.mjs` | the sheet: straight folds, crease-pattern collapse, layer order, audit |
| `program.mjs` | the folding program: each instruction holds its words, its creases and its motion |
| `lib.mjs` | twists, twisted tubes, skeletons and shapes for drawn figures |
| `models-*.mjs`, `models.mjs` | the models, in booklet order |
| `draw.mjs` | the SVG diagram of a step |
| `nest.mjs` | sets layers in one plane of a solid a hair apart, for the diagrams and the paper view |
| `scene.mjs`, `motion.mjs`, `stage.mjs` | states as numbers, the motion between them, the three.js view |
| `build.mjs` | writes `src/generated/folding.json`, `assets/folding/*.js` and `assets/folding-3d.js` |

`scripts/folding_book.py` renders the pages. The player is the one used by the
expositions; it reads words and diagrams from the page, so they exist once. The
page works without JavaScript, and without WebGL the drawings play instead.

## Adding or changing a model

Edit its program and rebuild. Then run `node --test tests/folding.test.mjs`
(geometry, every program, every motion) and, after `npm run build`,
`python3 tests/folding_browser.py` (every state in a real browser).

## How far the pictures are checked

[Checking the folding workbook](folding-validation/README.md) lists every drawn
state with what computation says about it, and has printable fold tests for the
wraps, Pinocchio, Gepetto and the six-pointed star. Changing a model may make
that inventory stale; its test says so.
