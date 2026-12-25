"""Acceptance checks for the active reading renderer and canonical routes."""
from pathlib import Path
from collections import Counter
from html.parser import HTMLParser
import json,sys
import reading_site as r
import reading_expositions as ex
import research_updates as updates
import tangle_typology
import twist_catalogue
import isnad_surfaces
import visuals
import folding_book
import build,portfolio_index as idx,theorems as th,research_papers as papers,pedagogy as ped
from verify_pedagogy import Document

ROOT=Path(__file__).resolve().parents[1]
def check(root):
    data=build.load_catalog();index=idx.load_index();b=th.bundle()
    def doc(path):return Document((root/path).read_text())
    def nodes_with(d,key,value=None):
        return [n for n in d.nodes if key in n.a and (value is None or n.a[key]==value)]
    def all_anchors(d):return [n.a["id"] for n in d.nodes if "id" in n.a]
    def class_nodes(d,name):return [n for n in d.nodes if name in n.classes]
    main=doc("index.html")
    assert [n.text() for n in main.nodes if n.tag=="h1"]==["Expositions","Formalized Islamic Sciences","Mathematics","Pedagogy","Visuals"]
    assert [n.text() for n in main.nodes if n.tag=="h2"]==sorted([label for label,_ in r.MATHEMATICS],key=str.casefold)
    assert not any(n.tag in ("header","footer","p") for n in main.nodes)
    assert [n.a.get("aria-label") for n in main.nodes if n.tag=="nav"]==["Index"]
    assert len([n for n in main.nodes if n.tag=="nav"])==1
    by=r.project_data(data)
    plans=ex.load_plans(r.AREAS)
    expected=[ex.path(e) for e in ex.load()]+[ex.plan_path(x) for x in plans]+[r.route(index,p) for p in sorted(r.ISLAMIC_SCIENCES,key=lambda p:r.reading_title(by,p).casefold())]+[r.route(index,p) for _,names in sorted(r.MATHEMATICS,key=lambda item:item[0].casefold()) for p in sorted(names,key=lambda p:r.reading_title(by,p).casefold())]+[r.route(index,p) for p in sorted(r.PEDAGOGY,key=lambda p:r.reading_title(by,p).casefold())]+[visuals.PATH,folding_book.PATH]
    hrefs=[n.a["href"] for n in main.nodes if n.tag=="a"]
    # Hosted rewrite removes .html; the hierarchy and membership are invariant.
    canonical=lambda u:u.removesuffix(".html").removeprefix("/")
    assert list(map(canonical,hrefs))==list(map(canonical,expected)),hrefs
    assert len(set(hrefs))==len(hrefs)
    assert not any(n.tag in ("img","svg","details","button","input","footer") for n in main.nodes)
    islamic=nodes_with(main,"id","formalized-islamic-sciences")[0]
    assert [n.text() for n in main.nodes if n.tag=="a" and islamic in list(n.parents())]==["Isnad Atlas and Chronicle","Taymiyyan logic","Usul al-Fiqh Deontic Circuits"]
    isnad_surfaces.verify(ROOT,staged=root)
    for exposition in ex.load():
        d=doc(ex.path(exposition))
        assert [n.text() for n in d.nodes if n.tag=="h1"]==[exposition["title"]]
        topics=class_nodes(d,"exposition-topic")
        assert [n.a["id"] for n in topics]==[t["id"] for t in exposition["topics"]]
        assert len(class_nodes(d,"exposition-check"))==len(topics)+1
        assert not nodes_with(d,"data-theorem-statement"),"exposition duplicates canonical theorem statements"
        for t,n in zip(exposition["topics"],topics):
            topic_links=[x for x in d.nodes if x.tag=="a" and n in list(x.parents())]
            links=[x.a["href"] for x in topic_links if any("source-line" in p.classes for p in x.parents())]
            extras=[x.a["href"] for x in topic_links if not any("source-line" in p.classes for p in x.parents())]
            if t["figure"]=="renewal-witness":assert "../data/psc-renewal-nonunit.jsonl" in extras
            elif t["figure"]=="renewal-saturation":assert "../data/psc-renewal-replay.json" in extras
            elif t["figure"]=="renewal-ranks":
                assert all("../data/psc-renewal-"+name+".jsonl" in extras for name in ("nonunit","tribonacci","identity"))
                assert "../data/psc-renewal-replay.json" in extras
                assert any("/blob/dfc13b113f60560320f0aa0245b216c072be72e2/" in u for u in extras)
                assert any("/blob/50113f2a02e14edd4bc5a9573eb54ec2651405a9/" in u for u in extras)
            elif t["id"]=="frontier":
                assert all(any(u.endswith(suffix) for u in extras) for suffix in ("/issues/44","/issues/46","/pull/733","/actions/runs/49431355890","/actions/runs/49431355526","/actions/runs/49431355627","/commit/524c41fa4ced0cb2951faa54dccf8d5a879ffd26"))
                assert "37 named standard-only receipts" in n.text() and "46 applicable workflows passed" in n.text()
                assert "Open #44 / P0.2" in n.text() and "Open #46" in n.text()
                assert any("/tree/c563da3cfb34c6d5f92a43ef54308b0029b3ff4e/" in u for u in extras)
            elif t.get("lean"):
                u=exposition["upstream"]
                assert extras==[f'https://github.com/{u["repository"]}/blob/{u["revision"]}/{r["path"]}#L{r["line"]}' for r in t["lean"]],(t["id"],extras)
            else:assert not extras,(t["id"],extras)
            assert [u.split("#")[-1] for u in links]==["theorem-T-"+exposition["project"]+"-"+k for k in t["theorems"]]
        boundary=nodes_with(d,"data-exposition-boundary","true")
        assert len(boundary)==1 and boundary[0].text()==exposition["boundary"]
        assert bool(nodes_with(d,"data-exposition-status","draft"))==(exposition["status"]=="draft"),exposition["id"]
        figures=[n.a["data-psc-animation"] for n in nodes_with(d,"data-psc-animation")]
        assert figures==[t["figure"] for t in exposition["topics"] if t["figure"]],exposition["id"]

    # Outlines: one per area, marked as such, citing but never restating theorems.
    assert {x["area"] for x in plans}==set(r.AREAS) and len(plans)==len(r.AREAS)
    for plan in plans:
        d=doc(ex.plan_path(plan))
        assert [n.text() for n in d.nodes if n.tag=="h1"]==[plan["title"]]
        assert nodes_with(d,"data-exposition-status","outline") and class_nodes(d,"plan-status")
        assert [n.a["data-plan-section"] for n in nodes_with(d,"data-plan-section")]==[s["id"] for s in plan["sections"]]
        assert not nodes_with(d,"data-theorem-statement"),"outline duplicates canonical theorem statements"
        cited=[n.a["href"].split("#")[-1] for n in d.nodes if n.tag=="a" and "#theorem-" in n.a.get("href","")]
        assert cited==["theorem-"+t for s in plan["sections"] for t in s["theorems"]],plan["id"]
    review=updates.validate(data)
    observed_updates=[]
    all_statements=[];islands=Counter();paper_count=0
    for pid in r.ACTIVE:
        d=doc(r.project_path(index,pid))
        assert len([n for n in d.nodes if n.tag=="h1"])==1,pid
        assert len(nodes_with(d,"data-main-result"))==1,pid
        intro=class_nodes(d,"project-intro")
        assert len(intro)==1 and d.nodes.index(intro[0])<d.nodes.index(nodes_with(d,"data-main-result")[0]),pid
        assert len([n for n in d.nodes if n.tag=="nav"])==1,pid
        assert not any(n.tag=="dialog" or "data-ped-help" in n.a or "data-journal-open" in n.a for n in d.nodes),pid
        assert not any(n.tag=="footer" for n in d.nodes),pid
        latest=nodes_with(d,"id","project-updates")
        recent=review["sections"].get(pid)
        assert len(latest)==int(recent is not None),pid
        if recent:
            assert latest[0].a["data-reviewed-head"]==recent["head"],pid
            rows=nodes_with(d,"data-research-update")
            assert [x.a["data-research-update"] for x in rows]==recent["claims"],pid
            assert all(latest[0] in list(x.parents()) for x in rows),pid
            observed_updates.append(pid)
        statements=nodes_with(d,"data-theorem-statement")
        expect=[x for x in b["records"] if x["project"]==pid]
        assert {n.a["data-theorem-statement"] for n in statements}=={x["id"] for x in expect},pid
        assert len(statements)==len(expect),pid
        for n in statements:
            tid=n.a["data-theorem-statement"];row=b["by_id"][tid]
            descendants=[x for x in d.nodes if n in list(x.parents())]
            leads=[x for x in descendants if x.a.get("data-exposition-role")=="lead"]
            ideas=[x for x in descendants if x.a.get("data-exposition-role")=="idea"]
            statement=next(x for x in descendants if "statement" in x.classes)
            assert len(leads)==len(ideas)==1 and descendants.index(leads[0])<descendants.index(statement)<descendants.index(ideas[0]),tid
            assert leads[0].text()==b["notes"][tid]["lead"] and b["notes"][tid]["idea"] in ideas[0].text(),tid
            ann=[x.text() for x in descendants if x.tag=="annotation"]
            # Match MathML annotations to every exact authored TeX expression.
            expressions=[]
            for block in row["statement"]:
                if "display" in block:expressions.append(block["display"])
                else:expressions.extend(v for i,v in enumerate(th.split_text(block["text"])) if i%2)
            assert ann==expressions,(tid,ann,expressions)
            if row["lean"]:
                local=(root/r.proof_excerpt_name(row)).read_text()
                for ref in row["lean"]:
                    s=b["sources"][ref["source"]]
                    assert th.excerpt(s,ref) in local and s["revision"] in local and s["blob_sha"] in local,tid
            all_statements.append(tid)
        for n in nodes_with(d,"data-live-demo"):
            islands[n.a["data-live-demo"]]+=1
        paper=nodes_with(d,"data-paper-theorem");paper_count+=len(paper)
        if paper:
            assert pid=="pisot" and len(paper)==1 and paper[0].a["data-paper-theorem"]=="T-pisot-family-spectrum"
            assert "draft; independent review pending" in paper[0].text()
            theorem=next(n for n in statements if n.a["data-theorem-statement"]=="T-pisot-family-spectrum")
            assert theorem.parent is paper[0].parent
            assert theorem.parent.children[theorem.parent.children.index(theorem)+1] is paper[0]
        if pid=="isnad-graph":
            refs=[n.a["href"] for n in d.nodes if n.tag=="a" and n.a.get("href","").find("/demos/isnad-")>=0]
            assert [x.rsplit("/",1)[-1].removesuffix(".html") for x in refs]==["isnad-atlas","isnad-chronicle"],refs
        if pid=="ida":
            assert [n.text() for n in d.nodes if n.tag=="h1"]==["Usul al-Fiqh Deontic Circuits"]
            titles={n.text() for n in d.nodes if n.tag=="h3"}
            assert {"Source-bound deontic circuits","Typed uṣūl judgments and qawāʿid","Categorical semantics","Islamic Deontic Algebra (IDA)","Ḥadīth evidence and defeasible reasoning","Case workbench","Finite-field representation experiments"}<=titles
        if pid=="pisot":
            assert len(statements)==18 and len(class_nodes(d,"proof-route"))==5
            assert len([n for n in d.nodes if n.tag=="a" and n.a.get("href","").removesuffix(".html").endswith("/expositions/psc")])==1
        if pid==twist_catalogue.PROJECT:
            grid=[n for n in d.nodes if n.a.get("id")=="twist-catalogue"]
            cells=[n for n in d.nodes if n.tag=="td" and grid[0] in list(n.parents())]
            assert len(grid)==1 and len(cells)==len(twist_catalogue.FAMILIES)*len(twist_catalogue.load()["finishes"])
        if pid==tangle_typology.PROJECT:
            axes=nodes_with(d,"data-tangle-axis")
            assert [x.a["data-tangle-axis"] for x in axes]==list(tangle_typology.AXIS_IDS)
            taxonomy=nodes_with(d,"data-tangle-taxonomy")[0]
            assert d.nodes.index(taxonomy)<d.nodes.index(nodes_with(d,"id","project-result")[0])
            assert [x.a["data-tangle-figure"] for x in nodes_with(d,"data-tangle-figure")]==list(tangle_typology.FIGURE_IDS)
            for fig in nodes_with(d,"data-tangle-figure"):
                assert len([x for x in d.nodes if "data-tangle-help" in x.a and fig in list(x.parents())])==1
            checks=nodes_with(d,"data-tangle-check")
            assert [x.a["data-tangle-check"] for x in checks]==list(tangle_typology.FIGURE_IDS)
            assert all(x.tag=="details" and "open" not in x.a for x in checks)
            assert d.nodes.index(nodes_with(d,"data-tangle-figure","association-word")[0])<d.nodes.index(nodes_with(d,"data-main-result")[0])
            proofs=nodes_with(d,"data-exposition-proof")
            assert [x.a["data-exposition-proof"] for x in proofs]==[x.a["data-theorem-statement"] for x in statements]
            assert all(x.tag=="details" and "open" not in x.a for x in proofs)
            for n in statements:
                rid=n.a["data-theorem-statement"]
                descendants=[x for x in d.nodes if n in list(x.parents())]
                guide=next(x for x in descendants if x.a.get("data-exposition-proof")==rid)
                idea=next(x for x in descendants if x.a.get("data-exposition-role")=="idea")
                scope=next(x for x in descendants if "scope" in x.classes and x.parent is n)
                assert descendants.index(idea)<descendants.index(guide)<descendants.index(scope)
                assert [x.text() for x in d.nodes if x.tag=="li" and guide in list(x.parents())]==[
                    step["title"]+". "+step["text"] for step in b["notes"][rid]["steps"]]
                lean=[x for x in descendants if x.a.get("data-exposition-lean")==rid]
                assert len(lean)==bool(b["by_id"][rid]["lean"])
                if lean:
                    codes=[x.text() for x in descendants if x.tag=="code" and lean[0] in list(x.parents()) and x.parent.tag=="pre"]
                    assert codes==[th.excerpt(b["sources"][ref["source"]],ref) for ref in b["by_id"][rid]["lean"]],rid
            assert all(x.tag=="details" and "open" not in x.a for x in axes)
            assert len(statements)==sum(len(a["results"]) for a in tangle_typology.load()["axes"])
        else:
            assert not nodes_with(d,"data-tangle-taxonomy")
        if pid=="mandelbrot":
            assert len(nodes_with(d,"data-atlas-snapshot"))==29
        elif pid!="mandelbrot":assert not nodes_with(d,"data-atlas-snapshot")
    assert set(observed_updates)==set(review["sections"])
    assert len(all_statements)==len(set(all_statements))
    assert paper_count==1
    assert islands==Counter(torus=1,bml=1,wake=1,atlas=1),islands
    # Every old record still has a stable address, but non-subjects and
    # duplicate diagnostic routes contain a compatibility link, not content.
    for a,c,e in idx.entries(index):
        if e["kind"]=="project" and e["target"] not in r.ACTIVE:
            d=doc("records/"+e["id"]+".html")
            assert len(nodes_with(d,"id","redirect-target"))==1 and not nodes_with(d,"data-theorem-statement")
    # All active, SSR-described controls refer to a real inline explanation.
    descriptions=0
    for path in root.rglob("*.html"):
        raw=path.read_text()
        if "reading-main" not in raw:continue
        d=Document(raw);ids=all_anchors(d)
        assert len(ids)==len(set(ids)),(path,"duplicate IDs")
        for n in d.nodes:
            refs=n.a.get("aria-describedby","").split()
            assert all(ref in ids for ref in refs),(path,n.tag,refs)
            descriptions+=len(refs)
    papers.verify_staged(root)
    check_visuals(root,data,index,doc,nodes_with)
    check_folding(root,doc,nodes_with)
    print(f"Reading workspace verified: {len(expected)} unique contents destinations, {len(all_statements)} exact theorem statements, four distinct live experiments, one PSC paper, {descriptions} inline description references.")
