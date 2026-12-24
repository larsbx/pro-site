#!/usr/bin/env python3
"""Build the dependency-free public portfolio from the reviewed project catalogue.

The output is deterministic. No network access, deployment, or upstream execution.
"""
from __future__ import annotations

import argparse
import base64
import csv
from datetime import date
from hashlib import sha256
import html
import io
import json
from pathlib import Path
import re
import sys
from urllib.parse import urlparse
from functools import lru_cache
import xml.etree.ElementTree as ET
import portfolio_index as idx
import pedagogy as ped
import pedagogy_labs
import glossary as gl
import normalization as norm
import audit_terminology as terminology
import atlas_gallery
import workspace_register as workspace
import workspace_search as uxsearch
import journal
import theorems as th
import exposition
import research_updates

ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / "data/projects.json"
PROVENANCE = ROOT / "data/demo-provenance.json"
VISUAL_PREVIEWS = ROOT / "data/visual-previews.json"
COVERAGE = ROOT / "data/repository-coverage.json"
CONTRIBUTION_KINDS = {
    "theorem":"Scoped result", "counterexample":"Counterexample",
    "finite":"Finite evidence", "artifact":"Research / software artifact",
    "candidate":"Working candidate", "synthesis":"Synthesis / formalization",
}
EXPANDED_CATEGORIES = {"14","15","16","17","18","23","24","25","33"}
HEX40 = re.compile(r"^[0-9a-f]{40}$")
HEX64 = re.compile(r"^[0-9a-f]{64}$")
SLUG = re.compile(r"^[a-z0-9]+(?:-[a-z0-9]+)*$")
REPO = re.compile(r"^larsbx/[A-Za-z0-9._-]+$")
DEMO_IDS = {"substitution", "field-orbit", "evidence-gate", "fold-lab", "paper-motifs", "upstream-orbit", "bml", "gridlock-city", "mandelbrot-wake", "mandelbrot-atlas"}
# Reused upstream pages: a Git blob (verbatim or adapted) or, for a built page, a pinned tree and build command.
REUSED_SOURCES = {"demos/fold-lab.html": "fujimoto-oragami-theory-research/blob/{c}/lab/", "demos/mechanical-metamaterials.html": "fujimoto-oragami-theory-research/blob/{c}/lab/", "demos/gridlock-city.html": "traffic-theory-research/tree/{c}/app"}

def esc(value):
    return html.escape(str(value), quote=True)

def require(condition, message):
    if not condition:
        raise ValueError(message)

def one_sentence(value):
    """Mechanical editorial guard, not a grammatical or mathematical proof."""
    return (isinstance(value, str) and value == value.strip()
            and 6 <= len(value.split()) <= 45
            and len(value) <= 280
            and value[0].isupper()
            and value.endswith(".")
            and not re.search(r"[.!?]\s+", value[:-1])
            and "\n" not in value)

def load_catalog():
    return json.loads(CATALOG.read_text(encoding="utf-8"))

def validate(data, *, check_files=True):
    """Strict, offline catalogue checks. Does not infer upstream status."""
    require(data.get("schema_version") == 1, "catalogue version")
    profile = data["profile"]
    require(profile["github"] == "https://github.com/larsbx", "public profile URL")
    require(bool(HEX40.fullmatch(profile["portfolio_base"])), "portfolio base commit")
    require(bool(re.fullmatch(r"\d{4}-\d{2}-\d{2}", profile["snapshot"])), "snapshot date")
    date.fromisoformat(profile["snapshot"])
    cats = {x["id"]: x for x in data["categories"]}
    mats = {x["id"]: x for x in data["maturities"]}
    kinds = {x["id"]: x for x in data["claim_kinds"]}
    require(set(cats) == {"research", "software", "cooperative"}, "category set")
    require(set(mats) == {"formal", "finite", "tested", "prototype", "draft"}, "maturity set")
    require(len(cats) == len(data["categories"]) and len(mats) == len(data["maturities"]), "duplicate classes")
    projects = data["projects"]
    require(isinstance(projects, list) and len(projects) >= 3, "project inventory")
    seen, repos, featured, spotlight = set(), set(), [], []
    for p in projects:
        pid = p["id"]
        require(bool(SLUG.fullmatch(pid)) and pid not in seen, f"bad/duplicate project: {pid}")
        seen.add(pid)
        require(p["category"] in cats and p["maturity"] in mats, f"classification: {pid}")
        require(p["visibility"] == "public" and bool(REPO.fullmatch(p["repo"])), f"public source only: {pid}")
        require(p["repo"] not in repos, f"duplicate repo: {pid}")
        repos.add(p["repo"])
        require(bool(HEX40.fullmatch(p["revision"])), f"revision: {pid}")
        require(isinstance(p["source_branch"],str) and 0<len(p["source_branch"])<=200 and not re.search(r"\s",p["source_branch"]), f"source branch: {pid}")
        require(isinstance(p["featured"], bool), f"featured flag: {pid}")
        if p["featured"]:
            featured.append(p["category"])
        for field in ("title","deck","highlight","scope_note","boundary","next"):
            require(isinstance(p[field], str) and p[field].strip(), f"missing {field}: {pid}")
        require(one_sentence(p["highlight"]), f"main result must be one concise sentence: {pid}")
        require(len(p["overview"]) >= 2 and all(isinstance(v,str) and v.strip() for v in p["overview"]), f"substantive overview: {pid}")
        require(p["stack"] and len(set(p["stack"])) == len(p["stack"]), f"empty/duplicate tags: {pid}")
        require(set(p["demos"]) <= DEMO_IDS, f"unknown demo: {pid}")
        sources = {}
        for src in p["sources"]:
            sid = src["id"]
            require(bool(SLUG.fullmatch(sid)) and sid not in sources, f"source id: {pid}/{sid}")
            require(src["label"].strip() and src["note"].strip(), f"source description: {pid}/{sid}")
            require(bool(HEX40.fullmatch(src["revision"])), f"source revision: {pid}/{sid}")
            parsed = urlparse(src["url"])
            prefix = "/" + p["repo"] + "/"
            require(parsed.scheme == "https" and parsed.netloc == "github.com" and not parsed.query and not parsed.fragment and parsed.path.startswith(prefix), f"non-canonical source URL: {pid}/{sid}")
            suffix = parsed.path[len(prefix):]
            if src["kind"] in {"source", "proof", "receipt", "demo"}:
                require(suffix.startswith("blob/" + src["revision"] + "/") and "state" not in src and bool(HEX40.fullmatch(src.get("blob_sha",""))), f"mutable/invalid source: {pid}/{sid}")
            elif src["kind"] == "workflow":
                require(bool(re.fullmatch(r"actions/runs/\d+", suffix)) and "blob_sha" not in src and src.get("state") in {"success","failure","queued","in_progress","cancelled","skipped"}, f"workflow identity/outcome: {pid}/{sid}")
            elif src["kind"] == "pull-request":
                require(bool(re.fullmatch(r"pull/\d+", suffix)) and "blob_sha" not in src and src.get("state") in {"merged","draft","open","closed"}, f"PR identity/status: {pid}/{sid}")
            else:
                raise ValueError(f"unknown source type: {pid}/{sid}")
            sources[sid] = src
        require(len(sources) >= 1, f"missing sources: {pid}")
        require(p["highlight_sources"] and len(set(p["highlight_sources"]))==len(p["highlight_sources"]) and set(p["highlight_sources"]) <= sources.keys(), f"unbound selected result: {pid}")
        contribution=p["contribution"]
        require(set(contribution)=={"title","kind","spotlight","sources"}, f"contribution shape: {pid}")
        require(isinstance(contribution["title"],str) and 0<len(contribution["title"].strip())<=100, f"contribution title: {pid}")
        require(contribution["kind"] in CONTRIBUTION_KINDS, f"contribution kind: {pid}")
        require(type(contribution["spotlight"]) is int and 0<=contribution["spotlight"]<=12, f"contribution order: {pid}")
        require(contribution["sources"]==p["highlight_sources"], f"contribution must use selected-result evidence: {pid}")
        if contribution["spotlight"]:
            spotlight.append(contribution["spotlight"])
            require(contribution["kind"]!="candidate", f"unreviewed candidate in spotlight: {pid}")
        require(len(p["claims"]) >= 2, f"missing claims: {pid}")
        used = set()
        for claim in p["claims"]:
            require(claim["kind"] in kinds and claim["title"].strip() and claim["text"].strip(), f"claim shape: {pid}")
            require(bool(claim["sources"]) and set(claim["sources"]) <= sources.keys(), f"unbound claim: {pid}/{claim['title']}")
            require(len(set(claim["sources"])) == len(claim["sources"]), f"duplicate claim source: {pid}")
            used.update(claim["sources"])
            if claim["kind"] == "check":
                require(any(sources[v]["kind"] == "workflow" for v in claim["sources"]), f"hosted claim lacks workflow: {pid}")
        require(used, f"no supported claims: {pid}")
    require(sorted(featured) == sorted(cats), "one featured project per discipline")
    require(sorted(spotlight)==list(range(1,13)), "twelve uniquely ordered spotlight contributions")
    if check_files:
        validate_coverage(data)
        research_updates.validate(data)
        provenance = json.loads(PROVENANCE.read_text(encoding="utf-8"))
        require(provenance["schema_version"] == 1 and sorted(d["path"] for d in provenance["demos"]) == sorted(REUSED_SOURCES), "demo provenance")
        for d in provenance["demos"]:
            path = ROOT / d["path"]
            require(path.parent == ROOT / "demos" and path.is_file(), f"missing demo: {path}")
            built = "build" in d
            require(HEX40.fullmatch(d["source_commit"]) and (bool(d["build"].strip()) and "source_git_blob" not in d if built else bool(HEX40.fullmatch(d["source_git_blob"]))), f"invalid upstream identity: {path}")
            require(HEX64.fullmatch(d["source_sha256"]) and HEX64.fullmatch(d["vendored_sha256"]) and d["adaptation"].strip(), f"invalid digest: {path}")
            require(d["source_url"].startswith("https://github.com/larsbx/" + REUSED_SOURCES[d["path"]].format(c=d["source_commit"])), f"invalid reuse source: {path}")
            require(sha256(path.read_bytes()).hexdigest() == d["vendored_sha256"], f"vendored lab drift: {path}")
    if check_files:
        visuals()
        theorem_bundle=th.validate(data)
    import tangle_typology, twist_catalogue
    twist_catalogue.validate(next(p for p in projects if p["id"]==twist_catalogue.PROJECT))
    tangle_typology.validate(next(p for p in projects if p["id"]==tangle_typology.PROJECT),theorem_bundle)
    return data

