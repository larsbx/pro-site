"""Source-bound, context-aware terminology for the portfolio.

Classification is of a *sense in this portfolio*, not a claim of coinage.
Only uniquely resolved matches are linked. No online services at runtime.
"""
from __future__ import annotations

from collections import Counter, defaultdict
from functools import lru_cache
import html
import json
from pathlib import Path
import re
from urllib.parse import urlparse

ROOT = Path(__file__).resolve().parent.parent
CATALOG = ROOT / "data/glossary.json"
LABELS = {
    "field": "Established field term",
    "specialized": "Project-specialized use",
    "project": "Project-defined label",
    "external": "External tool / standard",
    "review": "Needs review",
}
TOPIC_PROJECTS = {
    "sigma": ("pisot",), "torus": ("pisot",),
    "bml": ("traffic",), "city": ("traffic",),
    "fold": ("fujimoto",), "motif": ("fujimoto",),
    "wake": ("mandelbrot", "math-vizops"), "atlas": ("mandelbrot", "math-vizops"),
    "orbit": ("finite-kernels",), "gate": ("estate", "biz-kit"),
    "register": (), "glossary": (), "normalization": (), "theorem": (),
}
DEMO_PROJECTS = {
    "substitution": ("pisot",), "upstream-orbit": ("pisot",),
    "bml": ("traffic",), "gridlock-city": ("traffic",),
    "fold-lab": ("fujimoto",), "paper-motifs": ("fujimoto",),
    "field-orbit": ("finite-kernels",),
    "evidence-gate": ("estate", "biz-kit"),
    "mandelbrot-wake": ("mandelbrot", "math-vizops"),
    "mandelbrot-atlas": ("mandelbrot", "math-vizops"),
}

def esc(value):
    return html.escape(str(value), quote=True)

def need(condition, message):
    if not condition:
        raise ValueError("glossary: " + message)

@lru_cache(maxsize=1)
def load():
    data = json.loads(CATALOG.read_text(encoding="utf-8"))
    validate(data)
    return data

