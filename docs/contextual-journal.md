# Contextual blog

The lowercase `blog` buttons open writing attached to the stable section or research-record ID, independently of pedagogical help and formal evidence. The same ID shares writing across the workspace and record pages. Project subparts, glossary entries, and guided lab benches have their own IDs where present.

- Published posts, comments and notes are reviewed source records in `data/journal.json`. No content is fabricated.
- Drafts can be written, revised, deleted and exported from the popup. They are stored in this browser's local storage (or temporarily in memory if unavailable). They are not authenticated, synced, encrypted, or published automatically. Do not treat browser-local drafts as a secure store.
- Export drafts to JSON for review. To publish, review the entries and add the selected records to `data/journal.json` in the repository. Preserve stable IDs and the original section target; comments can reference an existing published post on the same target. Run `python3 scripts/build.py`, `npm test` and `npm run build` before release. Keep private drafts out of the public source.
- The separate owner-authenticated authoring service is not part of this change. Public readers have no server-side write or comment endpoint.

The build validates target identities and reply links, and browser checks exercise safe literal text rendering, draft persistence, cross-page identity, and keyboard dismissal.