def validate_coverage(data, coverage=None):
    """Inventory reconciliation, not a live visibility check or priority audit."""
    if coverage is None: coverage=json.loads(COVERAGE.read_text(encoding="utf-8"))
    require(set(coverage)=={"schema_version","review_date","scope","entries"} and coverage["schema_version"]==1,"coverage schema")
    date.fromisoformat(coverage["review_date"])
    require(bool(coverage["scope"].strip()), "coverage scope")
    by_repo={p["repo"]:p for p in data["projects"]}
    seen=set(); included=set()
    for row in coverage["entries"]:
        repo=row["repo"]
        require(isinstance(repo,str) and REPO.fullmatch(repo) and repo not in seen and row["visibility"]=="public", "coverage public repository uniqueness")
        seen.add(repo)
        require(isinstance(row["default_branch"],str) and row["default_branch"].strip(),f"coverage branch: {repo}")
        decision=row["decision"]
        if decision=="included":
            require(set(row)=={"repo","default_branch","visibility","decision","project","revision","inspection"},f"coverage inclusion shape: {repo}")
            p=by_repo.get(repo)
            require(p is not None and row["project"]==p["id"] and row["revision"]==p["revision"] and row["default_branch"]==p["source_branch"],f"coverage pin: {repo}")
            require(row["inspection"] in {"new-default-branch-review","retained-reviewed-pin"},f"coverage inspection: {repo}")
            included.add(repo)
        else:
            require(decision in {"empty","placeholder","superseded","portfolio-source"} and repo not in by_repo and row["reason"].strip() and "project" not in row,f"coverage exclusion: {repo}")
            require(("revision" in row)==(decision in {"placeholder","superseded"}),f"coverage exclusion revision: {repo}")
            require(set(row)=={"repo","default_branch","visibility","decision","reason"} | ({"revision"} if "revision" in row else set()), f"coverage exclusion shape: {repo}")
            if "revision" in row: require(HEX40.fullmatch(row["revision"]),f"coverage revision: {repo}")
    require(included==set(by_repo),"coverage must account for every included project")
    return coverage


def outside(url, label, cls=""):
    return f'<a href="{esc(url)}" target="_blank" rel="noopener noreferrer" class="{esc(cls)}">{esc(label)}</a>'

def badge(id, maturities):
    return f'<span class="badge badge--{esc(id)}">{esc(maturities[id]["label"])}</span>'

AREA_LABELS = {"00":"Workspace", "10":"Research", "20":"Software",
               "30":"Cooperative infrastructure", "40":"Labs"}

def search_text(p):
    # Hidden text retains full-catalogue keyword lookup on the compact index.
    return " ".join([p["id"],p["repo"],p["title"],p["contribution"]["title"],CONTRIBUTION_KINDS[p["contribution"]["kind"]],p["deck"],p["highlight"],p["scope_note"],
        p["boundary"],p["next"],*p["stack"],*p["overview"],
        *(c["title"]+" "+c["text"] for c in p["claims"]),
        *(r["title"]+" "+" ".join(d["name"] for d in r["lean"]) for r in th.for_project(p["id"])),
        *(r["label"]+" "+r["note"] for r in p["sources"])])

@lru_cache(maxsize=1)
def visuals():
    data=json.loads(VISUAL_PREVIEWS.read_text(encoding="utf-8"))
    require(data["schema_version"]==1,"visual preview schema")
    v={x["id"]:x for x in data["previews"]}
    require(len(v)==len(data["previews"])==5 and set(v)=={"substitution","field-orbit","evidence-gate","paper-motifs","fold-lab"},"visual coverage")
    ns="{http://www.w3.org/2000/svg}"
    for d,r in v.items():
        expected={"paper-motifs":"demos/mechanical-metamaterials.html","fold-lab":"demos/fold-lab.html"}.get(d,"assets/models.js")
        require(r["source"]==expected and sha256((ROOT/expected).read_bytes()).hexdigest()==r["sha256"],f"visual source drift: {d}")
        require(r["scope"] and r["alt"] and r["params"],f"visual scope: {d}")
        svg=ET.fromstring(r["svg"])
        require(svg.tag==ns+"svg" and svg.attrib.get("role")=="img" and svg.attrib.get("aria-label")==r["alt"],f"visual accessibility: {d}")
        for e in svg.iter():
            require(e.tag in {ns+t for t in ("svg","rect","circle","line","polygon","text","path")},f"unexpected preview markup: {d}")
            require(all("href" not in k.lower() and not k.lower().startswith("on") and "url(" not in val.lower() and k!="id" for k,val in e.attrib.items()),f"nonlocal/duplicate preview state: {d}")
    return v

LIVE_PRIMARY={"pisot":"upstream-orbit","traffic":"bml","mandelbrot":"mandelbrot-wake","math-vizops":"mandelbrot-atlas"}
LIVE_MARKERS={"upstream-orbit":"torus","bml":"bml","mandelbrot-wake":"wake","mandelbrot-atlas":"atlas"}

def project_visual_ids(p):
    ds=[d for d in p["demos"] if d in visuals() or d in LIVE_MARKERS]
    primary=LIVE_PRIMARY.get(p["id"])
    if primary in ds:
        ds.remove(primary); ds.insert(0,primary)
    elif "paper-motifs" in ds:
        ds.remove("paper-motifs");ds.insert(0,"paper-motifs")
    return ds

@lru_cache(maxsize=1)
def live_preview(d):
    if d=="upstream-orbit":
        svg=(ROOT/"src/generated/torus-poster.svg").read_text()
        return {"title":"Torus diagnostic","alt":"Default PSC torus diagnostic using the embedded named evidence.","svg":svg.replace('class="psc-ssr"','class="preview-art"')}
    if d=="bml":
        return {"title":"BML traffic","alt":"Source-seeded BML state on a 48 by 32 periodic grid.","svg":(ROOT/"src/generated/bml-poster.svg").read_text().strip()}
    if d=="mandelbrot-atlas":
        return {"title":"Ray address atlas","alt":"Archived atlas: numerical parameter placement and emitted separator graph.",
                "svg":(ROOT/"src/generated/atlas-poster.svg").read_text()}
    if d=="mandelbrot-wake":
        return {"title":"Mandelbrot wake","alt":"Numerical Mandelbrot backdrop from the math-vizops wake display.","svg":'<svg viewBox="0 0 350 235" class="preview-art" role="img" aria-label="Numerical Mandelbrot backdrop, not a certificate"><image href="'+data_uri(ROOT/"src/generated/wake-background.png","image/png")+'" width="350" height="235"/></svg>'}
    raise ValueError(d)

def get_visual(d):
    return visuals()[d] if d in visuals() else live_preview(d)

def lead_visual(d,href,*,project=None,caption=False):
    v=get_visual(d)
    label=f"Open {project}" if project else f"Open {v['title']}"
    text=f'<span class="visual-caption">{esc(v["title"])}</span>' if caption else ""
    key="poster-"+d
    link=f'<a class="entry-visual" data-visual-id="{esc(d)}" href="{esc(href)}" {ped.describe(key)} aria-label="{esc(label+": "+v["alt"])}">{v["svg"]}{text}</a>'
    return f'<div class="ped-visual">{link}{ped.trigger(key)}</div>'

def island_marker(d):
    return '<!--ASTRO_ISLAND:'+LIVE_MARKERS[d]+'-->'

