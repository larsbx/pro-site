#!/usr/bin/env python3
"""Rebuild reviewed content and stage static public assets for Astro."""
from pathlib import Path
import shutil
import subprocess
import sys
import build,portfolio_index as idx
import atlas_gallery
import research_papers

ROOT=Path(__file__).resolve().parent.parent
# Reproduce the pinned TeX compiler output before staging HTML. The separate
# static Python builder consumes the already-reviewed MathML without Node.
subprocess.run(["node",str(ROOT/"scripts/render_theorem_math.mjs"),"--check"],cwd=ROOT,check=True)
subprocess.run([sys.executable,str(ROOT/"scripts/prepare_islands.py")],cwd=ROOT,check=True)
# The compact standalone version remains a separately usable static fallback.
subprocess.run([sys.executable,str(ROOT/"scripts/build.py")],cwd=ROOT,check=True)
data=build.validate(build.load_catalog())
index=idx.validate_index(idx.load_index(),data)
pages=ROOT/"src/generated/pages"
(pages/"records").mkdir(parents=True,exist_ok=True)
(pages/"index.html").write_text(build.render(data,astro=True),encoding="utf-8")
(pages/"workspace.html").write_text(build.render_workspace(data,index),encoding="utf-8")
(pages/"glossary.html").write_text(build.render_glossary(data,index),encoding="utf-8")
(pages/"normalization.html").write_text(build.render_normalization(data,index),encoding="utf-8")
for _,_,e in idx.entries(index):
    if e["kind"]=="project":
        (pages/"records"/(e["id"]+".html")).write_text(build.render_record(data,index,e,astro=True),encoding="utf-8")
public=ROOT/".astro-public"
# Only the known public-facing assets, no vendor, workspace or private data.
for dir in ("assets","data","demos"):
    (public/dir).mkdir(parents=True,exist_ok=True)
    for f in (ROOT/dir).iterdir():
        if f.is_file() and f.suffix in {".js",".css",".svg",".json",".csv",".html",".mp3"} and f.name!="package.json":
            shutil.copyfile(f,public/dir/f.name)
# Explicit byte-bound public research manuscript assets.
research_papers.stage(public)
# Stage the exact manifest-bound picture inventory. Never copy arbitrary
# nested files from the repository or its source vendors into the Site.
gallery=atlas_gallery.manifest()
for row in gallery["snapshots"]:
    relative=Path(row["image"])
    (public/relative).parent.mkdir(parents=True,exist_ok=True)
    shutil.copyfile(ROOT/relative,public/relative)
# Stage only the explicitly generated local guided lab pages.
(public/"demos/guided").mkdir(parents=True,exist_ok=True)
for f in (ROOT/"demos/guided").glob("*.html"):
    shutil.copyfile(f,public/"demos/guided"/f.name)
shutil.copyfile(ROOT/"src/generated/wake-background.png",public/"assets/wake-background.png")
for filename in ("atlas-exact.json","atlas-data.json"):
    shutil.copyfile(ROOT/"src/generated"/filename,public/"data"/filename)
print("Astro content and public assets staged.")
