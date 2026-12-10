# Mathematical statements and Lean formalization

**Decision:** 9 December 2026 (workspace local date). Actual mathematical
results in the open workspace are statements, not merely descriptions of
contributions. The formal source is presented on demand rather than occupying
the primary mathematical reading surface.

## Reading and identity

- The homepage links to **Theorems**, a first-class register of stable IDs
  `T-<project>-<statement-slug>`. Selected contribution records link to their
  relevant theorem records; these links are navigational associations, **not**
  inferred mathematical dependencies or proof-closure receipts.
- The same authored statement appears in the theorem register and directly
  on its canonical numbered project record, ahead of the evidence disclosure.
  It gives the quantified domain, notation, hypotheses, conclusion, and a
  scope/non-claim paragraph. The succinct project/spotlight entry remains the
  index, not a substitute for a theorem.
- The primary statement is professional mathematical prose with actual
  typeset LaTeX. A local build-time KaTeX compiler emits semantic MathML with
  the original TeX annotation. There is no runtime math library, CDN, font
  download or automatic external request. Wide equations scroll within their
  own area on narrow screens rather than widening the page.
- The **Lean formalization** control opens a named native modal containing the
  actual declarations and complete proof/definition bodies selected from
  the pinned files, along with their qualified names, exact revision, line
  ranges and Git blob identity. The text is verbatim; the source link supplies
  imports, section parameters and dependencies. It is not a synthetic proof
  or a stand-alone Lean compilation unit. Escape, Close, and outside click
  dismiss it and return focus. Without JavaScript the same control remains
  a normal native disclosure. Both the statement and proof controls have
  the existing pedagogical What/Why help.

## Reviewed coverage

The initial register covers all 20 claims classified `theorem` in the
reviewed 49-project catalogue, decomposed into **32** statements across
**16** public projects. There are 50 verbatim Lean declaration excerpts
and 44 exact source blobs. It does not claim to enumerate every theorem
in all repositories. The two existing C1 theorem-tag ledger records are
source-reported metadata contracts, not promoted to mathematical theorems;
open proof obligations and bounded experiments retain their separate types.

| Proof status | Statements | Meaning |
|---|---:|---|
| `lean` | 20 | Matching pinned Lean endpoints. |
| `archived-lean` | 1 | H4 continuation, not governed promotion. |
| `partial-lean` | 3 | Manuscript result with related but insufficient Lean evidence. |
| `manuscript` | 4 | Mathematical manuscript/direct argument; no matching Lean endpoint located. |
| `manuscript-imports` | 3 | Manuscript result under named imported results; no matching Lean endpoint located. |
| `manuscript-review` | 1 | Analytic argument with source-registry review still pending. |

The golden-ratio equivalence is a theorem about two formulations of the
**open** normality target. The H4 source retains bijective inflation; the
traffic frontier statement retains the reviewed revision's attainment and
coprime restriction. The arithmetic-bicycle ring lemmas do not prove the
full modular-tower result, and the arborescent finite Burnside checks are not
proof of the general generating-series theorem. These distinctions are
explicit in each display and pop-up. No new mathematical proof, axiom audit,
priority assessment or upstream kernel replay is asserted by this change.

## Authoring and validation contract

`data/theorems.json` is the reviewed content. Each statement uses a stable ID,
project and existing claim title, explicit label and proof status, ordered
`text`/`display` blocks (inline TeX uses `\(...\)`), scope, mathematical source
ranges, and optional Lean declaration ranges with roles `formalization` or
`related`. A theorem statement is a reviewed mathematical transcription of
its cited result, not a blind automatic translation of Lean syntax. Preserve
all hypotheses and quantify carefully; if the matching formal endpoint is
absent, do not invent one. Keep conjectures and open obligations out of this
register until their evidence disposition changes through review.

`data/upstream/theorem-sources.json` retains only the public source blobs
needed for these reviewed records. Every blob hash is reconstructed from its
original UTF-8 bytes. `scripts/theorems.py` refuses omitted claims, duplicate
IDs, wrong claim/source bindings, mutable or stale pins, wrong names or
truncated declaration ranges, mismatched formalization roles, and unsupported
MathML. It never executes upstream proof code. The nested raw snapshot remains
source-only and is not copied into the public `dist/data/` tree; the selected
source excerpts are available offline in the rendered pages.

`data/theorem-math.json` binds the compiled expression inventory to the exact
authored JSON digest. The Node check reproduces it with the lockfile-pinned
KaTeX version in MathML-only mode, rejecting malformed and trust-sensitive
TeX. The Python static builder consumes that reviewed artifact and stays
independent of Node at offline viewing/build time.

```sh
npm ci
npm run render:theorems       # only after reviewing an authored change
npm run check:theorems        # byte-for-byte compilation check
python3 scripts/build.py
python3 scripts/build.py --check
python3 -m unittest discover -s tests -p 'test_*.py'
npm test
npm run build
python3 scripts/verify_astro.py
python3 scripts/verify_pedagogy.py
# Actual browser acceptance, with installed Playwright and Chromium:
CHROMIUM_EXECUTABLE=/path/to/chromium python3 tests/theorems_browser.py
```

The weekly workspace synchronization first re-audits every theorem blob at
its exact pinned public revision (`python3 scripts/verify_theorem_sources.py`,
with a GitHub token in hosted CI). Then it obtains current repository heads
and the native register manifests. A changed head sets the theorem and
associated contribution freshness to review-needed; it does not silently
rewrite the theorem, substitute a proof, or promote an obligation. The
provenance re-audit is read-only and refuses a mismatch. A new reviewed source
revision requires a deliberate update of statement, evidence and source
snapshot together. The optional upstream manifest does not authorize
promotion to a theorem merely by naming a status.

## Verification receipt

Base: `ad8cd82dcb938564dda9a28d1d1818d74a8dee3a`, the open workspace register
implementation in pro-site PR #9. All 44 files were obtained at the existing
catalogue revision, their bytes checked against Git blob identities and the
exact tree entries. The proof scope and repository lineage are unchanged.

- Deterministic MathML generation: 275 unique inline/display expressions
  (60 display blocks); source compiler drift rejected.
- 46 Python tests and 52 Node tests passed, including omitted-claim, source,
  declaration, progress-status and compiled-math substitution controls.
- Static generator check, actual Astro build (52 pages, nine existing live
  islands) and pedagogy/visual verification passed.
- Real Chromium tested 26 conditions: all 16 theorem-bearing canonical pages
  at a 320-pixel mobile viewport, every proof-status variant, exact source
  text inside the modal, mouse/touch and keyboard activation, Escape/Close/
  outside dismissal, focus return, register navigation, existing What/Why
  help and no-JavaScript direct-file fallback. No automatic network requests
  to nonlocal URLs were observed. The executor's default Chromium wrapper
  was missing its binary; a separate temporary Chromium executable was used
  only for the tests and is not a site dependency.

The new theorem text itself is a reviewed notation layer, not an exhaustive
new lexical glossary audit; existing project terminology and the new help
topics retain the earlier lexical audit contract. Source snapshots, original
visuals, noindex policy, and source-only publication boundary are retained.
This work updates the existing review branch, not the live Site or main.

## PSC expansion (December 10, 2026)

The [PSC contribution register](psc-contributions.md) extends the initial
coverage by 14 statements; 46 total statements now cover 34 catalogue
theorem claims. The two existing PSC statement identities remain. The
additional `computer-assisted` status explicitly distinguishes an exact
finite or parametric certificate from a matched Lean declaration. The
source validator accepts pinned LaTeX manuscripts as mathematical evidence
as well as Markdown and Lean.
