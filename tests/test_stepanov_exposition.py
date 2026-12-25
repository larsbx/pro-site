"""The Stepanov exposition cites point counts and power sums; recompute each one exactly.

Everything here is integer arithmetic. The bounds Uₙ and the run costs are cited
from the pinned finite-math-kernels records and are not recomputed.
"""
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import reading_expositions as ex

ENTRY = next(e for e in ex.load() if e["id"] == "stepanov")
TOPIC = {t["id"]: t for t in ENTRY["topics"]}
def text(tid): return " ".join(TOPIC[tid][k] for k in ("lead", "definition", "formula", "question", "answer"))


def f(x, p): return (x ** 3 + x + 1) % p
def squares(p): return {x * x % p for x in range(1, p)}
def points(p): return 1 + sum(2 if f(x, p) in squares(p) else 1 if f(x, p) == 0 else 0 for x in range(p))


def traces(a, p, n):
    """s₀ = 2, s₁ = a, sₖ = a sₖ₋₁ − p sₖ₋₂: the traces of Frobenius over 𝔽_{pᵏ} if a = a_p."""
    s = [2, a]
    while len(s) <= n: s.append(a * s[-1] - p * s[-2])
    return s


def power_sums(c1, c2, p, n):
    """Newton's identities for the roots of x⁴ + c₁x³ + c₂x² + pc₁x + p², the reversed L(T) in genus 2."""
    e = [1, -c1, c2, -p * c1, p * p]                      # elementary symmetric functions e₀…e₄
    s = [4]
    for k in range(1, n + 1):
        s.append(sum((-1) ** (i - 1) * e[i] * s[k - i] for i in range(1, min(k, 4) + 1) if k > i)
                 + ((-1) ** (k - 1) * k * e[k] if k <= 4 else 0))
    return s


def mul(p, q):
    out = [0] * (len(p) + len(q) - 1)
    for i, a in enumerate(p):
        for j, b in enumerate(q): out[i + j] += a * b
    return out


