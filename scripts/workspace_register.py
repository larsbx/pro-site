"""Offline research register; upstream assertions remain source-attributed."""
from pathlib import Path
import hashlib, html, json, re, tomllib
import theorems as th
import pedagogy as ped
import portfolio_index as idx

ROOT = Path(__file__).resolve().parent.parent
SNAPSHOT = ROOT / "data/upstream/register-snapshot.json"
SHA = re.compile(r"^[0-9a-f]{40}$")
ID = re.compile(r"^[A-Za-z0-9][A-Za-z0-9_-]{0,119}$")

def require(ok, msg):
    if not ok:
        raise ValueError(msg)

def canonical(obj):
    return json.dumps(obj, ensure_ascii=False, indent=2, sort_keys=True)+"\n"

def blob_sha(raw):
    return hashlib.sha1(b"blob "+str(len(raw)).encode()+b"\0"+raw).hexdigest()

def source(repo, rev, path, sha):
    require(SHA.fullmatch(rev) and SHA.fullmatch(sha), "invalid source pin")
    require(re.fullmatch(r"larsbx/[A-Za-z0-9._-]+",repo) and re.fullmatch(r"[A-Za-z0-9_./-]+",path) and all(x not in ("", ".", "..") for x in path.split("/")), "invalid source path")
    return {"url":f"https://github.com/{repo}/blob/{rev}/{path}","revision":rev,"blob_sha":sha,"label":path}

