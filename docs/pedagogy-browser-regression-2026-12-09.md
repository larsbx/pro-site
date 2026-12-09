# Pedagogical pop-outs — native browser regression follow-up

**Date:** 9 December 2026 (America/New_York).

**Base:** [main ba3e1428627c79976515fdd573a669b5b0674ae7](https://github.com/larsbx/pro-site/commit/ba3e1428627c79976515fdd573a669b5b0674ae7), the merge of [PR #5](https://github.com/larsbx/pro-site/pull/5), which already contains the shared pedagogical system and glossary on top of [ray atlas PR #4](https://github.com/larsbx/pro-site/pull/4). This is a local follow-up, not a remote branch, pull request, publication or deployment.

## Review decisions

The existing 111-topic catalogue, native dialog, Preact component, stable IDs, layouts, source snapshots, lazy islands and three guided lab derivations were retained. Related controls have shared topics where the explanation names the individual actions; ordinary navigation and already self-explaining close controls do not need a second help button.

- Keep the default pop-out to **What it is** and **Why it matters**, with a collapsed **Related terms** disclosure. Reset its state and scroll position on every opening.
- Position beside the described visual or linked-view group when there is room. On smaller screens clamp to the viewport; remeasure after disclosure and resize. Keep Close in view inside the scrolling card.
- Keep native keyboard, focus, and backdrop behavior. Prevent both key-down and key-up events on explanations from triggering the demonstration's global shortcuts.
- Give the torus's fallback, WebGL view and legend and the atlas's selection-only fractions explicit descriptions. Clarify the graph/selection scope and finite-prefix limitation in the atlas explanation. Distinguish Gridlock City's display-only jam-loop switch from the traffic-rule settings.
- Add reachable help to the city proof/legend windows without changing their original close handlers, dynamic readouts, or model scripts. Keep the help and close targets separate.
- Use exact accessible-name selectors in the browser suites. Exercise content after native disclosure publication rather than assuming an asynchronous update has already completed.

## Current implementation boundaries

- The original shared component and topic count are unchanged. The only scientific-component edits are descriptive attributes and presentation group markers.
- All protected upstream/model sources, dependency pins, exact/numerical data and poster images remain byte-identical to the inspected base (see the accompanying source-integrity manifest). The original three imported lab HTML files are untouched. The generated guided derivatives and their hash receipt are rebuilt deterministically.
- Atlas exact JSON SHA-256 remains `c5834767d3fb84d07fcddd8f7e7f6f26aee93482113972fe425cf17734444c4b`. The archived 357 traced addresses, 26 components, six separator graphs and seven exact emitter sections retain their original source identities. The wide control still refuses acceptance; the narrow finite package is not a new C1 certificate.
- The offline review contains the original four island implementations and guided local labs. Its one-file catalogue is a review adaptation of the same source, not a new hosted site. The full routed Astro build preserves its 16 pages and nine visible-hydrated island instances.
- Gridlock City's optional arbitrary-place lookup remains network-backed; the six baked street windows work locally. The pinned original paused-dashboard sample limitation is disclosed in its help and is not altered by this presentation patch.
- No fresh upstream emitter run, mathematical theorem, physical fold/structural certificate, road-prediction claim, manual screen-reader test, or cross-browser certification is asserted.

## Reproduction

The local build uses locked dependencies. Node 24.22.3, npm 11.21.3, Python 3.12.16 and Chromium 158.0.8127.0 were available in the review environment. The system Chromium wrapper had no underlying executable; a genuine cached Chromium headless runtime was used via `CHROMIUM_EXECUTABLE` (not added to the project's dependencies).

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

# Set CHROMIUM_EXECUTABLE to a working local Chromium if necessary.
python3 tests/browser_check.py --preview review/portfolio-pedagogy-preview.html
python3 tests/atlas_browser.py
python3 tests/pedagogy_browser.py
```

Open the one-file review locally for all four live islands and three guided laboratory pages. To inspect the exact routed build, extract the review archive and serve its `dist/` directory over loopback:

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Visit http://127.0.0.1:8000/ in a browser. This is not a deployment.

## Executed verification

All checks below completed successfully.

| Check | Result |
|---|---|
| Locked dependency installation and Astro build | Passed; 16 pages, nine visible-hydrated islands, 14 local JS chunks |
| Node contracts and model regressions | 51/51 passed |
| Python catalogue, atlas, glossary and omission/substitution checks | 26/26 passed |
| Actual SSR help contract | 162 help triggers, 1,073 described targets, 73 statically rendered topics; all three guided lab derivatives match |
| Deterministic site and source-derived visual regeneration | 14 project pages, 30 permanent IDs, 68 source records, five visual previews; no drift |
| Protected byte identity | 70 files match the main-base bytes (upstream/model files, archived data, raw labs, canonical catalogue and dependency pins) |
| Existing portfolio browser suite | HTTP and file, 1,440/768/390/320 px, filters, keyboard navigation, all three inline demos, existing paper labs, and no-JS static content |
| Existing atlas browser suite | Both Astro routes, exact linked row/vertex selection, graph and width controls, denial and no-certificate flags, exact JSON download hash, offline atlas preview, old islands and no-JS SSR |
| Native help browser suite | All 111 distinct topics opened, current What/Why text, native accessible descriptions on representative controls, Enter/Space/Escape, Close/backdrop, focus restoration, 32/44 px help targets, desktop linked-view placement, expanded glossary scroll/close, true touch 320/390 px, guided lab windows and dynamic controls |
| Full one-file review offline | HTTP denied even on loopback; all four live island types, embedded Gridlock City and both paper-lab local Blob pages, help interactions; no attempted HTTP(S) requests or page errors |

The actual browser runs also exercise no-JavaScript poster/readout content
without dead help affordances. The help interaction suite deliberately waits
for the original City pause label to be published by its frame and for native
details/ResizeObserver layout to settle. It tests city-window help while the
corresponding window is open, then closes the window before exercising
underlying controls. These tests do not force clicks through occluding layers.

Raw logs, original-source byte identities, desktop and touch screenshots, the
compiled routed Astro build and an applicable unified patch are included in the
review archive.
