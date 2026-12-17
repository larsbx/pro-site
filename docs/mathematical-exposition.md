# Mathematical exposition standard

**Aim:** Lower the cost of understanding without lowering correctness.

## Editorial acceptance

| Unit | Required reading sequence |
| --- | --- |
| Project | Visual or concrete problem → motivation → selected result → scope → evidence and next question on demand |
| Theorem | Informal preview → precise statement and hypotheses → decisive reasoning → scope → mathematical source and separately disclosed Lean material |
| Definition | Familiar object or operation → precise meaning → notation if useful → use in this project |
| Proof | State the claim first; outline the idea; give locally justified steps; isolate routine verification and identify what remains hard |
| Laboratory | Predict → vary one meaningful input → observe → explain → try a related case. State what is fixed, what is exact, and what is not established. |

Write for an identified reader, one point per unit. Motivate definitions; use only necessary, consistent symbols. Put prose between formulas, use full sentences and punctuate displayed mathematics. Replace empty assurances such as “clearly” with justification. Examples should illuminate a definition, theorem or necessary hypothesis, not inflate the landing page. Keep contextual details on demand and accessible without scripts. When teaching repeatedly, use worked examples followed by fading support, retrieval, spaced practice and mixed tasks. Let the learner guess and distinguish prediction from proof.

Never make correctness a function of readability. Preserve formal hypotheses, stable identifiers, scope, evidence kinds and pinned provenance. A finite trace, picture, solver receipt, manuscript or related Lean lemma does not by itself prove a more general assertion. Keep the mathematical statement and actual formalization separate; no fabricated proofs or novelty claims.

## Implementation and review gate

- A project overview's first paragraph introduces the problem before its selected result on the active reading surface. Visuals and explanations remain on their canonical subject or exposition page; the alphabetical index is navigation only. The Visuals page (`visuals.html`) lists every visual in one place, also as navigation only: each entry says what the visual shows and what it does not establish, and links to its home page. Its entries are derived from the catalogues that already describe each visual, so a new visual appears there by being catalogued, not by being copied. The archived renderer and active reader have separate acceptance checks.
- The separate `data/theorem-exposition.json` has one preview and key idea per reviewed theorem. Its digest binds these notes to the whole theorem record and the pinned source revisions/blobs. If a theorem or source changes, verify the new explanation against that source before deliberately updating the digest. Do not regenerate it blindly.
- Named argument steps can supplement the preview and key idea in source-bound theorem notes. The revised arborescent-tangle records require them; the active reading renderer discloses them after the precise statement, while related Lean excerpts remain separately labelled. The taxonomy's worked examples have independently checked, concealed transfer answers.
- The versioned exposition catalogue adds motivated definitions, examples, native expandable self-checks and references to—not duplicates of—the canonical theorem statements. The existing help catalogue supplies predictions and observations in contextual pop-ups. Glossary definitions introduce the concept before special notation.
- The build fails on missing, stale, duplicated or excessively long theorem notes, repeated project deck/intro, empty editorial fields and empty-assurance phrases in reviewed prose. Original vendored text and upstream source excerpts are not rewritten by this gate. The existing compact-copy, source-binding, link and pedagogy tests continue to apply.
- Before completing a revision, ask: What is the point? Why care? What are the assumptions? How does it work? What supports it and what does it not show? What can I understand or investigate next? Apply the relevant questions to every changed unit, not a universal word-count template.
- On a source refresh, keep provenance and changing research status independent of the editorial explanations. New or revised mathematical statements require source-bound explanations. Record unresolved interpretation or proof obligations; do not silently promote statuses.

## Initial audit scope

Reviewed 49 project introductions, 32 theorem statements and accompanying scope/source descriptions, and the generation/rendering pipeline. Mechanically checked the canonical help and glossary inventories (149 and 291 entries respectively), with targeted manual edits on the main laboratory prompts and selected definitions. The primary structural defects were hidden motivation, repeated index copy on 35 project pages, formal statements without plain-language previews or reasoning guides, and predominantly descriptive rather than inquiry-oriented help. This pass corrects those patterns, adds focused prediction prompts across the main labs and clarifies selected glossary entries. The theorem formulas, evidence references, and Lean excerpts remain unchanged.

The checks inventory the full authored surfaces but do not prove that every definition, imported lab, blog entry, or upstream research argument is pedagogically optimal or mathematically correct. Treat imported content, new owner-authored blog material, and future source updates as ongoing editorial review surfaces. Human review remains required for proof fidelity, terminology, hypothesis counterexamples and genuine learning quality.

## Intellectual basis

Synthesized editorial principles from Halmos (*How to Write Mathematics*), Rota (*Ten Lessons I Wish I Had Been Taught*), Knuth, Larrabee and Roberts (*Mathematical Writing*), Lamport (*How to Write a 21st Century Proof*), Thurston (*On Proof and Progress in Mathematics*), Pólya (*Mathematical Discovery*), and learning-science work on cognitive load, fading worked examples, retrieval practice, spacing and interleaving. This is a local standard inspired by those sources, not a claim that they published a common official list of rules.
