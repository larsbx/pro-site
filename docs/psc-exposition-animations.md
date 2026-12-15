# Pisot substitutions: exact-state animated exposition

The entry remains `/expositions/psc.html`, generated from the existing 15-topic catalogue. The 13 illustrated topics now have visual sequences, 69 states in total, each organized around one question; the two final research-status sections remain prose and source-linked. The theorem records, source pins, statements, and current obligations are unchanged.

The reader is comfortable with finite words and elementary algebra, but need not know substitution dynamics. The examples progress from the replacement of a letter to the literal occurrence behind an overlap edge. They are small enough to inspect one state at a time.

| Figure | What to notice | Evidence boundary |
| --- | --- | --- |
| Substitution | Each child is connected to its parent occurrence; the resulting word becomes the next source. | Five exact finite iterations of the Fibonacci substitution. |
| Matrix | Each source letter contributes its column multiplied by its count; add columns. | Exact counts, not reconstruction of order. |
| Pisot | Positive powers grow; the negative conjugate reverses sign and contracts. | Exact eigenvalue expressions, numerical geometry. |
| Shift | The legal word stays fixed as the contiguous window advances. | Finite legal word, not a model of every point of the shift. |
| Tiling | The interval inflates before being subdivided, including the uncut one-letter image. | Algebraic lengths; numerical drawing; no recognizability proof. |
| Spectrum | Multiplication by i is the eigenmode of a four-state cyclic shift. | Exact finite example, not Fibonacci or general spectral completeness. |
| Arithmetic | 1 and 5 agree modulo 2 and 4, then separate modulo 8. | Exact scalar residue refinement, not a matrix-adic hull computation. |
| Balanced pairs | A matching prefix count cuts out a singleton; the residual pair cycles. | Literal finite example, not universal termination. |
| Overlap | Choose child occurrences and translate their top start back to zero. First labels match without aligned starts; then starts align without matched labels; finally both match. | Exact integer recurrence and strictness checked in Z[β]; numerical interval drawing; one finite path only. |
| Occurrence graph | Both non-singletons have a literal singleton exit even though they cycle. | Literal factorization of these two pairs, not a universal finite carrier or certificate. |
| Defect | Degree one loses order; the signed degree-two vector detects it and reverses on swapping the pair. | Exact finite count, not the higher-degree intertwiner. |
| Fibres | Collect inputs over the same value, excluding an input with another image. | Abstract finite map; cardinality is not coincidence rank. |
| Cohomology | Sum the directed edge weights; splitting an edge preserves the sum. | Toy oriented graph, not the Barge–Diamond graph or the H4 hull correspondence. |

The literal overlap route is `(a,b,(1,-1)) → (a,a,(0,1)) → (b,a,(0,0)) → (a,a,(0,0))`. The chosen occurrence indices (zero-based) are (0,0), (1,0), (0,0). The middle zero-offset state is specifically not a coincidence.

The current classical stationary theorem is attributed to Liu–Liu / PaperLib in the canonical exposition; these animations do not change that attribution or promote any constructive native obligation. The project's parameter-family and finite certificate domains are retained exactly.

## Runtime and maintenance

- `assets/psc-scenes-*.js` are pure, deterministic scene models. Tests cover literal words and counts, overlap arithmetic and occurrence bounds, strict versus boundary contact, defect orientation, cyclic Gaussian-unit modes, residue compatibility, fibre cardinality and loop subdivision.
- `scripts/build_psc_animations.mjs` validates the scene inventory against the canonical catalogue and serializes the frame data alongside the dependency-free player. The output is a classic local script, not a runtime module or external asset.
- `scripts/reading_expositions.py` retains canonical static figures and captions. Enhancement is opt-in playback, with keyboard/touch controls, authored frame descriptions and help. Only like-for-like geometry can interpolate; exact target frames and the discrete model are authoritative. Reduced-motion users receive discrete frames. No player runs on load; only one plays at a time, and it pauses offscreen when IntersectionObserver is available. The static version remains available if scripting fails and in print.
- `scripts/prepare_astro.py` generates the bundle during the normal build. There are no changed npm dependencies. `tests/psc_animation_browser.py` runs after the canonical browser acceptance suite.
- Review the rendered diagram, description, source links and help together on 320px, 390px and desktop views. The browser tests reject mechanical defects but cannot establish mathematical correctness or pedagogical quality.

