"""Trace the two characteristic rays of every wake in the lab, run by hand (needs numpy).

    python3 scripts/render_wake_lab_rays.py

For each p/q row of src/generated/wake-data.json, traces the external rays at
lo/(2^q − 1) and hi/(2^q − 1) with the Newton tracer of render_wake_context.py,
keeps the part inside the lab's view and thins it to a quarter pixel. Writes
data/wake-lab-rays.json with the view, the polylines and the digests of both
scripts; prepare_islands refuses the file if either script changed since, and
never reruns the computation. Ray points are binary64 display aids: they
certify neither the landing nor the root's position. The landing of each pair
at its root is the imported Douady–Hubbard theorem.
"""
from fractions import Fraction
from pathlib import Path
import cmath, hashlib, json, math

from render_wake_context import ray
from prepare_islands import LAB_VIEW, LAB_SIZE

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data/wake-lab-rays.json"
RENDERERS = ("scripts/render_wake_lab_rays.py", "scripts/render_wake_context.py")
XMIN, XMAX, YMIN, YMAX = LAB_VIEW
PIXEL = (XMAX - XMIN) / LAB_SIZE[0]
MARGIN = 0.05 * (XMAX - XMIN)


def root(p, q):
    """The p/q bulb's root on the main cardioid, c = λ/2 − λ²/4 with λ = e^(2πip/q)."""
    lam = cmath.exp(2j * math.pi * p / q)
    return lam / 2 - lam * lam / 4


def visible(points):
    return [z for z in points if XMIN - MARGIN <= z.real <= XMAX + MARGIN and YMIN - MARGIN <= z.imag <= YMAX + MARGIN]


def offset(z, a, b):
    """Distance from z to the chord ab (to a, if the chord is a point)."""
    chord = b - a
    return abs(((z - a) * chord.conjugate()).imag) / abs(chord) if chord else abs(z - a)


def thin(points, tolerance=PIXEL / 4):
    """Douglas–Peucker: keep a point only if it is farther than the tolerance from the chord of its kept neighbours."""
    keep, stack = {0, len(points) - 1}, [(0, len(points) - 1)]
    while stack:
        a, b = stack.pop()
        far = max(range(a + 1, b), key=lambda i: offset(points[i], points[a], points[b]), default=None)
        if far is not None and offset(points[far], points[a], points[b]) > tolerance:
            keep.add(far)
            stack += [(a, far), (far, b)]
    return [[round(points[i].real, 4), round(points[i].imag, 4)] for i in sorted(keep)]


def digest(path):
    return hashlib.sha256((ROOT / path).read_bytes()).hexdigest()


def main():
    rows = json.loads((ROOT / "src/generated/wake-data.json").read_text())["rows"]
    rays, worst = {}, 0.0
    for r in rows:
        pair = []
        for num in (r["lo"], r["hi"]):
            points = visible(ray(Fraction(num, r["den"])))
            worst = max(worst, abs(points[-1] - root(r["p"], r["q"])) / PIXEL)
            pair.append(thin(points))
        rays[f'{r["p"]}/{r["q"]}'] = pair
    OUT.write_text(json.dumps({
        "schema": "wake-lab-rays/1",
        "renderers": {path: digest(path) for path in RENDERERS},
        "view": list(LAB_VIEW), "size": list(LAB_SIZE),
        "render_boundary": "Newton-traced external rays in binary64, kept inside the lab's view and thinned to a quarter pixel. Display aids only: they certify neither that a pair lands together nor where the root is.",
        "rays": rays,
    }, separators=(",", ":")) + "\n")
    print(f"wrote {OUT.relative_to(ROOT)}: {len(rays)} pairs, {sum(len(x) for p in rays.values() for x in p)} points, "
          f"farthest end {worst:.2f} px from its root")


if __name__ == "__main__":
    main()
