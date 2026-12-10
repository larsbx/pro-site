# Contribution and obligation registers

Implements the first register increment of [the charter](project-charter.md).
The homepage is **open workspace**; the profile statement is intentionally modest.
The visual leads and existing project IDs remain intact.

## Identity and evidence

- `T-<project>-<statement-slug>` is a stable reviewed mathematical statement.
  Its canonical LaTeX, source ranges and Lean formalization status are specified
  in [the theorem register](theorem-register.md). Contribution-to-theorem links
  associate records without asserting an implicative dependency.
- `C-<project>-selected` and `O-<project>-next` are stable local seed identities;
  one of each is derived from each of the 49 reviewed project catalogue rows.
  A next step may be engineering or validation, not a mathematical theorem.
- `G-mandelbrot-c1-<upstream ID>` is a stable graph identity independent of
  status; the C1 graph's implicative and part-whole edges retain their direction,
  relation type and provenance, not an inferred proof. An assumption set is
  context, not a contribution.
- `V-<scene|page>-<upstream ID>` represents a visualization source contract.
  `I-<hash>` identifies a declared artifact input by repo/path. These
  cross-repository edges are artifact dependencies, not theorem implications.
- `U-<project>-<upstream ID>` is a repository-owned extension record.
  A source's own status is reported as such; a successful refresh is not a
  formal replay, novelty assessment or closure approval.

All imported edges retain the commit-pinned declaration and Git blob identity.
Reviewed catalogue source pins are never rewritten automatically. Where the
upstream head differs from the reviewed revision, the register explicitly flags
review needed; a missing edge is not evidence of independence.
No inferred dependencies are fabricated for the remaining projects.

## Synchronization

The theorem source snapshot is first re-audited read-only at its pinned revisions; current-head freshness flags apply to theorem records but do not change their mathematical statements or evidence. The workspace source snapshot is `data/upstream/register-snapshot.json`. The initial
snapshot contains exact bytes from two commit-pinned native sources:
Mandelbrot `docs/C1_claim_relationship_graph.json` and math-vizops
`vizops/sources.toml`. Other reviewed rows initially have heads not checked.
The weekly GitHub Actions workflow also supports manual dispatch and fetches
the public repo metadata and current configured branch commit for **all 49**
catalogued repositories, then reads only the fixed native paths and optional
extension path at that exact commit. It validates the Git blob hash and refuses
private repositories, missing existing data, duplicate IDs, dangling edges and
silent record removals. It does not execute upstream code.

```sh
GH_TOKEN=... python3 scripts/sync_workspace.py
python3 scripts/build.py
python3 scripts/build.py --check
python3 -m unittest discover -s tests -p 'test_*.py'
```

The sync workflow emits a reviewable patch and both JSON files as artifacts.
It then opens a review PR when the snapshot changes, if repository permissions allow.
If PR creation is blocked, the retained artifact is the manual review fallback.
A maintainer reviews before merging; publication remains separate. This is deliberately not automatic promotion of claims. Build and
offline browsing require no network access.

## Optional upstream manifest

A public repository can add `docs/workspace-register.json` with version 1:

```json
{
  "version": 1,
  "records": [
    {
      "id": "stable-local-id",
      "kind": "obligation",
      "title": "Precise obligation",
      "statement": "What remains to establish",
      "scope": "Explicit hypotheses and acceptance criterion",
      "status": "open"
    }
  ],
  "dependencies": [
    {
      "from": "C-example-selected",
      "to": "U-example-stable-local-id",
      "reason": "Explain why this specific prerequisite is required"
    }
  ]
}
```

Replace example project IDs with actual catalogue IDs. Use globally qualified
register IDs for edges, including cross-repo references. The declaring
manifest is the pinned evidence for the relationship. Keep IDs after
withdrawal or closure and revise status; deletion requires explicit review.
The optional manifest is a contract for gradual upstream adoption, not a claim
that all repositories already emit it.
