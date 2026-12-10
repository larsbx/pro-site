"""The PSC manuscript is a single, scoped, byte-bound link under its theorem."""
import copy
from pathlib import Path
import sys
import tempfile
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"scripts"))
import research_papers as papers
import build
import portfolio_index as idx
from verify_pedagogy import Document

class ResearchPapers(unittest.TestCase):
    def test_scope_and_placement(self):
        catalogue=build.load_catalog()
        index=idx.load_index()
        manifest=papers.validate()
        self.assertEqual(len(manifest),1)
        paper=manifest[0]
        self.assertEqual(paper["theorem_id"],"T-pisot-family-spectrum")
        self.assertEqual(paper["status"],"manuscript-review-pending")
        self.assertEqual(paper["source_revision"],"69baf6795ab0dc3bd77e342820bc142b4f38522f")
        entry=idx.lookup(index,"project","pisot")[2]
        for html in ((ROOT/"records/11.11.html").read_text(),build.render_record(catalogue,index,entry,astro=True)):
            doc=Document(html)
            found=[n for n in doc.nodes if n.a.get("id")=="paper-psc-determinant-two"]
            self.assertEqual(len(found),1)
            node=found[0]
            self.assertEqual(node.a["data-paper-theorem"],paper["theorem_id"])
            theorem=next(n for n in doc.nodes if n.a.get("data-theorem-statement")==paper["theorem_id"])
            self.assertIs(node.parent,theorem.parent)
            self.assertEqual(node.parent.children[node.parent.children.index(theorem)+1],node)
            self.assertIn("independent review pending",node.text())
            links=[n.a["href"] for n in doc.nodes if n.tag=="a" and node in list(n.parents())]
            self.assertEqual(links,["../"+f["path"] for f in paper["files"]])
        self.assertNotIn("paper-psc-determinant-two",(ROOT/"index.html").read_text())
        self.assertNotIn("paper-psc-determinant-two",(ROOT/"workspace.html").read_text())
        for record in (ROOT/"records").glob("*.html"):
            if record.name!="11.11.html":self.assertNotIn("paper-psc-determinant-two",record.read_text())

    def test_manifest_and_staging_controls(self):
        valid=papers.validate()
        for mutate in (lambda x:x[0].update(status="published"),
                       lambda x:x[0].update(theorem_id="T-missing"),
                       lambda x:x[0]["files"][0].update(sha256="0"*64),
                       lambda x:x[0]["files"][0].update(path="../private.pdf")):
            bad=copy.deepcopy(valid);mutate(bad)
            with self.assertRaises(ValueError):papers.validate(payload={"version":1,"papers":bad})
        with tempfile.TemporaryDirectory() as td:
            target=Path(td);papers.stage(target);papers.verify_staged(target)
            pdf=target/valid[0]["files"][0]["path"]
            self.assertTrue(pdf.read_bytes().startswith(b"%PDF-"))
            pdf.write_bytes(b"changed")
            with self.assertRaises(ValueError):papers.verify_staged(target)
