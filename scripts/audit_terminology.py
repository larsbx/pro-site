#!/usr/bin/env python3
"""Deterministic lexical audit of the portfolio's authored and imported copy.

This is a review aid, not NLP, historical etymology, or a proof that every
upstream source symbol has been classified. It never consults the network.
"""
from __future__ import annotations
import argparse
from collections import Counter, defaultdict
import csv
from hashlib import sha256
from html.parser import HTMLParser
import io
import json
from pathlib import Path
import re
from unicodedata import normalize

import glossary as gl
import portfolio_index as idx
import normalization as norm

ROOT=gl.ROOT
REVIEW=ROOT/"data/glossary-review.json"

class HumanText(HTMLParser):
    """Extract visible-markup sentences and accessibility labels, not scripts."""
    def __init__(self,text):
        super().__init__(convert_charrefs=True); self.skip=[];self.values=[];self.feed(text)
    def handle_starttag(self,tag,attrs):
        if tag in {"script","style","template"}:self.skip.append(tag)
        if self.skip:return
        for k,v in attrs:
            if k in {"title","aria-label","alt","placeholder"} and v and len(v)<1000:self.values.append(v)
    def handle_endtag(self,tag):
        if self.skip and self.skip[-1]==tag:self.skip.pop()
    def handle_data(self,text):
        if not self.skip:
            text=" ".join(text.split())
            if text and len(text)<4000:self.values.append(text)

def corpus():
    units=[]
    def add(where,value,projects=()):
        if isinstance(value,str) and value.strip():
            units.append((where,value,tuple(projects)))
    data=json.loads((ROOT/"data/projects.json").read_text())
    for p in data["projects"]:
        pid=p["id"];where="project/"+pid;ctx=(pid,)
        for field in ("title","deck","highlight","scope_note","boundary","next"):
            add(where+"/"+field,p[field],ctx)
        add(where+"/contribution",p["contribution"]["title"],ctx)
        for field in ("overview","stack"):
            for i,item in enumerate(p[field]):add(f"{where}/{field}/{i+1}",item,ctx)
        for i,c in enumerate(p["claims"]):
            for field in ("title","text"):add(f"{where}/claim/{i+1}/{field}",c[field],ctx)
        for s in p["sources"]:
            for field in ("label","note"):add(f"{where}/source/{s['id']}/{field}",s[field],ctx)
    # The canonical tangle taxonomy is authored research exposition.
    taxonomy=json.loads((ROOT/"data/tangle-typology.json").read_text())
    context=(taxonomy["project"],)
    for axis in taxonomy["axes"]:
        where="typology/"+axis["id"]
        for key in ("title","what","why","scope"):
            add(where+"/"+key,axis[key],context)
        for i,cls in enumerate(axis["classes"]):
            add(where+"/class/"+str(i+1),cls,context)
    for i,row in enumerate(taxonomy["counting"]):
        for key in ("type","size","count","growth"):
            add("typology/counting/"+str(i+1)+"/"+key,row[key],context)
    for key,check in taxonomy["checks"].items():
        add("typology/prediction/"+key+"/question",check["question"],context)
        add("typology/prediction/"+key+"/answer",check["answer"],context)
    for key,note in json.loads((ROOT/"data/theorem-exposition.json").read_text()).items():
        if key.startswith("T-arborescent-tangles-"):
            add("typology/theorem/"+key+"/lead",note["lead"],context)
            add("typology/theorem/"+key+"/idea",note["idea"],context)
            for i,step in enumerate(note["steps"]):
                add("typology/theorem/"+key+f"/step/{i}/title",step["title"],context)
                add("typology/theorem/"+key+f"/step/{i}/text",step["text"],context)
    for a,c,e in idx.entries(idx.load_index()):
        # The generated glossary must not attest to its own terminology.
        if e["target"]=="glossary" or e["kind"]=="project":continue
        ctx=gl.DEMO_PROJECTS.get(e["target"],())
        for field in ("title","description"):add(f"index/{e['id']}/{field}",e[field],ctx)
    for table in ("categories","maturities","claim_kinds"):
        for i,entry in enumerate(data[table]):
            for field,value in entry.items():
                if field!="id":add(f"policy/{table}/{i+1}/{field}",value)
    topics=json.loads((ROOT/"assets/pedagogy.json").read_text())
    for key,t in topics.items():
        if key.startswith("glossary-"):continue
        for field in ("title","what","why"):add(f"help/{key}/{field}",t[field],gl.topic_projects(key))
    # The methodology guide is authored content, not a self-attestation by the glossary.
    for pid,method,how,limit,_ in norm.CASES:
        for field,value in (("method",method),("how",how),("limit",limit)):
            add(f"normalization/{pid}/{field}",value,(pid,))
    guide=norm.render_section(data,idx.load_index())
    general=re.sub(r'<ul class="normalization-cases">.*?</ul>',"",guide,flags=re.S)
    for i,value in enumerate(HumanText(general).values):
        add(f"normalization/guide/{i+1}",value)
    raw={
        "demos/fold-lab.html":("fujimoto",),
        "demos/mechanical-metamaterials.html":("fujimoto",),
        "demos/gridlock-city.html":("traffic",),
        "src/components/islands/torus-view.html":("pisot",),
    }
    for path,ctx in raw.items():
        for i,t in enumerate(HumanText((ROOT/path).read_text()).values):
            add(f"imported/{path}/{i+1}",t,ctx)
    # Reviewed preview captions and alt text, without reading embedded SVG
    # paths as lexical strings.
    for v in json.loads((ROOT/"data/visual-previews.json").read_text())["previews"]:
        for field in ("title","alt","scope"):add(f"visual/{v['id']}/{field}",v.get(field),gl.DEMO_PROJECTS[v["id"]])
    return units

