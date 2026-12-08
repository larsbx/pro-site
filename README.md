# pro-site

**Lars Bendixen — research, software and cooperative systems**

Source-only Astro portfolio, with a dependency-free static fallback, based on the initial
`main` commit `d6288f52aa1033f2b19a388872a7d2dae7a1e892`.
The reviewed public-source snapshot is **7 December 2026**. No website deployment, external service, analytics, signing, or live data is required.

## Open the portfolio

Open **index.html** in a browser from an extracted copy of this directory.
The portfolio, three inline experiments and both included Fujimoto laboratories
run using local files. The external evidence/source links are optional
user navigation only.

For a local HTTP preview (not a deployment):

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Visit `http://127.0.0.1:8000/`. Stop the server when finished.

## Update the content and rebuild

The canonical reviewed catalogue is **data/projects.json**. It contains the
project's public repository and inspected commit, evidence maturity, substantive
summary, individual claims and their source IDs, boundaries, and next work.
Every source file link is commit-pinned. Workflow and PR links identify the
observed run or change, its revision, and its distinct state. A successful
named workflow is not a claim that every workflow, dependency audit, or
release gate passed.

`data/projects.schema.json` defines the interchange shape.
`data/project-index.csv` is a generated summary table.

```sh
python3 scripts/build.py                  # validate catalogue and regenerate HTML/CSV
python3 scripts/build.py --check          # reject drift
python3 scripts/build.py --preview /tmp/portfolio-preview.html
```

The standalone preview inlines CSS, JS, and downloadable catalogue data.
Its links to the older research laboratories point to the pinned upstream
source; the full directory includes the offline editions.

## Demonstrations and provenance

- **Literal substitution explorer**: exact finite iterations for the public
  three-letter family, full counts, a bounded visual prefix, and incidence matrix.
  It does not prove the spectral theorem.
- **Prime-field orbit notebook**: exact tail and period on small prime fields.
  It does not claim an analytic Mandelbrot result or generate a canonical
  Mojo certificate.
- **Evidence lifecycle**: simulated current-source/current-policy Lean and
  Quint observations, invalidation, refusal, and unchanged domain authority.
  It invokes no proofs, signatures, transactions, or business services.
- **Fujimoto fold laboratory**: reuse of the public upstream HTML with only
  remote font links removed and document/viewport metadata supplied.
- **Fujimoto paper-motif lab**: byte-identical offline integration of the
  public parameter lab.
- **Gridlock City** (41.14): the traffic repository's simulator, built at the
  pinned commit (`npm ci && npm run build` in `app/`) with only its remote font
  links removed and noindex metadata added. It runs BML rules and traffic laws on
  six baked OpenStreetMap street windows, entirely from the local file. The BML
  island loads it on request through its **Real streets** view.
- **Pisot torus-leaf viewer**: the Astro build embeds the pinned public
  diagnostic with local Three.js and D3.js; the static catalogue provides the source link.

See `data/demo-provenance.json` for the source commits, Git blob IDs, exact
original/vendored SHA-256 digests, and adaptation notes. The public Workflo
site and board are also linked as a case study; no authenticated board is
opened or connected.

## Verification

Python's standard library and Node's built-in test runner are sufficient for
the core checks, including browserless DOM contract tests for the UI handlers:

```sh
python3 scripts/build.py --check
python3 -m unittest discover -s tests -p 'test_*.py'
node --test tests/*.test.js
```

Optional browser checks require Python Playwright and Chromium. The suite
uses a loopback-only static server and checks local-file and HTTP operation,
responsive overflow, filters, keyboard links, exact demonstration outputs,
local laboratory controls, and absence of automatic remote requests:

```sh
python3 tests/browser_check.py
```

The maturity badges are **not a single ranking**. Scoped proofs, finite
certificates, tested software, prototypes and drafts each have different
evidence boundaries. Historical repository receipts and observed named CI
outcomes were inspected; the entire upstream research estate was not rebuilt
for this website. No private repository contents, personal contact details,
student records, account data, confidential operations or answer keys are
included. Default `noindex, nofollow` metadata on the generated portfolio is a
draft safeguard; reconsider it only after an explicit review and publication
decision. No GitHub Pages or Actions deployment is configured.

## Site project preparation

This separate Site source copy keeps the original portfolio source and tests.
After any approved content edit, rebuild the static output before any future
publication decision:

