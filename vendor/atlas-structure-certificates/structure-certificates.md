# Certificates for the named structures

**Scope.** Implementation roadmap and evidence-format proposal. This does
not change any verdict, backend permission, theorem-tag import or proof
obligation. The finite checker remains the authority for its scoped
arithmetic predicates. The atlas is a dictionary, not a proof.

For example, the rabbit bulb has two rational root addresses, a period-three
critical-orbit polynomial, and a centre in the upper half-plane. A checker can
recompute the addresses and polynomial. A rational box can isolate a root of
that polynomial. Neither operation by itself identifies the box with the
rabbit bulb. That last identification requires a checked correspondence
between the algebraic and symbolic objects. The proposed certificate record
makes these three questions separately answerable.

The sources are [the names atlas](mandelbrot-structure-names-atlas.md),
`schemas/structure_names.toml`, its independent Python checks, and
[the crosswalk](structure-crosswalk.md). The crosswalk's occurrence relations
are useful for locating witnesses; an occurrence is not itself proof that a
witness was replayed. The [atlas dataset](atlas-dataset.md) already publishes
finite objects, while the placement of those objects in a picture belongs
to its visualization consumer.

## 0. First executable tranche

The separate versioned companion emitter is
`kernel/mojo/entrypoints/atlas_structure_certificates.mojo`:

```sh
pixi run atlas-structure-certificates
```

It does not change the seven-section `atlas-dataset` surface. Version 1
targets three kinds of finite witnesses, not full mathematical
identifications:

- **Eight component entries** in the names table, periods one through four:
  `kernel/mojo/certificates/atlas_component_witness.mojo`. The witness
  carries the exact doubling residue orbits, kneading prefixes and internal
  addresses, the centre factors and polynomial divisibility and
  lower-period exclusion checks. Main-cardioid satellite rotation cycles
  and the checked tuning to the period-four satellite are scoped to the
  entries where those checks apply. Shared centre factors need not
  designate a single localized root.
- **Three rational Misiurewicz entries** (`tip`, `c-i`, `c-minus-i`):
  `kernel/mojo/certificates/atlas_rational_misiurewicz_witness.mojo`
  checks the Gaussian-integer critical-value orbits, first-repeat
  minimality, complete doubling traces, and the declared periodic address
  residues. Equality of the two preperiods and divisibility of the ray
  period by the critical-value period are necessary compatibility checks.
  They are not sufficient: swapping the two conjugate parameters' rays
  preserves those tests. No new theorem import or fiber conclusion follows.
- **Four levels of the Feigenbaum cascade**:
  `kernel/mojo/certificates/atlas_cascade_witness.mojo` checks the two
  addresses at each level, their exact periods and both tuning identities
  at each transition. The declared domain is the four levels only.

The output is a candidate finite witness package to replay. These sections
do not promote the atlas names to certified geometric associations. They
do not localize algebraic centres, associate addresses with their landing
targets, certify the limiting parameter of the cascade, or allow
proof-grade emission. Those are distinct gates below. The full
provenance and coverage manifest in section 3 is a proposed next layer,
not an assertion that every atlas field is presently witnessed.

The three sections address 12 of the 30 non-class entries at least at one
finite predicate, not 12 complete certificates. Remaining instance coverage
includes the multi-ray principal Misiurewicz entry, the golden-mean
parameter, the six valleys and the ten Julia-set entries. The 18 class
entries require separate definition and theorem-reference rows. The exact
counts should be recomputed from the canonical names table in any future
coverage manifest.

## 1. What can be checked for each kind of structure?

A certificate names a precise statement and its scope, supplies witnesses
for that statement, and lists every required theorem import. A structure can
have several certificates; an incomplete geometric identification should not
hide its successfully checked arithmetic.

