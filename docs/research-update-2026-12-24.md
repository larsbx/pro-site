# Twist-fold catalogue review (2026-12-24 UTC)

**Reader:** someone on the Fujimoto page who has seen how one twist folds and
wants to know how the booklet's many works relate.

**Point:** many of the numbered works are a base twist with a reusable finish,
so they fit one grid. The grid shows which pairs the booklet lists.

| Programme | Site pin before | Reviewed head | Merges read | Treatment |
| --- | --- | --- | --- | --- |
| Fujimoto origami theory | `05750caa3aa4` | `27634a1a057c` | #17 | Dated claims, a Latest developments section and the grid on record 12.11; catalogue pin unchanged, because no theorem source changed |

## What changed upstream

| Change | Evidence at `27634a1` | Site |
| --- | --- | --- |
| 148-row catalogue of the works in *Twist Origami I* | `catalogue/twist-works.json` | Implementation; vendored byte-identical and bound to its Git blob |
| Nine tests of numbering and base-to-finish tables | `catalogue/test_catalogue.py` | Cited; run by hand upstream |
| The rim angle 540°/n − 90° | `trends` in the catalogue | Open obligation: a fit to the booklet's remarks, not a theorem |
| Lean workflow passed (run 51237212132) | Hosted run at the head | Observed hosted check |

## What this does not show

- An empty cell is not a proof that the pair cannot be folded.
- The rows are an editorial classification. Inferred fields are listed in the
  catalogue; the ⅓ star bases are the ones that reach the grid.
- The booklet is not in either repository, so readers cannot check the page
  references from here.

## Known upstream defect

The catalogue marks No. 11 as drawn, but the booklet describes Nos. 11–15 only
in words (p. 8), and naming finish 11 “mixed” is our reading. The site does
not use the drawn flag.

## Not done

- Other programmes' heads were not re-observed for this review.
- The grid and copy have not had the human review of fidelity and teaching.
