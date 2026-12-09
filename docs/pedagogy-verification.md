# Pedagogical pop-outs — local implementation and verification

**Follow-up:** [9 December 2026 native browser regression](pedagogy-browser-regression-2026-12-09.md)
records the subsequent real-browser checks and presentation refinements on
merged PR #5. The evidence and limitations below are the historical receipt
for the initial implementation.

**Review date:** 8 December 2026 (user's local date).
**Inspected base:** [pro-site main cb42e95b92d0db9d7205aed09f4f436098b87639](https://github.com/larsbx/pro-site/commit/cb42e95b92d0db9d7205aed09f4f436098b87639), the merge of [PR #4](https://github.com/larsbx/pro-site/pull/4). Exact recovered Git tree: `4f8996c07799697a05534956d02a20d1fb49868e`. All 139 files were retrieved and individually Git-blob-verified; the reconstructed tree matched exactly. This is a local proposal, not a pushed branch, PR, publication or deployment.

## Design

- **106 authored topics** in one local catalogue; each supplies a title, “What it is” and “Why it matters.” The Python-generated shell, Preact islands and imported lab adapters reuse the same catalogue, CSS and native-dialog controller.
- Tiny visual question-mark glyphs with separate 32 px desktop / 44 px narrow or coarse-pointer target areas. No prose is permanently added to the compact portfolio. Related controls share a help affordance (camera, playback, layers, exports, etc.); each has a real description association. Standard navigation and already self-explaining evidence disclosures do not gain gratuitous help icons.
- Buttons use native semantics, a specific accessible name, `aria-haspopup`, `aria-controls` and expanded state. Hidden descriptions are referenced by `aria-describedby`. One named native modal per document has separate What/Why sections, a close button, Escape and backdrop dismissal, focus restoration and viewport clamping. Event handling for help does not invoke the scientific controls or their shortcuts. No extra hydrated islands, remote libraries, analytics or model loops.
- Original fallback SVGs/labels, generated record IDs, source evidence and links are preserved. No-JS/unsupported-dialog fallback hides nonfunctional new buttons; the original static presentation and descriptions remain.

## Coverage

| Surface | Attached help |
|---|---|
| Numbered register | Search/Find/slash, discipline, maturity, reset, data export, every source-derived visual lead and lab thumbnail |
| Literal substitution | Word preview, k, iterations, seed, full counts, incidence matrix |
| Prime-field notebook | Prime, c, start, residue grid, ordered sequence, exact tail/period/visited readout |
| Evidence lifecycle | Revision/reset, lane Pass/Fail, Try verification, gate result and authority boundary |
| Rauzy torus | Embedded torus/cube, square/return section, camera/surface/reset, substitution, form, trace, playback/restart, all returns, math/source/engine |
| BML | Grid and metrics, play/step/reset, rule, density, rate, grid size, seed, city/torus switch, guided street view |
| Rational wake | Numerical raster, exact cycle/fractions, denominator, numerator and backdrop toggle |
| Ray atlas (11.13 and 21.14; lab 44.13) | Source row and tip selection, numerical parameter plane and mark selection, layers, focus, exact address circle, graph scope/vertex, source-row inspector, incidence/carriers, half-width, gates, exact tables, JSON exports and provenance |
| Imported paper and traffic labs | 37 additional grouped topics covering their controls, drawings/tables, metrics, negative controls, print/export, and model boundaries |

Pointer-accessible atlas marks have equivalent native source-row/vertex selectors. In the guided copies, help attaches to stable containers and refreshes description associations for dynamically rendered motif cards and fold angle rows, without replacing engine scripts.

## Source and evidence integrity

The mathematical models, torus/BML render pipeline, vendor directories, atlas exact/data/raster, wake data/raster, torus named evidence and original three upstream lab files are unchanged. The torus HTML template and generated markup receive presentation/help changes only. The Astro home retains its three visible-hydrated islands and both atlas record routes retain their separate wake/atlas instances. The single-file review intentionally presents the atlas live on the home Math-vizops card so all four live demonstrations can be inspected in one file.

The three separately generated `demos/guided/*.html` files preserve the full original HTML bytes except for an appended guide block before the closing body. Their individual original/derivative hashes and input hashes are recorded in `data/pedagogy-lab-provenance.json`. They are staged locally and used in the portfolio links/frame. The source-only fallbacks and pinned raw pages are still available in the full build. No new physical-folding, structural, road-prediction, membership, landing, existence, localization or PSC/C1 theorem claim is made.

Atlas exact JSON SHA-256 remains
`c5834767d3fb84d07fcddd8f7e7f6f26aee93482113972fe425cf17734444c4b`.
The archived 12-character emitter stamp, recovered full digest, numerical placements and finite incidence flags stay distinct. The wide control still refuses; all four incidence rows still lack theorem acceptance, certificate emission and C1 proof.

Gridlock City's underlying paused-dashboard cache issue is unchanged in this presentation increment; the guide explicitly describes the displayed sample limitation after paused configuration changes. No optional arbitrary-place lookup is necessary to run the six baked maps offline.

## Executed verification

| Gate | Actual outcome |
|---|---|
| Exact source recovery | 139 blobs; exact Git tree match |
| `npm ci --offline --no-audit --no-fund` | Existing lock installed (298 packages); no dependency changes |
| `npm run build` | 15 Astro pages; successful, existing large-chunk warning |
| `npm test` | **45/45** (39 existing + 6 help controller/recipe tests) |
| `python3 -m unittest discover -s tests -p 'test_*.py'` | **21/21** (17 existing + 4 help/provenance/negative-control tests) |
| `python3 scripts/verify_astro.py` | 15 pages; 9 visible-hydrated instances; 14 local JS chunks |
| `python3 scripts/verify_pedagogy.py` | 154 SSR help buttons; 1,055 described targets including repeated atlas marks; 68 initially rendered topics, conditional and imported-lab topic coverage; 3 matching guided derivatives |
| `python3 scripts/build.py --check` | 14 project records; 29 permanent IDs; 68 source records |
| `node scripts/visual_previews.js --check` | All five source-derived static visual previews |
| Standalone portfolio, atlas, torus builds | Successful; portfolio uses real components, local poster fallbacks and inlined guided labs; syntactically validated emitted scripts and one local JS/CSS bundle |
| Help controller DOM-contract tests | Correct topic/content, keyboard-event isolation, focus-restoration logic, native-dialog unsupported fallback, pointer/close/backdrop paths, clamping calculation at 320/390/1440 px, dynamic re-association |
| Omission/substitution controls | Missing trigger/description, wrong descriptor, nested trigger, uncovered control or substituted evidence text are refused |
| Guided source recipe contract | Every initial imported lab visual/control has a matching selector; all 37 anchors unique; dynamic roots identified |
| Whitespace | Proposed diff passes `git diff --cached --check` |

The Node contract tests use a small DOM harness, not an actual browser's native focus/keyboard implementation. The selector checks use the existing locked Astro HTML parser. The Python checks parse the actual SSR output.

### Independent archived atlas oracle replay

All 11 upstream test function bodies were replayed on the same recovered exact JSON. The three reference modules were retrieved at finite-mandelbrot-research revision `d73a577f1c0de1f954f74b4dfa9d1b9a97dfdb85`; each fetched file matched its Git blob:

- `reference/python/c1/kneading_reference.py`: `55dcfc32dc476b37f2e9cfa4289ed21e55e22183`
- `reference/python/c1/misiurewicz_catalogue_reference.py`: `7a69f96b17955ce3443319e4c366b834823901b6`
- `reference/python/c1/misiurewicz_prefix_graph_reference.py`: `c2cebaa759d546043e08770a66f5c4d651f0a57d`

The locally vendored upstream test source and recovered JSON were checked against their recorded full hashes. This separate source-file replay is not the repository's clean-checkout gate or a fresh Mojo invocation. The clean-checkout command correctly refused the vendored partial checkout. Exact counts, catalogue addresses, kneading, tuning, individual graph pairs, rational density, incidence, and the non-claims all passed.

### Not executed: native browser interaction

The executor has Playwright but Chromium's installed wrapper points to a missing `/usr/lib/chromium/chromium` binary (exit 127); its cached Playwright browser is absent. The separate cloud browser could not reach the isolated local loopback preview. There are **no new real-browser screenshots, touch/keyboard interaction pass, layout/overflow measurements or screen-reader certification** for this change.

The new optional `tests/pedagogy_browser.py` has been syntax-checked. It is prepared to exercise actual desktop and 320/390 px touch layouts, native Enter/Space/Escape and focus restoration, backdrop dismissal, selected model invariants, embedded guided city, dynamic paper cards, offline one-file preview and absence of remote requests. The previous atlas/portfolio browser suites remain (only selectors/path changed for the new affordance/guided page). Run all three with a working local Chromium before approving deployment.

## Reproduction

From the exact base, apply the supplied patch. With Node 24 and Python 3.12:

```sh
npm ci
npm run build
npm test
python3 -m unittest discover -s tests -p 'test_*.py'
python3 scripts/verify_astro.py
python3 scripts/verify_pedagogy.py
python3 scripts/build.py --check
node scripts/visual_previews.js --check
node scripts/build_help_preview.mjs
node scripts/build_atlas_preview.mjs
node scripts/torus_review.mjs ./review
# With a working Chromium + Python Playwright:
python3 tests/browser_check.py
python3 tests/atlas_browser.py
python3 tests/pedagogy_browser.py
```

The bundled full routed build can be served from loopback without npm or network access; the one-file HTML review can be opened directly. Neither action publishes or deploys anything.
