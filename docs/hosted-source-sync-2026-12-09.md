# Hosted portfolio source reconciliation — 2026-12-09

The already published portfolio version 13 was the source of the expanded
register and image gallery. This reconciliation starts at public main
`ca7e41ce7420e13d422d7a68dda351c678f08ada` (normalization guide PR #7).
It imports the hosted public-source content, generator, tests and committed
static fallback without importing hosting identity, runtime state or
deployment artifacts. README adds the atlas reproduction entry and this
source-only boundary.

## Inventory

- 49 substantive project entries (35 additional projects), covering 59
  independently confirmed public repositories with explicit exclusions.
- 67 permanent IDs, 112 claims and 143 source records; existing IDs retained.
- Twelve selected contribution cards, with their existing evidence links and
  limits. No fresh prior-art review or historical novelty certification.
- 29 source-bound mathematical PNG snapshots, their manifest, gallery,
  generator and rejecting controls.
- Guide 02.14, glossary and offline local labs retained.

## Verification

All 114 differing public source files were initially copied from the exact
published source tree and checked against their Git blob identities; the
README then received the documentation-only addition. The build regenerated
the existing static fallback without source drift. The source-only candidate
contains no private hosting manifest, Site identifier, runtime state,
deployment archive or tracked dist output. The 59 inventory repository names
matched the current owner-scoped public inventory; no private repositories
were imported.

- 35 Python tests and 52 Node tests passed.
- Catalogue, terminology audit, all 29 snapshot hash/source receipts, and
  five original visual snapshots passed their checks.
- Astro generated 52 pages; SSR and pedagogy checks preserved the nine
  existing visible-hydrated islands.
- The local build and the previously published build had identical sets of
  131 distribution files. 126 files were byte-identical; the five remaining
  HTML files were identical after replacing the generated astro-island
  `uid` attribute values. All emitted scientific bundles and atlas image
  bytes were identical. This is source/build parity, not a new deployment or
  independent verification of upstream mathematical results.

The already hosted version and access policy are unchanged. Future changes
to these content surfaces should originate in the public source repository
before a verified hosting integration, without committing the private
hosting identity or generated deployment tree.
