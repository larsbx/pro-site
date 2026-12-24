#!/usr/bin/env python3
"""Rebuild reviewed content and stage static public assets for Astro."""
from pathlib import Path
import shutil
import subprocess
import sys
import build,portfolio_index as idx
import atlas_gallery
import folding_book
import research_papers
import reading_site
import visuals
import isnad_surfaces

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
public=ROOT/".astro-public"
# Do not retain obsolete generated routes or public excerpts between builds.
for generated in (pages,public):
    if generated.exists():shutil.rmtree(generated)
pages.mkdir(parents=True);public.mkdir(parents=True)
isnad_surfaces.verify(ROOT)
# Run the folding programs: page text and diagrams, one player script per model, and their paper view.
subprocess.run(["node",str(ROOT/"scripts/folding/build.mjs"),str(ROOT/"src/generated/folding.json"),str(public/"assets")],cwd=ROOT,check=True)
# The printable fold tests, committed as PDF.
folding_book.stage(public)
reading_site.write_pages(data,index,pages,public)
# Only the known public-facing assets, no vendor, workspace or private data.
for dir in ("assets","data","demos"):
    (public/dir).mkdir(parents=True,exist_ok=True)
    for f in (ROOT/dir).iterdir():
        if f.is_file() and f.suffix in {".js",".css",".svg",".json",".csv",".html",".mp3"} and f.name!="package.json" and not f.name.startswith("psc-scenes-"):
            shutil.copyfile(f,public/dir/f.name)
subprocess.run([sys.executable,str(ROOT/"scripts/prepare_psc_certificates.py")],cwd=ROOT,check=True)
# Reviewed PSC scenes become one local classic player (also works from file://).
subprocess.run(["node",str(ROOT/"scripts/build_psc_animations.mjs"),str(public/"assets/psc-animations.js")],cwd=ROOT,check=True)
# The paper view for fold scenes: three.js bundled into one local classic script.
subprocess.run(["node",str(ROOT/"scripts/build_fold3d.mjs"),str(public/"assets/fold-3d.js")],cwd=ROOT,check=True)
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
# The math-vizops stills, each verified against its pinned digest.
visuals.stage(public)
# The wake exposition's numerical pictures, each verified against its digest.
reading_site.expositions.stage(public)
for filename in ("atlas-exact.json","atlas-data.json"):
    shutil.copyfile(ROOT/"src/generated"/filename,public/"data"/filename)
print("Astro content and public assets staged.")