def build(data, snapshot=None):
    if snapshot is None:
        snapshot=json.loads(SNAPSHOT.read_text())
    require(snapshot["version"]==1,"snapshot version")
    projects={p["id"]:p for p in data["projects"]}
    require(set(snapshot["repositories"])==set(projects),"snapshot coverage")
    mathematics=th.validate(data)
    by_project={pid:[r for r in mathematics["records"] if r["project"]==pid] for pid in projects}
    records={}
    edges=[]
    def add(r):
        require(r["id"] not in records,"duplicate record "+r["id"])
        require(r["sources"],"missing evidence "+r["id"])
        records[r["id"]]=r
    for pid,p in projects.items():
        c=p["contribution"]; s={x["id"]:x for x in p["sources"]}
        observed=snapshot["repositories"][pid]
        require(observed["repo"]==p["repo"] and observed["branch"]==p["source_branch"],"repository identity")
        head=observed.get("head")
        require(head is None or SHA.fullmatch(head),"invalid head")
        freshness="not checked" if not head else "reviewed revision" if head==p["revision"] else "upstream changed; review needed"
        base={"project":pid,"repository":p["repo"],"freshness":freshness}
        claim_titles={row["title"] for row in p["claims"] if row["kind"]=="theorem" and set(row["sources"]) & set(c["sources"])}
        related=[r["id"] for r in by_project[pid] if r["claim_title"] in claim_titles]
        add(dict(base,id="C-"+pid+"-selected",kind="contribution",title=c["title"],statement=p["highlight"],scope=p["scope_note"],status=c["kind"],novelty="Priority not established",theorem_ids=related,sources=[s[x] for x in c["sources"]]))
        add(dict(base,id="O-"+pid+"-next",kind="obligation",title="Reviewed next step",statement=p["next"],scope=p["boundary"],status="reviewed next step — closure not established",sources=[x for x in p["sources"] if "blob_sha" in x]))
        if pid=="pisot":
            for meta in mathematics["psc"].values():
                theorem=mathematics["by_id"][meta["theorem_id"]]
                record=dict(base,id=meta["id"],kind="contribution",title=theorem["title"],
                            statement=meta["summary"],scope=theorem["scope"],
                            status=th.STATUSES[theorem["proof_status"]][0],novelty=("Attributed external theorem, not a native contribution" if theorem["proof_status"]=="imported-lean" else "Candidate contribution; priority not established"),
                            theorem_ids=[theorem["id"]],sources=th.source_rows(theorem,mathematics["sources"]),
                            featured_rank=meta["featured_rank"])
                if record["id"]=="C-pisot-selected":
                    # Preserve the existing selected contribution ID, scope, and historical sources.
                    records[record["id"]].update(featured_rank=meta["featured_rank"])
                else:
                    add(record)
        for theorem in by_project[pid]:
            # Reviewed statements are not inferred implication edges or
            # status promotions from an upstream manifest.
            add(dict(base,id=theorem["id"],kind="theorem",title=theorem["title"],statement=th.statement_text(theorem),scope=theorem["scope"],status=th.STATUSES[theorem["proof_status"]][0],proof_status=theorem["proof_status"],novelty=("Attributed to Liu–Liu" if theorem["proof_status"]=="imported-lean" else "Priority not established"),sources=th.source_rows(theorem,mathematics["sources"])))
    for pid,observed in snapshot["repositories"].items():
        for bundle in observed.get("bundles",[]):
            rev=bundle["revision"]; path=bundle["path"]; sha=bundle["blob_sha"]; raw=bundle["raw"].encode()
            require(blob_sha(raw)==sha,"upstream bytes mismatch")
            require(rev==observed.get("head") or (observed.get("head") is None and rev==projects[pid]["revision"]),"bundle revision mismatch")
            src=source(observed["repo"],rev,path,sha)
            payload=tomllib.loads(raw.decode()) if path=="vizops/sources.toml" else json.loads(raw)
            if path=="docs/C1_claim_relationship_graph.json" and pid=="mandelbrot":
                require(payload["format"]=="finite typed relationship graph 1","native graph format")
                ids={}
                for n in payload["nodes"]:
                    require(ID.fullmatch(n["id"]) and n["id"] not in ids,"invalid graph node")
                    kind="context" if n["kind"]=="assumption_set" else "obligation" if n["provenance"]=="open" else "contribution"
                    rid="G-"+pid+"-c1-"+n["id"]
                    ids[n["id"]]=rid
                    add({"id":rid,"project":pid,"repository":observed["repo"],"kind":kind,"title":n["id"],"statement":n.get("statement",n["label"]),"scope":n.get("scope","Upstream declared assumption set"),"status":"Upstream: "+n["label"]+" ("+n["provenance"]+")","sources":[src],"freshness":"source reported; not independently replayed","novelty":"Priority not established"})
                for e in payload["edges"]:
                    edges.append({"from":ids[e["source"]],"to":ids[e["target"]],"type":e["type"],"note":e["use_site"]+"; "+e["provenance"],"source":src})
            elif path=="vizops/sources.toml" and pid=="math-vizops":
                require(payload["format"]=="vizops sources 1","vizops format")
                project_by_repo={p["repo"].lower():i for i,p in projects.items()}
                for category in ("scene","page"):
                    for n in payload.get(category,[]):
                        require(ID.fullmatch(n["id"]),"invalid visualization ID")
                        rid="V-"+category+"-"+n["id"]
                        add({"id":rid,"project":pid,"repository":observed["repo"],"kind":"contribution","title":n["title"],"statement":n["note"],"scope":"Visualization source contract; no new mathematical claim","status":"Upstream source contract","sources":[src],"freshness":"source reported; not independently replayed"})
                        inputs=[(n["repo"],n["path"])]+[tuple(x.split(":",1)) for x in n.get("also",[])]
                        for i,(repo,path_name) in enumerate(inputs):
                            require(repo.lower() in project_by_repo,"unregistered input repo")
                            origin=project_by_repo[repo.lower()]
                            # One stable ID per path, not per list position.
                            key=hashlib.sha256((repo+":"+path_name).encode()).hexdigest()[:20]
                            input_id="I-"+key
                            if input_id not in records:
                                add({"id":input_id,"project":origin,"repository":repo,"kind":"context","title":path_name,"statement":"Declared upstream input to math-vizops","scope":"Dependency declaration, not a verified upstream file or proof","status":"Declared source input","sources":[src],"freshness":"declared by consumer"})
                            edges.append({"from":input_id,"to":rid,"type":"artifact input","note":n["note"],"source":src})
            elif path=="docs/workspace-register.json":
                require(payload["version"]==1,"upstream register version")
                for n in payload["records"]:
                    require(ID.fullmatch(n["id"]) and n["kind"] in ("contribution","obligation"),"invalid manifest record")
                    rid="U-"+pid+"-"+n["id"]
                    add({"id":rid,"project":pid,"repository":observed["repo"],"kind":n["kind"],"title":n["title"],"statement":n["statement"],"scope":n["scope"],"status":"Upstream reported: "+n["status"],"sources":[src],"freshness":"source reported; not independently replayed","novelty":"Priority not established"})
                for e in payload.get("dependencies",[]):
                    edges.append({"from":e["from"],"to":e["to"],"type":"declared prerequisite","note":e["reason"],"source":src})
            else:
                raise ValueError("unsupported upstream bundle")
    seen=set()
    for r in records.values():
        require(all(t in records and records[t]["kind"]=="theorem" and records[t]["project"]==r["project"] for t in r.get("theorem_ids",[])),"unbound theorem reference")
    for e in edges:
        require(e["from"] in records and e["to"] in records and e["from"]!=e["to"],"dangling/self dependency")
        key=(e["from"],e["to"],e["type"])
        require(key not in seen,"duplicate dependency")
        seen.add(key)
    return {"version":1,"records":list(records.values()),"dependencies":edges}

