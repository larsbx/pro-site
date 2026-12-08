# Torus animation verification — December 7, 2026

## Scope and provenance
- Baseline: local Astro portfolio at `fb944a06f2ce2ba3d9dfb4bddfc9b0b82b8c3dec`.
- PSC [#697](https://github.com/larsbx/pisot-substitution-conjecture-research/pull/697), merged commit `d438bae41a64dab97dcdf0978f15c43c3d44df35`.
- The fetched main file and merged file both have Git blob `dd9be53791389182cae850f4f248db32d56df72a`; the vendored viewer matches, SHA-256 `4c72f661fcf003600cbca2b563b3e22ff58ec6506250cb7f23ec23445560d0a8`. Neither vendored bytes, generated evidence nor existing manifest changed.
- Literal ternary projection retains the named evidence SHA-256 `ccc25feafbe34333aed11c9e0fbaf83ff95cbe51cf489606d5b845a1b21edc89` declared by the pinned viewer and PR. The large original named JSONL was not independently reconstructed here. All 3 × 8,192 recorded letters, certified floor-derived frequencies, residual third frequency and nonunit refusal are retained.
- Fibonacci's continuous normalized translation is distinct from the ternary T² display interpolation. T³ shows a reverse-oriented line; the square remains a discrete integer return section. Rendering coordinates are floating-point approximations, not covering-degree, coincidence-rank, C4 or PSC certificates.

## Changes
One animation clock and snapshot; persistent bounded trace, points, grid, marker and tail buffers; resize-only drawing-buffer updates; static D3/SVG seams and prefix points; cached Canvas layers and a dense pixel raster using all samples. The prior SSR SVG poster was incorrectly left visible (its HTML-style `hidden` property was assigned on an SVG element). Explicitly setting its hidden attribute removes the ghost trace. Camera input supports shortest-arc damped angle/tilt/zoom, direct captured dragging, keyboard controls, reset and native vertical scrolling. Offscreen, document-hide and teardown suspend playback; reduced-motion camera changes snap to targets.

## Matched measurements
Same cloud Chrome browser, 384 × 314 CSS px, DPR 1, Tribonacci T², all 8,192 samples. WebGL context creation is disabled by the browser; all measurements are Canvas projection + D3, not hardware GPU. In the test harness the original CDN imports were rebound to exactly the same installed versions. Each fixed run invokes 120 actual renderer updates at deterministic times or angles; elapsed time is CPU/Canvas/DOM submission including overhead, not pixel presentation, GPU completion or FPS. Browser interval observations are separate.

| Fixed 120-update workload | PSC #697 | Portfolio before | Revised (runs 1 / 2) |
|---|---:|---:|---:|
| Playback batch, total ms | 706.7 | 5.7 | 5.3 / 6.9 |
| Camera sweep, total ms | 681.1 | 1,984.3 | 368.4 / 232.4 |
| Camera p50 update ms | 5.2 | 15.3 | 2.0 / 1.7 |
| Camera p95 update ms | 8.6 | 23.3 | 9.5 / 3.0 |

Camera batch is about 5.4–8.5× faster than the previous portfolio. Previous portfolio playback already had a persistent trace; the fixed playback cost is comparable, not a new order-of-magnitude speedup over that baseline. Live camera p95 CPU submission: 24.1 ms before, 4.2 / 3.2 ms after. Live callback cadence varied: previous playback 14.6 rendered callbacks/sec; revised 7.7 / 20.6. Cloud scheduling and compositing were variable; there is no verified 60-FPS guarantee. Earlier warm-up runs also showed large variance. See raw result JSON.

## Verification
- `npm test`: **31/31** (existing Node tests plus snapshot, buffer lifecycle, merged grid, camera, static SVG and dense raster checks).
- `python -m unittest discover -s tests -p 'test_*.py'`: **11/11**.
- `npm run build` and `python scripts/verify_astro.py`: **15 pages, 7 visible-hydrated islands**, local Three/D3 chunks, no dangling build assets. Vite reported its existing >500 kB chunk-size warning.
- GPU lifecycle test uses actual Three.js geometry/material/camera objects with an injected recording renderer; 360 successive updates preserve the same geometry, point/color attribute versions, marker and dynamic tail. Only one drawing-buffer size call until an actual size/DPR change. Switching forms/models and returning to a cached model retains identity; disposal/context loss hooks checked. GPU rendering itself remains unmeasured because WebGL was disabled.
- Seam and marker correspondence checked at integer, fractional, crossing ±ε, zero, maximum and backward times for all supported models/forms. Original 8,192-point per-letter tests remain.
- Browser verified actual built record and standalone preview: D3 loaded, poster hidden, no desktop overflow, play/pause/restart, model/geometry switch, Fibonacci controls refused appropriately, Smith cube at t=0.1 has continuous cube cursor while flat marker remains at (0,0), all 8,192 paths counted and prefix layer hidden in cloud mode, keyboard angle/zoom and exact reset.
- Independently packaged Astro project built successfully and replayed its six torus tests using the installed versions; generated markup and evidence matched the existing portfolio byte-for-byte.
- Source-only patch applied cleanly in check mode to archived baseline. No other demos, evidence kernels or claim statuses changed. At the December 7 review, no source sync, PR, website publication or deployment occurred. The subsequent GitHub import preserves the reviewed source and does not deploy the site.

## December 8 single-surface follow-up

A running Site still used its pre-fix source at the time of the user report.
The live renderer now has one presentation owner: it detaches the SSR SVG
after the first successful Canvas or WebGL draw, hides the other live
container, and restores the original poster only for a genuine static
fallback or teardown. The interactive homepage keeps the numbered torus lab
link but does not duplicate the live viewer with a static thumbnail.

Browser QA on the rebuilt Astro homepage and record 11.11 observed zero SSR
poster nodes, zero duplicate lab thumbnails, and exactly one visible
3D presentation surface after camera rotation and switching to the quotient
cube. The browser provided Canvas/D3, not hardware WebGL. The surface
transition unit test covers both live paths, repeated updates, and static
restoration; the homepage regression test preserves the no-JS thumbnail.
33 Node tests, 11 Python tests, and the 15-page Astro build passed.
No upstream evidence, coordinate conventions or mathematical claim changed.