def record_visuals(p,*,astro=False):
    if p["id"]=="isnad-graph":
        import isnad_surfaces
        return '<details class="evidence-details"><summary>Isnad Atlas and Chronicle</summary>'+isnad_surfaces.links(prefix="../")+'</details>'
    links=[];live=[]
    for d in project_visual_ids(p):
        # Both Mandelbrot records retain the wake island and can inspect the
        # distinct atlas. The home index retains its existing live-island set.
        if astro and (d==LIVE_PRIMARY.get(p["id"]) or
                      (d in {"mandelbrot-wake","mandelbrot-atlas"} and
                       p["id"] in {"mandelbrot","math-vizops"})):
            live.append(island_marker(d));continue
        href={"paper-motifs":"../demos/guided/mechanical-metamaterials.html","fold-lab":"../demos/guided/fold-lab.html"}.get(d,idx.href_for(idx.lookup(idx.load_index(),"demo",d)[2],prefix="../"))
        links.append(lead_visual(d,href,caption=True))
    gallery=atlas_gallery.record_gallery() if p["id"]=="math-vizops" else ""
    return gallery+"".join(live)+('<div class="record-visuals" aria-label="Demonstrations">'+"".join(links)+'</div>' if links else "")

def lab_thumb(d):
    return f'<span class="lab-thumb" data-visual-id="{esc(d)}" {ped.describe("poster-"+d)}>{get_visual(d)["svg"]}</span>'

def sigma_word(k, steps, seed):
    rules = {"0":"1", "1":"0"+"1"*k+"2", "2":"001"}
    word = seed
    for _ in range(steps):
        word = "".join(rules[ch] for ch in word)
    return word

def case_body(p, data, *, prefix="", full=False, standalone=False):
    """One source of truth for the inline disclosure and numbered record page."""
    kinds = {x["id"]:x for x in data["claim_kinds"]}
    src = {x["id"]:x for x in p["sources"]}
    h = "h2" if full else "h4"
    ch = "h3" if full else "h4"
    seen=set()
    linked=lambda value: gl.text_links(value,p["id"],seen,prefix=prefix,standalone=standalone)
    highlight=linked(p["highlight"]);scope_note=linked(p["scope_note"])
    result_sentence=f'<p class="main-result" data-main-result>{highlight}</p>' if not full else ""
    overview="".join("<p>"+linked(value)+"</p>" for value in p["overview"])
    claims=[]
    for c in p["claims"]:
        links="".join(outside(src[s]["url"],src[s]["label"]) for s in c["sources"])
        mathematical=th.for_claim(p["id"],c["title"]) if c["kind"]=="theorem" else []
        statements="".join(f'<a href="#{esc(th.anchor(r))}">{esc(r["title"])} (statement)</a>' for r in mathematical)
        claims.append(f"""<li><span class="claim-kind">{esc(kinds[c['kind']]['label'])}</span>
            <{ch}>{linked(c['title'])}</{ch}><p>{linked(c['text'])}</p>{('<div class="evidence-links" aria-label="Mathematical statements">'+statements+'</div>') if statements else ''}<div class="evidence-links" aria-label="Supporting sources">{links}</div></li>""")
    boundary=linked(p["boundary"]);next_step=linked(p["next"])
    tags="".join("<li>"+linked(t)+"</li>" for t in p["stack"])
    source_entries=[]
    kind_display={"source":"Source","proof":"Proof / research note","receipt":"Historical receipt","demo":"Demo source","pull-request":"PR head","workflow":"Run revision"}
    for source in p["sources"]:
        state=f'<span class="state-{esc(source["state"])}">{esc(source["state"].replace("_"," "))}</span>' if "state" in source else ""
        blob=f'<span title="Git blob {esc(source["blob_sha"])}">blob <code>{esc(source["blob_sha"][:8])}</code></span>' if "blob_sha" in source else ""
        source_entries.append(f"""<li>{outside(source['url'],source['label'])}
        <div class="source-meta"><span>{esc(kind_display[source["kind"]])}</span><code title="{esc(source["revision"])}">{esc(source["revision"][:12])}</code>{blob}{state}</div>
        <p class="source-note">{linked(source["note"])}</p></li>""")
    index=idx.load_index()
    journal_id=idx.lookup(index,"project",p["id"])[2]["id"]
    def jpart(part):return f' data-journal-key="{esc(journal_id+":"+part)}"'
    demos=[]
    for d in p["demos"]:
        if full and d in project_visual_ids(p): continue  # Already linked by the lead visual.
        a,c,e=idx.lookup(index,"demo",d)
        href=idx.href_for(e,prefix=prefix,standalone=standalone)
        demos.append(f'<a href="{esc(href)}"><code>{esc(e["id"])}</code> {esc(e["title"])}</a>')
    demo_block=f'<div class="lab-links" aria-label="Related demonstrations">{"".join(demos)}</div>' if demos else ""
    contribution=p["contribution"]
    result_sources="".join(outside(src[s]["url"],"Source" if len(contribution["sources"])==1 else f"Source {i+1}") for i,s in enumerate(contribution["sources"]))
    details=f"""<{h}{jpart("overview")}>Overview</{h}><div class="case-copy">{overview}</div>
      <{h}>Evidence</{h}><ol class="claims">{''.join(claims)}</ol>
      <aside class="boundary"{jpart("limits")}><{h}>Limits</{h}><p>{boundary}</p></aside>
      <aside class="next"{jpart("next")}><{h}>Next</{h}><p>{next_step}</p></aside>
      <ul class="tags" aria-label="Methods">{tags}</ul>"""
    glossary_href="#glossary" if standalone else prefix+"glossary.html#glossary?project="+p["id"]
    context=f' data-glossary-context="{esc(p["id"])}"' if standalone else ""
    method_link=(f'<p class="glossary-record-link"><a href="{("#normalization" if standalone else prefix+"normalization.html")}">02.14 · Normalization methodology</a></p>' if p["id"] in norm.PROJECTS else "")
    theorem_section=th.section(p["id"],heading=h,child_heading=ch,paper_prefix=prefix if full and not standalone else None)
    theorem_section=("\n      "+theorem_section) if theorem_section else ""
    if p["id"]=="pisot":
        # The sixteen statements are the only contribution section. The main
        # result remains in the record header, and evidence remains on demand.
        result_block=f'<div{" id=\"project-result\"" if full else ""}{jpart("result")}>{result_sentence}<p class="project-limit"><strong>Scope of the main result:</strong> {scope_note}</p>{theorem_section}</div>'
    else:
        result_block=f"""<div class="project-result"{' id="project-result"' if full else ''}{jpart("result")}><span class="contribution-kind">{esc(CONTRIBUTION_KINDS[contribution["kind"]])}</span><{h} class="contribution-title">{linked(contribution["title"])}</{h}>{result_sentence}<div class="evidence-links">{result_sources}</div></div>
      <p class="project-limit"><strong>Scope:</strong> {scope_note}</p>{theorem_section}"""
    return f"""<div class="case-content">
      {result_block}
      <p class="glossary-record-link"><a href="{esc(glossary_href)}"{context}>Project terminology</a></p>
      {method_link}
      {demo_block}
      <div class="card-source-foot">{outside('https://github.com/'+p['repo'],'Repository')}<code title="Inspected public {esc(p['source_branch'])}: {esc(p['revision'])}">{esc(p['revision'][:8])}</code></div>
      <details class="sources-details evidence-details"{jpart("evidence")}><summary>Evidence ({len(p["claims"])})</summary><div class="case-content evidence-content">{details}</div></details>
      <details class="sources-details"{jpart("sources")}><summary>Sources ({len(p["sources"])})</summary><ul class="source-list">{''.join(source_entries)}</ul></details>
    </div>"""


def card(p, entry, data, *, standalone=False, astro=False, live_review=False):
    mat={x["id"]:x for x in data["maturities"]}
    href=idx.href_for(entry,standalone=standalone)
    if not standalone:
        # The index is navigation, not a second rendering of a record.
        return f'<article class="project-card index-entry" id="project-{esc(p["id"])}" data-index-record="project" data-decimal-id="{esc(entry["id"])}"><a class="index-entry-link" id="{esc(entry["id"])}" href="{esc(href)}"><code>{esc(entry["id"])}</code><span>{esc(p["title"])}</span></a></article>'
    inline=f'<details class="case-study"><summary>Evidence</summary>{case_body(p,data,standalone=True)}</details>' if standalone else ""
    ds=project_visual_ids(p)
    live=astro and (p["id"] in {"pisot","traffic","mandelbrot"} or (live_review and p["id"]=="math-vizops"))
    atlas_feature=p["id"]=="math-vizops"
    visual=island_marker(LIVE_PRIMARY[p["id"]]) if live else (lead_visual(ds[0],href,project=p["title"]) if ds else "")
    if atlas_feature:
        visual=atlas_gallery.index_strip(href,standalone=standalone)+(visual if live else "")
    return f"""<article class="project-card directory-record{" island-entry" if live else " has-visual" if ds else ""}{" atlas-feature-entry" if atlas_feature else ""}" id="project-{esc(p['id'])}" data-category="{esc(p['category'])}" data-maturity="{esc(p['maturity'])}" data-decimal-id="{esc(entry['id'])}" data-search-text="{esc(search_text(p))}">
      {visual}
      <div class="record-entry">
        <a class="record-number" id="{esc(entry['id'])}" href="{esc(href)}" aria-label="Record {esc(entry['id'])}: {esc(p['title'])}">{esc(entry['id'])}</a>
        <div class="record-summary"><h3><a href="{esc(href)}">{esc(p["title"])}</a></h3>
          <p class="project-deck">{esc(p["contribution"]["title"])}</p>
        </div>
        <div class="entry-scope">{badge(p["maturity"],mat)}</div>
      </div>
      {inline}
    </article>"""


