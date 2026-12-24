"""Latest research observations must not rewrite historical theorem evidence."""
from pathlib import Path
import copy,json,sys,unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"scripts"))
import build,research_updates as updates,theorems,reading_site as reading,workspace_register
from verify_pedagogy import Document

class ResearchUpdates(unittest.TestCase):
    def setUp(self):
        self.data=build.load_catalog()
        self.manifest=json.loads(updates.MANIFEST.read_text())
        self.review=updates.validate(self.data,self.manifest)

    def test_reviewed_coverage_and_canonical_theorem_pins(self):
        self.assertEqual(set(self.review["observations"]),set(reading.ACTIVE))
        self.assertEqual(set(self.review["sections"]),{"pisot","s-adic-pisot","langlands","school-ops","mandelbrot","finite-kernels","fujimoto"})
        # Fujimoto keeps its 05750ca theorem pins; the twist-fold catalogue at 27634a1 is a dated section.
        self.assertTrue(self.review["observations"]["fujimoto"]["changed"])
        self.assertEqual(sum(len(s["claims"]) for s in self.review["sections"].values()),24)
        self.assertEqual({k:v["review_date"] for k,v in self.review["sections"].items() if v["review_date"]!=self.review["date"]},{"pisot":"2026-12-15","s-adic-pisot":"2026-12-14","mandelbrot":"2026-12-14","finite-kernels":"2026-12-18","fujimoto":"2026-12-24"})
        b=theorems.validate(self.data)
        for src in b["sources"].values():
            proj=next(p for p in self.data["projects"] if p["id"]==src["project"])
            self.assertTrue(src["revision"]==proj["revision"] or (src["project"]=="pisot" and any(x.get("blob_sha")==src["blob_sha"] and x["url"]==theorems.source_url(src) for x in proj["sources"])))
        self.assertEqual(len([r for r in b["records"] if r["project"]=="pisot"]),18)

    def test_later_machine_snapshot_does_not_repin_review(self):
        snapshot=json.loads((ROOT/"data/upstream/register-snapshot.json").read_text())
        later=copy.deepcopy(snapshot)
        # A later observation changes freshness, not the dated editorial review.
        later["repositories"]["langlands"]["head"]="a"*40
        records=workspace_register.build(self.data,later)["records"]
        hit=next(r for r in records if r["id"]=="C-langlands-selected")
        self.assertEqual(hit["freshness"],"upstream changed; review needed")
        self.assertEqual(updates.validate(self.data,self.manifest),self.review)

    def test_refusals_for_mutable_heads_and_theorem_reclassification(self):
        for mutate in (
            lambda m:m["observations"][0].update(head="main"),
            lambda m:m["observations"].append(copy.deepcopy(m["observations"][0])),
            lambda m:m["sections"].pop(),
            lambda m:m["sections"][0]["claims"].append("A family-specific spectral theorem"),
            lambda m:m["sections"][0]["claims"].append(m["sections"][0]["claims"][0]),
            lambda m:m["sections"][0].update(head="a"*40),
            lambda m:m["sections"][0].update(review_date="2026-12-01"),
            lambda m:m["sections"][0].update(review_date="14 December"),
        ):
            m=copy.deepcopy(self.manifest);mutate(m)
            with self.assertRaises(ValueError):updates.validate(self.data,m)

    def test_rendered_status_and_links(self):
        by={p["id"]:p for p in self.data["projects"]}
        for pid,section in self.review["sections"].items():
            p=by[pid]
            d=Document(reading.subject(self.data,reading.idx.load_index(),pid,theorems.bundle())).nodes
            head=next(n for n in d if n.a.get("id")=="project-updates")
            self.assertEqual(head.a["data-reviewed-head"],section["head"])
            self.assertIn("Source review "+section["review_date"]+" UTC",reading.subject(self.data,reading.idx.load_index(),pid,theorems.bundle()))
            children=[n for n in d if "data-research-update" in n.a]
            self.assertEqual([n.a["data-research-update"] for n in children],section["claims"])
            for n in children:
                claim=next(c for c in p["claims"] if c["title"]==n.a["data-research-update"])
                src={s["id"]:s for s in p["sources"]}
                actual=[x.a["href"] for x in d if x.tag=="a" and n in list(x.parents())]
                self.assertEqual(actual,[src[k]["url"] for k in claim["sources"]])
        p=by["pisot"];sources={s["id"]:s for s in p["sources"]}
        self.assertEqual(sources["k1-extension-pr"]["state"],"merged")
        self.assertEqual(sources["bp-native-pr"]["state"],"merged")
        self.assertEqual(sources["bp-replay"]["state"],"success")
        self.assertEqual(sources["main-lean-failure"]["state"],"failure")
        self.assertEqual(sources["g1-native-pr"]["state"],"merged")
        self.assertEqual(sources["main-checks-1214"]["state"],"failure")
        self.assertEqual(self.review["sections"]["pisot"]["head"],"524c41fa4ced0cb2951faa54dccf8d5a879ffd26")
        self.assertEqual(sources["g1-acceptance-1215"]["revision"],"c02d25e1a851437fb0ad833694cc0b98ef9ac0b1")
        self.assertEqual(sources["g1-acceptance-1215"]["state"],"merged")
        for key in ("g1-replay-1215","intermediate-replay-1215","higher-replay-1215"):
            self.assertEqual(sources[key]["revision"],"c02d25e1a851437fb0ad833694cc0b98ef9ac0b1")
            self.assertEqual(sources[key]["state"],"success")
        self.assertEqual(next(c for c in p["claims"] if c["title"]=="Native G1 from PaperLib: source replay accepted")["kind"],"receipt")
        hawala=by["hawala"]
        self.assertEqual(hawala["revision"],"9910e30a4b91e82cd6a2a75bc294591449580524")
        self.assertTrue(all(s["revision"]==hawala["revision"] for s in hawala["sources"]))
        self.assertEqual({s["id"]:s["state"] for s in hawala["sources"] if s["kind"]=="workflow"},{"vectors":"success","rust":"success","formal":"success"})
if __name__=="__main__":unittest.main()
