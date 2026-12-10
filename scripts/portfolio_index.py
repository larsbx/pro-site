"""Stable explicit directory IDs. No IDs are inferred from display order."""
from __future__ import annotations
import json
import re
from pathlib import Path

ROOT=Path(__file__).resolve().parent.parent
INDEX=ROOT/"data/decimal-index.json"
DEMO_TARGETS={"substitution","field-orbit","evidence-gate","fold-lab","paper-motifs","upstream-orbit","bml","gridlock-city","mandelbrot-wake","mandelbrot-atlas"}
# Retired section numbers must never be reassigned.
RETIRED_IDS={"01.11","01.12","01.13","02.11"}
SECTION_TARGETS={"metadata","glossary","contributions","normalization"}
AREA_DISCIPLINE={"10":"research","20":"software","30":"cooperative"}

def load_index():
    return json.loads(INDEX.read_text(encoding="utf-8"))

def need(condition,message):
    if not condition: raise ValueError("index: "+message)

def entries(index):
    """Yield (area, category, entry) in stable numeric order."""
    for area in index["areas"]:
        for category in area["categories"]:
            for entry in category["entries"]:
                yield area,category,entry

def span(area):
    return f"{area['id']}–{int(area['id'])+9:02d}"

def validate_index(index,data):
    need(set(index)=={"schema_version","inspiration","areas"} and index["schema_version"]==1,"schema version")
    need(index["inspiration"]=={"label":"Johnny.Decimal numbering concepts","url":"https://johnnydecimal.com/documentation"},"reference identity")
    projects={p["id"]:p for p in data["projects"]}
    need([a["id"] for a in index["areas"]]==["00","10","20","30","40"],"areas must retain their assigned ranges")
    seen_cat=set();seen_entry=set();targets={"project":set(),"section":set(),"demo":set()}
    for area in index["areas"]:
        aid=area["id"]
        need(set(area)=={"id","title","description","categories"} and bool(area["title"].strip()) and bool(area["description"].strip()),"area fields")
        cats=area["categories"]
        need(1<=len(cats)<=9 and [c["id"] for c in cats]==sorted(c["id"] for c in cats),"category order or count")
        for cat in cats:
            cid=cat["id"]
            need(set(cat)=={"id","title","entries"} and bool(cat["title"].strip()),"category fields")
            need(bool(re.fullmatch(r"[0-9]{2}",cid)) and cid[0]==aid[0] and cid!=aid and cid not in seen_cat,f"invalid category {cid}")
            seen_cat.add(cid)
            records=cat["entries"]
            need(1<=len(records)<=89 and [e["id"] for e in records]==sorted(e["id"] for e in records),"record order or count")
            for e in records:
                rid=e["id"];kind=e["kind"];target=e["target"]
                need(bool(re.fullmatch(r"[0-9]{2}\.[0-9]{2}",rid)) and rid.startswith(cid+".") and int(rid[-2:])>=11 and rid not in seen_entry and rid not in RETIRED_IDS,f"invalid or duplicate permanent ID {rid}")
                seen_entry.add(rid)
                need(kind in targets and target not in targets[kind],f"duplicate or unknown target {target}")
                targets[kind].add(target)
                if kind=="project":
                    need(set(e)=={"id","kind","target"} and aid in AREA_DISCIPLINE and target in projects and projects[target]["category"]==AREA_DISCIPLINE[aid],f"project assignment {rid}")
                else:
                    need(set(e)=={"id","kind","target","title","description"} and bool(e["title"].strip()) and bool(e["description"].strip()),f"section/demo fields {rid}")
                    need((kind=="section" and aid=="00" and target in SECTION_TARGETS) or (kind=="demo" and aid=="40" and target in DEMO_TARGETS),f"section/demo assignment {rid}")
    need(targets["project"]==set(projects),"every project must be indexed exactly once")
    need(targets["demo"]==DEMO_TARGETS and targets["section"]==SECTION_TARGETS,"all guides and demos must be indexed")
    return index

def lookup(index,kind,target):
    return next((a,c,e) for a,c,e in entries(index) if e["kind"]==kind and e["target"]==target)

def title_for(entry,data):
    if entry["kind"]=="project": return next(p["title"] for p in data["projects"] if p["id"]==entry["target"])
    return entry["title"]

def description_for(entry,data):
    if entry["kind"]=="project": return next(p["deck"] for p in data["projects"] if p["id"]==entry["target"])
    return entry["description"]

def anchor_for(entry):
    kind,target=entry["kind"],entry["target"]
    return ("project-" if kind=="project" else "demo-" if kind=="demo" else "")+target

def href_for(entry,*,prefix="",standalone=False,home=True):
    if entry["target"]=="contributions":
        return "#contribution-register" if standalone else prefix+"workspace.html#contribution-register"
    if entry["target"] in {"glossary","normalization"}:
        return "#"+entry["target"] if standalone else prefix+entry["target"]+".html"
    if not standalone and entry["target"]=="metadata":
        return prefix+"metadata.html#metadata"
    if not standalone and entry["kind"]=="demo":
        return prefix+"lab-"+entry["id"]+".html#"+anchor_for(entry)
    if entry["kind"]=="project" and not standalone:
        return prefix+"records/"+entry["id"]+".html"
    return ("" if home or standalone else prefix+"index.html")+"#"+anchor_for(entry)
