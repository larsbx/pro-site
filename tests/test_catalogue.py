import copy
import csv
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import sys
import unittest
from urllib.parse import urlparse

ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/"scripts"))
import build
import glossary
import normalization as norm
import portfolio_index as idx
import html

class Markup(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids=[]
        self.hrefs=[]
        self.resources=[]
        self.labels=[]
        self.robot=False
        self.headings=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if "id" in a: self.ids.append(a["id"])
        if "aria-labelledby" in a: self.labels.extend(a["aria-labelledby"].split())
        if tag=="a" and a.get("href"): self.hrefs.append(a["href"])
        if tag=="script" and a.get("src"): self.resources.append(a["src"])
        if tag=="link" and a.get("href"): self.resources.append(a["href"])
        if tag in {"img","iframe","video","audio","source"} and a.get("src"): self.resources.append(a["src"])
        if tag=="meta" and a.get("name")=="robots" and "noindex" in a.get("content",""): self.robot=True
        if tag in {"h1","h2","h3","h4"}: self.headings.append(tag)
    def parse(self,text):
        self.feed(text)
        return self

class VisibleCopy(HTMLParser):
    """Conservative initial main-text count, including JS-enhanced controls
    but excluding SVG data labels, closed details, hidden results and screenreader-only labels."""
    VOID={"area","base","br","col","embed","hr","img","input","link","meta","param","source","track","wbr"}
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack=[]
        self.parts=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        parent=self.stack[-1] if self.stack else ("",False,False,False)
        _,inside,blocked,closed=parent
        inside=inside or tag=="main"
        # The user explicitly requested actual mathematical statements on the
        # reading surface. Bound surrounding editorial copy independently;
        # theorem coverage/visibility is asserted by test_theorems.py.
        classes=a.get("class","").split()
        blocked=blocked or (closed and tag!="summary") or tag in {"script","style","noscript","svg"} or ("hidden" in a and "data-enhance" not in a) or "visually-hidden" in classes or "theorem-section" in classes
        if tag not in self.VOID:
            self.stack.append((tag,inside,blocked,tag=="details" and "open" not in a))
    def handle_endtag(self,tag):
        if tag in self.VOID: return
        for i in range(len(self.stack)-1,-1,-1):
            if self.stack[i][0]==tag:
                del self.stack[i:]
                return
    def handle_data(self,value):
        if self.stack and self.stack[-1][1] and not self.stack[-1][2] and not self.stack[-1][3]:
            self.parts.append(value)
    def count(self,text):
        self.feed(text)
        return len(" ".join(self.parts).split())

class CatalogueTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data=build.load_catalog()
        cls.index=idx.validate_index(idx.load_index(),cls.data)

    def test_current_catalogue(self):
        self.assertEqual(build.validate(self.data), self.data)
        p=self.data["projects"]
        self.assertEqual({x["category"] for x in p},{"research","software","cooperative"})
        self.assertTrue(all(x["visibility"]=="public" for x in p))
        self.assertEqual(len({x["repo"] for x in p}),len(p))
        self.assertTrue(all(x["boundary"] and x["scope_note"] and x["next"] for x in p))
        states={s.get("state") for x in p for s in x["sources"]}
        self.assertTrue({"success","failure","draft","merged"}<=states)

    def test_mutation_controls(self):
        mutations=[
            lambda d:d["projects"][0].update(visibility="private"),
            lambda d:d["projects"][0]["sources"][0].update(url="https://example.com/private"),
            lambda d:d["projects"][0]["sources"][0].update(url=d["projects"][0]["sources"][0]["url"].replace(d["projects"][0]["revision"],"main")),
            lambda d:d["projects"][0]["sources"][0].update(url=d["projects"][0]["sources"][0]["url"].replace(d["projects"][0]["repo"],"larsbx/other-repository")),
            lambda d:d["projects"][0]["claims"][0].update(sources=["unknown-id"]),
            lambda d:d["projects"][0].update(highlight_sources=[]),
            lambda d:d["projects"][0]["sources"][-2].pop("state"),
            lambda d:d["projects"][1].update(id=d["projects"][0]["id"]),
            lambda d:d["projects"][0].update(overview=["Too short"]),
            lambda d:d["projects"][0].update(revision="main"),
            lambda d:d["projects"][0]["contribution"].update(sources=["unknown-id"]),
            lambda d:d["projects"][0]["contribution"].update(spotlight=2),
            lambda d:d["projects"][0]["contribution"].update(kind="candidate"),
            lambda d:d["projects"][0]["contribution"].update(title=""),
            lambda d:d["projects"][0].update(source_branch="not a branch")
        ]
        for i, mutation in enumerate(mutations):
            with self.subTest(case=i):
                d=copy.deepcopy(self.data)
                mutation(d)
                with self.assertRaises((ValueError, KeyError, TypeError)):
                    build.validate(d, check_files=False)

    def test_contributions_and_public_coverage(self):
        from collections import Counter
        coverage=build.validate_coverage(self.data)
        self.assertEqual(Counter(r["decision"] for r in coverage["entries"]),
                         {"included":49,"empty":6,"placeholder":2,"superseded":1,"portfolio-source":1})
        self.assertEqual(Counter(r["inspection"] for r in coverage["entries"] if r["decision"]=="included"),
                         {"retained-reviewed-pin":14,"new-default-branch-review":35})
        selected=sorted((p for p in self.data["projects"] if p["contribution"]["spotlight"]),key=lambda p:p["contribution"]["spotlight"])
        self.assertEqual([p["contribution"]["spotlight"] for p in selected],list(range(1,13)))
        markup=build.contribution_section(self.data,self.index)
        self.assertEqual(markup.count('class="contribution-link"'),12)
        for p in selected:
            record=idx.lookup(self.index,"project",p["id"])[2]
            self.assertIn('href="records/'+record["id"]+'.html"',markup)
            self.assertIn(html.escape(p["contribution"]["title"]),markup)
        for fn in (lambda d:d["entries"].append(copy.deepcopy(d["entries"][0])),
                   lambda d:d["entries"][0].update(visibility="private"),
                   lambda d:next(r for r in d["entries"] if r["decision"]=="included").update(revision="a"*40),
                   lambda d:d["entries"].remove(next(r for r in d["entries"] if r["decision"]=="included"))):
            changed=copy.deepcopy(coverage);fn(changed)
            with self.assertRaises((ValueError,KeyError,TypeError)):build.validate_coverage(self.data,changed)
        for p in self.data["projects"]:
            self.assertEqual(p["contribution"]["sources"],p["highlight_sources"])
            if p["repo"]=="larsbx/objective-review-metasytem":self.assertEqual(p["source_branch"],"dev")

    def test_generated_drift(self):
        self.assertEqual((ROOT/"index.html").read_text(),build.render(self.data))
        self.assertEqual((ROOT/"data/project-index.csv").read_text(),build.render_csv(self.data))
        with (ROOT/"data/project-index.csv").open(newline="") as f:
            rows=list(csv.DictReader(f))
        self.assertEqual(len(rows),len(self.data["projects"]))
        self.assertEqual({r["id"] for r in rows},{p["id"] for p in self.data["projects"]})
        self.assertEqual({r["decimal_id"] for r in rows},{e["id"] for _,_,e in idx.entries(self.index) if e["kind"]=="project"})
        self.assertEqual((ROOT/"data/record-index.csv").read_text(),build.render_register_csv(self.data,self.index))
        for _,_,e in idx.entries(self.index):
            if e["kind"]=="project":
                self.assertEqual((ROOT/"records"/(e["id"]+".html")).read_text(),build.render_record(self.data,self.index,e))

    def test_site_local_links_and_public_evidence(self):
        site=Markup().parse((ROOT/"index.html").read_text())
        self.assertEqual(len(site.ids),len(set(site.ids)),"Duplicate ID")
        self.assertEqual(site.headings.count("h1"),1)
        self.assertTrue(site.robot)
        self.assertTrue(set(site.labels)<=set(site.ids))
        allowed={"https://github.com/larsbx",self.index["inspiration"]["url"]}
        allowed.update(src["url"] for row in build.workspace.build(self.data)["records"] for src in row["sources"])
        for p in self.data["projects"]:
            allowed.add("https://github.com/"+p["repo"])
            allowed.update(s["url"] for s in p["sources"])
        for h in site.hrefs:
            if h.startswith("#"):
                self.assertIn(h[1:],site.ids,h)
            elif "://" in h:
                self.assertIn(h,allowed,h)
            else:
                # Local gallery image leads may target a specific figure in
                # a numbered record; verify the file AND its anchor.
                u=urlparse(h)
                target=ROOT/u.path
                self.assertTrue(target.is_file(),h)
                if u.fragment:
                    self.assertIn(u.fragment,Markup().parse(target.read_text()).ids,h)
        for r in site.resources:
            self.assertFalse(urlparse(r).scheme,r)
            self.assertTrue((ROOT/r).is_file(),r)
        for p in self.data["projects"]:
            self.assertIn("project-"+p["id"],site.ids)
            entry=idx.lookup(self.index,"project",p["id"])[2]
            self.assertIn("records/"+entry["id"]+".html",site.hrefs)
        # The index links out to canonical evidence rather than duplicating it.
        text=(ROOT/"index.html").read_text()
        self.assertNotIn('class="case-study"',text)

    def test_index_is_numbered_navigation_only(self):
        from verify_pedagogy import Document
        for astro in (False,True):
            doc=Document(build.render(self.data,astro=astro))
            section=next(n for n in doc.nodes if n.a.get("id")=="projects")
            members=[n for n in doc.nodes if section in list(n.parents())]
            entries=[n for n in members if "index-entry" in n.classes]
            self.assertEqual(len(entries),len(self.data["projects"]))
            for p in self.data["projects"]:
                entry=idx.lookup(self.index,"project",p["id"])[2]
                node=next(n for n in entries if n.a["id"]=="project-"+p["id"])
                self.assertEqual(len(node.children),1)
                link=node.children[0]
                self.assertEqual(link.tag,"a")
                self.assertEqual(link.a["id"],entry["id"])
                self.assertEqual(link.a["href"],"records/"+entry["id"]+".html")
                self.assertEqual(link.text(),entry["id"]+p["title"])
            self.assertFalse(any(n.tag in {"img","svg","input","select","button","astro-island"} for n in members))

    def test_standalone_structure(self):
        standalone=build.render(self.data,standalone=True)
        site=Markup().parse(standalone)
        self.assertEqual(standalone.count('class="case-study"'),len(self.data["projects"]))
        for p in self.data["projects"]:
            self.assertTrue({r["url"] for r in p["sources"]}<=set(site.hrefs))
        self.assertFalse(site.resources)
        self.assertTrue(site.robot)
        self.assertEqual(len(site.ids),len(set(site.ids)))
        external={s["url"] for s in glossary.load()["sources"].values() if "url" in s}
        self.assertTrue(all(h.startswith(("#","https://github.com/larsbx","data:application/json;base64,")) or h==self.index["inspiration"]["url"] or h in external for h in site.hrefs))
        self.assertTrue(set(site.labels)<=set(site.ids))

    def test_compact_default_copy(self):
        # Bound the first reading surface, not the available research detail.
        # Four short spotlight links plus nine collapsed subject groups;
        # all evidence prose and the 35 new records remain disclosed on demand.
        # Permit ten additional words for the new profile and register navigation.
        self.assertLessEqual(VisibleCopy().count((ROOT/"index.html").read_text()),460)
        for p in self.data["projects"]:
            entry=idx.lookup(self.index,"project",p["id"])[2]
            text=(ROOT/"records"/(entry["id"]+".html")).read_text()
            self.assertLessEqual(VisibleCopy().count(text),125,p["id"])

    def test_visuals_lead_only_supported_entries(self):
        visual_data=build.visuals()
        self.assertEqual(set(visual_data),{"substitution","field-orbit","evidence-gate","paper-motifs","fold-lab"})
        home=(ROOT/"index.html").read_text()
        count=0
        for p in self.data["projects"]:
            record=idx.lookup(self.index,"project",p["id"])[2]
            start=home.index('id="project-'+p["id"]+'"')
            article=home[start:home.index("</article>",start)]
            page=(ROOT/"records"/(record["id"]+".html")).read_text()
            start=page.index('<article class="record-document"')
            lead=page[page.index('id="project-visuals"',start):page.index('id="project-result"',start)]
            self.assertLess(page.index("<h1>",start),page.index('id="project-visuals"',start))
            ds=build.project_visual_ids(p)
            if ds:
                count+=1
                self.assertNotIn('class="entry-visual"',article)
                self.assertIn('href="records/'+record["id"]+'.html"',article)
                self.assertEqual(lead.count('class="entry-visual"'),len(ds))
                for d in ds:
                    self.assertIn('data-visual-id="'+d+'"',lead)
                    self.assertIn(build.get_visual(d)["svg"],lead)
            else:
                self.assertNotIn('class="entry-visual"',article)
                self.assertNotIn('class="entry-visual"',lead)
        self.assertEqual(count,8)
        for d,v in visual_data.items():
            a=home.index('id="demo-'+d+'"')
            summary=home[a:home.index("</summary>",a)]
            self.assertIn(v["svg"],summary)
            self.assertLess(summary.index('class="lab-thumb"'),summary.index("<code"))
        # The source-derived lead graphics are derived from the actual lab inputs.
        for d in build.LIVE_MARKERS:
            pos=home.index('id="demo-'+d+'"')
            summary=home[pos:home.index("</summary>",pos)]
            self.assertIn(build.get_visual(d)["svg"],summary)

    def test_index_complete_and_stable(self):
        records=list(idx.entries(self.index))
        self.assertEqual(len(records),len(self.data["projects"])+len(idx.SECTION_TARGETS)+len(idx.DEMO_TARGETS))
        self.assertEqual(idx.lookup(self.index,"section","normalization")[2]["id"],"02.14")
        self.assertEqual(idx.lookup(self.index,"demo","mandelbrot-atlas")[2]["id"],"44.13")
        self.assertEqual(idx.lookup(self.index,"demo","gridlock-city")[2]["id"],"41.14")
        ids={e["id"] for _,_,e in records}
        self.assertEqual(len(ids),len(records))
        self.assertEqual(idx.lookup(self.index,"project","pisot")[2]["id"],"11.11")
        self.assertEqual(idx.lookup(self.index,"project","lean-goose")[2]["id"],"21.11")
        self.assertEqual(idx.lookup(self.index,"project","biz-kit")[2]["id"],"31.11")
        expected={"pisot":"11.11","traffic":"11.12","mandelbrot":"11.13","fujimoto":"12.11","ida":"13.11",
                  "lean-goose":"21.11","finite-kernels":"21.12","spruce-goose":"21.13","school-ops":"22.11",
                  "biz-kit":"31.11","workflo":"31.12","estate":"32.11","hawala":"32.12","math-vizops":"21.14"}
        actual={e["target"]:e["id"] for _,_,e in records if e["kind"]=="project"}
        self.assertEqual({k:actual[k] for k in expected},expected)
        self.assertEqual(actual["arithmetic-bicycle"],"14.11")
        self.assertEqual(actual["bulb-ford"],"15.12")
        self.assertEqual(actual["arborescent-tangles"],"17.13")
        self.assertEqual(idx.lookup(self.index,"section","contributions")[2]["id"],"01.14")
        markup=Markup().parse((ROOT/"index.html").read_text())
        self.assertTrue(ids<=set(markup.ids))
        self.assertTrue({e["target"] for _,_,e in records if e["kind"]=="project"}=={p["id"] for p in self.data["projects"]})

    def test_index_negative_controls(self):
        mutations=[
            lambda i:i["areas"][1]["categories"][0]["entries"][1].update(id="11.11"),
            lambda i:i["areas"][1]["categories"][0]["entries"][0].update(id="21.11"),
            lambda i:i["areas"][1]["categories"][0]["entries"][0].update(target="lean-goose"),
            lambda i:i["areas"][1]["categories"][0]["entries"].pop(),
            lambda i:i["areas"][4]["categories"][0]["entries"][0].update(id="41.01"),
            lambda i:i["areas"][1]["categories"][0]["entries"][0].update(target="unknown"),
            lambda i:i["areas"][0]["categories"][0]["entries"][0].update(target="metadata")
        ]
        for n,mutate in enumerate(mutations):
            with self.subTest(case=n):
                work=copy.deepcopy(self.index);mutate(work)
                with self.assertRaises((ValueError,KeyError,TypeError)):
                    idx.validate_index(work,self.data)

    def test_numbered_record_pages_and_relative_navigation(self):
        home=ROOT/"index.html"
        all_pages={home:Markup().parse(home.read_text())}
        allowed={"https://github.com/larsbx",self.index["inspiration"]["url"]}
        allowed.update(src["url"] for row in build.workspace.build(self.data)["records"] for src in row["sources"])
        for p in self.data["projects"]:
            allowed.add("https://github.com/"+p["repo"])
            allowed.update(s["url"] for s in p["sources"])
            _,_,e=idx.lookup(self.index,"project",p["id"])
            path=ROOT/"records"/(e["id"]+".html")
            text=path.read_text()
            page=Markup().parse(text);all_pages[path]=page
            self.assertIn(e["id"],page.ids)
            self.assertIn("project-"+p["id"],page.ids)
            original_copy=re.sub(r'<a class="term-link" [^>]*>(.*?)</a>',r"\1",text)
            self.assertIn(html.escape(p["boundary"],quote=True),original_copy)
            self.assertIn(html.escape(p["highlight"],quote=True),original_copy)
            self.assertIn(html.escape(p["scope_note"],quote=True),original_copy)
            self.assertIn(html.escape(p["next"],quote=True),original_copy)
            for value in p["overview"]: self.assertIn(html.escape(value,quote=True),original_copy)
            for c in p["claims"]: self.assertIn(html.escape(c["text"],quote=True),original_copy)
            self.assertIn('class="sources-details evidence-details"',text)
            self.assertTrue({s["url"] for s in p["sources"]}<=set(page.hrefs))
        all_pages[ROOT/"glossary.html"]=Markup().parse((ROOT/"glossary.html").read_text())
        allowed.update(s["url"] for s in glossary.load()["sources"].values() if "url" in s)
        all_pages[ROOT/"workspace.html"]=Markup().parse((ROOT/"workspace.html").read_text())
        all_pages[ROOT/"normalization.html"]=Markup().parse((ROOT/"normalization.html").read_text())
        allowed.add(norm.ESTATE_SOURCE)
        self.assertEqual(len(all_pages),len(self.data["projects"])+4)
        for path,page in all_pages.items():
            self.assertEqual(len(page.ids),len(set(page.ids)),path)
            self.assertEqual(page.headings.count("h1"),1,path)
            self.assertTrue(page.robot and set(page.labels)<=set(page.ids),path)
            for link in [*page.hrefs,*page.resources]:
                u=urlparse(link)
                if u.scheme:
                    self.assertIn(link,allowed,(path,link));continue
                target=(path.parent/u.path).resolve() if u.path else path
                self.assertTrue(target.is_relative_to(ROOT) and target.is_file(),(path,link))
                if u.fragment:
                    self.assertIn(target,all_pages,(path,link))
                    self.assertIn(u.fragment.split("?",1)[0],all_pages[target].ids,(path,link))

    def test_reused_labs(self):
        records=json.loads((ROOT/"data/demo-provenance.json").read_text())["demos"]
        self.assertEqual(len(records),3)
        paper=next(d for d in records if "mechanical" in d["path"])
        fold=next(d for d in records if "fold-lab" in d["path"])
        city=next(d for d in records if "gridlock-city" in d["path"])
        # Built (not verbatim) upstream page: pinned tree, build command, and a recorded adaptation.
        self.assertIn("build",city);self.assertNotIn("source_git_blob",city)
        self.assertNotEqual(city["source_sha256"],city["vendored_sha256"])
        text=(ROOT/city["path"]).read_text()
        self.assertNotIn("fonts.googleapis",text);self.assertIn('name="robots" content="noindex, nofollow"',text)
        self.assertEqual(paper["source_sha256"],paper["vendored_sha256"])
        self.assertNotEqual(fold["source_sha256"],fold["vendored_sha256"])
        for d in records:
            page=Markup().parse((ROOT/d["path"]).read_text())
            self.assertFalse(any(urlparse(r).scheme for r in page.resources),d["path"])
        self.assertIn("name=\"viewport\"",(ROOT/fold["path"]).read_text())

if __name__=="__main__":
    unittest.main()
