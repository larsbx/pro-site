# Sixteen PSC candidate contributions

The Pisot project record (11.11) now collects the 16 selected results in
one reading sequence. Each starts with motivation, gives the precise
mathematical statement in LaTeX, then explains the proof idea and its
scope. The first eight are the editorial priorities. All sixteen statements and
evidence pop-ups live in one Contributions section on 11.11; the research
register and search link directly to it, with no homepage showcase.

The selection concerns extractable research contributions, not established
historical priority. In particular the two-obstruction theorem is an
implication with still-open universally quantified premises; the nonunit
rank-two theorem is archived and retains its actual realization hypotheses.
The finite census is not an unrestricted theorem. The H3 result retains
its imported geometric and cohomological results (odd determinant is
already covered by Barge). The higher-determinant theorem uses published
spectral criteria and distinct parameter-region evidence. None of these
statements asserts the general PSC.

## Canonical content and evidence

- `data/psc-contributions.json`: sixteen stable association IDs, eight
  explicit feature ranks, a one-sentence result, motivation and proof idea.
- `data/theorems.json`: sixteen PSC mathematical statements, reusing
  the existing family and H4 IDs; 14 additional theorem IDs.
- `data/upstream/theorem-sources.json`: pinned original source bytes,
  including mathematical manuscript excerpts, not an executable proof bank.
  PSC main was reviewed at `25d3a971170cb02af32b1b82df157fd46a979ce2`.
  The six prior PSC theorem blobs are byte-identical at that revision;
  their original project source pins and historical receipts remain.
- `data/workspace-register.json`: sixteen contributions linked to their
  theorem entries (the original selected contribution ID is reused).
  These are navigation associations, not proof dependencies.

The 16 evidence buttons have distinct statuses:

| Evidence | Count |
| --- | ---: |
| Matching mainline Lean declarations | 2 |
| Archived matching Lean declarations | 2 |
| Related Lean components, not end-to-end proofs | 5 |
| Exact computer-assisted certificates; no matching Lean included | 4 |
| Written mathematics with named imports; no matching Lean included | 3 |

All excerpts are verbatim from the pinned source, with names and physical
line ranges. All 16 have a Lean-evidence disclosure, including the honest
absence of a matching declaration when applicable. No new upstream Lean
build, mathematical proof, independent human validation or priority review
is claimed. The statements and visible proof ideas are reviewed
transcriptions, not automatic transformations of Lean syntax.

The generator validates the record bijection, ranks, source links,
matching/related roles and compiled MathML. Regression tests inspect the
ordering, links, negative controls and exact excerpts; the browser suite
also checks all 16 evidence pop-ups on the PSC page.

## 2026-12-12 — post-stationary revision

The preceding sixteen-result inventory is historical. The revised register adds
two statements: the **attributed imported Liu–Liu / PaperLib stationary theorem**
and the **archive-backed native family nonconjugacy theorem**. The family
spectrum statement now uses the actual positive-parameter endpoint from #706.
Historical manuscripts, source bytes and scopes are not rewritten. The newer
source pins are independently bound to the project catalogue; an arbitrary
moving source is refused. The import does not establish a native placed-hull
or measure correspondence.

The five reading groups distinguish the external theorem from the native
P0 correspondence/backward transfer, P1 constructive certificates and scoped
spectral families, and P2 structural questions. They do not assert new
implication edges. The P0–P2 register is pinned to PSC main
`5c0212065a09741529cd8c1d6b4d6f6e497bbf83`. #712 and #714 are described
as finite supplied-carrier certificates and conditional coefficient binding;
neither supplies global carrier extraction or verified serialization.

The target reader knows words and elementary matrices; the entry motivates
spectral order before introducing carrier and measure limitations. The
positive-parameter proof mechanism explains the square-to-even/odd carrier
extension, while the structural result distinguishes spectrum from topology.
The formal excerpts are taken from the actual native and adapter files,
not fabricated proof text. No new upstream Lean replay is claimed.