| Structure or kind | Finite witness to produce and replay | Additional obligation or limit |
| --- | --- | --- |
| Hyperbolic centre | Exact division of the critical-orbit polynomial by the supplied factor; Bezout identities against all proper divisor periods; exact rational parameter or unique-root isolation box | Use-site correspondence to the named component |
| Rational or algebraic parabolic root, cusp, satellite attachment | Exact periodic cycle equation, nonzero lower-period exclusions, multiplier identity (or specified cyclotomic order), multiplicity or jet witness; unique localization when needed | Identify the component/root and primitive or satellite attachment by a checked theorem import |
| Root addresses, wake, limb | Reduced rational addresses in the address space modulo one; exact orbit, minimal periods, kneading/address data, characteristic pair, cyclic ordering, rotation and tuning witnesses | Symbolic wake membership is not geometric membership until the appropriate landing and side correspondence is checked |
| Misiurewicz parameter, tip | Squarefree return polynomial, exact rational orbit or unique-root box, complete same-box exclusions of lower collision types, address orbits and kneading match | Landing association must name this root handle; a trivial-fiber claim needs its own import |
| Branch point, filament, main antenna | Incidence graph of specified endpoints, ray pairs and separating witnesses; exact real anchors when available | A finite graph does not establish the topology of the classical set; certify only the corresponding finite graph unless a topology adapter is checked |
| Rational parameter ray | Address and orbit certificate; scoped itinerary, certified escape or localization witnesses where available | Address data alone does not construct or trace a ray or identify its landing target |
| Equipotential and escape-time bands | For a specified rational box and finite depth, an escape certificate or a trapping witness; distinguish early escape, certified trapping and no decision | An escape-time band is not a certified level set of the Green function |
| Baby Mandelbrot set | Explicit tuning block substitution, induced rational addresses, period and nesting checks on a stated domain | Renormalization and the classical copy require separate imported correspondence; finite prefix agreement does not prove a general statement |
| Six named valleys | Farey sequence prefix, exact root addresses for each term, monotone order, and applicable tuning identities | The folk name has no defined geometric extent. No boundary or visual motif is certified |
| Period-doubling cascade | Explicit repeated tuning, exact period and root addresses for each checked level | A finite prefix does not determine or certify the limiting parameter |
| Golden-mean Siegel parameter | Exact Fibonacci convergents, Farey determinants, limb prefix and available centre/root witnesses | The irrational parameter and Siegel regime need separate correspondence and analytic theorem use; the same prefix is not a certificate for every later term |
| Named Julia set, Julia island | Parameter root handle bound to the Julia parameter, critical orbit, local trapping/escape and preperiodic certificates in the dynamical coordinate | Do not infer geometric similarity or equality of whole sets from a shared parameter or a picture |

A name for a class requires a definition and theorem references, not a
fabricated instance witness. A folk name without a mathematical definition
can have evidence for its associated finite datum only. For any class or
instance, supply an explicit pending dependency where a required witness is
absent or an imported hypothesis has not been checked.

## 2. Start with the data we already have

### Exact arithmetic and combinatorics

Use the pinned `finite_exact`, `finite_polynomial`, `quadratic_orbit`,
`root_isolation`, `angle_doubling`, `rational_dynamics`, and
`substitution_dynamics` packages under `vendor/mojo/`. The
[shared-kernel migration](finite-math-kernels-migration.md) records the
differences in domain and exact-type conventions at their consumer adapters.
Numerical seeds are allowed outside the checker but are never accepted
without finite replay. Retain independent Python oracles rather than deriving
expected witnesses by calling the producer.

For a centre of period `n`, let `Q_0=0` and `Q_(j+1)=Q_j^2+C`.
Require an isolated root of `Q_n` and exclude all lower divisor periods.
For an exact critical-orbit type `(ell,k)` with positive preperiod, apply
[the certificate calculus](finite-certificate-calculus.md) to the squarefree
part of `Q_(ell+k)-Q_ell`: localization and every forbidden collision
exclusion must hold on one common box. The localization rule's classical
conclusion requires its applicable theorem. A proof of type alone may have
many roots; it does not identify a particular localization.

