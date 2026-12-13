"""Editorial acceptance checks, not a mathematical proof checker."""
from __future__ import annotations
import hashlib
import json
from pathlib import Path
import re

ROOT = Path(__file__).resolve().parents[1]
BANNED = re.compile(r"\b(?:clearly|obviously|it is easy to see)\b", re.I)

def require(ok, message):
    if not ok:
        raise ValueError("exposition: " + message)

def prose(value, where, *, limit=None):
    require(isinstance(value,str) and value.strip(), "missing prose: " + where)
    require(not BANNED.search(value), "unjustified assurance: " + where)
    require(limit is None or len(value.split()) <= limit, "overlong unit: " + where)

def fingerprint(record, sources):
    pins = {r["source"]:{k:sources[r["source"]][k] for k in ("revision","blob_sha")}
            for r in record["evidence"]+record["lean"]}
    return hashlib.sha256(json.dumps({"record":record,"pins":pins},sort_keys=True,
        ensure_ascii=False,separators=(",",":")).encode()).hexdigest()

def theorem_notes(records, sources, notes=None):
    if notes is None:
        notes = json.loads((ROOT/"data/theorem-exposition.json").read_text())
    require(set(notes)=={r["id"] for r in records}, "theorem explanation coverage")
    for r in records:
        rid = r["id"]
        n = notes[rid]
        required = {"lead","idea","record_sha256"}
        require(set(n) in (required, required | {"steps"}), "explanation shape: "+rid)
        if r["project"] == "arborescent-tangles":
            require("steps" in n, "missing source-reviewed argument steps: "+rid)
        if "steps" in n:
            steps = n["steps"]
            require(isinstance(steps,list) and 2<=len(steps)<=4, "argument step count: "+rid)
            titles = []
            for step in steps:
                require(set(step)=={"title","text"}, "argument step shape: "+rid)
                prose(step["title"],rid+"/step-title",limit=8)
                prose(step["text"],rid+"/step-text",limit=75)
                require(step["text"] not in (n["lead"],n["idea"]), "argument repeats preview: "+rid)
                titles.append(step["title"])
            require(len(titles)==len(set(titles)), "argument steps repeated: "+rid)
        require(n["record_sha256"]==fingerprint(r,sources), "review explanation against changed source or statement: "+rid)
        for key in ("lead","idea"):
            prose(n[key],rid+"/"+key,limit=65)
        require(n["lead"]!=n["idea"], "duplicate explanation: "+rid)
    return notes

def audit(data):
    # Authored prose only. Do not lint verbatim upstream source or historical snapshots.
    import audit_terminology as terminology
    for where,value,_ in terminology.corpus():
        if not where.startswith("imported/"):
            prose(value,where)
    for p in data["projects"]:
        lead=p["overview"][0]
        prose(lead,p["id"]+"/entry",limit=70)
        require(lead.strip()!=p["deck"].strip(),"entry repeats index deck: "+p["id"])
    for entry in json.loads((ROOT/"data/glossary.json").read_text())["entries"]:
        for field in ("definition","portfolio_use"):
            prose(entry[field],"glossary/"+entry["id"]+"/"+field)
    for key,topic in json.loads((ROOT/"assets/pedagogy.json").read_text()).items():
        for field in ("title","what","why"):
            prose(topic[field],"help/"+key+"/"+field)
