import base64, copy, json, re, sys, unittest
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest.mock import patch
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"scripts"))
import workspace_register as w
import sync_workspace as sync
import workspace_search as search

class WorkspaceRegisterTests(unittest.TestCase):
    def setUp(self):
        self.data=json.loads((ROOT/"data/projects.json").read_text())
        self.snapshot=json.loads(w.SNAPSHOT.read_text())
    def test_seed_and_native_edges(self):
        reg=w.build(self.data,self.snapshot)
        ids={r["id"]:r for r in reg["records"]}
        for p in self.data["projects"]:
            self.assertIn("C-"+p["id"]+"-selected",ids)
            self.assertIn("O-"+p["id"]+"-next",ids)
        self.assert_native_graph(reg,self.snapshot)
        cross=[e for e in reg["dependencies"] if e["type"]=="artifact input"]
        self.assertGreaterEqual(len(cross),8)
        self.assertTrue(all(ids[e["from"]]["repository"]!=ids[e["to"]]["repository"] for e in cross))
        self.assertTrue(all(e["source"]["blob_sha"] for e in reg["dependencies"]))
    def test_mutated_blob_refused(self):
        self.snapshot["repositories"]["mandelbrot"]["bundles"][0]["raw"]+=" "
        with self.assertRaises(ValueError):w.build(self.data,self.snapshot)
    def test_manifest_dangling_refused(self):
        repo=self.snapshot["repositories"]["pisot"]
        p=next(p for p in self.data["projects"] if p["id"]=="pisot")
        raw=json.dumps({"version":1,"records":[],"dependencies":[{"from":"missing","to":"O-pisot-next","reason":"test"}]})
        repo["bundles"].append({"path":"docs/workspace-register.json","revision":p["revision"],"blob_sha":w.blob_sha(raw.encode()),"raw":raw})
        with self.assertRaises(ValueError):w.build(self.data,self.snapshot)
    def graph_bundle(self,snapshot):
        return next(b for b in snapshot["repositories"]["mandelbrot"]["bundles"]
                    if b["path"]=="docs/C1_claim_relationship_graph.json")

    def assert_native_graph(self,reg,snapshot):
        bundle=self.graph_bundle(snapshot)
        graph=json.loads(bundle["raw"])
        observed=snapshot["repositories"]["mandelbrot"]
        src=w.source(observed["repo"],bundle["revision"],bundle["path"],bundle["blob_sha"])
        prefix="G-mandelbrot-c1-"
        expected=[{"from":prefix+e["source"],"to":prefix+e["target"],
                   "type":e["type"],"note":e["use_site"]+"; "+e["provenance"],
                   "source":src} for e in graph["edges"]]
        actual=[e for e in reg["dependencies"] if e["from"].startswith(prefix)
                and e["to"].startswith(prefix) and e["source"]["label"]==bundle["path"]]
        self.assertCountEqual(actual,expected)
        rows={r["id"]:r for r in reg["records"]}
        for n in graph["nodes"]:
            row=rows[prefix+n["id"]]
            self.assertEqual(row["status"],"Upstream: "+n["label"]+" ("+n["provenance"]+")")
            self.assertEqual(row["statement"],n.get("statement",n["label"]))
            self.assertEqual(row["sources"],[src])
            self.assertEqual(row["freshness"],"source reported; not independently replayed")
            self.assertNotEqual(row["kind"],"theorem")

    def historical_snapshot(self):
        snapshot=copy.deepcopy(self.snapshot)
        fixture=json.loads((ROOT/"tests/fixtures/mandelbrot-c1-historical.json").read_text())
        # Isolate the dated graph from evolving optional upstream manifests.
        for repo in snapshot["repositories"].values():
            repo["bundles"]=[b for b in repo["bundles"] if b["path"]=="vizops/sources.toml"]
        observed=snapshot["repositories"]["mandelbrot"]
        observed["head"]=fixture["revision"]
        observed["bundles"]=[fixture]
        return snapshot

    def test_historical_eight_open_prerequisites(self):
        historical=self.historical_snapshot()
        bundle=self.graph_bundle(historical)
        self.assertEqual(bundle["blob_sha"],"0fffe57280d60490649b6d7b7bfebd409d605fd4")
        reg=w.build(self.data,historical)
        self.assert_native_graph(reg,historical)
        c1=[e for e in reg["dependencies"] if e["to"]=="G-mandelbrot-c1-C1"]
        self.assertEqual(len(c1),8)
        self.assertTrue(all(e["type"]=="implicative" and e["note"].endswith("; open") for e in c1))

    def fake_fetch(self,snapshot):
        projects={p["repo"]:p for p in self.data["projects"]}
        def fake(path,optional=False):
            parts=path.split("/")
            repo="/".join(parts[2:4]); p=projects[repo]
            observed=snapshot["repositories"][p["id"]]
            if len(parts)==4:return {"full_name":repo,"private":False,"visibility":"public"}
            head=observed["head"] or p["revision"]
            if parts[4]=="commits":return {"sha":head}
            file,ref="/".join(parts[5:]).split("?ref=")
            self.assertEqual(ref,head)
            for b in observed["bundles"]:
                if b["path"]==file:
                    raw=b["raw"].encode()
                    return {"type":"file","encoding":"base64","size":len(raw),"sha":b["blob_sha"],"content":base64.b64encode(raw).decode()}
            return None
        return fake

    def test_simulated_progress_refresh(self):
        previous=self.historical_snapshot()
        baseline=w.build(self.data,previous)
        theorem_articles=lambda page:re.findall(r'<article class="theorem-statement".*?</article>',page,re.S)
        original_articles=theorem_articles(w.render(self.data,baseline,dedicated=True))
        self.assertTrue(original_articles)
        self.assertTrue(all("data-lean-details" in article for article in original_articles))
        for provenance,all_edges in (("theorem-backed",False),("conditional",False),
                                     ("withdrawn",False),("theorem-backed",True)):
            with self.subTest(provenance=provenance,all_edges=all_edges):
                candidate=copy.deepcopy(previous)
                observed=candidate["repositories"]["mandelbrot"]
                observed["head"]="a"*40
                bundle=self.graph_bundle(candidate)
                graph=json.loads(bundle["raw"])
                targets={e["source"] for e in graph["edges"] if e["target"]=="C1"} if all_edges else {"BoundaryEqualitySoundness"}
                for node in graph["nodes"]:
                    if node["id"] in targets:node.update(provenance=provenance,label="SIMULATED_STATUS")
                for e in graph["edges"]:
                    if e["source"] in targets:e["provenance"]=provenance
                bundle.update(revision=observed["head"],raw=json.dumps(graph))
                bundle["blob_sha"]=w.blob_sha(bundle["raw"].encode())
                refreshed=sync.refresh(self.data,previous,self.fake_fetch(candidate))
                reg=w.build(self.data,refreshed)
                self.assert_native_graph(reg,refreshed)
                old={r["id"]:r for r in baseline["records"]}
                new={r["id"]:r for r in reg["records"]}
                self.assertEqual(old.keys(),new.keys())
                for rid,r in old.items():
                    if r["kind"]=="theorem":
                        self.assertEqual({k:v for k,v in r.items() if k!="freshness"},
                                         {k:v for k,v in new[rid].items() if k!="freshness"})
                self.assertEqual(new["G-mandelbrot-c1-C1"]["status"],old["G-mandelbrot-c1-C1"]["status"])
                self.assertEqual(new["G-mandelbrot-c1-C1"]["sources"][0]["revision"],observed["head"])
                self.assertNotEqual(bundle["blob_sha"],self.graph_bundle(previous)["blob_sha"])
                # Exercise the same disk-backed register and renderers used after
                # refresh, without writing to the reviewed checkout.
                with TemporaryDirectory() as directory:
                    path=Path(directory)/"snapshot.json"
                    path.write_text(w.canonical(refreshed))
                    with patch.object(w,"SNAPSHOT",path):
                        self.assertEqual(w.build(self.data),reg)
                        page=w.render(self.data,reg,dedicated=True)
                        for rid in old:self.assertIn('id="'+rid+'"',page)
                        self.assertEqual(theorem_articles(page),original_articles)
                        row=new["G-mandelbrot-c1-BoundaryEqualitySoundness"]
                        self.assertIn(row["status"],page)
                        self.assertIn(row["sources"][0]["url"],page)
                        index=search.entries(self.data,w.idx.load_index())
                        hit=next(e for e in index if e["id"]==row["id"])
                        self.assertIn(row["status"],hit["keywords"])
                        self.assertEqual(hit["href"],"workspace.html#"+row["id"])

                # A stale digest or mismatched revision cannot pass as progress.
                invalid=copy.deepcopy(refreshed)
                self.graph_bundle(invalid)["blob_sha"]=self.graph_bundle(previous)["blob_sha"]
                with self.assertRaises(ValueError):w.build(self.data,invalid)
                with self.assertRaises(ValueError):sync.refresh(self.data,previous,self.fake_fetch(invalid))
                invalid=copy.deepcopy(refreshed)
                self.graph_bundle(invalid)["revision"]=self.graph_bundle(previous)["revision"]
                with self.assertRaises(ValueError):w.build(self.data,invalid)

    def test_refresh_current_head_and_fail_closed(self):
        fake=self.fake_fetch(self.snapshot)
        refreshed=sync.refresh(self.data,self.snapshot,fake)
        self.assertEqual(set(refreshed["repositories"]),{p["id"] for p in self.data["projects"]})
        self.assertTrue(all(x["head"] for x in refreshed["repositories"].values()))
        def absent(path,optional=False):
            return None if "C1_claim_relationship_graph" in path else fake(path,optional)
        with self.assertRaises(ValueError):sync.refresh(self.data,self.snapshot,absent)
        def private(path,optional=False):
            result=fake(path,optional)
            if result and "private" in result:result["private"]=True
            return result
        with self.assertRaises(ValueError):sync.refresh(self.data,self.snapshot,private)
    def test_output_and_profile(self):
        reg=w.build(self.data,self.snapshot)
        self.assertEqual(w.canonical(reg),(ROOT/"data/workspace-register.json").read_text())
        page=(ROOT/"index.html").read_text()
        self.assertNotIn('<section class="welcome"',page)
        self.assertIn('<h1 id="projects-title">Table of contents</h1>',page)
        register=(ROOT/"workspace.html").read_text()
        for row in reg["records"]:self.assertIn('id="'+row["id"]+'"',register)
        self.assertNotIn('id="C-pisot-selected"',page)

if __name__=="__main__":unittest.main()