Always distinguish the critical **value** type used by the names table from
the type counted from the marked critical point `Q_0` in the certificate
calculus. For the tip, the former is `(1,1)`, the latter `(2,1)`. The ray
address `1/2` has exact doubling type `(1,1)`. At the principal
Misiurewicz parameter the three listed ray addresses have type `(3,3)`,
while the critical orbit in this repository's convention has type
`(4,1)`. Never compare these different types by equality of their printed
pairs.

### Sibling research repositories

Reuse checked witnesses, not only their names:

- [mandelbrot-bulbs-and-ford-circles-research](https://github.com/larsbx/mandelbrot-bulbs-and-ford-circles-research):
  `kernel/bulbford/certify.py` and `experiments/data/center_certificates.json`
  supply 79 finite centre witnesses for main-cardioid satellites with
  denominator at most 16, as described in that repository's README.
  Its root, continuation and antipode records have additional scoped
  arithmetic predicates. The centre-to-bulb identification remains a
  separate import. Replay the fixtures and bind the actual box/polynomial to
  the atlas entry before attaching them to a named centre.
- [finite-julia-set-research](https://github.com/larsbx/finite-julia-set-research):
  `kernel/algebraic_corpus.mojo` and `kernel/algebraic_parameter.mojo`
  provide five algebraic root handles (rabbit, co-rabbit, airplane,
  Kokopelli and Kokopelli's conjugate), with exact-period polynomial checks,
  unique-root isolation and traps. Its `ParameterRayLandingCorrespondence`
  remains ungated there. The rational corpus and preperiodic-checking
  machinery also supply dynamical-plane witnesses. Bind by exact coordinates
  or a common isolated algebraic root, not by the matching string label.

The source revision, source file digest, witness identifier and replay of
each selected sibling record must travel with the attachment. A missing
checkout, failed test, unavailable evidence or unmet theorem hypothesis
cannot silently become a successful attachment.

## 3. A coverage and provenance manifest

Generate one entry per atlas id directly from `schemas/structure_names.toml`.
Keep the schema for names as the authority for which ids exist. Read the
structure crosswalk as the list of candidate evidence locations. Make
coverage a separate generated artifact rather than a comment in either
catalogue.

The following describes the proposed manifest (a format to implement,
not a report of completed certificates):

| Field | Intended meaning |
| --- | --- |
| `schema_version` | Version of the manifest and its closed vocabulary |
| `atlas_id`, `kind`, `predicate_id` | Stable names of the structure, kind and precise test; never infer identity from presentation text |
| `scope` | Exact domain, e.g. a single angle pair, named root handle, finite prefix, or denominator/depth bound |
| `result` | `checked-finite`, `checked-import`, `pending`, `refused`, `rejected`, or `definition-only`; presentation status, not a new theorem-kernel verdict |
| `inputs`, `witness` | Canonical finite payloads or content-addressed references sufficient for independent replay |
| `source` | Repository, immutable commit, file/locator, input digest and schema identifier |
| `checker` | Implementation identity and immutable revision; pinned backend and arithmetic policy; replay command and output digest |
| `dependencies` | Identity-bearing edges, expected premise, use site, exact scope and required outcome |
| `limitations` | Explicit missing dependencies and strongest supported statement; no catch-all assertion of correctness |

A class with no instance datum can carry a `definition-only` row, and a
named structure with partial evidence has more than one row. In particular,
a row with result `checked-finite` does not imply `checked-import` for
its correspondence. A scope-limited result must not satisfy a more general
premise. Resource exhaustion is a refusal, not a counterexample.

Coverage checks should require:

1. The exact set of atlas ids, with no duplicates, unknown or omitted ids.
   Every non-class entry receives all required predicate rows for its kind.
   Every unimplemented predicate is visible as pending.
2. Complete field and scope validation before witness replay. A checker
   recomputes the predicates and derives the result; a producer-supplied
   aggregate Boolean has no authority.
3. Identity, source, use-site and scope matching on each dependency, including
   for already checked sibling witnesses.
4. Canonical ordering of rows, normalized integers and rationals, explicit
   list cardinalities and an unambiguous encoding. Replay must reproduce
   the authoritative bytes in independent processes.
5. A generated summary by kind and predicate with tested, pending, refused
   and rejected counts. A count of names with at least one witness is not
   a count of complete certificates.

For output interoperability, the
[finite-math-kernels proof records](https://github.com/larsbx/finite-math-kernels/blob/main/docs/proof-records-specification.md)
implementation has SHA-256 identities, deterministic record encoding,
dependency-closure and policy handling. The vendored Python implementation
already supports provenance ledgers here; use its actual versioned record
vocabulary, not the earlier proposed vocabulary in
`docs/finite-proof-records-spec.md`. Source inspection of the upstream Mojo
specification shows that it does not verify the mathematics of an arbitrary
claim. Supply domain-specific checkers before creating a verified computation
record, and source-specific hypothesis checks before creating an imported
theorem record.

The upstream
[`certified_records` codec](https://github.com/larsbx/finite-math-kernels/tree/main/kernel/certified_records)
provides canonical single-line unsigned 32/64-bit fields and mismatch
reporting. Its Python binding delegates to the compiled Mojo module
([PR 60](https://github.com/larsbx/finite-math-kernels/pull/60)). It is
suitable for fixed-size metadata and conformance transcripts, not for
encoding arbitrary signed integers, dyadic boxes, or incidence objects.
It is not currently a vendored package here. If adopted, pin the source
and build the binding locally; do not introduce a second codec.

## 4. Implementation sequence and acceptance tests

| Step | Deliverable | Independent acceptance check |
| --- | --- | --- |
| 1 | Combinatorial and arithmetic replay for finite atlas fields | Exact source rows regenerated; independent exact oracle agrees on every applicable field; correct refusal for absent or unsupported fields |
| 2 | Named exact centre and parabolic-root witnesses | Cross-repository pin, exact type and common-box binding; wrong centre of equal polynomial/period rejects |
| 3 | Named Misiurewicz incidence witnesses | Replay tip, conjugate rational parameters, and a multi-ray example separately; missing ray association cannot be upgraded by isolation |
| 4 | Versioned canonical composite serialization and dependency graph | Golden byte vectors, fresh-process replay, content tamper and dependency substitution tests |
| 5 | Finite-prefix certificate families and atlas coverage manifest | Check every stated term and its scope; prefix-length extension cannot silently establish a limit assertion |
| 6 | Higher-layer source and use-site imports | Source theorem identity, hypotheses and conclusion independently reviewed, each bound to the same finite witness |
| 7 | Visualization consumption | Render generated records only; no rendering step changes the verdict; absent evidence is explicit |

The first adversarial controls should substitute a conjugate root box of the
same polynomial, use the right algebraic period with the wrong
characteristic address pair, alter a lower-collision witness, omit a row,
claim an invalid or noncanonical fraction, inject a reversed box, forge a
record digest, substitute an unrelated theorem dependency, and present a
bounded result as a general assertion. A case may fail by refusing to decide;
that is not a negative mathematical result. Keep all cases independent of
the expected answers produced by the code under test.

The checker must still honor `backend.toml`. The
[serialization and hash-root handoff](serialization-hashroot-handoff.md) and
[certificate predicate inventory](certificate-predicate-migration-inventory.md)
describe unfinished composite encoding and incidence replay; proof-record
hashing upstream does not automatically finish the certificate hash suite
here. The current BigZ/Q tip path has checked specific classical associations
separately, but complete proof-grade certificate emission remains disabled.

No subset of this roadmap replaces the independent priority-zero work in
`docs/C1_proof_definition_and_priority.md`. A complete finite atlas catalogue
is no proof of C1 or generic fiber triviality.
