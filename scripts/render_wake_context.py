"""Render the numerical pictures for the wake exposition, run by hand (needs numpy).

    python3 scripts/render_wake_context.py

Writes two escape-time images, the whole Mandelbrot set and an enlargement of
the 3/7 bulb, and traces the external rays at 41/127 and 42/127 by Newton's
method. data/wake-context.json records each image's view and digest, the ray
polylines and this script's digest; the build checks the digests and never
reruns the computation. Everything here is a numerical display aid: pixels,
ray points and the root's placement certify nothing. The exact wake fractions
come from the vendored rational_dynamics_py through src/generated/wake-data.json.
"""
from fractions import Fraction
from pathlib import Path
import hashlib, json, struct, zlib

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
MANIFEST = ROOT / "data/wake-context.json"
W, H = 960, 600
VIEWS = {
    "set": (complex(-0.75, 0.0), 1.85),
    "zoom": (complex(-0.627, 0.428), 0.058),
}
RAYS = (Fraction(41, 127), Fraction(42, 127))
PAPER, INK, HALO = np.array((248, 248, 244)), np.array((32, 41, 35)), np.array((196, 214, 200))


def escape(center, half, iters):
    """Exterior distance to the set in pixels (inf inside), and the mask of points that never escaped."""
    hh = half * H / W
    c = (np.linspace(center.real - half, center.real + half, W)[None, :]
         + 1j * np.linspace(center.imag + hh, center.imag - hh, H)[:, None])
    z, dz, scale = np.zeros_like(c), np.zeros_like(c), np.zeros(c.shape)
    dist, alive = np.full(c.shape, np.inf), np.ones(c.shape, bool)
    for _ in range(iters):
        dz[alive] = 2 * z[alive] * dz[alive] + np.exp(-scale[alive])
        z[alive] = z[alive] ** 2 + c[alive]
        big = alive & (np.abs(dz) > 1e100)
        dz[big] /= 1e100
        scale[big] += np.log(1e100)
        out = alive & (np.abs(z) > 1e6)
        r = np.abs(z[out])
        dist[out] = np.exp(np.log(r * np.log(r)) - np.log(np.abs(dz[out])) - scale[out])
        alive &= ~out
    return dist / (2 * half / W), alive


def shade(center, half, iters):
    px, inside = escape(center, half, iters)
    ink = np.clip(1.5 - 2 * px, 0, 1)
    ink[inside] = 1
    halo = (np.clip(1 - np.log1p(px) / np.log1p(300), 0, 1) ** 4 * 0.45)[..., None]
    rgb = PAPER * (1 - halo) + HALO * halo
    return np.asarray(rgb * (1 - ink[..., None]) + INK * ink[..., None], np.uint8)


def png(rgb):
    rows = b"".join(b"\0" + rgb[y].tobytes() for y in range(rgb.shape[0]))
    chunk = lambda kind, data: (struct.pack(">I", len(data)) + kind + data
                                + struct.pack(">I", zlib.crc32(kind + data) & 0xFFFFFFFF))
    header = struct.pack(">IIBBBBB", rgb.shape[1], rgb.shape[0], 8, 2, 0, 0, 0)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", header) + chunk(b"IDAT", zlib.compress(rows, 9)) + chunk(b"IEND", b"")


def ray(theta, radius=64.0, sharpness=8, depth=1200):
    """Points c_j with Böttcher coordinate ≈ r_j e^(2πiθ), r_j = radius^(2^(-j/S)): solve f_c^n(c) = r_j^(2^n) e^(2πi 2^n θ)."""
    c, out = radius * complex(np.cos(2 * np.pi * theta), np.sin(2 * np.pi * theta)), []
    for j in range(1, depth * sharpness + 1):
        n = -(-j // sharpness)
        target = radius ** (2.0 ** (n - j / sharpness)) * np.exp(2j * np.pi * float(theta * 2 ** n % 1))
        for _ in range(16):
            z, dz = 0j, 0j
            for _ in range(n + 1):  # f_c^n(c) = f_c^(n+1)(0)
                dz, z = 2 * z * dz + 1, z * z + c
            step = (z - target) / dz
            c -= step
            if abs(step) < 1e-15 * max(1, abs(c)):
                break
        out.append(c)
    return out


def polyline(points, view):
    """Thin a ray to the points that matter at this view: inside a margin, about a pixel apart."""
    center, half = view
    hh, px = half * H / W, 2 * half / W
    keep, last = [], None
    for p in points:
        if abs(p.real - center.real) > 1.6 * half or abs(p.imag - center.imag) > 1.6 * hh:
            continue
        if last is None or abs(p - last) >= px:
            keep.append([round(p.real, 7), round(p.imag, 7)])
            last = p
    if points and keep and keep[-1] != [round(points[-1].real, 7), round(points[-1].imag, 7)]:
        keep.append([round(points[-1].real, 7), round(points[-1].imag, 7)])
    return keep


def main():
    images = []
    for name, (center, half) in VIEWS.items():
        path = f"assets/wake/{name}.png"
        data = png(shade(center, half, 400 if name == "set" else 2000))
        (ROOT / path).parent.mkdir(parents=True, exist_ok=True)
        (ROOT / path).write_bytes(data)
        images.append({"id": name, "image": path, "sha256": hashlib.sha256(data).hexdigest(), "size": [W, H],
                       "center": [center.real, center.imag], "half_width": half})
    traced = {str(theta): ray(theta) for theta in RAYS}
    manifest = {
        "schema": "wake-context/1",
        "renderer_sha256": hashlib.sha256(Path(__file__).read_bytes()).hexdigest(),
        "render_boundary": "Numerical display aids: escape-time images and Newton-traced rays in binary64. They certify neither membership, nor landing, nor the root's position; the landing of the two rays at the 3/7 root is the imported Douady–Hubbard theorem.",
        "images": images,
        "rays": [{"angle": angle, "views": {name: polyline(points, VIEWS[name]) for name in VIEWS},
                  "end": [round(points[-1].real, 7), round(points[-1].imag, 7)]}
                 for angle, points in traced.items()],
    }
    MANIFEST.write_text(json.dumps(manifest, indent=1) + "\n")
    print(f"wrote {MANIFEST.relative_to(ROOT)}: " + ", ".join(f'{r["angle"]} ({len(r["views"]["set"])}+{len(r["views"]["zoom"])} points)' for r in manifest["rays"]))


if __name__ == "__main__":
    main()
