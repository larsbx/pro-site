"""Reviewed current observations separate from historically pinned theorem statements."""
from pathlib import Path
from datetime import date
import html,json,re
import exposition as editorial

ROOT=Path(__file__).resolve().parents[1]
MANIFEST=ROOT/"data/research-updates.json"
SHA=re.compile(r"^[0-9a-f]{40}$")

def require(ok,message):
    if not ok: raise ValueError("research updates: "+message)

def validate(data,manifest=None):
    m=json.loads(MANIFEST.read_text()) if manifest is None else manifest
    require(set(m)=={"version","review_date","observations","sections"} and m["version"]==1,"schema")
    require(date.fromisoformat(m["review_date"]).isoformat()==m["review_date"],"review date")
    by={p["id"]:p for p in data["projects"]}
    active={p["id"] for p in data["projects"] if p["category"]=="research" or p["id"] in {"school-ops","finite-kernels","lean-goose","llm-kernel"}}
    observed={}
    for row in m["observations"]:
        require(set(row)=={"project","repository","baseline","head","changed"},"observation fields")
        pid=row["project"]
        require(pid in active and pid not in observed,"duplicate or inactive observation")
        p=by[pid]
        require(row["repository"]==p["repo"] and p["visibility"]=="public","public source identity")
        require(isinstance(row["head"],str) and SHA.fullmatch(row["head"]) and row["baseline"]==p["revision"],"head or reviewed baseline")
        require(type(row["changed"])==bool and row["changed"]==(row["head"]!=row["baseline"]),"change classification")
        observed[pid]=row
    require(set(observed)==active,"active programme observation coverage")
    sections={}
    for row in m["sections"]:
        require(set(row) in ({"project","head","claims"},{"project","head","claims","review_date"}),"section fields")
        pid=row["project"]
        when=row.get("review_date",m["review_date"])
        require(isinstance(when,str) and date.fromisoformat(when).isoformat()==when and when>=m["review_date"],"section review date")
        require(pid in observed and observed[pid]["changed"] and pid not in sections and row["head"]==observed[pid]["head"],"section head or project")
        p=by[pid]
        titles={c["title"]:c for c in p["claims"]}
        sources={s["id"]:s for s in p["sources"]}
        require(row["claims"] and len(set(row["claims"]))==len(row["claims"]),"empty or duplicate recent claims")
        for title in row["claims"]:
            require(title in titles,"unknown claim: "+title)
            c=titles[title]
            require(c["kind"]!="theorem","recent report cannot replace a canonical theorem")
            editorial.prose(c["text"],pid+"/"+title,limit=125)
            require(any(sources[k]["kind"] in {"source","proof","receipt","workflow","pull-request"} and sources[k]["revision"]==row["head"] for k in c["sources"]) or any(sources[k]["kind"]=="pull-request" for k in c["sources"]),"unbound recent head")
        sections[pid]=dict(row,review_date=when)
    require(set(sections)=={pid for pid,o in observed.items() if o["changed"]},"changed programme review coverage")
    return {"date":m["review_date"],"observations":observed,"sections":sections}

def esc(v):return html.escape(str(v),quote=True)

def render(data,p,review):
    row=review["sections"].get(p["id"])
    if not row:return ""
    claims={c["title"]:c for c in p["claims"]}
    sources={s["id"]:s for s in p["sources"]}
    labels={k["id"]:k["label"] for k in data["claim_kinds"]}
    entries=[]
    for title in row["claims"]:
        c=claims[title]
        links=" · ".join(f'<a href="{esc(sources[k]["url"])}">{esc(sources[k]["label"])}</a>' for k in c["sources"])
        entries.append(f'<section class="claim" data-research-update="{esc(c["title"])}"><h3>{esc(c["title"])}</h3><p class="verification">{esc(labels[c["kind"]])}</p><p>{esc(c["text"])}</p><p class="source-line">{links}</p></section>')
    head=f'<a href="https://github.com/{esc(p["repo"])}/commit/{esc(row["head"])}"><code>{esc(row["head"][:12])}</code></a>'
    return f'<section id="project-updates" data-reviewed-head="{esc(row["head"])}"><h2>Latest developments</h2><p class="scope">Source review {esc(row["review_date"])} UTC · observed main {head}. Existing theorem statements and their historical source pins remain unchanged.</p>{"".join(entries)}</section>'
