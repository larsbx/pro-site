# pro-site

**Lars Bendixen — open workspace**

*I am a mostly unqualified amateur.*

Pro-site is a public learning and research workspace: a place to cultivate understanding, organize repositories, catalogue discoveries and candidate novel contributions, follow proof obligations, and connect ideas across research programmes. Its primary purpose is to advance the work, not to demonstrate competence to others.

The [project charter](docs/project-charter.md) records the accepted purpose, research record model, evidence boundaries, information architecture and incremental roadmap. Open questions, failed approaches and unfinished work belong alongside verified results. The existing portfolio implementation is the starting point for this evolution; planned registers are not yet claims of implemented functionality.

Source-only Astro workspace, with a dependency-free static fallback, based on the initial
`main` commit `d6288f52aa1033f2b19a388872a7d2dae7a1e892`.
The public-repository inventory was reviewed on **9 December 2026**. Each record identifies its inspected revision, including retained earlier evidence pins. No external service, analytics, signing, or live data is required.

## Open the workspace

The canonical site is a reading workspace: one contents page, Mathematics, Pedagogy and Formalized Islamic Sciences, with one destination per subject. Results, scope, verification and experiments belong on the relevant subject page. The root-level legacy HTML is retained as an archival generated fallback, not as the current navigation.

```sh
npm ci
npm run build
npm run preview
```

`overrides` in `package.json` moves `css-what` and `domutils` to patched releases
that `svgo` and `vite-prerender-plugin` do not accept yet, with the `css-select`
and `node-html-parser` versions that work with them. Remove an override once its
parent package allows the patched version.

For deployment to Sites, build the Worker artifact with `node scripts/build_blog_worker.mjs` after the static checks. The reading renderer lives in `scripts/reading_site.py`; run `python3 scripts/verify_reading_site.py dist` before packaging. The catalogue and pinned theorem source data remain authoritative.

## Update the content and rebuild

The canonical reviewed catalogue is **data/projects.json**. It contains the
project's public repository, inspected branch and commit, evidence maturity, selected contribution, substantive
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

Contributions belong to the individual numbered project records. The research
register **01.14** provides navigational references rather than a homepage
showcase. A source-pinned result is not a claim of historical priority.

`data/repository-coverage.json` reconciles all 61 public repositories reviewed:
51 substantive project records, three empty repositories, five placeholders,
one superseded programme and this portfolio's own source. The 14 existing
record IDs and evidence pins are retained, with 37 additional records. See
[the coverage and contribution review](docs/repository-coverage-2026-12-09.md),
[the 14 December gap review](docs/coverage-and-exposition-outlines-2026-12-14.md),
which records upstream changes not yet reflected on the site, and
[the 14 December PSC and S-adic source review](docs/research-update-2026-12-14.md),
[the Mandelbrot, Hawala and Biz-kit review](docs/research-update-2026-12-14b.md),
[the Biz-kit owned-software review](docs/research-update-2026-12-17.md),
[the Biz-kit separately running homes review](docs/research-update-2026-12-23.md),
[the Biz-kit consolidated roadmap review](docs/research-update-2026-12-29.md),
[the Biz-kit network gates review](docs/research-update-2027-01-01.md),
[the Stepanov experiment review](docs/research-update-2026-12-18.md),
and [the twist-fold catalogue review](docs/research-update-2026-12-24.md).

The standalone preview inlines CSS, JS, and downloadable catalogue data.
Its links to the older research laboratories point to the pinned upstream
source; the full directory includes the offline editions.

## Exposition outlines

Each area of study on the contents page has exactly one exposition outline in
`data/exposition-plans.json`: the intended reader, the single point, and for
each section a question, a concrete starting example, the programmes it draws
on and the canonical theorems it will explain (by link, never restated). The
build refuses an area without an outline, a programme left unplaced, a section
citing a theorem outside its programmes, and the editorial phrases the
exposition standard bans. Outlines render under **Expositions** marked
*outline*, and on each covered programme page. They are planning scaffolds,
not reviewed expositions: promotion to `data/expositions.json` requires the
full exposition review gate.

