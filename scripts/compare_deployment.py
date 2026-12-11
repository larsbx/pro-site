#!/usr/bin/env python3
"""Compare two complete local Worker builds (not a claim about a live deployment)."""
import argparse
import re
from pathlib import Path

def inventory(root):
    return {p.relative_to(root).as_posix(): p for p in root.rglob("*") if p.is_file()}

def normalized(path, data):
    # Only Astro's generated hydration instance identifier is volatile.
    if path.endswith(".html"):
        return re.sub(rb'(<astro-island\b[^>]*?\buid=")[^"]+(")', rb'\1UID\2', data)
    return data

def compare(left, right):
    a,b=inventory(left),inventory(right)
    assert a and b, "Empty deployment inventory"
    assert a.keys()==b.keys(), (sorted(a.keys()-b.keys()),sorted(b.keys()-a.keys()))
    differences=[]
    for name in sorted(a):
        x,y=a[name].read_bytes(),b[name].read_bytes()
        if normalized(name,x)!=normalized(name,y):differences.append(name)
    assert not differences, differences
    print(f"Deployment equivalence: {len(a)} files; {sum(a[n].read_bytes()==b[n].read_bytes() for n in a)} byte-identical, remainder differ only in Astro island uid.")
if __name__=="__main__":
    p=argparse.ArgumentParser();p.add_argument("left",type=Path);p.add_argument("right",type=Path)
    args=p.parse_args();compare(args.left,args.right)