def check_folding(root,doc,nodes_with):
    """Every model of the booklet has one page; its steps read in order without the player."""
    ms=folding_book.models();index=doc(folding_book.PATH)
    assert sorted(n.a["data-folding-card"] for n in nodes_with(index,"data-folding-card"))==sorted(m["id"] for m in ms)
    # Booklet pages 2–52 are covered without a gap.
    assert {p for m in ms for p in m["pages"]}==set(range(2,53))
    for m in ms:
        d=doc(folding_book.path(m))
        assert [n.text() for n in d.nodes if n.tag=="h1"]==[m["title"]]
        rows=[n for n in d.nodes if "folding-step" in n.classes]
        assert [n.a["id"] for n in rows]==[f"step-{i}" for i in range(1,len(m["steps"])+1)],m["id"]
        assert [n.text() for n in d.nodes if "folding-text" in n.classes]==[s["text"] for s in m["steps"]],m["id"]
        assert len([n for n in d.nodes if "folding-drawn" in n.classes])==folding_book.drawn(m)
        assert (root/"assets/folding"/(m["id"]+".js")).is_file()
    assert (root/"assets/folding-3d.js").is_file()
    # The fold-test sheets are the committed ones, linked from the index and from exactly the models they test.
    for target in folding_book.SHEETS.values():assert (root/target).read_bytes()==(folding_book.ROOT/"docs/folding-validation"/Path(target).name).read_bytes(),target
    links=lambda d,prefix:[n.a["href"] for n in d.nodes if n.tag=="a" and n.a.get("href","").endswith(".pdf")]==[prefix+t for t in folding_book.SHEETS.values()]
    checks=doc(folding_book.CHECKS_PATH);warned={m["id"] for m in ms if m.get("caution")}
    # Every state whose creases disagree has a warning on its page, and the checks page lists each drawn state once.
    assert warned=={r["model"] for r in folding_book.CHECKED["rows"] if r["class"]=="conflict"}=={m["id"] for m in ms if any("folding-caution" in n.classes for n in doc(folding_book.path(m)).nodes)}
    # The hosted copy writes the same links from the root and without .html.
    assert sorted(n.a["href"].rsplit("/",1)[-1].replace(".html","") for n in checks.nodes if n.tag=="a" and "#step-" in n.a.get("href",""))==sorted(f'{r["model"]}#step-{r["step"]}' for r in folding_book.CHECKED["rows"])
    assert links(checks,"../") and links(index,"") and {m["id"] for m in ms if links(doc(folding_book.path(m)),"../")}==set(folding_book.TESTED)
