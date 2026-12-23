# Stepanov experiment review (2026-12-18 UTC)

**Reader:** someone following the finite-math-kernels work who wants to know
what the Stepanov experiment establishes, why it was built, and what it does
not show.

**Point:** for curves y² = f(x) over finite fields, the experiment computes
and exactly verifies Stepanov's auxiliary polynomial, and amplification over
𝔽_{pⁿ} turns the resulting bounds into a certificate of the Riemann hypothesis
for a stated curve and prime. In genus 2 this works without Stepanov's lemma
at p = 3 and stops at p = 5 and 7. Nothing here goes beyond Weil's theorem.

| Programme | Site pin before | Reviewed head | Merges read | Treatment |
| --- | --- | --- | --- | --- |
| Finite math kernels | `1848ecc80c70` | `8ffbc19ab0c2` | #103–#107 | Dated claims and a Latest developments section on record 21.12; catalogue pin unchanged, because the orbit contract and package catalogue are pinned there |

## What changed upstream

| Change | Evidence at `8ffbc19` | Site |
| --- | --- | --- |
| Stepanov certificates for y² = f(x) over 𝔽_q in any genus: least-degree kernel element R, exact check V^M \| R in 𝔽_p[x], amplification over 𝔽_{pⁿ} | `experiments/stepanov_toy/README.md`, `results.md` | Finite evidence |
| Genus 2 at p = 3: every candidate excluded by computed certificates up to q = 6561, without Stepanov's lemma | `experiments/stepanov_toy/README.md` | Finite evidence |
| Runs at q = 15,625, 16,807, 78,125 and 117,649 leave 4 candidates at p = 5 and 48 at p = 7 | `experiments/stepanov_toy/README.md` | Open obligation |
| CI, Frontier polyglot and Julia oracle workflows passed (runs 50226458325, 50226458221, 50226458350) | Hosted runs at the head | Observed hosted check |

## Exposition

*Counting points: the Riemann hypothesis over a finite field* (draft, project
`finite-kernels`). The reader knows modular arithmetic and complex numbers. It
moves from counting nine points on y² = x³ + x + 1 modulo 5, to the Frobenius
roots on the circle of radius √5, Stepanov's polynomial, amplification, the
two tiers of bound, higher genus, and scope. The circle picture is the
motivation the work started from: the unit-circle form of the Riemann
hypothesis, in the one setting where it is an elementary theorem.
`tests/test_stepanov_exposition.py` recomputes every point count, recurrence,
power sum and root-location sign it cites, including a brute-force count over
𝔽₁₂₅. The bounds Uₙ and run costs are cited from the pinned README.

## What the new claims do not show

- The experiment sits outside the kernel's tested packages and is not run by
  any hosted workflow; its 53 tests were run by hand upstream.
- Both tiers assume the rationality of the zeta function; the parameter-count
  tier also assumes Stepanov's lemma, which is proved in the README but not
  checked by code.
- Every conclusive row is already a case of Weil's theorem. Nothing bears on
  the Riemann hypothesis for the Riemann zeta function.

## Not done

- No upstream computation was re-run for this review; the large-field results
  are as recorded upstream.
- The exposition is a draft: it has not passed the human review of
  mathematical fidelity and teaching quality.
- No exposition outline cites it, since outlines cite only reviewed expositions.
