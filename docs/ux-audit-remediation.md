# Research workspace UX remediation

Base reviewed: `63390978` (PR #9). Rebased onto `a39738f` (PR #12);
the redundant normalization example stays removed. The public research
catalogue, permanent decimal IDs, theorem statements, source pins, reviewed
novelty limits, native dependency types and nine existing Astro islands
are not changed by this increment.

## User journeys

- Global search searches the complete generated index of the numbered
  projects, guides and labs, research registers and glossary. Results appear
  under the header while typing; exact IDs rank first, results are grouped
  by type, and `?q=` preserves the query on reload. Everything runs offline.
- `workspace.html` is the canonical research register. Default: reviewed
  next steps and obligations; filter by kind, project, source freshness or
  terms. A summary exposes the actual next action, project, status, freshness
  and count of recorded incoming relationships. Details retain the exact
  statement, scope, linked records and pinned evidence. Pagination limits
  the reading surface without deleting records. Legacy homepage research
  record hashes redirect to the same stable identifiers when JS is enabled.
- The homepage has a compact visual entry, register counts, selected
  contributions and closed project and lab directories. The top navigation,
  existing decimal links and native disclosures remain available.
- Project titles and maturity are visible before the primary visual lead;
  direct shortcuts lead to the visual, result and project-filtered next steps.
- The glossary initially shows 24 definitions and can reveal further matches.
  Its local filters, aliases, source citations and exact term anchors remain.
- Native static disclosures still expose every register and glossary record
  without JS; the single-file review retains all content and embedded search.

## Boundaries

No independent upstream proof replay, historical novelty claim, closure
decision or source freshness promotion is made. A next step is not
necessarily a mathematical proof obligation; a missing recorded dependency
does not establish independence. Existing research evidence remains
authoritative. The hosted Site is not deployed by this change.

## Reproduction

```sh
npm ci
npm test
python -m unittest discover -s tests -p 'test_*.py'
npm run build
node scripts/build_help_preview.mjs
python scripts/verify_astro.py
python scripts/verify_pedagogy.py
python scripts/build.py --check
node scripts/visual_previews.js --check
# With Playwright and Chromium installed:
CHROMIUM_EXECUTABLE=/path/to/chromium python tests/workspace_ux_browser.py
```

The UX browser suite exercises 1440×900, 768×1024, 390×844 and 320×740
viewports on the exact locally built Astro output, including exact ID
search, immediate visibility, reload, register filters and paging, legacy
links, title positioning, the Lean modal with focus restoration, all 29
atlas snapshots, glossary paging and no-JavaScript local file browsing.
It rejects automatic external requests and uncaught page errors.