class StepanovExposition(unittest.TestCase):
    def test_nine_points_at_five(self):
        self.assertEqual([f(x, 5) for x in range(5)], [1, 3, 1, 1, 4])
        self.assertEqual(squares(5), {1, 4})
        self.assertEqual(points(5), 9)
        self.assertEqual(5 + 1 - points(5), -3)
        s_plus = sum(f(x, 5) in squares(5) for x in range(5))
        s_minus = sum(f(x, 5) not in squares(5) | {0} for x in range(5))
        self.assertEqual(s_minus - s_plus, -3)            # the trace is |S₋| − |S₊|
        self.assertIn("nine points", TOPIC["counting"]["lead"])

    def test_hasse_window_and_circle(self):
        # |a| ≤ 2√5 ⟺ a² ≤ 20, so a ∈ [−4, 4] and the count lies in [2, 10]
        allowed = [a for a in range(-10, 11) if a * a <= 20]
        self.assertEqual((min(allowed), max(allowed)), (-4, 4))
        self.assertEqual((6 - max(allowed), 6 - min(allowed)), (2, 10))
        # roots (−3 ± i√11)/2: discriminant 9 − 20 = −11 and |α|² = (9 + 11)/4 = 5
        self.assertEqual((-3) ** 2 - 4 * 5, -11)
        self.assertEqual((9 + 11) % 4, 0); self.assertEqual((9 + 11) // 4, 5)
        self.assertEqual([a for a in range(-5, 6) if a * a > 20], [-5, 5])
        for p in (2, 3, 5, 7, 11, 13):                      # 4p is never a square
            self.assertNotIn(4 * p, {k * k for k in range(2 * p + 1)})

    def test_trace_is_difference_of_level_sets_for_small_primes(self):
        for p in (5, 7, 11, 13, 17, 19, 23):
            s_plus = sum(f(x, p) in squares(p) for x in range(p))
            s_minus = sum(f(x, p) not in squares(p) | {0} for x in range(p))
            self.assertEqual(p + 1 - points(p), s_minus - s_plus, p)
            self.assertLessEqual((p + 1 - points(p)) ** 2, 4 * p, p)

    def test_amplification_at_five(self):
        self.assertEqual(traces(5, 5, 3), [2, 5, 15, 50])
        self.assertEqual(traces(-5, 5, 3)[3], -50)
        self.assertEqual(traces(-3, 5, 3), [2, -3, -1, 18])
        self.assertGreater(50, 26); self.assertLessEqual(18, 26)
        # the recurrence gives the true trace over 𝔽₁₂₅: count points by brute force in 𝔽₅[t]/(t³ + t + 1)
        self.assertEqual(125 + 1 - points_f125(), 18)
        body = text("amplification")
        for cited in ("s₁ = 5, s₂ = 15 and s₃ = 50", "s₃ = −50", "s₂ = 9 − 10 = −1 and s₃ = 3 + 15 = 18"):
            self.assertIn(cited, body)

    def test_genus_two_candidate(self):
        p = 3
        self.assertEqual([abs(power_sums(c, -3, p, 8)[8]) for c in (1, -1)], [607, 607])
        # L(T) = 1 + c₁T + c₂T² + pc₁T³ + p²T⁴ for (c₁, c₂) = (1, −3)
        self.assertEqual([1, 1, -3, p * 1, p * p], [1, 1, -3, 3, 9])
        # x⁴ + x³ − 3x² + 3x + 9 = x²·h(x + 3/x) with h(t) = t² + t − 9: expand x²((x² + 6 + 9/x²) + (x + 3/x) − 9)
        reversed_l = [9, 3, -3, 1, 1]                     # constant term first
        expanded = [a + b + c for a, b, c in zip([9, 0, 6, 0, 1], [0, 3, 0, 1, 0], [0, 0, -9, 0, 0])]
        self.assertEqual(expanded, reversed_l)
        # h(−2√3) = 12 − 2√3 − 9 = 3 − 2√3 < 0  ⟺  9 < 12
        self.assertLess(3 ** 2, (2 ** 2) * 3)
        self.assertIn("|s₈| = 607", text("higher-genus"))
        self.assertIn("h(t) = t² + t − 9", text("higher-genus"))
        self.assertIn("1 + T − 3T² + 3T³ + 9T⁴", text("higher-genus"))

    def test_power_sums_match_recurrence_in_genus_one(self):
        # sanity: the same Newton routine, degree 2, agrees with the genus-one recurrence
        for a in (-3, 5):
            e = [1, a, 5]
            s = [2]
            for k in range(1, 6):
                s.append(sum((-1) ** (i - 1) * e[i] * s[k - i] for i in range(1, min(k, 2) + 1) if k > i)
                         + ((-1) ** (k - 1) * k * e[k] if k <= 2 else 0))
            self.assertEqual(s, traces(a, 5, 5))

    def test_specimens_recomputed_independently(self):
        import json
        spec = json.loads((ROOT / "data/stepanov-specimens.json").read_text())["specimens"]
        c = spec["stepanov-count"]
        self.assertEqual([(x ** 3 + x + 1) % 5 for x in range(5)], c["values"])
        self.assertEqual(sorted(squares(5)), c["squares"])
        self.assertEqual(points(5), c["points"])
        k = spec["stepanov-circle"]
        self.assertEqual(k["trace"], 5 + 1 - points(5))
        self.assertEqual(k["candidates"], [a for a in range(5, -6, -1) if a * a > 20])
        a = spec["stepanov-amplify"]
        self.assertEqual(traces(a["candidate"], 5, 3)[1:], a["s_candidate"])
        self.assertEqual(traces(a["trace"], 5, 3)[1:], a["s_trace"])
        self.assertEqual([abs(v) > u for v, u in zip(a["s_candidate"], a["bounds"])], [False, False, True])
        g = spec["stepanov-genus2"]
        self.assertEqual(power_sums(*g["c"], 3, 8)[1:], g["s"])
        self.assertLessEqual(abs(g["s"][6]), g["bounds"]["7"]); self.assertGreater(abs(g["s"][7]), g["bounds"]["8"])
        figures = {t["id"]: t["figure"] for t in ENTRY["topics"] if t["figure"]}
        self.assertEqual(figures, {"counting": "stepanov-count", "circle": "stepanov-circle", "amplification": "stepanov-amplify", "higher-genus": "stepanov-genus2"})

    def test_reviewed_boundary(self):
        self.assertEqual(ENTRY["status"], "reviewed")
        self.assertIn("arXiv:2612.09198", ENTRY["boundary"])
        self.assertIn("do not mention Stepanov's method", TOPIC["scope"]["definition"])
        self.assertEqual(ENTRY["project"], "finite-kernels")
        for phrase in ("cited from the pinned finite-math-kernels records", "assumes Stepanov's lemma", "bears on the Riemann hypothesis for the Riemann zeta function"):
            self.assertIn(phrase, ENTRY["boundary"])


def points_f125():
    """Points of y² = x³ + x + 1 over 𝔽₁₂₅ = 𝔽₅[t]/(t³ + t + 1), counted directly."""
    def red(v):
        v = list(v) + [0] * (5 - len(v))
        for d in (4, 3):                                   # t³ = −t − 1
            c, v[d] = v[d], 0
            v[d - 2] -= c; v[d - 3] -= c
        return tuple(x % 5 for x in v[:3])
    def times(u, v): return red(mul(list(u), list(v)))
    field = [(a, b, c) for a in range(5) for b in range(5) for c in range(5)]
    sq = {}
    for y in field: sq[times(y, y)] = sq.get(times(y, y), 0) + 1
    one = (1, 0, 0)
    def plus(*us): return tuple(sum(x) % 5 for x in zip(*us))
    return 1 + sum(sq.get(plus(times(times(x, x), x), x, one), 0) for x in field)


if __name__ == "__main__":
    unittest.main()
