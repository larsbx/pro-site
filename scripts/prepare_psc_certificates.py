"""Reproduce the site fixtures using the byte-pinned PSC research oracle.

This is a site-side generation/replay, not a run of the canonical Mojo
producer or a fresh Lean verification. The JS reader checks the literal
rows and exact reachability independently.
"""
from pathlib import Path
import argparse
import hashlib
import io
import json
from upstream import psc_renewal_certificate as oracle

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / ".astro-public/data"
MANIFEST = json.loads((ROOT / "data/psc-renewal-replay.json").read_text())
REV = "dfc13b113f60560320f0aa0245b216c072be72e2"
BLOB = "cc977f7aa3da6c9f32e28dc10b1a9841dc4f15b8"
CAPS = (1000, 1000, 1000000)
SPECIMENS = {"nonunit": "1/0112/001", "tribonacci": "01/02/0", "identity": "0/1/2"}

def main(check=False):
    raw = Path(oracle.__file__).read_bytes()
    assert hashlib.sha1(b"blob " + str(len(raw)).encode() + b"\0" + raw).hexdigest() == BLOB, "changed upstream oracle"
    assert MANIFEST["oracle"]["revision"] == REV and MANIFEST["oracle"]["blob"] == BLOB
    assert set(MANIFEST["specimens"]) == set(SPECIMENS)
    OUT.mkdir(parents=True, exist_ok=True)
    for name, literal in SPECIMENS.items():
        sigma = oracle.literal_sigma(literal)
        closure = oracle.OrderedClosure(sigma, *CAPS)
        stream = "".join(json.dumps(rec, separators=(",", ":"), sort_keys=True) + "\n"
                         for rec in closure.records(sigma, REV, *CAPS))
        summary = oracle.verify(io.StringIO(stream), REV, sigma)
        receipt = MANIFEST["specimens"][name]
        assert receipt["sigma"] == [list(w) for w in sigma]
        assert receipt["summary"] == summary and hashlib.sha256(stream.encode()).hexdigest() == receipt["sha256"], "fixture receipt mismatch: " + name
        path = OUT / receipt["file"]
        if check:
            assert path.read_bytes() == stream.encode(), "certificate drift: " + name
            assert oracle.verify(io.StringIO(path.read_text()), REV, sigma) == summary
        else:
            path.write_bytes(stream.encode())
        print(name, summary)

if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true")
    main(parser.parse_args().check)