## Demonstrations and provenance

- **Visuals** (`visuals.html`): every experiment, animation, gallery and
  drawing in one place, as navigation. `scripts/visuals.py` derives each card
  from the decimal index, posters and help, the expositions and the atlas and
  Isnad manifests; `python3 scripts/verify_reading_site.py dist` checks that
  every demo is listed once and every link reaches a real page and anchor.
- **Math-vizops stills**: `data/vizops-stills.json` pins two ManimGL frames
  (the C1 claim graph and the PSC object catalogue) by digest, with the
  commit-pinned source record each transcribes; they appear on the Mandelbrot
  and Pisot pages.
- **Rays and wakes (draft exposition)**: the pictures and ray paths in
  `assets/wake/` are numerical, rendered by hand with
  `python3 scripts/render_wake_context.py` (numpy) and bound by digest in
  `data/wake-context.json`; the build refuses them if the renderer changes.
  Orbits and characteristic pairs come from the vendored exact wake data.
- **Wake lab rays**: the lab on the Mandelbrot page draws both characteristic
  rays of every p/q bulb with q ≤ 12, traced by the same Newton tracer. They are
  rendered by hand with `python3 scripts/render_wake_lab_rays.py` into
  `data/wake-lab-rays.json`; `scripts/prepare_islands.py` refuses that file if
  either renderer changed, a row is missing, or a ray does not end within one
  pixel of its bulb's root.
- **Why compute the Mandelbrot set exactly? (draft exposition)**: the
  motivation for the finite Mandelbrot research. Its polynomial facts are
  recomputed exactly by `tests/test_finite_mandelbrot_exposition.py`.
- **Counting points: the Riemann hypothesis over a finite field (reviewed
  exposition)**: the motivation for the Stepanov experiment in
  finite-math-kernels (record 21.12), with four stepped figures (the nine
  points modulo 5, the roots against the circle of radius √5, amplification
  over 𝔽₁₂₅, a genus-two candidate meeting its certificate). Their exact
  values live in `data/stepanov-specimens.json`; `scripts/stepanov-scenes.mjs`
  refuses the file if any differs from its own recomputation, and
  `tests/stepanov.test.mjs` and `tests/test_stepanov_exposition.py` recompute
  them again. The bounds Uₙ and run costs are cited from the pinned upstream
  README, not recomputed.

- **Folding workbook** (`folding.html`): every model of Fujimoto's booklet
  *Twist Origami 2* (1983), one page each, with written steps, redrawn diagrams
  and a paper animation. The models are [folding programs](docs/folding-workbook.md)
  in `scripts/folding/`; pages and scenes are generated from them.
- **Fujimoto folding exposition (draft)**: nine exact-state
  [animations](docs/fujimoto-exposition-animations.md) hosting the white paper
  *What folding paper computes*: the division map, exact fraction costs, one bit
  per fold, the golden chain, the angle atlas and the open mixed-cost problem.
  Its formal results are pinned to the unmerged `open-questions` branch.
- **Twist-fold catalogue**: the base-by-finish grid on the Fujimoto page, drawn by
  `scripts/twist_catalogue.py` from the byte-identical upstream
  `data/upstream/twist-works.json`. The build refuses the file if it differs from
  its pinned Git blob. The grid classifies works; it proves nothing about folding.
- **Traffic exposition animations (draft)**: five exact-state
  [illustrations](docs/traffic-exposition-animations.md) of BML ticks, jams,
  blocker loops, least jams and free-flow recurrence, computed from one shared
  specimen file and awaiting exposition review.
- **PSC exposition animations**: eighteen dependency-free, source-scoped
  [interactive illustrations](docs/psc-exposition-animations.md) from letter
  replacement to literal overlap, defects and the geometry of the shift.
  The nonunit closure trace replays complete exact ordered renewal certificates
  with separate imported-theorem and native-verification status.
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

- `data/decimal-index.json`: explicit permanent IDs for 68 project, laboratory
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
  permanent hierarchy. Newly added subject groups use native disclosures;
  active filters reveal matches and reset restores the previous group layout.

