# Reading workspace reconciliation (review only)

Baseline: GitHub main 124f66b92e73bd734380efd9b2426e47611de569.
PR #27 documents divergence and adds the determinant-two manuscript
(commit 99f20def586665571175a450954cbf6ab9900f31).
Sites version 38 source 512e71a43a64bcdf5a00e0314e84870698e38d13.
The Site has since recorded version 40, source 43e3cd99112bf6a13a9ecc7fe21d228babde05a6.
Version 40 contains the subsequent explicitly Mathematics/Pedagogy-only reading
renderer; import its public source changes, not the old v38 interface.
No hosting identity, deployment tree, runtime data, or credentials imported.

The source reconciliation consists of the public tracked tree delta between
main and v40 excluding dist and .openai, followed by review changes to the
canonical browser/Worker verification, structural assertions, and a repeat
build comparator. The legacy Python generator remains an archival fallback
for its historical tests and data exports; the production build is Astro
with reading_site.write_pages. Do not publish the root archival HTML directly.

## Reproduction

    npm ci
    npm test
    python3 -m unittest discover -s tests -p 'test_*.py'
    npm run build
    python3 scripts/verify_astro.py
    python3 scripts/verify_pedagogy.py
    python3 scripts/build.py --check
    python3 scripts/verify_links.py dist
    python3 -m pip install playwright
    python3 -m playwright install --with-deps chromium
    python3 tests/visual_launch_browser.py
    node scripts/build_blog_worker.mjs
    node scripts/verify_blog_worker.mjs
    python3 scripts/verify_links.py dist/client --hosted
    python3 scripts/verify_reading_site.py dist/client
    mv dist /tmp/pro-site-first-build
    npm run build
    node scripts/build_blog_worker.mjs
    python3 scripts/compare_deployment.py /tmp/pro-site-first-build dist

These are local checks; the final deployment must be built from the reviewed
commit, with access policy and configured bindings unchanged. The old atlas
launcher count from PR #25 is not updated to five: it is removed from the
canonical index. The browser test enters each subject once, exercises the
single experiment of each kind, checks narrow viewports and no-JS navigation.

## Results

- 61 Python and 54 Node tests passed; 64 Astro pages.
- 32 unique contents destinations; 43 exact displayed theorem statements,
  including 16 PSC statements grouped in four ordered routes.
- Three out-of-scope Biz-kit/estate theorems remain in the unchanged source
  catalogue, not the public reading index.
- The theorem catalogue, pinned MathML and upstream source receipts are
  unchanged from main; all manuscript files/manifest match PR #27 exactly.
- One paper attached directly after T-pisot-family-spectrum; 29 atlas
  snapshots on the Mandelbrot page; four live experiments; 599 inline
  description references. No separate atlas or contribution destination.
- Static and Worker links each pass: 70 HTML files, 201 local links,
  259 external references, zero obsolete project-filter links.
- Worker routes and editor manifest checks pass (7042 elements). No runtime
  identity or access policy changed.
- Two complete local Worker builds: 266 files, all byte-identical.
- Comparison to version 40's tracked partial dist: 231 shared files, 228
  byte-identical; three hydrated HTML pages differ in Astro uid and renderer
  chunk reference. 35 files in the rebuilt tree not tracked in hosted Git
  (paper, excerpts, styles and renderer chunk). This is not a byte check of
  the actual saved Site archive, which was not retrieved.
- Browser execution blocked: system Chromium wrapper lacks its binary;
  Playwright download rejected. Updated regression is wired into verification
  CI but has not run successfully here. Do not merge/deploy on this evidence alone.
