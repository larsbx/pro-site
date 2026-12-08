# Numbered research register

Design revision: 7 December 2026.

The user requested a portfolio modeled on the public Johnny.Decimal website.
The design adopts the general area/category/record organization and compact
documentation navigation, not the reference's brand, color scheme, diagrams
or proprietary content. The reference is
[Johnny.Decimal documentation](https://johnnydecimal.com/documentation).

## Permanent addresses

- 00–09: portfolio guide and evidence policy
- 10–19: mathematical research
- 20–29: practical software
- 30–39: cooperative infrastructure
- 40–49: interactive laboratory

The 24 IDs are explicit reviewed mappings in `data/decimal-index.json`.
The 13 project records have dedicated HTML pages. Their older project
anchors remain. The compact index links to each canonical record;
the self-contained review copy retains inline case evidence. The master register can be exported as
JSON or CSV. Every physical site file remains local to the build, except
opt-in external evidence/reference navigation.

## Verification scope

The redesigned index passes its deterministic build, schema validation,
all relative navigation and source-claim checks, negative ID/assignment
controls, and browserless event/model tests. All 13 public project records
and 58 source identities are unchanged from the reviewed portfolio.
The existing upstream laboratory bytes and finite-model implementation
are unchanged.

Actual managed browser preview did not complete: the preview server
started, but the browser renderer crashed and the supported reload timed
out. No alternate browser or network permission route was used. Device
layout and visual rendering therefore remain unverified in this session.

## Compact reading surface

The index uses short topic summaries. Results and scope are visible on
record pages; complete evidence, source notes, labs and guide material
expand on demand. The initial main-content text count fell from 1,748
to 233 whitespace-delimited tokens (closed disclosures excluded). All
19 automated tests passed, including the compact-copy budget and links.
The managed browser returned the complete compact index accessibility
tree, but its renderer crashed before a screenshot could be captured.
Full visual and device QA remain unverified.

## Visual-first records

Six existing project records lead with linked previews, and all five locally
available lab graphics have default model-derived SVGs. No graphic is invented
for the linked-only upstream viewer. The record pages lead with their relevant
existing demonstrations. The compact index retains its 233-word prose budget.
The new visual manifest binds each SVG to the source digest, default parameters,
computed values and scope. The radial motif previews use the reviewed pure
model and the same local witness/layout screens; they are not folding or safety
certificates. The evidence snapshot is explicitly a simulation.

All 22 automated tests and deterministic preview/build checks passed. The five
SVG assets were rasterized and inspected at normal and thumbnail sizes. The
managed browser returned the updated accessible page structure, but its
rendered-layout inspection timed out. Full device and browser screenshot QA
remain unverified.

## Astro islands

The requested PSC torus, traffic BML and Math-vizops wake components are real
Preact client:visible islands on Astro 7.4.14. The default server-rendered
frames are source-derived. The torus uses the original fixed-point frequency
floors, diagnostic letters and refusal control with locally bundled Three.js
and D3.js. BML imports the original sim/raster/RNG modules; every upstream
Python grid/movement fixture was replayed. Math-vizops is separately indexed
at 21.14; its 45 exact wake rows use all 14 verified vendored rational files.
The full ray-address atlas is source-linked because its emitted dataset is not
available in this environment. All earlier IDs and reviewed claims remain.

The current source/fixture tests pass (28), and a real static Astro build emits
15 pages and seven hydrated island instances. The 664 KiB Three.js chunk is
loaded dynamically; no runtime CDN scripts are needed.

Managed preview: Astro 7's detached development command was switched to the
declared static output for internal preview. The static server started, but
the cloud browser transport failed before page navigation; live WebGL and
device-browser interaction are not verified. The compiled hydration bundles,
source digests, 28 automated tests and emitted page resources are verified.

## Animation rendering

The torus retains its Three.js objects and buffers between frames, caches
the D3 projection and Canvas fallback layers, and coalesces input and
playback with requestAnimationFrame. The BML island renders on a fixed
canvas with a device-pixel-aligned grid. Only the visual movement between
authoritative half-steps is interpolated, including copies across identified
edges. Pause settles the pending half-step; reduced motion skips interpolation.
Both render loops stop while hidden. Vendored evidence and simulation code
are unchanged.

All 36 automated tests pass, including exact trace endpoints, wraparound
geometry, all 8,192 sample points, original BML half-step fixtures, and
animation scheduling. The static build and all 15 pages/7 island instances
pass verification. In the managed browser the BML canvas retained its
827 × 298 bounds and backing resolution during playback; pause and single
step worked. The torus advanced its trace, rotated and showed the return-point
cloud in the Canvas/D3 fallback. This browser did not provide WebGL; GPU
rendering, mobile-device performance, and frame-rate measurement remain untested.
