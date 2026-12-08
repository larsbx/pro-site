# Ray address atlas — proposed portfolio increment

**Review date:** 8 December 2026.
**Portfolio base:** [7d1fd4e9ecdccc841cf3e35fc6ceba001139bae1](https://github.com/larsbx/pro-site/commit/7d1fd4e9ecdccc841cf3e35fc6ceba001139bae1).
**Disposition:** local proposed changes only. No branch, pull request, push, publication or deployment.

## Source receipt

The atlas is distinct from the rational-wake view. The registered
[atlas contract](https://github.com/larsbx/math-vizops/blob/ab2bf4a830b98bdc700a04c7b8ef6bbe4d070ef6/vizops/sources.toml)
names the exact Mojo emitter and structure crosswalk, not the wake oracle.

The upstream [successful site build 39678854719](https://github.com/larsbx/math-vizops/actions/runs/39678854719)
at math-vizops commit `ab2bf4a830b98bdc700a04c7b8ef6bbe4d070ef6` completed on
21 October 2026. Its build job passed unit/real-artifact checks and the original
page build. The retained Actions artifact `site-build-evidence-1` (ID
`12383043153`) contains `mandelbrot-atlas.html`, the JSON site manifest and
its checksum. The outcome for `mandelbrot-atlas` is **rendered**, the manifest
exit code is 0, and its file and outcome digests both match the archived HTML.

The source manifest identifies finite-mandelbrot-research commit
`d73a577f1c0de1f954f74b4dfa9d1b9a97dfdb85`. The subsequently inspected main
commit `6b3e213ef66af8980427116e61e2cb704d1b6ce3` changes CI/governance files;
the emitter, crosswalk, exclusion oracle and atlas tests are unchanged.
The artifact revision, not the later main, remains the binding.

| Source receipt | SHA-256 |
|---|---|
| Downloaded Actions ZIP (observed, not vendored in full) | `9af6003fffb62131dd170d09081a7cece27dc905c1274152a2fbfdf04081e769` |
| Archived site manifest | `4a70b818bf3a0604ae99cbad847af774dcfea19adbafc36167268b73368250aa` |
| Archived atlas HTML | `88b3a2881360e382ac4db1e20f494d0cc405b208af227ea000e99ea4c2f1ebc4` |
| Source registry | `82b10184238418030b7a7b28b54f7488e0e3e2e5b1e2c25ca3230c6050d57a60` |
| [Mojo emitter](https://github.com/larsbx/finite-mandelbrot-research/blob/d73a577f1c0de1f954f74b4dfa9d1b9a97dfdb85/kernel/mojo/entrypoints/atlas_dataset.mojo) | `9b639c8a70910122269772bf621c74d465b053e215e55273e036e041e01b778e` |
| [Structure crosswalk](https://github.com/larsbx/finite-mandelbrot-research/blob/d73a577f1c0de1f954f74b4dfa9d1b9a97dfdb85/docs/structure_crosswalk.json) | `494144f41ed260670fa413dd81f5e0d2e4cd973a1c952393b671d7d8e1e5d655` |
| [Exclusion oracle](https://github.com/larsbx/finite-mandelbrot-research/blob/d73a577f1c0de1f954f74b4dfa9d1b9a97dfdb85/reference/python/interval/interval_exclusion_reference.py) | `19a99459bd8b09066d15135d3ee16e23371cc3756ee82b97a6f86061394071f6` |
| Recovered exact JSON bytes | `c5834767d3fb84d07fcddd8f7e7f6f26aee93482113972fe425cf17734444c4b` |

The archived page embeds the whole assembled dataset. The importer verifies
the manifest and page bytes, reads only the JSON literal (never runs archived
HTML), projects the seven emitted sections, removes only the two display
coordinates attached to each tuning, and serializes the exact sections in
their original order with compact separators and a trailing newline. Its
SHA-256 matches the **12-character upstream emitter stamp**
`c5834767d3fb`. The full recovered SHA-256 above was computed locally; the
archived page carries a prefix, not an independent full raw-output digest.
No fresh Mojo invocation is claimed.

The registry, emitter, crosswalk, oracle, builder, tracer and upstream test
source are identified by revision, Git blob and SHA-256 in
`data/island-provenance.json`. The existing vendored rational-dynamics
package is checked against its pinned file-set digest from the source stamp.

## Data and rendering boundary

| Exact emitter section | Rows |
|---|---:|
| Counts (types up to the source's count bound) | 49 |
| Catalogue lists | 15 |
| Kneading | 50 |
| Tunings | 15 |
| Separator graphs | 6 |
| Separated density | 5 |
| Incidence | 4 |

The archive also contains 357 traced catalogue address records (all with the
upstream numerical agreement flag), 26 displayed centre groups, and 12
rational exclusion-box rows. These are **not** 357 necessarily distinct
parameters. All 357 entries link one-to-one by exact catalogue identity,
never by position. The 26 numerical component groups include eight
crosswalk IDs; other entries carry only the source's emitted aliases if
present (or remain unnamed). In particular the archived pair
`6/15, 9/15` matches the period-4 satellite's complete normalized pair
`2/5, 3/5`, preserving its canonical ID and alias.

The portfolio runs the digest-pinned vizops `exact`, `structure_names` and
`name_components` readers, not its tracing pipeline. Circle geometry and
the fixed 800×620 escape-time raster (180 iterations, radius 8) are numerical
display aids. Focus crops the same raster and does not create resolution.
The centre groups and traced coordinates are the archived vizops numerical
placement, not newly certified identifications. A tiny exclusion-box diamond
is a location marker, not an enlarged exact enclosure; its rational endpoints
and horizon-dependent exclusion results appear in the inspector.
Exclusion does not imply existence.

The address-circle uses the exact emitted separator, nonproductive and cycle
pairs and the forward-closure vertices. A component or catalogue with no
emitted separator graph gets a fraction-only circle; a vertex without a matching
source placement is explicitly unavailable. Multiple matches require selection,
not a guessed common centre.

The incidence link comes from the crosswalk occurrence
`fmr-emitter-incidence-tip` and its declared edge to the exact tip
`1/2`; the recorded carrier IDs and offset are verified. It is not generalized
to other points or identified with exclusion boxes. The narrow rows retain
their finite package; the width-1 control retains ambiguous exclusions and
no contraction/package. For **all four** incidence rows the theorem import is
not accepted, the certificate is not emitted, and `proves_c1` is false.
The source's landing relation is an analytic import, not established here.

## Portfolio integration

- New independent Preact/Astro `AtlasIsland.jsx`, exact-fraction adapter,
  scoped stylesheet and generated snapshot. Markers, circle scope, vertex
  selection, incidence width, layer toggles, focus, exact tables and JSON
  downloads share a source-bound selection. No animation loop, dependency
  changes or remote data requests are needed.
- Record **21.14** (Math-vizops) leads with the atlas and retains the wake
  viewer; **11.13** (finite-regime Mandelbrot) retains its wake and adds the
  atlas. To keep the home index compact, its original three live islands stay
  unchanged; Math-vizops leads with the new source-derived poster. New lab
  **44.13** links to the record. Existing project and lab IDs are unchanged.
- Archived HTML and manifest are vendored for verification but the archived
  viewer and its external stylesheet are never served/executed. The actual
  component only imports local projected data and the numerical raster.
- Static generated records/navigation and the CSV register were regenerated
  from the catalogue. The standalone static catalogue keeps a poster; the
  attached single-file preview mounts the very same new component with its
  bundled local data and CSS.

## Verification

| Gate | Observed result |
|---|---|
| `npm ci --offline` | Existing lock installed |
| `npm test` | 39/39 Node tests passed, including five new atlas tests and original island/model tests |
| `python3 -m unittest discover -s tests -p 'test_*.py'` | 17/17 passed, including six atlas snapshot/refusal tests |
| `npm run build` | 15 Astro pages; success (existing Vite >500 kB chunk warning) |
| `python3 scripts/verify_astro.py` | 9 visible-hydrated instances, 13 local JS chunks, both raw data exports verified |
| `python3 scripts/build.py --check` | 14 records, 29 permanent IDs, 68 source records |
| `node scripts/visual_previews.js --check` | Five existing source-derived previews passed |
| `python3 scripts/replay_atlas_oracles.py <pinned-finite-checkout>` | All 11 upstream test bodies passed against the archived exact JSON, including individual graph pairs; no emitter process executed |
| `node scripts/build_atlas_preview.mjs` | One inline JS bundle and stylesheet; self-contained HTML |
| `python3 tests/atlas_browser.py` | Chromium: actual Astro routing, graph click → exact placement selection, naming, tuning/exclusion, tip/wide-control link, focus, layer toggles, exact table/download hash, provenance, 320/390px and desktop, SSR without JS, offline file preview; no errors or external requests |
| Local binary patch | Applies cleanly to the inspected base; includes exact source inputs and generated outputs |
| Existing island browser controls | Wake denominator, torus trace scrub, BML half-step, Gridlock City switch and return passed |
| `python3 tests/browser_check.py` | Static portfolio, filters, keyboard/local-file demos, Fujimoto labs and no-JS passed |

The host's system Chromium wrapper referred to a missing binary; verification
used the cached headless Chromium runtime (158.0.1). The old broad browser
test originally selected a hidden auxiliary result; the same failure was
reproduced on the unmodified portfolio base. Its selector now checks the
visible result (including the new 44.13), and the existing PSC poster
assertion was narrowed to the torus poster rather than two matching
posters. Only the test harness changed, not the prior island code. All three
existing island implementations and their generated wake/torus evidence were
left intact.

The authored diff is whitespace-clean. The exact vendored upstream trace.py
has its upstream blank EOF line, deliberately retained for its Git blob and
SHA-256 pin. No vendor file was edited.

No hosted CI was requested or triggered; all portfolio checks were local.
The archived upstream build is the source evidence, not a claim of current
hosted portfolio acceptance or a new mathematical result.

## Reproduce locally

From a clean checkout of the base, apply the review patch and install the
existing lockfile:

```sh
git apply --check pro-site-mandelbrot-atlas.patch
git apply pro-site-mandelbrot-atlas.patch
npm ci
npm test
python3 -m unittest discover -s tests -p 'test_*.py'
npm run build
python3 scripts/verify_astro.py
python3 scripts/build.py --check
node scripts/visual_previews.js --check
npm run preview
# In a local browser: /records/21.14.html or /records/11.13.html
```

For an offline single-file run, open the provided
`mandelbrot-ray-atlas-preview.html` in a browser, or rebuild it:

```sh
node scripts/build_atlas_preview.mjs
# Optional: use Playwright and a working local Chromium.
python3 tests/atlas_browser.py
python3 tests/browser_check.py
```

The independent replay is optional and requires a clean checkout of
finite-mandelbrot-research at `d73a577f1c0de1f954f74b4dfa9d1b9a97dfdb85`.
Its tests are run as written on the recovered dataset, with only their
Mojo-launching fixture replaced by the archived exact JSON; the script does
not reimplement the producer. A new archive refresh requires an explicit,
reviewed source pin update. A missing or inconsistent archived input refuses
the local build rather than replacing the exact data with guesses.