# Deliberately a heuristic: technical-looking unclassified tokens, not
# arbitrary ordinary vocabulary. The residual is kept, rather than invented.
CANDIDATE=re.compile(r"(?<![\w.])(?:[A-Z][A-Z0-9]{1,10}|[A-Z][0-9]{1,4}[a-z]?|[a-z]+(?:[A-Z][A-Za-z0-9]+)+|[A-Za-z]+(?:_[A-Za-z0-9]+)+)(?![\w.])")

def digest(obj):
    return sha256(json.dumps(obj,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()).hexdigest()

def audit():
    units=corpus(); observed=defaultdict(lambda:{"units":0,"occurrences":0,"projects":set(),"examples":[]})
    collisions=defaultdict(lambda:{"units":set(),"examples":[],"candidates":set()})
    residual=defaultdict(lambda:{"units":set(),"examples":[]})
    project_terms=defaultdict(set); aliases,_=gl.alias_index()
    by_id=gl.by_id()
    for where,text,ctx in units:
        matched=set();covered=[]
        for m,ids in gl.scan(text,ctx):
            if len(ids)==1:
                term=ids[0];covered.append(m.span())
                record=observed[term];record["occurrences"]+=1
                if term not in matched:
                    record["units"]+=1
                    if len(record["examples"])<4:record["examples"].append({"unit":where,"surface":m.group(),"excerpt":text[:300]})
                matched.add(term);record["projects"].update(ctx)
                for p in ctx:project_terms[p].add(term)
            elif len(aliases[m.group().casefold()])>1 and (len(ids)>1 or not ctx):
                rec=collisions[m.group().casefold()]
                rec["units"].add(where);rec["candidates"].update(ids or aliases[m.group().casefold()])
                if len(rec["examples"])<5:rec["examples"].append({"unit":where,"surface":m.group(),"excerpt":text[:240]})
        for m in CANDIDATE.finditer(text):
            if any(x<=m.start() and m.end()<=y for x,y in covered):continue
            key=m.group(); rec=residual[key];rec["units"].add(where)
            if len(rec["examples"])<3:rec["examples"].append({"unit":where,"excerpt":text[:240]})
    for r in observed.values():r["projects"]=sorted(r["projects"])
    ambiguous={k:{"units":len(v["units"]),"candidates":sorted(v["candidates"]),"examples":v["examples"]} for k,v in sorted(collisions.items())}
    dispositions=json.loads(REVIEW.read_text()) if REVIEW.exists() else {}
    candidates={k:{"units":len(v["units"]),"disposition":dispositions.get(k,"Unresolved: inspect contextual usage before defining or classifying."),"examples":v["examples"]} for k,v in sorted(residual.items())}
    per_project={p["id"]:dict(sorted(Counter(by_id[i]["origin"] for i in project_terms[p["id"]]).items()))
                 for p in json.loads((ROOT/"data/projects.json").read_text())["projects"]}
    n_topics=len({u.split("/")[1] for u,_,_ in units if u.startswith("help/")})
    output={
        "schema_version":1,"as_of":gl.load()["review_date"],
        "portfolio_base":gl.load()["portfolio_base"],"prior_help_tree":gl.load()["pedagogy_base_tree"],
        "corpus_sha256":digest(units),"glossary_sha256":sha256(gl.CATALOG.read_bytes()).hexdigest(),
        "scope":"Portfolio records (including evidence/source prose, the tangle taxonomy and its reviewed argument guides), index/demo descriptions, maturity policy, compact project captions, the normalization methodology guide, existing What/Why help, static markup and accessibility attributes of 4 imported views, and generated visual captions. Excludes this glossary's own text, scripts, CSS, generated dynamic values, and other repositories' full source trees.",
        "method":"Longest non-overlapping lexical match (case-insensitive for prose, case-preserving for uppercase identifiers) with explicit project-context resolution. Ambiguous matches remain unassigned. Overlapping concept groups, translations, plural variants and unlisted synonyms may be missed; occurrence counts are diagnostic, not a complete census.",
        "counts":{
            "projects":len(per_project),"demos":len(gl.DEMO_PROJECTS),"help_topics":n_topics,"source_units":len(units),
            "entries":len(by_id),"observed":len(observed),"background":len(by_id)-len(observed),
            "entries_by_origin":dict(sorted(Counter(e["origin"] for e in by_id.values()).items())),
            "observed_by_origin":dict(sorted(Counter(by_id[i]["origin"] for i in observed).items())),
            "ambiguous_units":len(set().union(*(v["units"] for v in collisions.values()))),
            "review_candidates":len(candidates),
            "unresolved_candidates":sum(v["disposition"].startswith("Unresolved:") for v in candidates.values()),
        },
        "project_observed_by_origin":per_project,
        "project_observed_terms":{p:sorted(project_terms[p]) for p in per_project},
        "observed":dict(sorted(observed.items())),
        "alias_collisions":{k:sorted(v) for k,v in sorted(aliases.items()) if len(v)>1},
        "ambiguous_matches":ambiguous,
        "residual_candidates":candidates,
        "limitations":["Source references attest to usage, not original coinage or ownership.",
                       "Entries can group closely related concepts; percentages are not percentages of words.",
                       "Unmatched entries may be useful background definitions or non-exact lexical matches.",
                       "Context filters show declared relevance as well as matches; project counts use matched units only.",
                       "No current proof, physical safety, legal authority, settlement, or numerical-to-exact inference is introduced."],
    }
    return output

def render_csv(report):
    b=io.StringIO(newline="");w=csv.writer(b,lineterminator="\n")
    w.writerow(["id","term","origin","domain","aliases","definition","portfolio_use","declared_projects","observed_projects","matched_units","matched_occurrences","field_references","local_references"])
    sources=gl.load()["sources"]
    def refs(ids):return "; ".join(sources[i].get("url",sources[i]["title"]) for i in ids)
    for e in gl.load()["entries"]:
        obs=report["observed"].get(e["id"],{})
        w.writerow([e["id"],e["term"],e["origin"],e["domain"],"; ".join(e["aliases"]),e["definition"],e["portfolio_use"],"; ".join(e["projects"]),"; ".join(obs.get("projects",[])),obs.get("units",0),obs.get("occurrences",0),refs(e["field_sources"]),refs(e["local_sources"])])
    return b.getvalue()

def report_md(r):
    c=r["counts"];label=gl.LABELS
    lines=["# Portfolio terminology audit","",f"Reviewed {r['as_of']} · public portfolio base `{r['portfolio_base']}`. The local pedagogical proposal is included; this is not an upstream repository-wide census.",
           "", "## Scope and method","",r["scope"],"",r["method"],"",
           f"{c['source_units']} source units across {c['projects']} projects, {c['demos']} demonstrations and {c['help_topics']} original help topics. {c['entries']} glossary entries: {c['observed']} uniquely matched, {c['background']} supporting/background.",
           "","| Classification | All entries | Matched entries |","|---|---:|---:|"]
    for k,v in label.items():lines.append(f"| {v} | {c['entries_by_origin'].get(k,0)} | {c['observed_by_origin'].get(k,0)} |")
    lines+=["","## Project-by-project observed terminology","","Counts are distinct matched entries per project context; a shared entry can occur in multiple projects.","",
            "| Project | Field | Specialized | Project-defined | External | Review | Total |","|---|---:|---:|---:|---:|---:|---:|"]
    for p,counts in r["project_observed_by_origin"].items():
        lines.append(f"| {p} | "+" | ".join(str(counts.get(k,0)) for k in label)+f" | {sum(counts.values())} |")
    lines+=["","## Project-specific labels actually matched","",
            "These are local label/notation/contract entries, not a claim that the underlying concepts are novel. The CSV carries the definition, local context, and independent/pinned references for each entry.",""]
    for project,ids in r["project_observed_terms"].items():
        labels=[gl.by_id()[i]["term"] for i in ids if gl.by_id()[i]["origin"]=="project"]
        lines.append(f"- **{project}**: "+("; ".join(labels) if labels else "No uniquely matched project-defined entry in this corpus."))
    lines+=["","## Important ambiguity and boundary findings","",
            "- **PSC.C1 vs Mandelbrot.C1:** the former is the regional-proximality foundation; the latter is the fiber-separation objective. PSC.C1 is a sourced supporting entry here, not a literal match in the reviewed portfolio copy. Namespace these in cross-project prose, without renaming source symbols.",
            "- **Fiber, density, trace, substitution:** shared spellings need domain-qualified senses. The matcher never picks the first candidate arbitrarily.",
            "- **Certificate / proof / receipt / authority:** deterministic finite replay, formal theorems and historical verification records are different evidence types. Verification alone does not confer authority.",
            "- **Ray atlas:** exact rational labels, enumerated incidence and separator data, recorded checks, and numerical positions or traces must stay distinct.",
            "- **Commercial set-off, discharge and settlement:** distinguish obligation accounting from an external transfer; no legally operative outcome is inferred.",
            "- **Fujimoto:** static fold coordinates and local order/gluing witnesses do not establish continuous motion, non-local overlap clearance or structural performance.",
            "", "## Alias collisions in the registry", "",
            "| Surface | Qualified entries |","|---|---|"]
    for alias,ids in r["alias_collisions"].items():
        lines.append("| "+alias+" | "+"; ".join(gl.by_id()[i]["term"] for i in ids)+" |")
    lines+=["",f"{c['ambiguous_units']} corpus units have an unresolved contextual alias match. See `terminology-audit.json` for examples and candidates.",
            "", "## Residual candidate review", "",
            f"{c['review_candidates']} technical-looking strings; {c['unresolved_candidates']} require further owner/source review. The heuristic is intentionally conservative: ordinary abbreviations and label fragments are not automatically glossary terms.",
            "", "| Candidate | Source units | Disposition | First location |","|---|---:|---|---|"]
    for key,v in r["residual_candidates"].items():
        lines.append("| "+key.replace("|","\\|")+f" | {v['units']} | "+v["disposition"].replace("|","\\|")+" | "+v["examples"][0]["unit"]+" |")
    lines+=["","## Governance recommendation","",
            "1. Reuse a disciplinary definition when an independent reference supports it; add the exact local qualification rather than silently redefining a standard term.",
            "2. For locally named labels or identifiers, record the owning project, a pinned defining source, the exact contract and limitations. Do not assert novelty merely because an independent reference was not found.",
            "3. Namespace homonyms in cross-project prose (for example PSC.C1 and Mandelbrot.C1). Link first use to the relevant definition.",
            "4. Review the residual queue and changed terms whenever a project record, demonstration or pedagogical topic changes. A source-bound glossary is a maintained interface, not a one-time word list.",
            "5. Maintain distinct evidence labels for exact arithmetic, finite enumeration, numerical diagnostics, formal proofs, test receipts, and authority.",
            "", "## Limitations","",*("- "+s for s in r["limitations"]),"",
            f"Corpus digest: `{r['corpus_sha256']}`",f"Glossary digest: `{r['glossary_sha256']}`",""]
    return "\n".join(lines)

def products():
    r=audit()
    return {ROOT/"data/terminology-audit.json":json.dumps(r,ensure_ascii=False,indent=2)+"\n",
            ROOT/"data/glossary.csv":render_csv(r), ROOT/"docs/terminology-audit.md":report_md(r)}

if __name__=="__main__":
    p=argparse.ArgumentParser(description=__doc__);p.add_argument("--check",action="store_true");a=p.parse_args()
    for path,content in products().items():
        if a.check:
            if not path.exists() or path.read_text()!=content:raise SystemExit("Stale terminology audit: "+str(path))
        else:
            path.parent.mkdir(parents=True,exist_ok=True);path.write_text(content,encoding="utf-8")
    print(json.dumps(audit()["counts"],ensure_ascii=False))
