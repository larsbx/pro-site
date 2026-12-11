# Hosted v44 source reconciliation

Reconciled hosted version 44, source 21f96f1e1656fd0c8ec03bc6bfb84b188e81c7e4,
against GitHub main 613a22bcfb6261dc1c3259c817d2839cf44167a2. The source-only
comparison excludes the Site identity and deployment tree. The archived
reading-workspace reconciliation in #28 (head be9210252c3cd55ce982ee9876a952a426e624fe)
provides the independently reviewed moving-snapshot regression, CI/browser
gates, build-equivalence comparator, and historical fixture. These are
retained alongside the later hosted reading surface and restored tests
from main's mathematical-exposition acceptance gate.

The canonical site index contains Expositions, Formalized Islamic
Sciences, Mathematics, and Pedagogy, in alphabetical order. Mathematical
subsections and entries are alphabetized; record IDs and theorem routes
are unchanged. The PSC exposition has 15 topics and links to all sixteen
exact theorem records. It is not a proof or a fresh Lean verification.
The sixteen PSC contributions, 43 active theorem statements, paper assets,
atlas evidence, Isnad assets and scoped source receipts remain separately
identified. The active Astro reading surface and the archival Python
generator both have checks. The canonical source excludes hosted dist,
identity, live database contents and credentials.

Verification includes source/archival checks, moving-snapshot adversarial
controls, production Astro/Worker route and provenance checks, browser
launch and exposition interactions at desktop and mobile widths, no-JS
fallback, and repeated complete deployment builds. Only the exact
reconciled source tree may be deployed; CI results are distinct from
mathematical proof evidence. Retain the existing audience and database
binding on deployment.
