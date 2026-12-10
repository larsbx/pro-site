"""Explicit public paper inventory; stage only checked, byte-bound files."""
from pathlib import Path
from hashlib import sha256
from datetime import date
import html
import json
import re
import shutil

ROOT=Path(__file__).resolve().parents[1]
MANIFEST=ROOT/"data/research-papers.json"
STATUS="manuscript-review-pending"
KINDS={"pdf":".pdf","latex":".tex","replay":".py"}
LABELS={"latex":"LaTeX source","replay":"Certificate replay"}

def validate(records=None, *, root=ROOT, payload=None):
    data=json.loads((root/"data/research-papers.json").read_text()) if payload is None else payload
    if data.get("version")!=1 or set(data)!={"version","papers"}:
        raise ValueError("paper manifest shape")
    papers=data["papers"]
    if records is None:
        records=json.loads((root/"data/theorems.json").read_text())["records"]
    by_id={r["id"]:r for r in records}
    seen_ids=set();seen_paths=set()
    for p in papers:
        if set(p)!={"id","project","theorem_id","title","author","date","status","pages","source_revision","files"}:
            raise ValueError("paper record shape")
        if not re.fullmatch(r"[a-z0-9-]+",p["id"]) or p["id"] in seen_ids:
            raise ValueError("paper identity")
        seen_ids.add(p["id"])
        if p["theorem_id"] not in by_id or by_id[p["theorem_id"]]["project"]!=p["project"]:
            raise ValueError("paper theorem association")
        if p["status"]!=STATUS or not re.fullmatch(r"[0-9a-f]{40}",p["source_revision"]):
            raise ValueError("paper status or source pin")
        if not p["title"].strip() or not p["author"].strip() or type(p["pages"]) is not int or p["pages"]<1:
            raise ValueError("paper descriptive metadata")
        date.fromisoformat(p["date"])
        if [f["kind"] for f in p["files"]]!=["pdf","latex","replay"]:
            raise ValueError("paper file kinds")
        for f in p["files"]:
            path=Path(f["path"])
            if set(f)!={"kind","path","sha256"} or not re.fullmatch(r"papers/[a-z0-9-]+/[A-Za-z0-9_.-]+",f["path"]) or path.suffix!=KINDS[f["kind"]] or f["path"] in seen_paths:
                raise ValueError("unapproved paper asset")
            seen_paths.add(f["path"])
            target=root/path
            if not target.is_file() or not target.resolve().is_relative_to((root/"papers").resolve()) or sha256(target.read_bytes()).hexdigest()!=f["sha256"]:
                raise ValueError("paper bytes changed: "+f["path"])
    return papers

def stage(public, *, root=ROOT):
    for paper in validate(root=root):
        for asset in paper["files"]:
            relative=Path(asset["path"]);target=public/relative
            target.parent.mkdir(parents=True,exist_ok=True)
            shutil.copyfile(root/relative,target)

def verify_staged(public, *, root=ROOT):
    expected={f["path"]:f["sha256"] for p in validate(root=root) for f in p["files"]}
    actual={p.relative_to(public).as_posix() for p in (public/"papers").rglob("*") if p.is_file()}
    if actual!=set(expected):raise ValueError("published paper inventory differs")
    for path,digest in expected.items():
        if sha256((public/path).read_bytes()).hexdigest()!=digest:
            raise ValueError("published paper bytes changed: "+path)

def render_for(theorem_id, *, prefix, records=None):
    esc=lambda value:html.escape(str(value),quote=True)
    result=[]
    for p in validate(records):
        if p["theorem_id"]!=theorem_id:continue
        files={f["kind"]:f["path"] for f in p["files"]}
        extras=" · ".join(f'<a href="{esc(prefix+files[k])}">{LABELS[k]}</a>' for k in ("latex","replay"))
        result.append(f'<aside class="research-paper" id="paper-{esc(p["id"])}" data-paper-theorem="{esc(theorem_id)}" aria-label="Research manuscript"><p><strong>Paper:</strong> <a href="{esc(prefix+files["pdf"])}">{esc(p["title"])}</a> <span class="small muted">· PDF, {p["pages"]} pages · draft; independent review pending</span></p><p class="small">{extras}</p></aside>')
    return "".join(result)
