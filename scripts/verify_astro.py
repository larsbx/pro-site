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
        assert i.get("client")=="visible",i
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
assert len(records)==14
p=check(DIST/"index.html",3)
check(DIST/"glossary.html",0)
check(DIST/"normalization.html",0)
for r in records:
    check(DIST/"records"/(r+".html"), 2 if r in {"11.13","21.14"} else 1 if r in {"11.11","11.12"} else 0)
    if r in {"11.13","21.14"}:
        page=(DIST/"records"/(r+".html")).read_text()
        assert page.count('data-live-demo="wake"')==1 and page.count('data-live-demo="atlas"')==1
assert (DIST/"data/island-provenance.json").read_bytes()==(ROOT/"data/island-provenance.json").read_bytes()
assert (DIST/"assets/wake-background.png").is_file()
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
print(f"Astro output verified: 17 pages, 9 visible-hydrated islands, {len(chunks)} local JS chunks.")
