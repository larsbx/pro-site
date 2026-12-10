# Project charter — open workspace

**Decision:** 2026-12-09  
**Status:** Accepted project direction; implementation incremental.  
**Scope:** pro-site documentation, information architecture and future development.

## Purpose

Pro-site is a public learning and research workspace, not primarily a professional portfolio or an attempt to prove competence to an external audience. Its first purpose is to cultivate an environment in which Lars can learn, organize the repository estate, discover connections, develop ideas and resume investigations. Public visibility lets others follow the work; it does not turn every record into a finished result or a claim of priority.

Success means making the next meaningful research step easier to find, understand, execute and verify.

## Information architecture

| Register or view | Purpose |
| --- | --- |
| Research programmes | Organize repositories by intellectual domain, with stable IDs and source links. |
| Contribution register | Catalogue discoveries, constructions, methods, artifacts and candidate original results independently of repository boundaries. |
| Proof obligations | Track conjectures, remaining gaps, dependencies, closure criteria and the next actionable step. |
| Exploratory laboratory | Interactive experiments, visualizations, simulations, atlases and reproducible finite examples. |
| Methods and foundations | Reusable methods, including finite normalization, certificates, formal correspondence and verification. |
| Knowledge atlas | Explicit relationships among concepts, programmes, contributions and obligations; distinguish established relationships from hypotheses. |
| Research journal | Dated discoveries, questions, failed approaches, counterexamples, revisions and research decisions. |
| Glossary and literature | Stable definitions, local terminology, disciplinary context and primary sources. |

These are logical views, not a requirement to create eight separate pages immediately. Retain existing numbered IDs; assign new IDs explicitly and never recycle them.

## Research records

A contribution should have a stable identifier, title, description, motivation, novelty assessment (with comparison to literature where available), evidence type and scope, verification status, dependencies, linked obligations, possible applications, provenance (pinned sources and revisions), and next steps. A contribution can span several repositories; a repository can contain several contributions. Record tentative originality as such; source-pinned evidence alone does not establish historical priority.

An obligation should have a stable identifier, precise statement, programme and contribution links, prerequisites, current status, expected evidence and acceptance criteria, source revision, next action, and closure receipt when applicable. A blocked or refuted obligation remains discoverable, with its explanation. Do not mark an obligation closed merely because a bounded test, a transcribed model or an unrelated workflow passes.

Journal entries should preserve dates, the question or decision, observations, failed routes, links to affected records and follow-up work. Record supersession rather than silently erasing earlier conclusions.

## Evidence and epistemic boundaries

Keep the distinction between conjecture, exploratory observation, numerical illustration, bounded exhaustive or solver evidence, exact finite certificate, scoped formal theorem, implementation test and real-world validation. These are not a single maturity ranking. State assumptions, quantified scope, source revision, checks actually run, and limitations. Do not infer general proofs from examples, numerical pictures, bounded searches or named CI receipts. Literature comparison and novelty assessment are revisable.

Unfinished work is first-class: expose open questions, contradictions, negative results, unresolved formal correspondence and the next verification obligation alongside results. Prefer explicit unknowns to invented completeness.

## Learning experience

Preserve the visual-first minimalist design, stable numbered register, visual leads, offline-first Astro islands and static fallbacks. Visuals should help the learner explore, not decorate a showcase. Each visual and control should have concise accessible pedagogical help explaining what it is, why it matters and any evidence boundary. Link to the glossary and underlying sources. Feature actual atlas snapshots where available, distinguishing exact structures from numerical renderings. Keep detail available on demand without dense landing-page prose. Actual mathematical theorems are written with their hypotheses and conclusions in professional LaTeX notation; the corresponding source-pinned Lean declarations and proof bodies are an accessible pop-up. Preserve the separate status of manuscript results, partial formalization, archived continuations, finite evidence and open obligations.

Apply the [mathematical exposition standard](mathematical-exposition.md) to every authored or synchronized reading surface. Treat the review gate as part of project maintenance, not a one-time redesign.

## Repository-backed maintenance

The source repositories remain authoritative for their research and verification; pro-site is the human-facing knowledge layer, not a second independent proof ledger. Reuse the reviewed project catalogue, decimal index, glossary, visual and island provenance, and normalization guide. Incrementally introduce structured contribution, obligation, relationship and journal records with stable cross-references. Prefer deterministic extraction from versioned repository metadata, roadmaps, proof inventories and check receipts; preserve reviewed annotations and flag stale source pins or missing data rather than silently replacing them. Validate uniqueness, references, evidence types, provenance, public-data boundaries and generated-output drift. Keep automation focused on gathering and organizing evidence; retain human review for novel interpretations and closure decisions.

Keep private repositories and sensitive material outside the public site unless independently authorized. Source synchronization is separate from publication/deployment authorization.

## Implementation priorities

1. Align the project charter and README; preserve existing implementation and evidence.
2. Extend the current catalogue with independent contribution and obligation identities, linking existing records without renumbering.
3. Build a proof-obligation view that exposes dependencies, status, source pins, closure criteria and next actions.
4. Add cross-programme concept and method relationships; use finite normalization as an initial example, not an assertion that all programmes are mathematically equivalent.
5. Add a dated research journal and source-backed synchronization checks; expose staleness and unresolved gaps.
6. Evolve navigation and visuals around questions and active work, preserving existing labs, pedagogy, offline operation and exact/numerical distinctions.

These are planned increments, not claims that the features already exist. For each increment, preserve scoped verification and report what remains open.

## Decision rule

When a showcase-oriented decision conflicts with a useful learning or research workflow, prefer the latter. Public readability matters, but the primary measure is whether the workspace helps cultivate understanding and advance research.