Existing evidence pins, demonstrations and reused laboratory bytes are unchanged. Rebuild the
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


## Pedagogical pop-outs

The register keeps its visual leads and compact labels. A small **?** opens a
local explanation with “What it is” and “Why it matters”; related controls
(e.g. camera sliders or the four atlas layers) share a topic, but each control
has its own associated accessible description. The native modal is named,
focuses its close button, closes with Escape/Close or an outside tap, returns
focus, and clamps to the viewport. Hit regions are 32 px on desktop and 44 px
on narrow/coarse-pointer screens. At wide widths it fits beside the subject
or its linked-view group when possible. Related glossary terms are collapsed
by default; the close button stays in view if the definition list is expanded
and scrolled. Hidden descriptions are available to assistive
technology; when JavaScript or native dialogs are unavailable the original
static content remains and inert help buttons are hidden.

- One authored topic catalogue: `assets/pedagogy.json`.
- Shared Preact component: `src/components/Help.jsx`; deterministic Python
  helpers: `scripts/pedagogy.py`; one document-owned controller and stylesheet:
  `assets/pedagogy.js` and `assets/pedagogy.css`. No new dependencies or
  scientific animation loop.
- Guided copies of the three imported labs under `demos/guided/` add help
  via stable selectors. The pinned originals under `demos/` remain byte
  identical; `data/pedagogy-lab-provenance.json` binds original and derivative
  hashes. Engine scripts are unchanged, including Gridlock City's previously
  observed paused-dashboard sample behavior. Its six baked maps still work
  offline; the original optional arbitrary-place lookup needs map services.
- Atlas topics distinguish exact address/residue, separator and incidence
  data from the numerical raster, trace/centre placement, crop and box
  glyphs. The wide control's refusal and the absence of a new C1 proof remain.

```sh
npm ci
npm run build
python3 scripts/verify_astro.py
python3 scripts/verify_pedagogy.py
npm test
python3 -m unittest discover -s tests -p 'test_*.py'
node scripts/build_help_preview.mjs
# Optional actual browser checks (requires installed Chromium + Playwright):
python3 tests/pedagogy_browser.py
```

