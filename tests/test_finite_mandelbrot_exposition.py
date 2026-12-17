"""The motivation exposition cites polynomial facts; recompute each one exactly.

Polynomials are integer coefficient lists, lowest degree first. Nothing here is
numerical: the decimals in the prose are rounding of these exact roots and are
not checked.
"""
from functools import reduce
from itertools import zip_longest
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import reading_expositions as ex


def trim(p): return p[:max((i + 1 for i, a in enumerate(p) if a), default=0)]
def add(p, q): return trim([a + b for a, b in zip_longest(p, q, fillvalue=0)])
def neg(p): return [-a for a in p]
def mul(p, q):
    out = [0] * (len(p) + len(q) - 1) if p and q else []
    for i, a in enumerate(p):
        for j, b in enumerate(q): out[i + j] += a * b
    return trim(out)
def prod(*ps): return reduce(mul, ps, [1])
def deriv(p): return trim([i * a for i, a in enumerate(p)][1:])

C = [0, 1]
def Q(n): return reduce(lambda q, _: add(mul(q, q), C), range(n), [])

def mod(p, m): return trim([a % m for a in p])
def divmod_p(p, q, m):
    p, inv = mod(p, m), pow(q[-1], -1, m)
    while len(p) >= len(q):
        f, s = p[-1] * inv % m, len(p) - len(q)
        p = mod(add(p, neg([0] * s + [f * b for b in q])), m)
    return p
def gcd_p(p, q, m):
    p, q = mod(p, m), mod(q, m)
    while q: p, q = q, divmod_p(p, q, m)
    return p

CUBIC = [2, 2, 2, 1]                      # c³ + 2c² + 2c + 2
F7 = [2, 2, 4, 6, 6, 6, 4, 1]              # c⁷ + 4c⁶ + 6c⁵ + 6c⁴ + 6c³ + 4c² + 2c + 2
ENTRY = next(e for e in ex.load() if e["id"] == "finite-mandelbrot")
TOPIC = {t["id"]: t for t in ENTRY["topics"]}


class FiniteMandelbrotMotivation(unittest.TestCase):
    def test_q3_factorization(self):
        self.assertEqual(Q(3), prod(C, [1, 1, 2, 1]))
        self.assertIn("Q₃(c) = c(c³ + 2c² + c + 1)", TOPIC["exact-points"]["formula"])

    def test_degree_and_gleason_mod_two(self):
        for n in range(1, 9):
            self.assertEqual(len(Q(n)) - 1, 2 ** (n - 1))
            self.assertEqual(mod(deriv(Q(n)), 2), [1], n)
        # the shortcut fails for delayed periodicity: the derivative vanishes mod 2
        self.assertEqual(mod(deriv(add(Q(5), neg(Q(4)))), 2), [])

    def test_four_steps_certificate(self):
        self.assertEqual(add(Q(5), neg(Q(4))), prod(*[C] * 5, [2, 1], CUBIC, F7))
        self.assertEqual(add(Q(4), neg(Q(3))), prod(*[C] * 4, [2, 1], CUBIC))
        self.assertEqual(len(add(Q(5), neg(Q(4)))) - 1, 16)
        # mod 5 keeps F₇ monic of degree 7, so these witnesses lift to ℚ
        self.assertEqual(len(gcd_p(F7, deriv(F7), 5)), 1)
        for other in (C, [2, 1], CUBIC):
            self.assertEqual(len(gcd_p(F7, other, 5)), 1, other)
        self.assertIn("(c⁷ + 4c⁶ + 6c⁵ + 6c⁴ + 6c³ + 4c² + 2c + 2)", TOPIC["seven-points"]["formula"])
        self.assertIn("Q₅ − Q₄ = c⁵(c + 2)(c³ + 2c² + 2c + 2)", TOPIC["seven-points"]["formula"])

    def test_minus_two_orbit(self):
        orbit = [sum(a * (-2) ** i for i, a in enumerate(Q(n))) for n in range(1, 6)]
        self.assertEqual(orbit, [-2, 2, 2, 2, 2])
        self.assertIn("−2, 2, 2, 2, 2", TOPIC["seven-points"]["answer"])

    def test_draft_and_boundary(self):
        self.assertEqual(ENTRY["status"], "draft")
        self.assertIn("Nothing here proves MLC or the research conjecture C1", ENTRY["boundary"])


if __name__ == "__main__":
    unittest.main()
