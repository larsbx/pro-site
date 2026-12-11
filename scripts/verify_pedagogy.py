#!/usr/bin/env python3
"""Check the generated help contract, including the actual Astro SSR output.

Standard-library static check; live focus, pointer and responsive interaction
are separately exercised by tests/pedagogy_browser.py when a browser exists.
"""
from __future__ import annotations
from html.parser import HTMLParser
import json
import glossary as gl
import pedagogy as ped
import pedagogy_labs

VOID={"area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"}
class Element:
    def __init__(self,tag,attrs,parent=None):
        self.tag=tag;self.a=dict(attrs);self.parent=parent;self.children=[]
    def parents(self):
        node=self.parent
        while node:
            yield node;node=node.parent
    @property
    def classes(self):
        return set(self.a.get("class","").split())
    def text(self):
        return "".join(x if isinstance(x,str) else x.text() for x in self.children)
    def ancestors(self,attr):
        return any(attr in n.a for n in self.parents())

class Document(HTMLParser):
    def __init__(self,text):
        super().__init__(convert_charrefs=True);self.stack=[];self.nodes=[];self.feed(text)
    def handle_starttag(self,t,attrs):
        node=Element(t,attrs,self.stack[-1] if self.stack else None)
        if node.parent:node.parent.children.append(node)
        self.nodes.append(node)
        if t not in VOID:self.stack.append(node)
    def handle_startendtag(self,t,attrs):
        self.handle_starttag(t,attrs)
        if t not in VOID:self.handle_endtag(t)
    def handle_endtag(self,t):
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i].tag==t:
                del self.stack[i:];break
    def handle_data(self,text):
        if self.stack:self.stack[-1].children.append(text)

def check(text):
    doc=Document(text);nodes=doc.nodes
    all_topics=ped.topics()
    ids={n.a["id"]:n for n in nodes if "id" in n.a}
    assert len(ids)==sum("id" in n.a for n in nodes),"Duplicate ID"
    assert not any(n.a.get("id")=="ped-help-dialog" or "data-ped-help" in n.a or "data-lean-dialog" in n.a for n in nodes), "Math/pedagogy popup"
    assert not any(n.tag=="script" and n.a.get("src","").endswith(("/pedagogy.js","/theorems.js")) for n in nodes)
    notes=[n for n in nodes if "data-ped-note" in n.a]
    topics=set()
    for note in notes:
        key=note.a["data-ped-note"];t=all_topics[key];topics.add(key)
        desc=next(n for n in note.children if isinstance(n,Element) and "data-ped-title" in n.a)
        assert desc.a["data-ped-title"]==t["title"]
        assert any("inline-pedagogy" in p.classes for p in desc.parents()),key
        for name in ("what","why"):
            parts=[x for x in desc.children if isinstance(x,Element) and "data-ped-"+name in x.a]
            assert len(parts)==1 and parts[0].text()==t[name],(key,name)
        for entry in gl.related(key,t):
            assert entry["definition"] in note.text() and entry["portfolio_use"] in note.text(),key
    targets=[]
    for n in nodes:
        if "data-ped-topic" in n.a:
            key=n.a["data-ped-topic"]
            refs=n.a.get("aria-describedby","").split()
            assert key in topics and any(ref in ids and ref.endswith(key) for ref in refs),(key,"missing inline description",refs)
            targets.append(n)
        # The ordinary navigation and already explanatory evidence disclosures
        # are not lab controls. Every other visible data/plot/control role
        # (including disabled settings) has a topic or a documented group.
        meaningful=(n.tag in {"select","input","textarea","iframe","canvas"} or
                    n.tag=="button" and "data-ped-help" not in n.a and "ped-help-close" not in n.classes or
                    n.tag=="svg" and n.a.get("role")=="img" or
                    n.tag=="a" and "download" in n.a or "tabindex" in n.a or
                    n.tag=="summary" and n.parent is not None and
                      n.parent.classes.intersection({"lab-disclosure","atlas-details","psc-source"}) or
                    n.a.get("data-entry") is not None or n.a.get("data-vertex") is not None or
                    bool(n.classes.intersection({"entry-visual","lab-thumb","demo-metrics","matrix","atlas-gates","atlas-inspector"})))
        if meaningful and n.a.get("aria-hidden")!="true":
            assert "data-ped-topic" in n.a or n.ancestors("data-ped-topic"),("uncovered",n.tag,n.a)
    return len(notes),len(targets),topics

def main():
    root=ped.ROOT;dist=root/"dist"
    if "contents-main" in (dist/"index.html").read_text():
        import verify_reading_site
        verify_reading_site.check(dist)
        for path,expected in pedagogy_labs.products().items():
            assert path.read_bytes()==expected and (dist/path.relative_to(root)).read_bytes()==expected,path
        return

    paths=[dist/"index.html",dist/"metadata.html",*sorted(dist.glob("lab-*.html")),dist/"glossary.html",dist/"normalization.html",dist/"workspace.html",*sorted((dist/"records").glob("*.html"))]
    assert len(paths)==len(json.loads((root/"data/projects.json").read_text())["projects"])+15,"Build first: npm run build"
    total=[0,0];keys=set();described=set()
    for path in paths:
        text=path.read_text()
        a,b,k=check(text);total[0]+=a;total[1]+=b;keys|=k
        described.update(k)
    # Both the committed fallback and the prepared served guide must be
    # the deterministic presentation derivative; no edited upstream engines.
    for path,expected in pedagogy_labs.products().items():
        assert path.read_bytes()==expected,path
        assert (dist/path.relative_to(root)).read_bytes()==expected,path
    for name in ("pedagogy.css","pedagogy.js","pedagogy.json"):
        assert (dist/"assets"/name).read_bytes()==(root/"assets"/name).read_bytes()
    # Some live help (wide/refused branches, exports and the city frame) is
    # conditional; verify their descriptors on the corresponding SSR pages.
    for name in ("11.13","21.14"):
        text=(dist/"records"/(name+".html")).read_text()
        assert all('id="ped-desc-'+k+'"' in text for k in ped.topics() if k.startswith("atlas-"))
    assert 'id="ped-desc-poster-gridlock-city"' in (dist/"records/11.12.html").read_text()
    guided_keys={r["topic"] for recipe in pedagogy_labs.RECIPES.values() for r in recipe}
    # The single-file review retains its filters, unlike the linked index.
    import build
    standalone=build.render(build.load_catalog(),standalone=True)
    check(standalone)
    standalone_keys={n.a["data-ped-note"] for n in Document(standalone).nodes if "data-ped-note" in n.a}
    assert described|guided_keys|standalone_keys==set(ped.topics()),"Unused or missing topic"
    print(f"Pedagogy SSR verified: {len(paths)} pages, {total[0]} inline notes, {total[1]} described targets, {len(keys)} rendered topics; 3 locally guided derivatives match.")
if __name__=="__main__":main()