```sh
python3 scripts/build.py
python3 scripts/build_dist.py
python3 scripts/build_dist.py --check
```

The `dist/` tree is generated locally and contains the numbered register, record pages, local laboratories, metadata and required assets. Source synchronization alone does not publish the website. The
project remains subject to explicit deployment authorization.


## Numbered research register

The redesigned portfolio uses a stable area/category/record structure inspired
by the public Johnny.Decimal concepts, with an original visual identity.

- `data/decimal-index.json`: explicit permanent IDs for 24 project, laboratory
  and guide records. Numbers are never derived from list positions.
- `data/decimal-index.schema.json`: interoperable directory schema.
- `data/record-index.csv`: complete master register; `data/project-index.csv`
  also carries each project's decimal ID.
- `records/<ID>.html`: deterministic project detail pages, with breadcrumbs,
  previous/next navigation, source claims, maturity and explicit scope.
- The master index retains the original project anchors, with short summaries
  and links to record pages. Detailed evidence, source notes and laboratory
  controls expand on demand. The standalone preview retains inline evidence.
  Search accepts exact IDs, keywords and auxiliary laboratory/guide records;
  the slash key focuses search. Project filters remain separate from the
  permanent hierarchy.

The source catalogue and reused laboratory bytes are unchanged. Rebuild the
directory and static output together; a duplicate ID, wrong project assignment,
missing record, or unexpected generated record page is refused by the builder.
Assign new IDs explicitly; do not renumber or recycle existing project IDs.

Reference: https://johnnydecimal.com/documentation

## Visual leads

Entries with local demonstrations use source-derived SVG snapshots before the
summary. Each numbered record links its relevant visuals directly to the lab.
The Astro torus island uses the pinned upstream diagnostic and its literal evidence; the static catalogue remains a fallback.
The preview metadata records source digests, parameters, values and scope.
Rebuild with `node scripts/visual_previews.js` before the normal builder;
verify with `node scripts/visual_previews.js --check`. All graphics are local.

## Astro implementation

The maintained Site builds with Astro 7.4.14 and Preact islands. The index and
numbered evidence records retain the reviewed catalogue and stable IDs.
The four live scientific display types hydrate only when visible; Three.js and
D3.js are local, separately loaded bundles.

- PSC: original torus leaf viewer, named diagnostic evidence and all controls.
- Traffic: original seeded BML torus initialization and transition functions,
  with a **Real streets** view that opens the vendored Gridlock City lab
  (`demos/gridlock-city.html`) in a frame only when requested.
- Math-vizops (21.14) and finite-regime Mandelbrot (11.13): the separate
  wake-cycle and ray-address atlas islands. Atlas lab **44.13** reads the
  archived successful math-vizops [site build](https://github.com/larsbx/math-vizops/actions/runs/39678854719), not a new emitter run.
  The original HTML and manifest are pinned; the seven exact sections,
  complete root-ray-set names, numerical traces and source gate flags are
  kept distinct. Select an address, a graph vertex or the recorded tip package
  to link the views. Neither an escape-time raster nor an incidence package
  constitutes a landing, existence or C1 proof.

See [atlas verification](docs/atlas-verification.md) for the source receipt,
exact/placement boundaries, offline checks and local single-file preview.

```sh
npm ci
npm run build
# optional Astro dev server: npm run develop
python3 scripts/verify_astro.py
npm test
```

The standalone HTML files remain a visual/static review fallback; the hosted
interactive build is `dist/`. Public upstream source files and all digests
are recorded in `data/island-provenance.json`. The public repository contains the source-only portfolio; private hosting identity and build outputs are excluded. No deployment workflow is configured.

## Rauzy torus animation

PSC [#697](https://github.com/larsbx/pisot-substitution-conjecture-research/pull/697)
is the pinned upstream reference. The island keeps one animation clock, fixed
GPU buffers and draw ranges, cached SVG seam/return geometry, and an incremental
Canvas fallback. It distinguishes the continuous Fibonacci leaf, ternary T²
display interpolation, and the reverse-oriented T³ line with discrete return
section. The literal named evidence and nonunit refusal are unchanged.

```sh
# Generate one offline HTML preview from the same island
node scripts/torus_review.mjs ./review
```

Performance and validation receipts: [rendering review](docs/torus-renderer-verification.md)
and [raw benchmark results](docs/torus-benchmark-results.json).
CPU/Canvas measurements are not a hardware WebGL FPS assertion.
