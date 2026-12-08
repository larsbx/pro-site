#!/usr/bin/env python3
"""Replay the archived math-vizops atlas without running its emitter or tracer.

The successful upstream Actions artifact is a byte-pinned input, not a new
mathematical implementation. Only the upstream reader/name transcriber is
executed, after source verification. Coordinates and the local escape-time
raster are display aids; no association, status or missing datum is inferred.
"""
from __future__ import annotations

import ast
import base64
from fractions import Fraction
from hashlib import sha1, sha256
from html import escape
import json
import math
from pathlib import Path
import re
import struct
import tomllib
import zlib

ROOT = Path(__file__).resolve().parent.parent
GEN = ROOT / "src/generated"
VIZ = ROOT / "vendor/math-vizops"
FMR = ROOT / "vendor/finite-mandelbrot-research"
REGISTRY = VIZ / "vizops/sources.toml"
BUILDER = VIZ / "vizops/atlas/build.py"
CROSSWALK = FMR / "docs/structure_crosswalk.json"
# Same full-plane centre and span as upstream vizops; fixed equal scales.
PLANE = {"width": 800, "height": 620, "xmin": -2.25, "xmax": 0.95,
         "ymin": -1.24, "ymax": 1.24, "iterations": 180}


def need(ok, message):
    if not ok:
        raise ValueError("atlas: " + message)


def digest(value):
    return sha256(value).hexdigest()


def unique_object(pairs):
    out = {}
    for k, v in pairs:
        need(k not in out, "duplicate JSON key: " + k)
        out[k] = v
    return out


def invalid_constant(value):
    raise ValueError("atlas: non-finite JSON constant " + value)


def read_json(raw):
    return json.loads(raw, object_pairs_hook=unique_object, parse_constant=invalid_constant)


def compact(value):
    return (json.dumps(value, ensure_ascii=False, separators=(",", ":"), allow_nan=False) + "\n").encode()


def source_contract():
    """Reuse exactly the pure readers from the byte-pinned vizops builder.

    Like the existing wake adapter, load only the named definitions, not
    upstream page assembly, tracing, checkout discovery or subprocess code.
    """
    tree = ast.parse(BUILDER.read_text())
    functions = {"exact", "_floats", "structure_names", "name_components"}
    selected = [n for n in tree.body
                if (isinstance(n, ast.ImportFrom) and n.module == "__future__")
                or (isinstance(n, ast.Assign) and any(
                    isinstance(t, ast.Name) and t.id == "SECTIONS" for t in n.targets))
                or (isinstance(n, ast.FunctionDef) and n.name in functions)]
    need({n.name for n in selected if isinstance(n, ast.FunctionDef)} == functions,
         "upstream reader contract changed")
    ns = {"json": json, "Fraction": Fraction, "SourceError": ValueError}
    exec(compile(ast.fix_missing_locations(ast.Module(body=selected, type_ignores=[])),
                 str(BUILDER), "exec"), ns)
    return ns