Open `review/portfolio-pedagogy-preview.html` locally for a single-file
interactive review with all four scientific islands and the three guided
labs. The real Astro home retains its three load-hydrated live islands;
both existing atlas record routes remain. To inspect the full routed build
without a deployment, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory dist`.
The review embeds local data and software; optional source links are not
needed to run it.

See [pedagogy verification](docs/pedagogy-verification.md) for the initial
implementation's evidence and
[native browser regression follow-up](docs/pedagogy-browser-regression-2026-12-09.md)
for the current local verification. Chromium checks are not a manual
screen-reader or cross-browser certification.

## Glossary and terminology audit

The numbered glossary **02.13** is generated from `data/glossary.json` (the
authored canonical concept registry). Definitions have a stable ID, aliases,
discipline, classification, applicable projects, a plain definition, local
meaning/limit and source references. Classification concerns the sense in
this portfolio, not historical coinage. Independent field terms, specialized
uses, project-defined labels, external tools/standards and review-needed
labels have separate classes.

- Read `glossary.html` or use **Glossary** in the Astro navigation; each
  project page links to its context and the first uniquely resolved technical
  mention links to the definition. Help pop-outs disclose short, offline
  definitions from the same registry (up to five); the reviewed
  `data/help-glossary.json` overrides select the most useful ones.
- Filter by term/alias, origin, project and lexical observation. With
  JavaScript disabled, the native term disclosures remain readable.
- The deterministic audit scans the portfolio catalogue, index, lab captions,
  imported static lab text and existing pedagogical explanations. It excludes
  its own generated copy and is not an exhaustive upstream-repository audit.
  Review `docs/terminology-audit.md`, `data/terminology-audit.json` and
  `data/glossary.csv` for matches, counts, examples, collisions and the
  residual heuristic. The registry's background entries are not counted as
  observed uses.
- If adding new terminology: cite a disciplinary reference or an exact local
  source, give the local restriction and choose a qualified ID. Keep
  `C1` in PSC distinct from `C1` in Mandelbrot. The audit lists technical-
  looking residuals; classify meaningful new terms or document the review
  in `data/glossary-review.json`. Do not label an unresolved origin as
  project-defined merely because it is unfamiliar.
- Regenerate with `python3 scripts/build.py`; check with
  `python3 scripts/audit_terminology.py --check` and run the Python and Node
  suites. These checks defend the source/definition contract and the
  generated views; they do not prove the referenced research results.

The existing full single-file review includes the glossary as well as the
four interactive islands. Actual Astro pages still have their same
hydration boundaries. No new remote runtime dependency or deployment is
needed.

## Certified finite normalization (02.14)

The research-method guide at `normalization.html` explains why, how and where
finite normalization is used across the portfolio. It presents the
reduction–normalization–decision–certification workflow and the separate lifting
obligation. Ten project applications link their existing pinned catalogue
sources and state the limits of their evidence. The canonical methodology is
the [estate-governance reference](https://github.com/larsbx/estate-governance/blob/fc83c20135518c33f67287e2b0118808ba081bef/docs/research/finite-normalization-and-certification.md);
the portfolio does not introduce a new standard or claim a fresh upstream replay.

A home link, permanent register ID and relevant project backlinks expose this
guide in both Astro and dependency-free fallbacks. The guide retains the
methodology, source-bound applications and explicit evidence boundaries.
Existing scientific islands and source snapshot are unchanged.
`python3 tests/normalization_browser.py` optionally exercises the guide on
Chromium after building the Astro site.

## Expanded atlas snapshots

The 29 locally computed Mandelbrot and Julia structure images, their exact
source-key crosswalk, numerical framing and hash receipts are versioned in
`assets/atlas-snapshots/` and `data/atlas-snapshots.json`. See
[the snapshot reproduction and evidence boundaries](docs/atlas-structure-snapshots.md).
The gallery is part of the source-only build; its numerical rasters are not
analytic membership, landing or localization certificates.

The expanded 49-project register, 12 selected contributions, atlas gallery
and normalization guide were reconciled from the verified hosted portfolio
version 13 in December 2026. Hosting configuration, local runtime state and
deployment archives are intentionally outside this public source repository.

## Workspace contribution and proof-obligation registers

The home page includes independent stable contribution and obligation IDs,
source-backed relationships and a downloadable machine-readable
`data/workspace-register.json`. The initial reviewed catalogue supplies one
selected contribution and one next-step record per project. A next step is
not necessarily a mathematical proof obligation. Source-reported Mandelbrot
C1 graph claims and math-vizops artifact-input declarations are imported
without changing their epistemic status. Read
[register contract and synchronization](docs/workspace-register.md) for
scope, source adapters, upstream opt-in schema and review workflow.

## Mathematical statements and Lean pop-ups

The workspace theorem register and canonical project records display the actual
scoped statements in authored LaTeX, compiled locally to semantic MathML.
The separate **Lean formalization** disclosure shows verbatim source-pinned
declarations, proof bodies, revisions, line ranges and their evidence boundary.
Missing, related-only, and archived Lean evidence is explicitly distinguished.
See [the theorem register contract and verification](docs/theorem-register.md).

```sh
npm run check:theorems
# After a reviewed theorem edit only:
npm run render:theorems
python3 scripts/build.py
```

### Unified index

The homepage is the canonical, open numbered index. Its 65 active entries
(retired 01.11 and 01.12 remain compatibility anchors) combine the workspace guides, research, software, cooperative infrastructure
and labs in numeric order. Each visible row contains only its ID and title;
data and experiment rows use native disclosures to keep their existing
anchors, local controls and evidence on demand. Detailed project pages share
the same numbered contents tree. No contribution statements, duplicate lab
showcase or second homepage contents tree is introduced.

### PSC contributions (11.11)

The Pisot record contains sixteen research contributions, eight featured
first, with motivation, precise statements, proof ideas and source-pinned
Lean evidence on demand. See [PSC contribution register](docs/psc-contributions.md)
for the distinct mathematical and formalization scopes.
