import base64, copy, json, sys, unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"scripts"))
import workspace_register as w
import sync_workspace as sync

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
        c1=[e for e in reg["dependencies"] if e["to"]=="G-mandelbrot-c1-C1"]
        self.assertEqual(len(c1),8)
        self.assertTrue(all(e["type"]=="implicative" and "open" in e["note"] for e in c1))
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
    def test_refresh_current_head_and_fail_closed(self):
        projects={p["repo"]:p for p in self.data["projects"]}
        def fake(path,optional=False):
            parts=path.split("/")
            repo="/".join(parts[2:4]); p=projects[repo]
            if len(parts)==4:return {"full_name":repo,"private":False,"visibility":"public"}
            if parts[4]=="commits":return {"sha":p["revision"]}
            file="/".join(parts[5:]).split("?")[0]
            for b in self.snapshot["repositories"][p["id"]]["bundles"]:
                if b["path"]==file:
                    raw=b["raw"].encode()
                    return {"type":"file","encoding":"base64","size":len(raw),"sha":b["blob_sha"],"content":base64.b64encode(raw).decode()}
            return None
        refreshed=sync.refresh(self.data,self.snapshot,fake)
        self.assertEqual(len(refreshed["repositories"]),49)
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
        self.assertIn('<em>I am a mostly unqualified amateur.</em>',page)
        self.assertIn('<p class="subtitle">open workspace</p>',page)
        register=(ROOT/"workspace.html").read_text()
        for row in reg["records"]:self.assertIn('id="'+row["id"]+'"',register)
        self.assertNotIn('id="C-pisot-selected"',page)

if __name__=="__main__":unittest.main()
