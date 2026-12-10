"""Acceptance checks for the active reading renderer and canonical routes."""
from pathlib import Path
from collections import Counter
from html.parser import HTMLParser
import json,sys
import reading_site as r
import isnad_surfaces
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
    assert [n.text() for n in main.nodes if n.tag=="h1"]==["Mathematics","Pedagogy"]
    assert [n.text() for n in main.nodes if n.tag=="h2"]==[label for label,_ in r.MATHEMATICS]
    assert not any(n.tag in ("header","footer","p") for n in main.nodes)
    assert [n.a.get("aria-label") for n in main.nodes if n.tag=="nav"]==["Index"]
    assert len([n for n in main.nodes if n.tag=="nav"])==1
    expected=[r.route(index,p) for _,names in r.MATHEMATICS for p in names]+[r.route(index,p) for p in r.PEDAGOGY]
    hrefs=[n.a["href"] for n in main.nodes if n.tag=="a"]
    # Hosted rewrite removes .html; the hierarchy and membership are invariant.
    canonical=lambda u:u.removesuffix(".html").removeprefix("/")
    assert list(map(canonical,hrefs))==list(map(canonical,expected)),hrefs
    assert len(set(hrefs))==len(hrefs)
    assert not any(n.tag in ("img","svg","details","button","input","footer") for n in main.nodes)
    isnad_surfaces.verify(ROOT,staged=root)
    all_statements=[];islands=Counter();paper_count=0
    for pid in r.ACTIVE:
        d=doc(r.project_path(index,pid))
        assert len([n for n in d.nodes if n.tag=="h1"])==1,pid
        assert len(nodes_with(d,"data-main-result"))==1,pid
        assert len([n for n in d.nodes if n.tag=="nav"])==1,pid
        assert not any(n.tag=="dialog" or "data-ped-help" in n.a or "data-journal-open" in n.a for n in d.nodes),pid
        assert not any(n.tag=="footer" for n in d.nodes),pid
        statements=nodes_with(d,"data-theorem-statement")
        expect=[x for x in b["records"] if x["project"]==pid]
        assert {n.a["data-theorem-statement"] for n in statements}=={x["id"] for x in expect},pid
        assert len(statements)==len(expect),pid
        for n in statements:
            tid=n.a["data-theorem-statement"];row=b["by_id"][tid]
            descendants=[x for x in d.nodes if n in list(x.parents())]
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
            refs=[n.a["href"] for n in d.nodes if n.tag=="a" and "/demos/isnad-" in n.a.get("href","")]
            assert [x.rsplit("/",1)[-1].removesuffix(".html") for x in refs]==["isnad-atlas","isnad-chronicle"],refs
        if pid=="pisot":
            assert len(statements)==16 and len(class_nodes(d,"proof-route"))==4
            assert [n.a["data-theorem-statement"] for n in statements]==["T-pisot-"+key for _,keys in r.PSC_ROUTES for key in keys]
        if pid=="mandelbrot":
            assert len(nodes_with(d,"data-atlas-snapshot"))==29
        elif pid!="mandelbrot":assert not nodes_with(d,"data-atlas-snapshot")
    assert len(all_statements)==len(set(all_statements))
    assert set(all_statements)=={row["id"] for row in b["records"] if row["project"] in r.ACTIVE}, "Missing theorem on canonical subject"
    assert {row["id"] for row in b["records"] if row["project"] not in r.ACTIVE}=={"T-biz-kit-certified-assistant-body","T-biz-kit-certified-reachable-image","T-estate-evidence-authority-invariants"}, "Review exclusions before changing public subject membership"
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
    print(f"Reading workspace verified: {len(expected)} unique contents destinations, {len(all_statements)} exact theorem statements, four distinct live experiments, one PSC paper, {descriptions} inline description references.")
if __name__=="__main__":check(Path(sys.argv[1]) if len(sys.argv)>1 else ROOT/"dist")
