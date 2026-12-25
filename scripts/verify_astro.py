#!/usr/bin/env python3
"""Validate the actual static Astro build and its hydration resources."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlparse
import json

ROOT=Path(__file__).resolve().parent.parent
DIST=ROOT/"dist"
class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True);self.islands=[];self.resources=[];self.ids=[]
    def handle_starttag(self,t,attrs):
        a=dict(attrs)
        if "id" in a:self.ids.append(a["id"])
        if t=="astro-island":self.islands.append(a)
        if t in {"script","img","source","link"}:
            v=a.get("src") or (a.get("href") if t=="link" and a.get("rel") in {"stylesheet","modulepreload","preload","icon"} else None)
            if v:self.resources.append(v)

def check(path,n):
    text=path.read_text();p=Page();p.feed(text)
    assert "ASTRO_ISLAND:" not in text,path
    assert len(p.islands)==n,(path,len(p.islands),n)
    assert len(p.ids)==len(set(p.ids)),path
    for i in p.islands:
        assert i.get("client")=="load",i
        for key in ("component-url","renderer-url"):
            v=i[key];assert v.startswith("/_astro/") and (DIST/v.lstrip("/")).is_file(),v
    for v in p.resources:
        u=urlparse(v)
        assert u.scheme in ("","data"),(path,v)
        if not u.scheme:
            target=(DIST/u.path.lstrip("/")) if u.path.startswith("/") else (path.parent/u.path)
            assert target.is_file(),(path,v)
    return p

index=json.loads((ROOT/"data/decimal-index.json").read_text())
records=[e["id"] for a in index["areas"] for c in a["categories"] for e in c["entries"] if e["kind"]=="project"]
assert len(records)==len(json.loads((ROOT/"data/projects.json").read_text())["projects"])
p=check(DIST/"index.html",0)
check(DIST/"glossary.html",0)
check(DIST/"normalization.html",0)
check(DIST/"workspace.html",0)
check(DIST/"metadata.html",0)
for e in json.loads((ROOT/"data/expositions.json").read_text())["entries"]:check(DIST/"expositions"/(e["id"]+".html"),0)
import folding_book
check(DIST/"folding.html",0);check(DIST/folding_book.CHECKS_PATH,0)
for m in folding_book.models():check(DIST/folding_book.path(m),0)
reading="contents-main" in (DIST/"index.html").read_text()
for a in index["areas"]:
    for c in a["categories"]:
        for e in c["entries"]:
            if e["kind"]=="demo": check(DIST/("lab-"+e["id"]+".html"),0)
for r in records:
    check(DIST/"records"/(r+".html"), 2 if r in ({"11.13"} if reading else {"11.13","21.14"}) else 1 if r in {"11.11","11.12"} else 0)
    if r in ({"11.13"} if reading else {"11.13","21.14"}):
        page=(DIST/"records"/(r+".html")).read_text()
        assert page.count('data-live-demo="wake"')==1 and page.count('data-live-demo="atlas"')==1
for file in ("island-provenance.json","projects.json","repository-coverage.json","decimal-index.json","workspace-register.json","theorems.json","theorem-math.json","research-updates.json","tangle-typology.json"):
    assert (DIST/"data"/file).read_bytes()==(ROOT/"data"/file).read_bytes()
assert not (DIST/"data/upstream/theorem-sources.json").exists()
import research_papers
research_papers.verify_staged(DIST)
assert (DIST/"assets/theorems.js").read_bytes()==(ROOT/"assets/theorems.js").read_bytes()
assert (DIST/"assets/theorems.css").read_bytes()==(ROOT/"assets/theorems.css").read_bytes()
assert (DIST/"assets/wake-background.png").is_file()
# Verify the served gallery and its receipts, not a screenshot placeholder.
from hashlib import sha256
renewal_manifest=json.loads((ROOT/"data/psc-renewal-replay.json").read_text())
assert (DIST/"data/psc-renewal-replay.json").read_bytes()==(ROOT/"data/psc-renewal-replay.json").read_bytes()
for row in renewal_manifest["specimens"].values():
    assert sha256((DIST/"data"/row["file"]).read_bytes()).hexdigest()==row["sha256"]
snapshot_manifest=json.loads((ROOT/"data/atlas-snapshots.json").read_text())
assert (DIST/"data/atlas-snapshots.json").read_bytes()==(ROOT/"data/atlas-snapshots.json").read_bytes()
expected_images={r["image"] for r in snapshot_manifest["snapshots"]}
assert {str(p.relative_to(DIST)) for p in (DIST/"assets/atlas-snapshots").glob("*.png")}==expected_images
for row in snapshot_manifest["snapshots"]:
    assert sha256((DIST/row["image"]).read_bytes()).hexdigest()==row["image_receipt"]["sha256"]
atlas_record=(DIST/("records/11.13.html" if reading else "records/21.14.html")).read_text()
assert atlas_record.count('data-atlas-snapshot=')==len(snapshot_manifest["snapshots"])
assert atlas_record.index('id="atlas-structures"')<atlas_record.index('data-live-demo="atlas"')

for filename in ("atlas-exact.json","atlas-data.json"):
    assert (DIST/"data"/filename).read_bytes()==(ROOT/"src/generated"/filename).read_bytes()
assert {x.name for x in (DIST/"records").glob("*.html")}=={r+".html" for r in records}
chunks=list((DIST/"_astro").glob("*.js"))
assert chunks
# Confirm emitted browser library chunks, not mislabeled inert markup.
bundle="".join(p.read_text(errors="replace") for p in chunks)
assert "WebGLRenderer" in bundle or "THREE.WebGLRenderer" in bundle
assert "scaleLinear" in bundle or "tickFormat" in bundle
assert "cdn.jsdelivr.net/npm/three" not in bundle and "cdn.jsdelivr.net/npm/d3" not in bundle
if reading:
    import verify_reading_site
    verify_reading_site.check(DIST)
print(f"Astro output verified: {len(records)+15+len(json.loads((ROOT/"data/expositions.json").read_text())["entries"])} pages, {4 if reading else 6} load-hydrated islands, {len(chunks)} local JS chunks.")