def validate(data):
    need(data["schema_version"] == 1 and set(data["classification"]) == set(LABELS), "schema")
    projects = {p["id"] for p in json.loads((ROOT/"data/projects.json").read_text())["projects"]}
    sources = data["sources"]
    hex40 = re.compile(r"[0-9a-f]{40}")
    for key, s in sources.items():
        need(s["kind"] in {"field-source", "project-source", "external-tool", "portfolio"} and s["title"].strip(), key)
        if "url" in s:
            parsed = urlparse(s["url"])
            need(parsed.scheme == "https" and bool(parsed.netloc), key+" source URL")
        if s["kind"] == "project-source":
            need(bool(hex40.fullmatch(s["revision"]) and hex40.fullmatch(s["git_blob"])), key+" source identity")
            need(s["url"] == f"https://github.com/{s['repo']}/blob/{s['revision']}/{s['path']}", key+" pinned link")
    seen = set()
    for e in data["entries"]:
        eid = e["id"]
        need(bool(re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", eid)) and eid not in seen, "duplicate/invalid term "+eid)
        seen.add(eid)
        for field in ("term", "domain", "definition", "portfolio_use"):
            need(isinstance(e[field], str) and bool(e[field].strip()), eid+" "+field)
        need(e["origin"] in LABELS, eid+" origin")
        need(all(isinstance(a, str) and a.strip() for a in e["aliases"]), eid+" alias")
        need(e["projects"] == ["*"] or bool(e["projects"]) and set(e["projects"]) <= projects, eid+" context")
        a, b = e["field_sources"], e["local_sources"]
        need(set(a+b) <= sources.keys() and len(a)==len(set(a)) and len(b)==len(set(b)), eid+" references")
        need(bool(b), eid+" local reference")
        need(all(sources[s]["kind"] in {"field-source", "external-tool"} for s in a), eid+" field reference")
        if e["origin"] in {"field", "specialized"}:
            need(bool(a), eid+" lacks independent reference")
        if e["origin"] == "project":
            need(any(sources[s]["kind"] in {"project-source", "portfolio"} for s in b), eid+" local provenance")
    return data

@lru_cache(maxsize=1)
def by_id():
    return {e["id"]:e for e in load()["entries"]}

def topic_projects(key):
    if key.startswith("poster-"):
        return DEMO_PROJECTS[key[7:]]
    return TOPIC_PROJECTS[key.split("-",1)[0]]

@lru_cache(maxsize=1)
def alias_index():
    aliases = defaultdict(set)
    for e in load()["entries"]:
        for a in [e["term"], *e["aliases"]]:
            aliases[a.casefold()].add(e["id"])
    # Longest surface form first; do not match within an identifier.
    regex = re.compile(r"(?<!\w)(?:"+"|".join(re.escape(a) for a in sorted(aliases,key=lambda x:(-len(x),x)))+r")(?!\w)", re.I)
    return aliases, regex

def resolve(surface, projects=()):
    """Choose a sense only when the available context warrants it."""
    aliases,_ = alias_index()
    ids = set()
    for i in aliases.get(surface.casefold(), ()):
        e=by_id()[i]
        matching=[a for a in [e["term"],*e["aliases"]] if a.casefold()==surface.casefold()]
        # A named COMPLETE report is not the ordinary adjective "complete".
        # Preserve the case of standalone uppercase identifiers in evidence.
        if any(a==surface or not re.fullmatch(r"[A-Z][A-Z0-9_–'-]+",a) for a in matching):
            ids.add(i)
    specific = [i for i in ids if set(projects).intersection(by_id()[i]["projects"])]
    shared = [i for i in ids if by_id()[i]["projects"] == ["*"]]
    candidates = specific or shared
    if not projects and len(ids)==1:
        i=next(iter(ids)); e=by_id()[i]
        if e["origin"] in {"field","external"} or e["projects"]==["*"] or surface==e["term"] or re.fullmatch(r"[A-Z][A-Z0-9_–'-]+",surface):
            candidates=[i]
    return tuple(sorted(candidates))

def scan(text, projects=()):
    _,regex = alias_index()
    for m in regex.finditer(text):
        yield m, resolve(m.group(), projects)

@lru_cache(maxsize=1)
def help_overrides():
    mapping=json.loads((ROOT/"data/help-glossary.json").read_text())
    topics=json.loads((ROOT/"assets/pedagogy.json").read_text())
    for key,ids in mapping.items():
        need(key in topics and len(ids)<=5 and len(ids)==len(set(ids)) and set(ids)<=by_id().keys(),"invalid help mapping "+key)
        context=set(topic_projects(key))
        need(all(not context or by_id()[i]["projects"]==["*"] or context.intersection(by_id()[i]["projects"]) for i in ids),"out-of-context help mapping "+key)
    return mapping

def related(key, topic, limit=5):
    """Keep a help pop-out concise; give priority to the named control."""
    if key in help_overrides():
        return [by_id()[i] for i in help_overrides()[key][:limit]]
    context = topic_projects(key)
    scores = Counter()
    for field, weight in (("title",8), ("what",3), ("why",1)):
        for _,ids in scan(topic[field], context):
            if len(ids)==1:
                scores[ids[0]] += weight
    return [by_id()[i] for i in sorted(scores,key=lambda i:(-scores[i],by_id()[i]["term"].casefold(),i))[:limit]]

def text_links(text, project, seen, *, prefix="", standalone=False):
    """Link uniquely resolved first mentions, without modifying any evidence text."""
    out=[];pos=0
    for m,ids in scan(text,(project,)):
        if len(ids)!=1 or ids[0] in seen:
            continue
        e=by_id()[ids[0]]
        # Avoid cluttering ordinary prose with single-syllable generic words.
        if len(m.group())<3 and e["origin"]!="project":
            continue
        seen.add(e["id"])
        href=("" if standalone else prefix+"glossary.html")+"#term-"+e["id"]
        out.extend([esc(text[pos:m.start()]),f'<a class="term-link" href="{esc(href)}" title="{esc(e["term"]+" — "+LABELS[e["origin"]])}">{esc(m.group())}</a>'])
        pos=m.end()
    return "".join(out)+esc(text[pos:])

def help_definitions(key, topic):
    entries=related(key,topic)
    return "".join(
        f'<details class="ped-term" data-term-id="{esc(e["id"])}"><summary>{esc(e["term"])} <span>{esc(LABELS[e["origin"]])}</span></summary>'
        f'<div><p>{esc(e["definition"])}</p><p><strong>Here:</strong> {esc(e["portfolio_use"])}</p></div></details>'
        for e in entries
    )

def source_list(ids):
    sources=load()["sources"]
    items=[]
    for i in ids:
        s=sources[i];label=esc(s["title"])
        if s.get("url"):
            label=f'<a href="{esc(s["url"])}" target="_blank" rel="noopener noreferrer">{label}</a>'
        elif s.get("path"):
            label+=f' <code>{esc(s["path"])}</code>'
        items.append("<li>"+label+"</li>")
    return "<ul>"+"".join(items)+"</ul>" if items else "<p>No independent source claimed for this label.</p>"

def render_section(data, audit, ped, *, standalone=False, embedded=False):
    """Native disclosures remain readable when enhancement is unavailable."""
    entries=load()["entries"]
    counts=Counter(e["origin"] for e in entries)
    project_titles={p["id"]:p["title"] for p in data["projects"]}
    observed=audit["observed"]
    opts='<option value="all">All origins</option>'+''.join(f'<option value="{k}">{esc(v)}</option>' for k,v in LABELS.items())
    propts='<option value="all">All projects</option>'+''.join(f'<option value="{esc(k)}">{esc(v)}</option>' for k,v in project_titles.items())
    def stat(k):
        n=audit["counts"]["observed_by_origin"].get(k,0)
        return f'<tr><th scope="row">{esc(LABELS[k])}</th><td>{counts[k]}</td><td>{n}</td></tr>'
    rows=[]
    for e in entries:
        eid=e["id"]
        obs=observed.get(eid, {})
        context=set(e["projects"]) | set(obs.get("projects",[]))
        names=[project_titles[p] for p in project_titles if p in context]
        project_label="Cross-project" if "*" in context else ", ".join(names)
        fields=" ".join([e["term"],*e["aliases"],e["domain"],e["definition"],e["portfolio_use"],LABELS[e["origin"]],project_label])
        alias=", ".join(e["aliases"])
        match_text=f'{obs["units"]} matched source units' if obs else "Supporting / background concept; no unique lexical match in this audit."
        rows.append(f'''<details class="glossary-term" id="term-{esc(eid)}" data-origin="{e["origin"]}" data-projects="{esc(" ".join(sorted(context)))}" data-observed="{str(bool(obs)).lower()}" data-search="{esc(fields)}">
          <summary><span class="glossary-name">{esc(e["term"])}</span><span class="glossary-origin origin-{e["origin"]}">{esc(LABELS[e["origin"]])}</span></summary>
          <div class="glossary-definition"><p><strong>Definition</strong> {esc(e["definition"])}</p>
          <p><strong>In this portfolio</strong> {esc(e["portfolio_use"])}</p>
          <p class="glossary-meta">{esc(e["domain"])} · {esc(project_label)} · {esc(match_text)}</p>
          {f'<p class="glossary-meta"><strong>Also called / indexed as:</strong> {esc(alias)}</p>' if alias else ""}
          <details class="glossary-citations"><summary>Sources and provenance</summary><h3>Field references</h3>{source_list(e["field_sources"])}<h3>Local usage references</h3>{source_list(e["local_sources"])}</details>
          <a class="glossary-permalink" href="#term-{esc(eid)}">Link to this definition</a></div></details>''')
    audit_download = "" if standalone else f'<div class="lab-links" {ped.describe("glossary-data")}><a href="data/glossary.json" download>Glossary JSON</a><a href="data/glossary.csv" download>Glossary CSV</a><a href="data/terminology-audit.json" download>Audit JSON</a>{ped.trigger("glossary-data")}</div>'
    heading="h2" if embedded else "h1"
    return f'''<section id="glossary" class="glossary-page" aria-labelledby="glossary-title">
      <header class="glossary-heading"><p class="kicker" id="glossary-record-number">02.13 · Evidence policy</p><{heading} id="glossary-title">Glossary &amp; terminology</{heading}>
      <p>{len(entries)} concept entries · {audit["counts"]["observed"]} matched in the reviewed corpus. Definitions, local meanings and sources.</p></header>
      <div class="glossary-filter" id="glossary-filters" hidden>
        <div>{ped.inline("glossary-search", '<label for="glossary-search">Find a term</label>')}<input id="glossary-search" type="search" placeholder="e.g. C1, torus, receipt" {ped.describe("glossary-search")} autocomplete="off"></div>
        <div>{ped.inline("glossary-origin", '<label for="glossary-origin">Terminology origin</label>')}<select id="glossary-origin" {ped.describe("glossary-origin")}>{opts}</select></div>
        <div>{ped.inline("glossary-project", '<label for="glossary-project">Project context</label>')}<select id="glossary-project" {ped.describe("glossary-project")}>{propts}</select></div>
        <div>{ped.inline("glossary-attested", '<label for="glossary-attested">Usage in corpus</label>')}<select id="glossary-attested" {ped.describe("glossary-attested")}><option value="all">All entries</option><option value="true">Matched terms</option><option value="false">Background terms</option></select></div>
        <div class="glossary-filter-end">{ped.inline("glossary-search", '<button id="glossary-reset" class="clear-button" type="button" '+ped.describe("glossary-search")+'>Reset filters</button>')}</div>
      </div>
      <p class="glossary-count" id="glossary-count" role="status" aria-live="polite">{len(entries)} of {len(entries)} definitions</p>
      <p id="glossary-empty" hidden>No definitions match. Try another term or reset the filters.</p>
      <details class="glossary-audit"><summary>Terminology audit — how these labels differ</summary>
        <p>Origin classifies the sense, not the inventor. A field term can have a stricter local contract; a project label can build on established mathematics.</p>
        <dl class="glossary-classification">{"".join("<div><dt>"+esc(LABELS[k])+"</dt><dd>"+esc(v)+"</dd></div>" for k,v in load()["classification"].items())}</dl>
        <table class="glossary-totals" {ped.describe("glossary-origin")}><thead><tr><th scope="col">Origin</th><th scope="col">Entries</th><th scope="col">Matched</th></tr></thead><tbody>{"".join(stat(k) for k in LABELS)}</tbody></table>
        <p><strong>Scope:</strong> {audit["counts"]["projects"]} portfolio records, {audit["counts"]["demos"]} demonstrations, {audit["counts"]["help_topics"]} existing help topics and reviewed imported lab markup. Counts are concept entries, not percentages of words or proof coverage.</p>
        <p><strong>Collision:</strong> <a href="#term-psc-c1">PSC C1</a> concerns regional proximality; <a href="#term-mandelbrot-c1">Mandelbrot C1</a> concerns fiber separation. Never treat the unqualified label as interchangeable.</p>
        <p><strong>Review:</strong> {audit["counts"]["ambiguous_units"]} source units include an ambiguous alias; {audit["counts"]["review_candidates"]} residual candidate strings are listed in the audit for review. These are not automatic new terms or a completeness claim.</p>
        {audit_download}
      </details>
      <noscript><p>All definitions are available below; use your browser’s Find command if filters are unavailable.</p></noscript>
      <div class="glossary-terms">{"".join(rows)}</div>
      <button {ped.describe("glossary-search")} type="button" id="glossary-more" hidden>Show more definitions</button>
    </section>'''
