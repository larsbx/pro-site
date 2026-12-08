#!/usr/bin/env python3
"""Optional offline replay of the *upstream test bodies* on archived exact JSON.

This is deliberately not pytest's dataset fixture, which launches Mojo.
A clean checkout at the archived finite revision is required. No oracle is
copied into the portfolio as an alternative producer.
"""
from __future__ import annotations

import argparse
import ast
from fractions import Fraction
from hashlib import sha256
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parent.parent


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("checkout", type=Path, help="finite-mandelbrot-research at the archived commit")
    args = parser.parse_args()
    checkout = args.checkout.resolve()

    def git(*args):
        return subprocess.check_output(["git", "-C", str(checkout), *args], text=True).strip()

    manifest = json.loads((ROOT/"data/island-provenance.json").read_bytes())
    pin = manifest["atlas_artifact"]
    if git("rev-parse", "HEAD") != pin["finite_revision"] or git("status", "--porcelain", "--untracked-files=no"):
        raise SystemExit("Require the clean archived finite-mandelbrot-research revision.")
    test_path = checkout/"tests/test_atlas_dataset.py"
    source = next(r for r in manifest["inputs"] if r["path"] == "tests/test_atlas_dataset.py")
    if sha256(test_path.read_bytes()).hexdigest() != source["sha256"]:
        raise SystemExit("Upstream test source digest mismatch.")
    raw = (ROOT/"src/generated/atlas-exact.json").read_bytes()
    if sha256(raw).hexdigest() != pin["recovered_exact_sha256"]:
        raise SystemExit("Recovered exact dataset digest mismatch.")
    dataset = json.loads(raw)
    sys.path.insert(0,str(checkout))

    from reference.python.c1 import kneading_reference as kr
    from reference.python.c1 import misiurewicz_catalogue_reference as mc
    from reference.python.c1 import misiurewicz_prefix_graph_reference as pg

    for oracle in (kr, mc, pg):
        if not Path(oracle.__file__).resolve().is_relative_to(checkout):
            raise SystemExit("Oracle imported outside pinned checkout.")
    # Use all test_* functions as written, without the fixture/emitter subprocess.
    tree = ast.parse(test_path.read_text())
    tests = [n for n in tree.body if isinstance(n,ast.FunctionDef) and n.name.startswith("test_")]
    if not tests or any(n.decorator_list or [a.arg for a in n.args.args] != ["dataset"] for n in tests):
        raise SystemExit("Upstream oracle test signature changed; review before replay.")
    ns = {"Fraction":Fraction,"kr":kr,"mc":mc,"pg":pg}
    exec(compile(ast.fix_missing_locations(ast.Module(body=tests,type_ignores=[])),str(test_path),"exec"),ns)
    for test in tests:
        ns[test.name](dataset)
        print("PASS",test.name)
    print(f"{len(tests)} upstream test bodies replayed on archived exact JSON; Mojo was not executed.")


if __name__ == "__main__":
    main()
