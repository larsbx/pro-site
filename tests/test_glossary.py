"""Terminology contract, context, source provenance and generated outputs."""
import copy
from hashlib import sha256
import json
from pathlib import Path
import sys
import unittest

ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/"scripts"))
import audit_terminology as audit
import glossary as gl
import build
import pedagogy as ped
import portfolio_index as idx
import verify_pedagogy as verify

class Glossary(unittest.TestCase):
    def test_data_and_bound_references(self):
        catalog=gl.load()
        self.assertEqual(gl.validate(catalog),catalog)
        self.assertEqual(set(gl.by_id()),{e["id"] for e in catalog["entries"]})
        self.assertGreaterEqual(len(gl.by_id()),250)
        project_sources=[s for s in catalog["sources"].values() if s["kind"]=="project-source"]
        self.assertGreaterEqual(len(project_sources),30)
        self.assertTrue(all("git_blob" in s for s in project_sources))
    def test_context_and_negative_collision_control(self):
        self.assertEqual(gl.resolve("C1",("pisot",)),("psc-c1",))
        self.assertEqual(gl.resolve("C1",("mandelbrot","math-vizops")),("mandelbrot-c1",))
        self.assertTrue(len(gl.resolve("C1",()))!=1)
        self.assertEqual(set(gl.resolve("C1",("pisot","mandelbrot"))),{"psc-c1","mandelbrot-c1"})
        self.assertNotEqual(gl.resolve("fiber",("pisot",)),gl.resolve("fiber",("mandelbrot",)))
        self.assertNotEqual(gl.resolve("density",("traffic",)),gl.resolve("density",("pisot",)))
        self.assertNotIn("take-report",gl.resolve("complete",("spruce-goose",)))
        self.assertIn("take-report",gl.resolve("COMPLETE",("spruce-goose",)))
        self.assertNotIn("term-psc-c1",gl.text_links("C1", "traffic", set()))
        self.assertIn("#term-psc-c1",gl.text_links("C1", "pisot", set()))
        self.assertIn("#term-mandelbrot-c1",gl.text_links("C1", "mandelbrot", set()))
    def test_mutations_refuse_missing_or_wrong_provenance(self):
        d=gl.load()
        changes=[
            lambda v:v["entries"].append(copy.deepcopy(v["entries"][0])),
            lambda v:v["entries"][0].update(definition=""),
            lambda v:v["entries"][0].update(local_sources=["unknown"]),
            lambda v:next(e for e in v["entries"] if e["origin"]=="field").update(field_sources=[]),
            lambda v:next(e for e in v["entries"] if e["origin"]=="project").update(local_sources=["algebra"]),
            lambda v:next(s for s in v["sources"].values() if s["kind"]=="project-source").update(revision="main"),
            lambda v:v["entries"][0].update(projects=["no-project"]),
        ]
        for fn in changes:
            changed=copy.deepcopy(d);fn(changed)
            with self.assertRaises((ValueError,KeyError,TypeError)):gl.validate(changed)
    def test_audit_reproducible_and_counts_conserved(self):
        r=audit.audit();c=r["counts"]
        self.assertEqual(c["projects"],len(build.load_catalog()["projects"]))
        self.assertEqual(c["demos"],10)
        self.assertEqual(c["help_topics"],len([k for k in ped.topics() if not k.startswith("glossary-")]))
        self.assertEqual(c["entries"],c["observed"]+c["background"])
        self.assertEqual(c["entries"],sum(c["entries_by_origin"].values()))
        self.assertEqual(c["observed"],len(r["observed"]))
        self.assertEqual(c["observed"],sum(c["observed_by_origin"].values()))
        self.assertGreater(len(r["alias_collisions"]),0)
        # A new technical-looking residual must be classified or explicitly reviewed.
        self.assertEqual(c["unresolved_candidates"],0)
        self.assertNotIn("psc-c1",r["observed"])
        self.assertIn("mandelbrot-c1",r["observed"])
        self.assertEqual(gl.resolve("F1",("arborescent-tangles",)),("elementary-flip-f1",))
        self.assertEqual(gl.resolve("z_N",("golden-normality",)),("actual-binary-zero-count",))
        self.assertIn("pv-defect-window",r["observed"])
        self.assertTrue(r["corpus_sha256"] and r["glossary_sha256"]==sha256(gl.CATALOG.read_bytes()).hexdigest())
        self.assertFalse(any(u.startswith("help/glossary-") or u.startswith("index/02.13") for u,_,_ in audit.corpus()))
        for path,content in audit.products().items():self.assertEqual(path.read_text(),content)
    def test_page_and_help_share_exact_definitions(self):
        data=build.load_catalog();index=idx.load_index()
        page=build.render_glossary(data,index)
        self.assertEqual(page,(ROOT/"glossary.html").read_text())
        ids={n.a["id"]:n for n in verify.Document(page).nodes if "id" in n.a}
        for e in gl.by_id().values():
            node=ids["term-"+e["id"]]
            self.assertEqual(node.tag,"details")
            self.assertNotIn("open",node.a)
            self.assertIn(e["definition"],node.text())
        self.assertEqual(gl.related("atlas-incidence",ped.topics()["atlas-incidence"])[0]["id"],"incidence-package")
        for key,t in ped.topics().items():
            related=gl.related(key,t)
            self.assertLessEqual(len(related),5)
            shell=verify.Document(ped.shell({key}))
            definitions=[n for n in shell.nodes if n.a.get("class")=="ped-term"]
            self.assertEqual([n.a["data-term-id"] for n in definitions],[e["id"] for e in related])
            for node,e in zip(definitions,related):
                self.assertTrue(any("inline-pedagogy" in p.classes for p in node.parents()))
                self.assertIn(e["definition"],node.text())
                self.assertIn(e["portfolio_use"],node.text())
                self.assertNotIn("open",node.a)

if __name__=="__main__":unittest.main()