def field_orbit(p,c,x):
    seen = {}
    states = []
    while x not in seen:
        seen[x] = len(states)
        states.append(x)
        x = (x*x+c)%p
    return states,seen[x],len(states)-seen[x],x

def metric(value, label, id):
    return f'<div class="metric"><strong id="{esc(id)}">{esc(value)}</strong><span>{esc(label)}</span></div>'

def lab_section(projects, *, standalone=False, astro=False, live_review=False, indexed=False):
    index=idx.load_index()
    lab_id=lambda d: esc(idx.lookup(index,"demo",d)[2]["id"])
    psc = next(p for p in projects if p["id"]=="pisot")
    finite = next(p for p in projects if p["id"]=="finite-kernels")
    estate = next(p for p in projects if p["id"]=="estate")
    fujimoto = next(p for p in projects if p["id"]=="fujimoto")
    def url(p,s):
        return next(v["url"] for v in p["sources"] if v["id"]==s)
    def lab_record(pid):
        href=idx.href_for(idx.lookup(index,"project",pid)[2],standalone=standalone)
        return href if standalone else href+"#project-visuals"
    atlas_feature=atlas_gallery.index_strip(idx.href_for(idx.lookup(index,"project","math-vizops")[2])) if not standalone else ""
    word = sigma_word(3,3,"1")
    prefix = word[:144]
    tiles = "".join(f'<span class="tile tile-{ch}">{ch}</span>' for ch in prefix)
    states,tail,period,repeat = field_orbit(17,2,0)
    residue_grid = "".join(f'<span class="residue {"unvisited" if i not in states else "tail" if states.index(i)<tail else "cycle"}">{i}</span>' for i in range(17))
    seq = '<span class="orbit-arrow">→</span>'.join(f'<span class="orbit-node {"tail" if i<tail else "cycle"}">{x}</span>' for i,x in enumerate(states)) + f'<span class="orbit-arrow">→</span><span class="orbit-node repeat">{repeat} ↻</span>'
    fold_target = url(fujimoto,"fold-lab") if standalone and not live_review else "demos/guided/fold-lab.html"
    city_source = url(next(p for p in projects if p["id"]=="traffic"),"city-app")
    city_target = city_source if standalone and not live_review else "demos/guided/gridlock-city.html"
    paper_target = url(fujimoto,"paper-lab") if standalone and not live_review else "demos/guided/mechanical-metamaterials.html"
    orbit_opts = "".join(f'<option value="{p}" {"selected" if p==17 else ""}>{p}</option>' for p in (5,7,11,17,29,37,61,97))
    receipt_rows = "".join(f"""<div class="receipt-row">
        <div><strong>{lane.title()}</strong><span class="gate-chip" id="gate-{lane}" data-state="missing">Missing</span><div class="id-line" id="gate-{lane}-identity">No receipt</div></div>
        <div class="gate-actions" data-enhance hidden><button {ped.describe("gate-receipt")} type="button" data-gate-event="record" data-lane="{lane}" data-result="passed" aria-label="Record simulated {lane.title()} pass">Pass</button><button {ped.describe("gate-receipt")} type="button" data-gate-event="record" data-lane="{lane}" data-result="failed" aria-label="Record simulated {lane.title()} failure">Fail</button>{ped.trigger("gate-receipt")}</div>
        </div>""" for lane in ("lean","quint"))
    output = f"""
    <section class="section lab-section" id="lab" aria-labelledby="lab-title">
      <div class="container">
        <div class="area-heading" id="visual-labs"><span class="area-code" id="area-40">40–49</span><h2 id="lab-title">Labs</h2></div>
        <noscript><p class="noscript">Enable JavaScript to adjust parameters.</p></noscript>
        <div class="lab-grid">
          <div class="lab-category" id="category-41"><code>41</code> Exact dynamics</div>
          <details class="lab-disclosure has-visual live-visual" id="demo-substitution"><summary>{lab_thumb('substitution')}<code id="{lab_id('substitution')}">{lab_id('substitution')}</code><span id="sigma-title">Literal substitution explorer</span></summary>
          <article class="lab-card" aria-labelledby="sigma-title">
            <div class="preview-box"><div class="ped-inline"><span class="preview-label" id="sigma-preview-label">{esc("Complete word ("+str(len(word))+" symbols)" if len(word)<=144 else "First 144 symbols")}</span>{ped.trigger("sigma-word")}</div><div class="tile-grid" {ped.describe("sigma-word")} id="sigma-word" aria-hidden="true">{tiles}</div><code class="word-readable" id="sigma-word-readout" {ped.describe("sigma-word")} aria-label="Word preview">{esc(prefix)}</code></div>
            <span class="demo-tag">Finite illustration</span>
            <div class="lab-controls" data-enhance hidden>
              <div class="lab-control">{ped.inline("sigma-k", '<label for="sigma-k">Parameter k <output id="sigma-k-value" for="sigma-k">3</output></label>', cls="ped-label-row")}<input id="sigma-k" {ped.describe("sigma-k")} type="range" min="2" max="7" value="3" step="1"></div>
              <div class="lab-control">{ped.inline("sigma-steps", '<label for="sigma-steps">Iterations <output id="sigma-steps-value" for="sigma-steps">3</output></label>', cls="ped-label-row")}<input id="sigma-steps" {ped.describe("sigma-steps")} type="range" min="0" max="5" value="3" step="1"></div>
              <div class="lab-control select-control">{ped.inline("sigma-seed", '<label for="sigma-seed">Seed letter</label>', cls="ped-label-row")}<select id="sigma-seed" {ped.describe("sigma-seed")}><option>0</option><option selected>1</option><option>2</option></select></div>
            </div>
            <p class="formula" id="sigma-rule">0 ↦ 1 · 1 ↦ 01112 · 2 ↦ 001</p>
            <div class="ped-corner"><div class="demo-metrics four" {ped.describe("sigma-counts")} aria-live="polite">
              {metric(len(word),"Word length","sigma-length")}{metric(word.count("0"),"Letter 0","sigma-count-0")}{metric(word.count("1"),"Letter 1","sigma-count-1")}{metric(word.count("2"),"Letter 2","sigma-count-2")}
            </div>{ped.trigger("sigma-counts")}</div>

            <div class="matrix-wrap">
              <table class="matrix" {ped.describe("sigma-matrix")}><caption class="small">Incidence matrix M {ped.trigger("sigma-matrix")}</caption><thead><tr><th scope="col">i / j</th><th scope="col">0</th><th scope="col">1</th><th scope="col">2</th></tr></thead><tbody><tr><th scope="row">0</th><td>0</td><td>1</td><td>2</td></tr><tr><th scope="row">1</th><td>1</td><td id="sigma-matrix-k">3</td><td>1</td></tr><tr><th scope="row">2</th><td>0</td><td>1</td><td>0</td></tr></tbody></table>
              <p>Column j counts letters in σₖ(j). det M = 2.</p>
            </div>
            <p class="lab-boundary"><strong>Limit:</strong> finite counts, not a coincidence, uniqueness or spectral proof.</p>
            <div class="lab-links"><a href="{idx.href_for(idx.lookup(index,'project','pisot')[2],standalone=standalone)}">Research</a>{outside(url(psc,"family"),"Family proof")}</div>
          </article></details>
          <details class="lab-disclosure has-visual live-visual" id="demo-field-orbit"><summary>{lab_thumb('field-orbit')}<code id="{lab_id('field-orbit')}">{lab_id('field-orbit')}</code><span id="orbit-title">Prime-field orbit notebook</span></summary>
          <article class="lab-card" aria-labelledby="orbit-title">
            <div class="preview-box">
              <div class="ped-inline"><span class="preview-label">Field residues</span>{ped.trigger("orbit-grid")}</div><div {ped.describe("orbit-grid")} id="orbit-grid" class="orbit-grid" aria-hidden="true">{residue_grid}</div>
              <div class="orbit-legend"><span><i class="tiny-dot tail"></i> Tail</span><span><i class="tiny-dot cycle"></i> Cycle</span><span><i class="tiny-dot"></i> Not visited</span></div>
              <div class="ped-inline"><span class="preview-label">Ordered orbit → first repeat</span>{ped.trigger("orbit-sequence")}</div><div {ped.describe("orbit-sequence")} id="orbit-sequence" class="orbit-sequence" aria-hidden="true">{seq}</div>
              <code id="orbit-readable" class="word-readable" {ped.describe("orbit-sequence")} aria-label="Ordered orbit">{esc(" → ".join(str(v) for v in states) + " → " + str(repeat) + " (first repeated value)")}</code>
            </div>
            <span class="demo-tag">Exact bounded computation</span>
            <div class="lab-controls" data-enhance hidden>
              <div class="lab-control select-control">{ped.inline("orbit-prime", '<label for="orbit-p">Prime p</label>', cls="ped-label-row")}<select id="orbit-p" {ped.describe("orbit-prime")}>{orbit_opts}</select></div>
              <div class="lab-control">{ped.inline("orbit-c", '<label for="orbit-c">Parameter c <output id="orbit-c-value" for="orbit-c">2</output></label>', cls="ped-label-row")}<input id="orbit-c" {ped.describe("orbit-c")} type="range" min="0" max="16" value="2" step="1"></div>
              <div class="lab-control">{ped.inline("orbit-seed", '<label for="orbit-seed">Start x <output id="orbit-seed-value" for="orbit-seed">0</output></label>', cls="ped-label-row")}<input id="orbit-seed" {ped.describe("orbit-seed")} type="range" min="0" max="16" value="0" step="1"></div>
            </div>
            <p class="formula" id="orbit-rule">x ↦ x² + 2 (mod 17)</p>
            <div class="ped-corner"><div class="demo-metrics" {ped.describe("orbit-metrics")} aria-live="polite">{metric(tail,"Tail μ","orbit-tail")}{metric(period,"Period λ","orbit-period")}{metric(str(len(states))+"/17","Visited residues","orbit-visited")}</div>{ped.trigger("orbit-metrics")}</div>
            <p class="lab-boundary"><strong>Limit:</strong> exact finite orbit, not an analytic Mandelbrot result or Mojo receipt.</p>
            <div class="lab-links"><a href="{idx.href_for(idx.lookup(index,'project','finite-kernels')[2],standalone=standalone)}">Research</a>{outside(url(finite,"orbit"),"Orbit contract")}</div>
          </article></details>
          <details class="lab-disclosure" id="demo-gridlock-city"><summary><code id="{lab_id('gridlock-city')}">{lab_id('gridlock-city')}</code><span>Gridlock City</span></summary><div class="note-content"><div class="lab-links"><a href="{esc(city_target)}" target="_blank" rel="noopener noreferrer">Open lab</a>{outside(city_source,"Source")}</div><p class="small">BML rules and traffic laws on six real OpenStreetMap street windows. A finite simulation, not a road prediction.</p></div></details>
          <details class="lab-disclosure has-visual" id="demo-bml"><summary>{lab_thumb('bml')}<code id="{lab_id('bml')}">{lab_id('bml')}</code><span>BML traffic torus</span></summary><div class="note-content"><div class="lab-links"><a href="{lab_record('traffic')}">Open BML</a>{outside(url(next(p for p in projects if p["id"]=="traffic"),"bml-sim"),"Source")}</div></div></details>
          <div class="lab-category" id="category-42"><code>42</code> Evidence rules</div>
          <details class="lab-disclosure has-visual live-visual" id="demo-evidence-gate"><summary>{lab_thumb('evidence-gate')}<code id="{lab_id('evidence-gate')}">{lab_id('evidence-gate')}</code><span id="gate-title">Evidence lifecycle</span></summary>
          <article class="lab-card gate-card" aria-labelledby="gate-title">
            <span class="demo-tag">Simulation</span>
            <p class="small">Both receipts must match the current source and policy.</p>
            <div class="gate-layout">
              <div class="gate-block">
                <div class="gate-revisions" {ped.describe("gate-revision")}><div><span>Source identity</span><strong id="gate-source">S1</strong></div><div><span>Policy identity</span><strong id="gate-policy">P1</strong></div></div>
                <div class="gate-actions" data-enhance hidden><button type="button" data-gate-event="revise-source" {ped.describe("gate-revision")}>Revise source</button><button type="button" data-gate-event="revise-policy" {ped.describe("gate-revision")}>Revise policy</button><button type="button" data-gate-event="reset" {ped.describe("gate-revision")}>Reset</button>{ped.trigger("gate-revision")}</div>
                <p class="small muted">Pass both lanes, verify, then revise the source.</p>
                <div class="gate-actions" data-enhance hidden><button class="verify-button" type="button" data-gate-event="verify" {ped.describe("gate-verify")}>Try verification</button>{ped.trigger("gate-verify")}</div>
              </div>
              <div class="gate-block">
                <div class="receipt-table" aria-label="Simulated verification observations">{receipt_rows}</div>
                <div class="ped-corner"><div class="gate-status" {ped.describe("gate-status")} aria-live="polite" aria-atomic="true">
                  <div><small>Verification flag</small><span id="gate-verified" class="gate-chip" data-state="missing">Not verified</span><small id="gate-eligible">Not eligible</small></div>
                  <div><small>Domain authority</small><strong id="gate-authority">Unchanged · none</strong></div>
                  <div class="message" id="gate-message">No verification receipts recorded.</div>
                </div>{ped.trigger("gate-status")}</div>
              </div>
            </div>
            <p class="lab-boundary"><strong>Limit:</strong> simulated receipts only. No proofs, signatures or authority.</p>
            <div class="lab-links"><a href="{idx.href_for(idx.lookup(index,'project','estate')[2],standalone=standalone)}">Estate</a><a href="{idx.href_for(idx.lookup(index,'project','biz-kit')[2],standalone=standalone)}">Biz-kit</a>{outside(url(estate,"formal"),"Formal model")}</div>
          </article></details>
        </div>
        <div class="existing-labs">
          <div class="lab-category" id="category-43"><code>43</code> Paper geometry</div>
          <details class="lab-disclosure has-visual" id="demo-fold-lab"><summary>{lab_thumb('fold-lab')}<code id="{lab_id('fold-lab')}">{lab_id('fold-lab')}</code><span>Fujimoto fold laboratory</span></summary><div class="note-content"><div class="lab-links"><a href="{esc(fold_target)}" target="_blank" rel="noopener noreferrer">Open lab</a>{outside(url(fujimoto,"fold-lab"),"Original source")}</div><p class="small">Mathematical fold programs, not physical measurements.</p></div></details>
          <details class="lab-disclosure has-visual" id="demo-paper-motifs"><summary>{lab_thumb('paper-motifs')}<code id="{lab_id('paper-motifs')}">{lab_id('paper-motifs')}</code><span>Paper-motif parameter lab</span></summary><div class="note-content"><div class="lab-links"><a href="{esc(paper_target)}" target="_blank" rel="noopener noreferrer">Open lab</a>{outside(url(fujimoto,"paper-lab"),"Original source")}</div><p class="small">7-, 9-, 12- and 30-sided local gluing. No structural or continuous-folding claim.</p></div></details>
          <div class="lab-category" id="category-44"><code>44</code> Diagnostic views</div>
          <details class="lab-disclosure has-visual" id="demo-upstream-orbit"><summary>{lab_thumb('upstream-orbit')}<code id="{lab_id('upstream-orbit')}">{lab_id('upstream-orbit')}</code><span>Pisot torus-leaf viewer</span></summary><div class="note-content"><div class="lab-links"><a href="{lab_record('pisot')}">Open torus</a>{outside(url(psc,"viewer"),"Source")}</div><p class="small">Diagnostic only.</p></div></details>
          <details class="lab-disclosure has-visual" id="demo-mandelbrot-wake"><summary>{lab_thumb('mandelbrot-wake')}<code id="{lab_id('mandelbrot-wake')}">{lab_id('mandelbrot-wake')}</code><span>Mandelbrot wake viewer</span></summary><div class="note-content"><div class="lab-links"><a href="{lab_record('math-vizops')}">Open wake</a>{outside(url(next(p for p in projects if p["id"]=="math-vizops"),"wake-view"),"Source")}</div><p class="small">Exact fractions; numerical backdrop.</p></div></details>
          <details class="lab-disclosure has-visual" id="demo-mandelbrot-atlas"><summary>{lab_thumb('mandelbrot-atlas')}<code id="{lab_id('mandelbrot-atlas')}">{lab_id('mandelbrot-atlas')}</code><span>Ray address atlas</span></summary><div class="note-content"><div class="lab-links"><a href="{lab_record('math-vizops')}">Open atlas</a>{outside(url(next(p for p in projects if p["id"]=="math-vizops"),"atlas-build"),"Archived build")}</div><p class="small">Exact rows; numerical placement.</p>{atlas_feature}</div></details>
          <p class="lab-foot"><a href="{esc(data_uri(PROVENANCE) if standalone else 'data/demo-provenance.json')}">Lab provenance</a></p>
        </div>
      </div>
    </section>"""
    if indexed:
        # Use the same numbered area/category hierarchy as the project index.
        # Keep the original lab IDs and inline controls; reveal them only when opened.
        output=output.replace('class="section lab-section"', 'class="directory-area lab-section indexed-labs" data-index-area="40"')
        output=output.replace('<div class="area-heading" id="visual-labs">', '<span id="labs-view" class="anchor-alias"></span><div class="area-heading" id="visual-labs">')
        output=re.sub(r'<div class="lab-category" id="category-(\d+)">(.*?)</div>', lambda m: f'<h3 class="lab-category category-heading" id="category-{m[1]}">{m[2]}</h3>',output)
        # Preserve canonical numeric order, including the two traffic labs.
        a=re.search(r'<details class="lab-disclosure" id="demo-gridlock-city">.*?</details>',output,re.S)
        b=re.search(r'<details class="lab-disclosure has-visual" id="demo-bml">.*?</details>',output,re.S)
        if a and b and a.start()<b.start():
            output=output[:a.start()]+b.group(0)+output[a.end():b.start()]+a.group(0)+output[b.end():]
    # The lab generator has a flat list of native lab disclosures. The
    # wrapper reserves the summary's help target without nesting buttons.
    def with_help(match):
        before,d,summary,content=match.groups()
        key="poster-"+d
        if indexed:
            thumb=lab_thumb(d) if d in visuals() or d in LIVE_MARKERS else ""
            if thumb and thumb in summary:
                summary=summary.replace(thumb,"",1)
                # The expanded inline labs already contain their own live
                # preview; other labs retain their source-derived poster.
                if d not in {"substitution","field-orbit","evidence-gate"}:
                    content='<div class="lab-index-preview">'+thumb+'</div>'+content
            before=before.replace(" has-visual","").replace(" live-visual","").replace('class="lab-disclosure"', 'class="lab-disclosure index-entry"')
            before=before[:-1]+f' data-index-record="lab" data-decimal-id="{lab_id(d)}">'
        markup=f'{before}<summary {ped.describe(key)}>{summary}</summary>{content}'
        keys=ped.page_keys(markup)
        if indexed:
            markup=markup.replace('aria-describedby="ped-desc-',f'aria-describedby="ped-desc-{d}--')
            return f'<div class="ped-disclosure">{markup}{ped.shell(keys,scope=d)}</details></div>'
        return f'<div class="ped-disclosure">{markup}</details></div>'
    # Match the complete lab, including nested evidence/atlas disclosures.
    pattern=r'(<details class="lab-disclosure[^"]*" id="demo-([a-z-]+)">)<summary>(.*?)</summary>'
    for m in reversed(list(re.finditer(pattern,output,re.S))):
        depth=1
        for token in re.finditer(r'</?details\b[^>]*>',output[m.end():],re.S):
            depth+=-1 if token.group().startswith("</") else 1
            if depth==0:
                end=m.end()+token.end()
                class Match:
                    def groups(self):
                        return (*m.groups(),output[m.end():m.end()+token.start()])
                output=output[:m.start()]+with_help(Match())+output[end:]
                break
        else: raise ValueError("Unclosed lab disclosure")
    return output