def verify_receipt(prov):
    """Bind Git files, successful artifact and source stamp before extraction."""
    pin = prov["atlas_artifact"]
    need(pin["conclusion"] == "success", "upstream run was not successful")
    inputs = [r for r in prov["inputs"] if r["demo"] == "mandelbrot-atlas"]
    need(len(inputs) == 6, "missing atlas source pins")
    for r in inputs:
        b = (ROOT / r["local"]).read_bytes()
        need(digest(b) == r["sha256"], "source digest drift: " + r["path"])
        need(sha1(b"blob " + str(len(b)).encode() + b"\0" + b).hexdigest()
             == r["git_blob"], "source blob drift: " + r["path"])
        rev = pin["revision"] if r["repo"] == pin["repo"] else pin["finite_revision"]
        need(r["commit"] == rev, "source revision mismatch: " + r["path"])
    registry = tomllib.loads(REGISTRY.read_text())
    page = [p for p in registry["page"] if p["id"] == "mandelbrot-atlas"]
    need(len(page) == 1, "no unique registered atlas")
    need(all(page[0].get(k) == v for k, v in {
        "repo": "larsbx/finite-mandelbrot-research", "builder": "atlas",
        "path": "kernel/mojo/entrypoints/atlas_dataset.mojo", "task": "atlas-dataset",
        "also": ["larsbx/finite-mandelbrot-research:docs/structure_crosswalk.json"]}.items()),
        "registry is not the atlas emitter + crosswalk contract")
    mp = ROOT / pin["local_manifest"]
    hp = ROOT / pin["local_html"]
    manifest_bytes, html_bytes = mp.read_bytes(), hp.read_bytes()
    need(digest(manifest_bytes) == pin["manifest_sha256"], "archived manifest digest drift")
    need((mp.parent / "manifest.sha256").read_text().split() ==
         [pin["manifest_sha256"], "manifest.json"], "archived manifest checksum mismatch")
    need(digest(html_bytes) == pin["html_sha256"], "archived HTML digest drift")
    m = read_json(manifest_bytes)
    need(m["format"] == "vizops site 1" and m["exit_code"] == 0, "site build not rendered")
    need(m["registry_sha256"] == digest(REGISTRY.read_bytes()), "source registry drift")
    need(m["inputs"]["math-vizops"]["revision"] == pin["revision"]
         and m["inputs"][page[0]["repo"]]["revision"] == pin["finite_revision"],
         "site input revision mismatch")
    outcomes = [o for o in m["outcomes"] if o["id"] == "mandelbrot-atlas"]
    expected = {"id": "mandelbrot-atlas", "mode": "page", "output": hp.name,
                "verdict": "rendered", "sha256": pin["html_sha256"]}
    need(outcomes == [expected] and m["files"][hp.name] == pin["html_sha256"],
         "atlas not a rendered, manifest-bound page")
    # Also check the stamp against the precise sources actually inspected.
    html = html_bytes.decode("utf-8")
    stamps = re.findall(r'<p class="stamp">(.*?)</p>', html)
    need(len(stamps) == 1, "missing/duplicate source stamp")
    stamp = stamps[0]
    for path in ("kernel/mojo/entrypoints/atlas_dataset.mojo",
                 "reference/python/interval/interval_exclusion_reference.py",
                 "docs/structure_crosswalk.json"):
        r = next(r for r in inputs if r["path"] == path)
        need(f'{r["repo"]}/{path} @ sha256:{r["sha256"][:12]}' in stamp,
             "source stamp mismatch: " + path)
    need("dataset/atlas-dataset @ sha256:" + pin["emitter_stamp_prefix"] in stamp,
         "emitter stamp mismatch")
    pkg = next(p for p in tomllib.loads((VIZ / "vendored.toml").read_text())["package"]
               if p["name"] == "rational_dynamics_py")
    for path, sha in pkg["files"].items():
        need(digest((VIZ / pkg["root"] / path).read_bytes()) == sha,
             "vendored exact type file drift: " + path)
    listing = "".join(f"{sha}  {path}\n" for path, sha in sorted(pkg["files"].items())).encode()
    need(f'{pkg["repository"]}/rational_dynamics_py (vendored at {pkg["commit"][:12]}) '
         f'@ sha256:{digest(listing)[:12]}' in stamp, "exact-type source stamp mismatch")
    return html, stamp


def extract(html):
    # Do not execute the archived viewer or load its external style/font.
    rows = re.findall(r"^const DATA = (.*);$", html, re.M)
    need(len(rows) == 1, "missing or duplicate embedded DATA")
    return read_json(rows[0])


def finite_coordinate(x):
    return type(x) in (int, float) and math.isfinite(x)


def exact_fraction(pair):
    need(isinstance(pair, list) and len(pair) == 2 and all(type(v) is int for v in pair)
         and 0 <= pair[0] < pair[1] < 2**53, "invalid emitted address")
    return Fraction(*pair)


def safe_integers(value):
    # The viewer intentionally refuses integers JS cannot represent exactly.
    if type(value) is int:
        need(abs(value) < 2**53, "integer exceeds browser exact range")
    elif isinstance(value, dict):
        for v in value.values():
            safe_integers(v)
    elif isinstance(value, list):
        for v in value:
            safe_integers(v)