```sh
npm ci
npm test
python3 -m unittest discover -s tests -p 'test_*.py'
npm run build
python3 tests/psc_animation_browser.py
python3 scripts/verify_reading_site.py dist
```

Review source: pro-site main `5a8aa771a471cfc78910047b172c2a2d68b5bdea`. PSC research main inspected at `65dad75a16c671f50be65e17d4c394611da0d524`; the canonical theorem catalogue retains its own independent source pins.

## Certificate-backed closure trace (December 12, 2026)

The five additional scenes use one literal nonunit substitution throughout:
`0 → 1, 1 → 0112, 2 → 001` (the determinant-two family at k=2).

- **Exact arithmetic:** integer column counts, determinant 2, positive third power, rational-root tests, cubic discriminant −268 and signs at 2 and 3 prove it is primitive irreducible Pisot. The other conjugates have squared modulus 2/β < 1; no numerical rendering is used to decide that.
- **Literal witness:** actual ordered seed (20,02) discovers (001,100). The latter reaches (110,011) and then (1,1), along child occurrences 0 and 1; the frames replay the associated full cut rows and exact half-open spans. Word spacing is ordinal, not geometric tile length.
- **Renewal finiteness:** 136 ordered states are discovered in 10 strict rounds; the next round checks all 978 literal occurrences and yields no new states. State deduplication never deduplicates literal child occurrences. The longest track in this specimen has 53 letters.
- **Productivity:** reverse BFS certifies every state's least selected coincidence distance (maximum 2). Compare the separately replayed 11-state Tribonacci graph and finite nonproductive six-state identity graph. Finite closure does not imply a hit, and a selected hit is not inevitability.
- **Two-step contraction:** a fresh finite calculation checks all 134 nonterminal rows with occurrence multiplicity. The least lost-letter count divided by three times the inflated letter count is 1/75. With exact Perron lengths (1, β, 1+2/β) in [1,3), the retained normalized mass is at most 74/75 per two steps. This is an exact balanced-pair mass bound, not the upstream strict geometric-packet theorem.

The learner can download the complete generated JSONL certificates; the pinned
oracle, three SHA-256 fixture receipts and upstream local Lean replay source are
recorded in `data/psc-renewal-replay.json`. The vendored oracle is the exact
public blob `cc977f7aa3da6c9f32e28dc10b1a9841dc4f15b8` at
`dfc13b113f60560320f0aa0245b216c072be72e2` (PSC #718); it generates and
replays each certificate during site preparation. The site-side independent
JavaScript verifier reconstructs every ordered literal row, zero-return span,
prefix-defect path, six roots, orientation coverage, reachability and least
ranks. The pinned Python oracle checks the additional schema and cut-address
fields. This is an oracle-generated finite certificate, not an execution of
the Mojo producer or a fresh Lean proof. The source-pinned #725 local Lean
controls agree on the complete sets and the least discovery ranks; fresh
hosted native replay remains a separate acceptance obligation.

The proof narrative now explicitly distinguishes the accepted external
Liu–Liu/PaperLib stationary theorem (#711), the extracted positive-rank
small-cycle/common-descendant argument and accepted direct ternary G1
(#733, reviewed head `c02d25e1a851437fb0ad833694cc0b98ef9ac0b1`), and the exact finite witness extraction programme (#46). The 37-receipt cross-source replay is accepted; exact finite scene data and the distinct local enumeration candidate are unchanged.
Full native hull/action/measure correspondence is separate. Neither a
productive example nor a passing site build upgrades a mathematical claim.

Verification: `npm test` exercises independent graph and arithmetic checks
and adversarial omission, repeated edge, forged rank/span/orientation controls.
The ordinary browser gate now covers 18 players and every state on desktop
and mobile, including no-JS fallback, keyboard and touch, reduced motion,
file:// and no external requests. Static alternatives contain the exact
arithmetic, selected path and complete summary. The rest of the entry's
source-scoped foundational animations remain unchanged.

Reproduction (offline after installing dependencies):

```sh
python3 scripts/prepare_psc_certificates.py
python3 scripts/prepare_psc_certificates.py --check
node --test tests/psc-renewal.test.mjs
npm run build
python3 tests/psc_animation_browser.py
```

The hosted element editor permits annotations on the closure trace and
verification boundary, but cannot alter the certificate facts, source links,
or theorem/native status without a reviewed source change. Worker acceptance
checks the exact downloadable certificate hashes and these protected elements.