def data_uri(path, mime="application/json"):
    return "data:"+mime+";base64,"+base64.b64encode(path.read_bytes()).decode("ascii")

def nav_tree(index,data,*,prefix="",current=None,standalone=False):
    home=current is None
    mount="" if home else prefix+"index.html"
    groups=[]
    for area in index["areas"]:
        active=not home and current["id"][0]==area["id"][0]
        cats=[]
        for cat in area["categories"]:
            links=[]
            for e in cat["entries"]:
                href=idx.href_for(e,prefix=prefix,standalone=standalone,home=home)
                aria=' aria-current="page"' if current and e["id"]==current["id"] else ""
                links.append(f'<li><a href="{esc(href)}"{aria}><code>{esc(e["id"])}</code><span>{esc(idx.title_for(e,data))}</span></a></li>')
            cats.append(f'<li class="tree-category"><a class="tree-category-link" href="{esc(mount)}#category-{esc(cat["id"])}"><code>{esc(cat["id"])}</code><span>{esc(cat["title"])}</span></a><ul>{"".join(links)}</ul></li>')
        groups.append(f'<li class="tree-area"><details {"open" if active else ""}><summary><code>{esc(idx.span(area))}</code><span>{esc(AREA_LABELS[area["id"]])}</span></summary><ul>{"".join(cats)}</ul></details></li>')
    return f'<nav class="tree-nav" aria-label="Numbered register"><a class="tree-home" href="{esc(mount)}#projects">Index</a><ul>{"".join(groups)}</ul></nav>'

