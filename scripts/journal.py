"""Reviewed, source-controlled journal entries attached to stable workspace IDs.

No private drafts, credentials or upstream execution are involved in generation.
"""
from __future__ import annotations
import json,re
from datetime import datetime
from pathlib import Path
import portfolio_index as idx
import workspace_register as wr
import glossary as gl

ROOT=Path(__file__).resolve().parents[1]
JOURNAL=ROOT/"data/journal.json"
KEY=re.compile(r"^[A-Za-z0-9][A-Za-z0-9._:/-]{0,159}$")
KINDS={"post","comment","note"}
PROJECT_PARTS={"visuals":"Visualizations","result":"Results","overview":"Overview","evidence":"Evidence","limits":"Limits","next":"Next steps","sources":"Sources"}

def targets(data,index):
    rows={}
    def add(key,title,ids=(),*,selector=None,lab=None):
        assert KEY.fullmatch(key) and key not in rows,key
        rows[key]={"key":key,"title":title,"ids":list(ids)}
        if selector:rows[key]["selector"]=selector
        if lab:rows[key]["lab"]=lab
    for area in index["areas"]:
        if area["id"] in idx.AREA_DISCIPLINE:
            add("area:"+area["id"],area["title"],["area-"+area["id"]])
            for c in area["categories"]:
                add("category:"+c["id"],c["title"],["category-"+c["id"]])
    guided={"fold-lab":"fold-lab","paper-motifs":"mechanical-metamaterials","gridlock-city":"gridlock-city"}
    for _,_,e in idx.entries(index):
        lab=guided.get(e["target"])
        add(e["id"],idx.title_for(e,data),[idx.anchor_for(e)],selector="h1" if lab else None,lab=lab)
        if e["kind"]=="project":
            for part,label in PROJECT_PARTS.items():
                add(e["id"]+":"+part,idx.title_for(e,data)+" · "+label)
    add("01.11","Retired welcome (legacy notes)",["welcome"])
    add("01.12","Retired master index (legacy notes)",["projects"])
    for key,title,id_ in [
        ("section:visual-labs","Labs · visual notes","visual-labs"),
        ("section:notes","Research resources","workspace-notes"),
        ("section:labs","Labs","lab"),
        ("section:registers","Research registers","workspace-register"),
        ("section:contributions","Contribution register","contribution-register"),
        ("section:theorems","Theorem register","theorem-register"),
        ("section:obligations","Proof obligations","obligation-register"),
        ("section:context","Source inputs and assumptions","context-register"),
        ("section:normalization-why","Normalization · Why","normalization-why"),
        ("section:normalization-how","Normalization · How","normalization-how"),
        ("section:normalization-where","Normalization · Where","normalization-where")]:
        add(key,title,[id_])
    projects={p["id"]:p["title"] for p in data["projects"]}
    for r in wr.build(data)["records"]:
        ids=[r["id"]]
        if r["kind"]=="theorem":ids+=["theorem-"+r["id"],"register-"+r["id"]]
        add(r["id"],projects[r["project"]]+" · "+r["title"],ids)
    for e in gl.load()["entries"]:
        add("term-"+e["id"],e["term"],["term-"+e["id"]])
    for id_,title in [("b1","Dividing the sheet"),("b2","Convergent method"),("b3","Chaining the division"),("b4","Polygons by side division")]:
        add("lab:fold:"+id_,"Fujimoto Fold Lab · "+title,[id_],lab="fold-lab")
    for id_,title in [("compare-title","Four matched motifs"),("focus-title","Focused specimen")]:
        add("lab:motif:"+id_,"Paper motif lab · "+title,[id_],lab="mechanical-metamaterials")
    for key,title,selector in [
        ("parameters","Shared parameters",'section[aria-label="Shared sweep settings"] h2'),
        ("export","Print and export",'section[aria-label="Template and data export"] h2'),
        ("checks","Geometry and certificate checks","section:has(#comparison-table) h2"),
        ("unresolved","Unresolved material claims","section:has(> .research) > h2")]:
        add("lab:motif:"+key,"Paper motif lab · "+title,selector=selector,lab="mechanical-metamaterials")
    add("lab:city:map","Gridlock City · Map and simulation",["stage"],lab="gridlock-city")
    add("lab:city:controls","Gridlock City · City controls",selector='section[data-show="city"] > h2',lab="gridlock-city")
    add("lab:city:bml","Gridlock City · BML lab controls",selector='section[data-show="lab"] > h2',lab="gridlock-city")
    return list(rows.values())

def load(data,index,source=None):
    rows=targets(data,index)
    bykey={r["key"] for r in rows}
    source=json.loads(JOURNAL.read_text()) if source is None else source
    if not isinstance(source,dict) or set(source)!={"schema_version","entries"} or source["schema_version"]!=1 or not isinstance(source["entries"],list):
        raise ValueError("invalid journal schema")
    entries=source["entries"]
    byid={}
    for r in entries:
        if not isinstance(r,dict) or set(r)-{"id","target","kind","title","body","created_at","reply_to"} or not {"id","target","kind","title","body","created_at"}<=set(r):
            raise ValueError("invalid journal entry fields")
        if not isinstance(r["id"],str) or not KEY.fullmatch(r["id"]) or r["id"] in byid or r["target"] not in bykey or r["kind"] not in KINDS:
            raise ValueError("invalid or ambiguous journal entry identity")
        if not isinstance(r["title"],str) or not r["title"].strip() or len(r["title"])>160 or not isinstance(r["body"],str) or not r["body"].strip() or len(r["body"])>30000:
            raise ValueError("invalid journal text")
        try:date=datetime.fromisoformat(r["created_at"].replace("Z","+00:00"))
        except (TypeError,ValueError,AttributeError) as e:raise ValueError("invalid journal time") from e
        if date.tzinfo is None:raise ValueError("journal time must include timezone")
        byid[r["id"]]=r
    for r in entries:
        parent=r.get("reply_to")
        if parent is not None:
            if not isinstance(parent,str):raise ValueError("invalid reply identity")
            p=byid.get(parent)
            if r["kind"]!="comment" or not p or p["target"]!=r["target"] or p["kind"]!="post":
                raise ValueError("comment must refer to a post on the same section")
    return {"schema_version":1,"targets":rows,"entries":entries}

def script(data,index,*,lab=None):
    bundle=load(data,index)
    if lab:
        bundle["lab"]=lab
        bundle["targets"]=[r for r in bundle["targets"] if r.get("lab")==lab]
        allowed={r["key"] for r in bundle["targets"]}
        bundle["entries"]=[r for r in bundle["entries"] if r["target"] in allowed]
    return "globalThis.OWJournal="+json.dumps(bundle,ensure_ascii=True,separators=(",",":")).replace("<","\\u003c")+";\n"

def guided_script(name):
    data=json.loads((ROOT/"data/projects.json").read_text())
    return script(data,idx.load_index(),lab=name)
