#!/usr/bin/env python3
"""Build or verify the static Astro deployment."""
import argparse,subprocess,sys
from pathlib import Path
ROOT=Path(__file__).resolve().parent.parent
a=argparse.ArgumentParser();a.add_argument("--check",action="store_true");args=a.parse_args()
if not args.check: subprocess.run(["npm","run","build"],cwd=ROOT,check=True)
subprocess.run([sys.executable,str(ROOT/"scripts/verify_astro.py")],cwd=ROOT,check=True)