def document(data,index,body,*,current=None,standalone=False):
    profile=data["profile"]
    prefix="../" if current and current["kind"]=="project" else ""
    home="#top" if current is None else prefix+"index.html"
    search_id="workspace-search"
    action="#projects" if standalone else prefix+"index.html"
    title=profile["name"]+" — open workspace" if current is None else current["id"]+" "+idx.title_for(current,data)+" | "+profile["name"]
    has_glossary='id="glossary-filters"' in body
    has_theorems='data-theorem-statement=' in body
    toc=current is None and not standalone
    keys=ped.page_keys(body, extra=() if toc else ("register-search",))
    notes=ped.shell(keys)
    if current and current["kind"]=="project" and "</article>" in body:
        start, end=body.rsplit("</article>",1)
        body=start+notes+"</article>"+end
    else:
        body+=notes
    if standalone:
        style="<style>\n"+(ROOT/"assets/fold-theme.css").read_text()+"\n</style><style>\n"+(ROOT/"assets/styles.css").read_text()+"\n</style>"+ped.inline_css()+"<style>\n"+(ROOT/"assets/glossary.css").read_text()+"\n</style>"
        script="<script>\n"+(ROOT/"assets/models.js").read_text()+"\n</script>\n<script>\n"+(ROOT/"assets/site.js").read_text()+"\n</script>"
        if has_glossary: script+="<script>\n"+(ROOT/"assets/glossary.js").read_text()+"\n</script>"
        if has_theorems:
            style+="<style>\n"+(ROOT/"assets/theorems.css").read_text()+"\n</style>"
        script+="<script>"+uxsearch.script(data,index,standalone=True)+"</script><script>"+(ROOT/"assets/workspace-ux.js").read_text()+"</script>"
    else:
        style=f'<link rel="stylesheet" href="{prefix}assets/fold-theme.css"><link rel="stylesheet" href="{prefix}assets/styles.css"><link rel="stylesheet" href="{prefix}assets/pedagogy.css"><link rel="stylesheet" href="{prefix}assets/glossary.css"><link rel="icon" href="{prefix}assets/favicon.svg" type="image/svg+xml">'
        script=f'<script defer src="{prefix}assets/models.js"></script><script defer src="{prefix}assets/site.js"></script>'
        if has_glossary: script+=f'<script defer src="{prefix}assets/glossary.js"></script>'
        if has_theorems:
            style+=f'<link rel="stylesheet" href="{prefix}assets/theorems.css">'
        script+=f'<script defer src="{prefix}assets/workspace-search-index.js"></script><script defer src="{prefix}assets/workspace-ux.js"></script>'
    if standalone:
        style+="<style>"+(ROOT/"assets/journal.css").read_text()+"</style>"
        script+="<script>"+journal.script(data,index)+(ROOT/"assets/journal.js").read_text()+"</script>"
    else:
        style+=f'<link rel="stylesheet" href="{prefix}assets/journal.css">'
        script+=f'<script defer src="{prefix}assets/journal-index.js"></script><script defer src="{prefix}assets/journal.js"></script>'
    # The home table is the only rendered directory. Record pages return to
    # it via the brand and breadcrumb, rather than embedding another copy.
    master=True
    sidebar=""
    html="\n".join(line.rstrip() for line in f"""<!doctype html>
<!-- Generated by scripts/build.py. Public evidence snapshot {esc(profile['snapshot'])}. -->
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="{esc(profile['bio'] if current is None else profile['description'])}">
<meta name="robots" content="noindex, nofollow">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#f5f5f0">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(profile['bio'] if current is None else profile['description'])}">
<meta property="og:type" content="website">
<title>{esc(title)}</title>
{style}
</head>
<body id="top">
<a class="skip-link" href="#main">Skip to main content</a>
<header class="site-header">
  <div class="header-inner">
    <a class="brand" href="{esc(home)}"><span class="brand-mark" aria-hidden="true">OW</span><span><strong>Open Workspace</strong></span></a>
    <form class="site-search" id="site-search-form" role="search" action="{esc(action)}" method="get" data-enhance hidden>
      <label class="visually-hidden" for="{search_id}">Search workspace by ID or keyword</label>
      <input {ped.describe("register-search")} type="search" id="{search_id}" name="q" placeholder="Search" autocomplete="off">
      <button {ped.describe("register-search")} type="submit">Find</button>{ped.trigger("register-search")}
    </form>
  </div>
  <section {ped.describe("register-search")} id="workspace-search-results" class="workspace-search-results" aria-label="Workspace search results" hidden><div class="search-results-head"><strong id="workspace-search-count" role="status" aria-live="polite"></strong><button type="button" id="workspace-search-close">Clear search</button></div><div id="workspace-search-list"></div></section>
</header>
<div class="doc-shell{" index-shell" if master else ""}">
  {sidebar}
  <main class="document" id="main">{body}</main>
</div>
{script}
</body>
</html>
""".splitlines())+"\n"
    if toc:
        html=re.sub(r'<header class="site-header">.*?</header>',"",html,flags=re.S)
        html=re.sub(r'<script defer src="assets/journal(?:-index)?\.js"></script>',"",html)
    return html