def render(data, reg, *, standalone=False, dedicated=False):
    esc=lambda s:html.escape(str(s),quote=True)
    byid={r["id"]:r for r in reg["records"]}
    projects={p["id"]:p for p in data["projects"]}
    def title(r):
        return projects[r["project"]]["title"]+" — next step" if r["id"].startswith("O-") and r["title"]=="Reviewed next step" else r["title"]
    def attrs(r):
        return f'class="workspace-row" data-register-row data-kind="{esc(r["kind"])}" data-project="{esc(r["project"])}" data-freshness="{esc(r["freshness"])}" data-search="{esc(" ".join([r["id"],title(r),r["statement"],r["status"],projects[r["project"]]["title"]]))}"' if dedicated else ""
    def link(rid):
        return f'<a href="#{esc(rid)}">{esc(title(byid[rid]))} ({esc(rid)})</a>'
    def sources(rows):
        return " · ".join(f'<a href="{esc(s["url"])}">{esc(s["label"])}</a>' for s in rows)
    def item(r):
        if r["project"]=="pisot" and r["kind"] in {"contribution","theorem"} and (r["kind"]=="theorem" or r.get("theorem_ids")):
            tid=r["id"] if r["kind"]=="theorem" else r["theorem_ids"][0]
            theorem=th.bundle()["by_id"][tid]
            e=idx.lookup(idx.load_index(),"project","pisot")[2]
            href=("" if standalone else idx.href_for(e))+"#"+th.anchor(theorem)
            return (f'<details {attrs(r) if dedicated else "class=theorem-register-entry"} id="{esc(r["id"])}">'
                    f'<summary><strong>{esc(title(r))}</strong><span class="register-meta">Pisot substitution conjecture · {esc(r["status"])}</span></summary>'
                    f'<p><a href="{esc(href)}">Read contribution in 11.11</a></p></details>')
        if r["kind"]=="theorem":
            theorem=th.bundle()["by_id"][r["id"]]
            e=idx.lookup(idx.load_index(),"project",r["project"])[2]
            href=("" if standalone else idx.href_for(e))+"#"+th.anchor(theorem)
            return (f'<details {attrs(r) if dedicated else 'class="theorem-register-entry"'} id="{esc(r["id"])}"><summary><strong>{esc(title(r))}</strong><span class="register-meta">{esc(projects[r["project"]]["title"])} · {esc(r["status"])} · {esc(r["freshness"])}</span></summary>'
                    f'<p><code>{esc(r["id"])}</code> · {esc(r["freshness"])} · <a href="{esc(href)}">Project record</a></p>'
                    +th.render(theorem,ident="register-"+r["id"],heading="h3")+'</details>')
        incoming=[e for e in reg["dependencies"] if e["to"]==r["id"]]
        outgoing=[e for e in reg["dependencies"] if e["from"]==r["id"]]
        def edge(e,endpoint):
            return f'<li>{link(e[endpoint])} — {esc(e["type"])}: {esc(e["note"])} · {sources([e["source"]])}</li>'
        deps=("<p>Incoming relationships</p><ul>"+"".join(edge(e,"from") for e in incoming)+"</ul>") if incoming else ""
        deps+=("<p>Outgoing relationships</p><ul>"+"".join(edge(e,"to") for e in outgoing)+"</ul>") if outgoing else ""
        if not deps: deps="<p>No explicit dependency edge recorded.</p>"
        related=r.get("theorem_ids",[])
        theorem_links=('<div class="theorem-related"><strong>Mathematical statements:</strong>'+"".join(f'<a href="#{esc(t)}">{esc(byid[t]["title"])}</a>' for t in related)+'</div>') if related else ""
        statement=r["statement"]
        brief=statement if len(statement)<=240 else statement[:237].rsplit(" ",1)[0]+"…"
        project_url=(("#project-"+r["project"]) if standalone else idx.href_for(idx.lookup(idx.load_index(),"project",r["project"])[2]))
        preview=(f'<span class="register-preview">{esc(brief)}</span><span class="register-meta">{esc(projects[r["project"]]["title"])} · {esc(r["status"])} · {esc(r["freshness"])} · {len(incoming)} recorded incoming relationships</span>' if dedicated else f' · {esc(r["project"])} · {esc(r["status"])}')
        return f'<details {attrs(r)} id="{esc(r["id"])}"><summary><strong>{esc(title(r))}</strong>{preview}</summary><p><code>{esc(r["id"])}</code> · {esc(r["freshness"])}</p><p>{esc(r["statement"])}</p>{theorem_links}<p><strong>Scope / acceptance boundary:</strong> {esc(r["scope"])}</p><p><a href="{esc(project_url)}">Project record</a> · <a href="#{esc(r["id"])}">Permalink</a></p><p>{esc(r.get("novelty","No priority claim"))}</p>{deps}<p>Evidence: {sources(r["sources"])}</p></details>'
    sections=[]
    for kind,heading in [("contribution","Contribution register"),("theorem","Theorem register"),("obligation","Proof obligation & next-step register"),("context","Source inputs and assumption sets")]:
        rows=[r for r in reg["records"] if r["kind"]==kind]
        if dedicated:
            sections.append(f'<section class="register-section" data-register-section="{kind}" id="{kind}-register"><h2>{heading} ({len(rows)})</h2>'+''.join(item(r) for r in rows)+'</section>')
        else:
            sections.append(f'<section id="{kind}-register"><h2>{heading} ({len(rows)})</h2>'+('<details open>' if kind=="theorem" else '<details>')+'<summary>Browse records</summary>'+ "".join(item(r) for r in rows)+"</details></section>")
    if dedicated:
        options=''.join(f'<option value="{esc(pid)}">{esc(p["title"])}</option>' for pid,p in projects.items())
        kindoptions=''.join(f'<option value="{kind}">{label}</option>' for kind,label in [('obligation','Next steps'),('contribution','Contributions'),('theorem','Theorems'),('context','Source inputs / assumptions')])
        freshoptions=''.join(f'<option>{esc(f)}</option>' for f in sorted({r['freshness'] for r in reg['records']}))
        return ('<section id="workspace-register" class="workspace-register"><h1>Research registers</h1><p class="small">Source-attributed records. Next steps include engineering and mathematical obligations; no implied proof closure or historical priority.</p>'
                f'<div {ped.describe("register-search")} class="register-filters" id="register-filters" hidden><label for="register-query">Find a record<input id="register-query" type="search" placeholder="Title, ID or subject"></label>'
                '<label for="register-kind">Record type<select id="register-kind"><option value="all">All records</option>'+kindoptions+'</select></label>'
                '<label for="register-project">Project<select id="register-project"><option value="all">All projects</option>'+options+'</select></label>'
                '<label for="register-freshness">Source freshness<select id="register-freshness"><option value="all">All states</option>'+freshoptions+'</select></label>'
                f'<div class="ped-inline"><button type="button" id="register-reset">Reset</button>{ped.trigger("register-search")}</div></div><p role="status" id="register-count" aria-live="polite" hidden></p>'
                +''.join(sections)+f'<button {ped.describe("register-search")} id="register-more" type="button" hidden>Show more records</button></section>')
    return '<section id="workspace-register"><details><summary><strong>Workspace registers</strong></summary><p>Reviewed catalogue entries and upstream-reported records. A next step is not necessarily a mathematical proof obligation. The theorem register displays scoped statements; Lean evidence and its limits are available on demand. Incoming edges retain upstream relationship types; only declared prerequisites or implicative edges indicate dependencies, not established proofs. Novelty and closure require independent review.</p><p><a href="#contribution-register">Contributions</a> · <a href="#theorem-register">Theorems</a> · <a href="#obligation-register">Obligations</a></p>'+"".join(sections)+"</details></section>"