def bind_incidence(exact, crosswalk):
    """Use the crosswalk's declared emits/edge/datum, not proximity in the plane."""
    nodes = {n["id"]: n for n in crosswalk["nodes"]}
    emits = [n for n in nodes.values() if n.get("emits") == "atlas-dataset:incidence"]
    need(len(emits) == 1, "incidence occurrence unavailable/ambiguous")
    occ = emits[0]
    targets = [nodes[e["target"]] for e in crosswalk["edges"]
               if e["source"] == occ["id"] and e["relation"] == occ["relation"]]
    need(len(targets) == 1 and targets[0]["class"] == "atlas/misiurewicz-parameter",
         "no unique declared incidence target")
    target = targets[0]
    datum, key = occ["datum"], target["key"]
    rays = [Fraction(a) for a in key["angles"]]
    need(set(rays) == {Fraction(a) for a in datum["angles"]}
         and [Fraction(x) for x in datum["parameter"]] == [Fraction(x) for x in key["parameter"]],
         "incidence occurrence disagrees with atlas key")
    for r in exact["incidence"]:
        # The registered occurrence is the beta/tip package, not an arbitrary
        # point certificate. The emitted IDs and the type must stay bound.
        need(r["box_name"] == "beta_c_minus_2"
             and r["carrier"] == [
                 {"role": "RootHandle", "id": "P_2_1@beta_c_minus_2"},
                 {"role": "RayAddressSet", "id": "address_1_over_2"},
                 {"role": "RationalBox", "id": "beta_c_minus_2"}]
             and rays == [Fraction(1, 2)]
             and [r["ray_preperiod"], r["ray_period"]] == key["angle_type"]
             and r["ell"] == r["ray_preperiod"] + r["preperiod_offset"]
             and r["period"] == r["ray_period"], "unbound incidence carrier")
        need(r["certificate_emitted"] is False and r["theorem_import"] is False
             and r["proves_c1"] is False, "incidence non-claim drift")
    return {"atlas_id": target["id"], "label": target["label"],
            "angles": [[a.numerator, a.denominator] for a in rays],
            "parameter": key["parameter"], "occurrence": occ["id"]}


def project(full, crosswalk_bytes, contract):
    """Losslessly project the seven exact sections and separate placements."""
    sections = contract["SECTIONS"]
    need(set(full) == sections | {"misiurewicz", "components", "certificates"},
         "embedded page sections changed")
    exact = {k: v for k, v in full.items() if k in sections}
    tuning_placements = []
    for row in exact["tunings"]:
        x, y = row["re"], row["im"]
        need((x is None and y is None) or (finite_coordinate(x) and finite_coordinate(y)),
             "invalid tuning placement")
        tuning_placements.append({"re": x, "im": y})
    exact["tunings"] = [{k: v for k, v in r.items() if k not in {"re", "im"}}
                        for r in exact["tunings"]]
    exact_bytes = compact(exact)
    contract["exact"](exact_bytes)
    need(all(exact[s] for s in sections), "empty exact section")
    safe_integers(exact)
    names = contract["structure_names"](crosswalk_bytes, "larsbx/finite-mandelbrot-research")
    crosswalk = read_json(crosswalk_bytes)
    components = full["components"]
    need(components == contract["name_components"](components, exact["tunings"], names),
         "component name / root-pair identity mismatch")
    for c in components:
        need(finite_coordinate(c["re"]) and finite_coordinate(c["im"]), "bad component placement")
        for a in c["rays"]:
            exact_fraction(a)
    # Every plotted address is an emitted catalogue member; no fabricated
    # addresses, duplicate identities, substitutions or type-disagreement.
    cat = {(r["l"], r["k"], r["den"]): r["addresses"] for r in exact["catalogues"]}
    need(len(cat) == len(exact["catalogues"]), "duplicate catalogue type")
    expected = {(l, k, n, den) for (l, k, den), nums in cat.items() for n in nums}
    placed = []
    for r in full["misiurewicz"]:
        exact_fraction([r["num"], r["den"]])
        need(r["agrees"] is True and all(finite_coordinate(r[k]) for k in ("re", "im", "moved")),
             "trace missing or disagrees with emitted type")
        placed.append((r["l"], r["k"], r["num"], r["den"]))
    need(len(placed) == len(set(placed)) and set(placed) == expected,
         "catalogue/placement coverage mismatch")
    for g in exact["graphs"]:
        need(g["catalogue"] == cat[(g["l"], g["k"], g["den"])]
             and len(g["vertices"]) == len(set(g["vertices"])) == g["n_vertices"]
             and set(g["catalogue"]) <= set(g["vertices"])
             and len(g["nonproductive_pairs"]) == g["nonproductive"], "graph binding mismatch")
        for pairs in (g["separators"], g["nonproductive_pairs"], g["cycle_pairs"]):
            need(all(len(p) == 2 and set(p) <= set(g["vertices"]) for p in pairs),
                 "graph pair has nonexistent vertex")
        need(set(map(tuple, g["cycle_pairs"])) <= set(map(tuple, g["nonproductive_pairs"])),
             "cycle is not an emitted nonproductive pair")
    exclusions, box_placements = [], []
    for row in full["certificates"]:
        entry = {k: v for k, v in row.items() if k not in {"re_f", "im_f"}}
        need(not list(contract["_floats"](entry, "exclusion")), "float in exact box evidence")
        safe_integers(entry)
        for ray in entry["theta"]:
            exact_fraction(ray)
        for axis in ("re", "im"):
            bounds = list(map(Fraction, entry[axis]))
            need(len(bounds) == 2 and bounds[0] <= bounds[1]
                 and list(map(float, bounds)) == row[axis + "_f"], "box screen bounds mismatch")
        exclusions.append(entry)
        box_placements.append({"re_f": row["re_f"], "im_f": row["im_f"]})
    return exact_bytes, {"exact": exact, "exclusion": exclusions,
                         "incidence_link": bind_incidence(exact, crosswalk),
                         "display": {"addresses": full["misiurewicz"], "components": components,
                                     "tunings": tuning_placements, "boxes": box_placements}}