def notes_section(data,index,*,standalone=False,indexed=False):
    projects=data["projects"];profile=data["profile"]
    source_count=sum(len(p["sources"]) for p in projects)
    reviewed=len(validate_coverage(data)["entries"])
    link=lambda path: data_uri(ROOT/path) if standalone else path
    markup=f"""
    <section class="reading-section notes-section" id="workspace-notes" aria-labelledby="notes-title">
      <div class="area-heading"><span class="area-code">00–09</span><h2 id="notes-title">Notes</h2></div>
      <span id="category-02" class="anchor-alias"></span>
      <span id="approach" class="anchor-alias"></span><span id="01.13" class="anchor-alias"></span>
      <span id="evidence" class="anchor-alias"></span><span id="02.11" class="anchor-alias"></span>
      <details id="metadata" class="note-record"><summary><code id="02.12">02.12</code><span>Data</span></summary>
        <div class="note-content">
          <div class="ped-inline"><p>{len(projects)} projects from {reviewed} public repositories · {sum(len(p["claims"]) for p in projects)} claims · {source_count} sources</p>{ped.trigger("register-data")}</div>
          <ul class="metadata-links" {ped.describe("register-data")}>
            <li><a href="{esc(link('data/projects.json'))}" download="projects.json">Projects (JSON)</a></li>
            <li><a href="{esc(link('data/journal.json'))}" download="journal.json">Published blog (JSON)</a></li>
            <li><a href="{esc(link('data/projects.schema.json'))}" download="projects.schema.json">Project schema (JSON)</a></li>
            <li><a href="{esc(link('data/repository-coverage.json'))}" download="repository-coverage.json">Repository coverage (JSON)</a></li>
            <li><a href="{esc(link('data/decimal-index.json'))}" download="decimal-index.json">Index (JSON)</a></li>
            <li><a href="{esc(link('data/decimal-index.schema.json'))}" download="decimal-index.schema.json">Index schema (JSON)</a></li>
            <li><a href="{esc(link('data/visual-previews.json'))}" download="visual-previews.json">Visuals (JSON)</a></li><li><a href="{esc(link('data/island-provenance.json'))}" download="island-provenance.json">Island provenance (JSON)</a></li><li><a href="{esc(link('data/pedagogy-lab-provenance.json'))}" download="pedagogy-lab-provenance.json">Guided lab provenance (JSON)</a></li>
            {'' if standalone else '<li><a href="data/record-index.csv" download="record-index.csv">Index (CSV)</a></li><li><a href="data/project-index.csv" download="project-index.csv">Projects (CSV)</a></li>'}
          </ul>
        </div>
      </details>
      <a class="glossary-entry-link" href="{'#glossary' if standalone else 'glossary.html'}"><code id="02.13">02.13</code> Glossary &amp; terminology</a>
      <a class="glossary-entry-link" href="{'#normalization' if standalone else 'normalization.html'}"><code id="02.14">02.14</code> Certified finite normalization</a>
    </section>"""

    if indexed:
        panel=markup[markup.index('<details id="metadata"'):markup.index('</details>',markup.index('<details id="metadata"'))+len('</details>')]
        panel=panel.replace('class="note-record"', 'class="note-record index-entry" data-index-record="section" data-decimal-id="02.12"')
        panel=panel.replace('<span>Data</span>', '<span>Download the register</span>')
        return '<span id="workspace-notes" class="anchor-alias"></span><span id="approach" class="anchor-alias"></span><span id="01.13" class="anchor-alias"></span><span id="evidence" class="anchor-alias"></span><span id="02.11" class="anchor-alias"></span>'+panel
    return markup

def render_toc(data,index):
    # Retain retired/deep link anchors; do not render the secondary
    # contribution register as an entry in the central table.
    aliases=("welcome","01.11","work","workspace-register","01.12","01.13","02.11","approach","evidence","contributions","01.14","category-01","workspace-notes","labs-view","visual-labs","lab")
    groups=[]
    for a in index["areas"]:
        cats=[]
        for cat in a["categories"]:
            rows=[]
            for e in cat["entries"]:
                if e["target"]=="contributions": continue
                ident=idx.anchor_for(e)
                if e["kind"]=="section" and ident=="metadata": title="Download the register"
                else: title=idx.title_for(e,data)
                rows.append(f'<li class="index-entry" id="{esc(ident)}" data-index-record="{esc(e["kind"])}" data-decimal-id="{esc(e["id"])}"><a class="index-entry-link" id="{esc(e["id"])}" href="{esc(idx.href_for(e))}"><code>{esc(e["id"])}</code><span>{esc(title)}</span></a></li>')
            if rows:
                cid=esc(cat["id"])
                cats.append(f'<section class="toc-category" id="category-{cid}"><h3><code>{cid}</code> {esc(cat["title"])}</h3><ul>{"".join(rows)}</ul></section>')
        if cats:
            groups.append(f'<section class="toc-area" id="area-{esc(a["id"])}"><h2><code>{esc(idx.span(a))}</code> {esc(AREA_LABELS[a["id"]])}</h2>{"".join(cats)}</section>')
    body='<nav id="projects" class="table-of-contents" aria-labelledby="projects-title"><h1 id="projects-title">Table of contents</h1>'+''.join(f'<span id="{esc(a)}" class="anchor-alias"></span>' for a in aliases)+''.join(groups)+'</nav>'
    return document(data,index,body)

def render_lab(data,index,entry):
    d=entry["target"]
    markup=lab_section(data["projects"],indexed=True)
    m=re.search(r'<details[^>]*id="demo-'+re.escape(d)+r'"[^>]*><summary[^>]*>.*?</summary>',markup,re.S)
    assert m, d
    depth=1
    for token in re.finditer(r'</?details\b[^>]*>',markup[m.end():],re.S):
        depth+=-1 if token.group().startswith("</") else 1
        if depth==0:
            content=markup[m.end():m.end()+token.start()]
            break
    else: raise ValueError("Unclosed lab: "+d)
    content=re.sub(r'aria-labelledby="(?:sigma|orbit|gate)-title"',f'aria-labelledby="{entry["id"]}"',content)
    # The existing scoped pedagogical notes stay alongside the live model.
    body=f'<article class="lab-record" id="demo-{esc(d)}"><h1 id="{esc(entry["id"])}">{esc(entry["id"])} · {esc(idx.title_for(entry,data))}</h1>{content}<p class="lab-foot"><a href="data/demo-provenance.json">Lab provenance</a></p></article>'
    return document(data,index,body,current=entry)

def render_metadata(data,index):
    entry=idx.lookup(index,"section","metadata")[2]
    markup=notes_section(data,index,indexed=True)
    markup=markup.replace('<details id="metadata"', '<details open id="metadata"')
    return document(data,index,'<section><h1>02.12 · Download the register</h1>'+markup+'</section>',current=entry)

def render(data, *, standalone=False, astro=False, live_review=False):
    index=idx.validate_index(idx.load_index(),data)
    if not standalone: return render_toc(data,index)
    p=data["profile"]; projects=data["projects"]; by_id={q["id"]:q for q in projects}
    category_buttons=f'<button {ped.describe("register-discipline")} type="button" data-category-filter="all" aria-pressed="true">All</button>'+"".join(f'<button {ped.describe("register-discipline")} type="button" data-category-filter="{esc(cat["id"])}" aria-pressed="false">{esc(cat["short"])}</button>' for cat in data["categories"])
    maturity_options="".join(f'<option value="{esc(m["id"])}">{esc(m["label"])}</option>' for m in data["maturities"])
    groups=[]
    def index_row(e):
        if e["target"]=="metadata":
            return notes_section(data,index,indexed=True)
        href=idx.href_for(e)
        return f'<article class="index-entry guide-entry" data-index-record="section" data-decimal-id="{esc(e["id"])}"><a class="index-entry-link" id="{esc(e["id"])}" href="{esc(href)}"><code>{esc(e["id"])}</code><span>{esc(idx.title_for(e,data))}</span></a></article>'
    for a in index["areas"]:
        if a["id"]=="40" and not standalone:
            groups.append(lab_section(projects,astro=astro,indexed=True))
            continue
        if a["id"] not in idx.AREA_DISCIPLINE and (standalone or a["id"]!="00"): continue
        cats=[]
        for cat in a["categories"]:
            rows="".join(card(by_id[e["target"]],e,data,standalone=standalone,astro=astro,live_review=live_review) if e["kind"]=="project" else index_row(e) for e in cat["entries"])
            cid=esc(cat["id"])
            if standalone and cid in EXPANDED_CATEGORIES:
                cats.append(f'<details class="directory-category directory-disclosure" id="category-{cid}" data-index-category="{cid}" data-collapsible="true"><summary {ped.describe("register-groups")}><code>{cid}</code><strong>{esc(cat["title"])}</strong><span class="directory-count">{len(cat["entries"])}</span></summary><div class="project-grid">{rows}</div></details>')
            else:
                cats.append(f'<div class="directory-category" id="category-{cid}" data-index-category="{cid}"><h3 class="category-heading"><code>{cid}</code>{esc(cat["title"])}</h3><div class="project-grid">{rows}</div></div>')
        groups.append(f'<section class="directory-area" id="area-{esc(a["id"])}" data-index-area="{esc(a["id"])}"><header class="area-heading"><span class="area-code">{esc(idx.span(a))}</span><h2>{esc(AREA_LABELS[a["id"]])}</h2></header>{"".join(cats)}</section>')
    other=[]
    for a,c,e in idx.entries(index):
        if e["kind"]=="project": continue
        title=idx.title_for(e,data);desc=idx.description_for(e,data)
        search_text=" ".join([e["id"],a["title"],c["title"],title,desc])
        other.append(f'<li data-index-lookup data-decimal-id="{esc(e["id"])}" data-search-text="{esc(search_text)}" hidden><a href="{esc(idx.href_for(e,standalone=standalone))}"><code>{esc(e["id"])}</code> {esc(title)}</a></li>')
    reg=workspace.build(data)
    index_controls=f"""
      <div class="filters" data-enhance hidden><label class="directory-search-label" for="project-search">Filter project index<input {ped.describe("register-search")} id="project-search" type="search" placeholder="Project name or number" autocomplete="off"></label><div class="category-buttons" role="group" aria-label="Project discipline">{category_buttons}{ped.trigger("register-discipline")}</div>
        <div class="filter-fields"><span class="ped-inline"><label class="field-label" for="maturity-filter"><span class="visually-hidden">Maturity</span><select id="maturity-filter" {ped.describe("register-maturity")}><option value="all">All maturities</option>{maturity_options}</select></label>{ped.trigger("register-maturity")}</span><span class="ped-action"><button {ped.describe("register-reset")} class="clear-button" id="clear-filters" type="button">Reset</button>{ped.trigger("register-reset")}</span></div></div>
      <div class="results-bar"><strong id="result-count" aria-live="polite">{len(projects)} of {len(projects)} projects</strong><div class="ped-inline">{ped.trigger("register-groups")}</div></div>
      <div id="other-record-results" class="other-results" hidden><h3>Matches</h3><ul>{"".join(other)}</ul></div>
      <div class="no-results" id="no-projects" hidden>No matches.</div>""" if standalone else ""
    body=f"""
    <details class="workspace-view unified-index" id="directory-view" open><summary><h1 id="projects-title">Index</h1></summary>
    <section class="directory" id="projects" aria-labelledby="projects-title">
      <span id="welcome" class="anchor-alias"></span><span id="01.11" class="anchor-alias"></span><span id="work" class="anchor-alias"></span>{'<span id="area-00" class="anchor-alias"></span><span id="category-01" class="anchor-alias"></span>' if standalone else '<span id="workspace-register" class="anchor-alias"></span>'}<span id="01.12" class="anchor-alias"></span>{'<span id="01.14" class="anchor-alias"></span>' if standalone else ''}<span id="contributions" class="anchor-alias"></span>
      {index_controls}
      {"".join(groups)}
    </section>
    </details>
    {workspace.render(data,reg,standalone=True) if standalone else ""}
    {('<details class="workspace-view" id="labs-view" open><summary><strong>Labs</strong></summary>'+lab_section(projects,standalone=True,astro=astro,live_review=live_review)+'</details>'+notes_section(data,index,standalone=True)) if standalone else ''}
    """
    body=re.sub(r'<a (?=[^>]*\bdownload=")',lambda _:f'<a {ped.describe("register-data")} ',body)
    if standalone:
        body+=norm.render_section(data,index,embedded=True)
        body+=gl.render_section(data,terminology.audit(),ped,standalone=True,embedded=True)
    return document(data,index,body,standalone=standalone)