def check_visuals(root,data,index,doc,nodes_with):
    """One page lists every visual exactly once, and every link on it reaches a real page and anchor."""
    d=doc(visuals.PATH)
    assert [n.text() for n in d.nodes if n.tag=="h1"]==["Visuals"]
    demos=[n.a["data-visual-demo"] for n in nodes_with(d,"data-visual-demo")]
    listed=[e["target"] for _,_,e in idx.entries(index) if e["kind"]=="demo" and e["target"] not in visuals.OMITTED]
    assert sorted(demos)==sorted(listed) and len(demos)==len(set(demos)),demos
    assert set(visuals.OMITTED)<={e["target"] for _,_,e in idx.entries(index) if e["kind"]=="demo"}
    cards={n.a["data-visual-card"] for n in nodes_with(d,"data-visual-card")}
    surfaces=json.loads((ROOT/isnad_surfaces.MANIFEST).read_text())["surfaces"]
    assert {s["id"] for s in surfaces}<=cards
    assert {"exposition-"+e["id"] for e in ex.load() if any(t["figure"] for t in e["topics"])}<=cards
    stills=visuals.stills()["stills"]
    assert {s["id"] for s in stills}|{"atlas-snapshots"}<=cards
    for s in stills:
        home=doc(r.project_path(index,s["project"]))
        section=nodes_with(home,"id","visual-"+s["id"])
        assert len(section)==1,s["id"]
        assert [x.a["src"] for x in home.nodes if x.tag=="img" and section[0] in list(x.parents())]==["../"+s["image"]],s["id"]
        assert (root/s["image"]).is_file(),s["image"]
    anchors={}
    for n in d.nodes:
        href=n.a.get("href","") if n.tag=="a" else ""
        if not href or "://" in href:continue
        path,_,frag=href.partition("#")
        # Hosted output links to /, /visuals and the like; resolve as the server does.
        path=path.lstrip("/") or "index.html"
        if not (root/path).is_file() and (root/(path+".html")).is_file():path+=".html"
        assert (root/path).is_file(),href
        if frag:
            ids=anchors.setdefault(path,{x.a["id"] for x in doc(path).nodes if "id" in x.a})
            assert frag in ids,href
    for n in d.nodes:
        if n.tag=="img":assert (root/n.a["src"]).is_file(),n.a["src"]
if __name__=="__main__":check(Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/"dist")