def raster(w, h):
    """Numerical escape-time display; never a membership test or certificate."""
    # The source uses a bounded escape-time backdrop with escape radius 8.
    # A different palette fits the portfolio; all mathematical rows are read.
    lo, mid, hi, inside = (239, 245, 240), (135, 172, 163), (40, 75, 81), (13, 33, 36)
    max_n = PLANE["iterations"]
    def mix(a, b, t):
        return tuple(round(x + (y - x)*t) for x, y in zip(a, b))
    out = []
    for py in range((h + 1)//2):
        ci = PLANE["ymax"] - (py + .5) / h * (PLANE["ymax"] - PLANE["ymin"])
        row = bytearray([0])
        for px in range(w):
            cr = PLANE["xmin"] + (px + .5) / w * (PLANE["xmax"] - PLANE["xmin"])
            zr = zi = zr2 = zi2 = 0.0
            n = 0
            while zr2 + zi2 <= 64 and n < max_n:
                zi = 2*zr*zi + ci
                zr = zr2 - zi2 + cr
                zr2, zi2 = zr*zr, zi*zi
                n += 1
            if n == max_n:
                col = inside
            else:
                t = max(0.0, min(1, (n + 1 - math.log2(math.log2(math.sqrt(zr2+zi2)))) / max_n))**.34
                col = mix(lo, mid, 2*t) if t < .5 else mix(mid, hi, 2*t-1)
            row.extend(col)
        out.append(bytes(row))
    out += out[:h//2][::-1]
    def chunk(t, b):
        return struct.pack(">I", len(b)) + t + b + struct.pack(">I", zlib.crc32(t+b) & 0xffffffff)
    return (b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 2, 0, 0, 0))
            + chunk(b"IDAT", zlib.compress(b"".join(out), 9)) + chunk(b"IEND", b""))