def render_workspace(data,index):
    entry={"id":"00","kind":"section","target":"workspace","title":"Research registers","description":"Research registers"}
    return document(data,index,workspace.render(data,workspace.build(data),dedicated=True),current=entry)

def render_glossary(data,index):
    entry=idx.lookup(index,"section","glossary")[2]
    body=gl.render_section(data,terminology.audit(),ped)
    return document(data,index,body,current=entry)

def render_normalization(data,index):
    entry=idx.lookup(index,"section","normalization")[2]
    return document(data,index,norm.render_section(data,index),current=entry)

def render_record(data,index,entry,*,astro=False):
    p=next(p for p in data["projects"] if p["id"]==entry["target"])
    a,c,e=idx.lookup(index,"project",p["id"])
    mats={x["id"]:x for x in data["maturities"]}
    ordered=[e for _,_,e in idx.entries(index) if e["kind"]=="project"]
    pos=next(i for i,r in enumerate(ordered) if r["id"]==e["id"])
    siblings=[]
    if pos>0:
        prev=ordered[pos-1];siblings.append(f'<a href="{esc(prev["id"])}.html"><small>Previous</small><code>{esc(prev["id"])}</code> {esc(idx.title_for(prev,data))}</a>')
    if pos+1<len(ordered):
        nxt=ordered[pos+1];siblings.append(f'<a href="{esc(nxt["id"])}.html"><small>Next</small><code>{esc(nxt["id"])}</code> {esc(idx.title_for(nxt,data))}</a>')
    body=f"""
    <nav class="breadcrumbs" aria-label="Breadcrumb"><a href="../index.html#projects">Index</a><span>/</span><a href="../index.html#area-{esc(a['id'])}">{esc(idx.span(a))}</a><span>/</span><a href="../index.html#category-{esc(c['id'])}">{esc(c['id'])} {esc(c['title'])}</a><span>/</span><span aria-current="page" id="{esc(e['id'])}">{esc(e["id"])}</span></nav>
    <article class="record-document" id="project-{esc(p['id'])}">
      <header class="record-document-header">
        <h1>{esc(p["title"])}</h1>
        <p class="main-result" data-main-result>{gl.text_links(p["highlight"],p["id"],set(),prefix="../")}</p>
        <div class="record-status">{badge(p["maturity"],mats)}</div>
        <nav class="record-jumps" aria-label="Project shortcuts">{'<a href="#project-visuals">Explore</a>' if project_visual_ids(p) else ''}<a href="#project-result">{"Contributions" if p["id"]=="pisot" else "Results"}</a><a href="../workspace.html#obligation-register?project={esc(p['id'])}">Next steps</a></nav>
      </header>
      <div id="project-visuals"{(' data-journal-key="'+esc(e["id"])+':visuals"') if project_visual_ids(p) else ''}>{record_visuals(p,astro=astro)}</div>
      {case_body(p,data,prefix="../",full=True)}
    </article>
    <nav class="record-neighbors" aria-label="Adjacent records">{"".join(siblings)}</nav>"""
    return document(data,index,body,current=entry)

def render_csv(data):
    index=idx.load_index()
    by_id={p["id"]:p for p in data["projects"]}
    buf=io.StringIO(newline="")
    w=csv.writer(buf,lineterminator="\n")
    w.writerow(["decimal_id","id","title","category","maturity","public_repository","inspected_main","highlight","scope_boundary","next_step","source_records","snapshot","source_branch","inspected_revision","contribution","contribution_kind","spotlight"])
    for a,c,e in idx.entries(index):
        if e["kind"]!="project": continue
        p=by_id[e["target"]]
        w.writerow([e["id"],p["id"],p["title"],p["category"],p["maturity"],"https://github.com/"+p["repo"],p["revision"] if p["source_branch"]=="main" else "",p["highlight"],p["boundary"],p["next"],len(p["sources"]),data["profile"]["snapshot"],p["source_branch"],p["revision"],p["contribution"]["title"],p["contribution"]["kind"],p["contribution"]["spotlight"]])
    return buf.getvalue()

def render_register_csv(data,index):
    buf=io.StringIO(newline="")
    w=csv.writer(buf,lineterminator="\n")
    w.writerow(["id","area","category","kind","title","target","relative_url","description"])
    for a,c,e in idx.entries(index):
        w.writerow([e["id"],idx.span(a)+" "+a["title"],c["id"]+" "+c["title"],e["kind"],idx.title_for(e,data),e["target"],idx.href_for(e),idx.description_for(e,data)])
    return buf.getvalue()

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="refuse stale generated files instead of writing")
    parser.add_argument("--preview", type=Path, help="write a single-file HTML review copy with inline case studies")
    args=parser.parse_args()
    data=validate(load_catalog())
    exposition.audit(data)
    index=idx.validate_index(idx.load_index(),data)
    products={ROOT/"index.html":render(data),ROOT/"data/project-index.csv":render_csv(data),ROOT/"data/record-index.csv":render_register_csv(data,index)}
    products[ROOT/"workspace.html"]=render_workspace(data,index)
    products[ROOT/"metadata.html"]=render_metadata(data,index)
    for _,_,entry in idx.entries(index):
        if entry["kind"]=="demo": products[ROOT/("lab-"+entry["id"]+".html")]=render_lab(data,index,entry)
    products[ROOT/"assets/workspace-search-index.js"]=uxsearch.script(data,index)
    products[ROOT/"assets/journal-index.js"]=journal.script(data,index)
    products[ROOT/"glossary.html"]=render_glossary(data,index)
    products[ROOT/"normalization.html"]=render_normalization(data,index)
    products[ROOT/"data/workspace-register.json"]=workspace.canonical(workspace.build(data))
    products.update(terminology.products())
    records=ROOT/"records"
    for _,_,entry in idx.entries(index):
        if entry["kind"]=="project": products[records/(entry["id"]+".html")]=render_record(data,index,entry)
    unexpected=set(records.glob("*.html"))-products.keys()
    require(not unexpected,"unexpected generated record pages; review IDs before removing or renaming")
    products.update(pedagogy_labs.products())
    for path,content in products.items():
        content=content if isinstance(content,bytes) else content.encode("utf-8")
        if args.check:
            require(path.is_file() and path.read_bytes()==content,f"generated file differs: {path.relative_to(ROOT)}")
        else:
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_bytes(content)
    if args.preview:
        path=args.preview.resolve()
        require(path != ROOT/"index.html","preview must not replace generated index")
        path.parent.mkdir(parents=True,exist_ok=True)
        path.write_text(render(data,standalone=True),encoding="utf-8",newline="\n")
    print(f"{'Checked' if args.check else 'Built'} {len(data['projects'])} project pages, {len(list(idx.entries(index)))} permanent IDs, {sum(len(p['sources']) for p in data['projects'])} source records.")

if __name__=="__main__":
    try:
        main()
    except (ValueError,KeyError,TypeError,OSError) as e:
        print("portfolio build refused:",e,file=sys.stderr)
        sys.exit(1)