def poster(data):
    """Small no-JS poster: actual catalogue placements and the emitted (1,3) graph."""
    w, h = 240, 186
    bmp = base64.b64encode(raster(w, h)).decode()
    def xy(re, im):
        return (w*(re-PLANE["xmin"])/(PLANE["xmax"]-PLANE["xmin"]),
                h*(PLANE["ymax"]-im)/(PLANE["ymax"]-PLANE["ymin"]))
    pieces = [f'<image href="data:image/png;base64,{bmp}" width="{w}" height="{h}" x="0" y="16"/>']
    for name, color, radius in (("addresses", "#e1a45d", 1.05), ("components", "#64e0c1", 2)):
        for row in data["display"][name]:
            x, y = xy(row["re"], row["im"])
            pieces.append(f'<circle cx="{x:.2f}" cy="{y+16:.2f}" r="{radius}" fill="{color}" stroke="#152e31" stroke-width=".4"/>')
    g = next(g for g in data["exact"]["graphs"] if (g["l"], g["k"]) == (1, 3))
    cx, cy, R = 303, 109, 50
    def at(n):
        a = math.tau*n/g["den"]
        return cx+R*math.cos(a), cy-R*math.sin(a)
    pieces.append(f'<circle cx="{cx}" cy="{cy}" r="{R}" stroke="#b2c6ba" fill="#f1f6f0"/>')
    for field, col, opacity, width in (("nonproductive_pairs", "#a86b46", .34, .7),
                                       ("cycle_pairs", "#b25328", .9, 1.35),
                                       ("separators", "#4769a4", .95, 1.5)):
        for a, b in g[field]:
            x, y = at(a); x2, y2 = at(b)
            pieces.append(f'<line x1="{x:.2f}" y1="{y:.2f}" x2="{x2:.2f}" y2="{y2:.2f}" stroke="{col}" stroke-width="{width}" opacity="{opacity}"/>')
    for n in g["vertices"]:
        x, y = at(n)
        pieces.append(f'<circle cx="{x:.2f}" cy="{y:.2f}" r="2" stroke="#576b65" stroke-width=".5" fill="{"#d7904f" if n in g["catalogue"] else "#fff"}"/>')
    pieces.extend(['<text x="5" y="11" fill="#345c4d" font-size="9" font-family="system-ui">Parameter plane · numerical</text>',
                   f'<text x="{cx}" y="11" fill="#345c4d" font-size="9" text-anchor="middle" font-family="system-ui">Z/{g["den"]}</text>'])
    return '<svg class="preview-art" viewBox="0 0 360 204" role="img" aria-label="Ray address atlas: numerical parameter plane and exact separator graph">' + "".join(pieces) + '</svg>'


def prepare_atlas():
    provenance = read_json((ROOT / "data/island-provenance.json").read_bytes())
    pin = provenance["atlas_artifact"]
    html, stamp = verify_receipt(provenance)
    exact_bytes, data = project(extract(html), CROSSWALK.read_bytes(), source_contract())
    recovered = digest(exact_bytes)
    need(recovered == pin["recovered_exact_sha256"]
         and recovered.startswith(pin["emitter_stamp_prefix"]), "recovered emitter serialization mismatch")
    data = {"schema": "portfolio-ray-atlas/1", "provenance": {
        **{k: v for k, v in pin.items() if not k.startswith("local_")},
        "stamp": stamp,
        "scope": provenance["scope"]["mandelbrot-atlas"],
        "sources": [{k: r[k] for k in ("path", "source_url", "sha256", "commit")}
                    for r in provenance["inputs"] if r["demo"] == "mandelbrot-atlas" or r["path"] == "vizops/sources.toml"]},
        "plane": PLANE, **data}
    # Nothing is emitted until all provenance and join checks succeed.
    backdrop = raster(PLANE["width"], PLANE["height"])
    thumb = poster(data)
    GEN.mkdir(parents=True, exist_ok=True)
    (GEN / "atlas-exact.json").write_bytes(exact_bytes)
    (GEN / "atlas-data.json").write_bytes(compact(data))
    (GEN / "atlas-raster.png").write_bytes(backdrop)
    (GEN / "atlas-poster.svg").write_text(thumb, encoding="utf-8")
    print(f"Archived atlas: {len(data['display']['addresses'])} traced addresses, "
          f"{len(data['display']['components'])} components; exact SHA-256 {recovered}.")


if __name__ == "__main__":
    prepare_atlas()
