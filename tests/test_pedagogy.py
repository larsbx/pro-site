"""Deterministic source/help coverage and omission/substitution controls."""
from hashlib import sha256
import json
from pathlib import Path
import sys
import unittest

ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/"scripts"))
import pedagogy as ped, pedagogy_labs, verify_pedagogy as verify

class Pedagogy(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.home=(ROOT/"lab-41.11.html").read_text()
    def test_descriptions_and_trigger_coverage_on_static_pages(self):
        for path in [ROOT/"metadata.html",*ROOT.glob("lab-*.html"),ROOT/"glossary.html",ROOT/"normalization.html",ROOT/"workspace.html",*sorted((ROOT/"records").glob("*.html"))]:
            with self.subTest(path=path.name):
                a,b,keys=verify.check(path.read_text())
                self.assertGreater(a,0);self.assertGreater(b,0)
        for key,row in ped.topics().items():
            self.assertEqual(set(row),{"title","what","why"})
            self.assertTrue(all(row.values()),key)
    def test_omitted_or_substituted_help_is_refused(self):
        h=self.home
        cases=[
            h.replace('id="ped-desc-substitution--sigma-k"','id="bad-desc-sigma-k"'),
            h.replace('aria-describedby="ped-desc-substitution--sigma-k"','aria-describedby="ped-desc-substitution--sigma-steps"'),
            h.replace(ped.esc(ped.topics()["sigma-k"]["why"]),"A new proof of PSC."),
            h.replace('<body id="top">','<body id="top"><dialog id="ped-help-dialog"></dialog>'),
            h.replace('<body id="top">','<body id="top"><button data-ped-help="sigma-k">?</button>'),
        ]
        for i,html in enumerate(cases):
            with self.subTest(mutation=i):
                self.assertNotEqual(h,html)
                with self.assertRaises((AssertionError,KeyError)):verify.check(html)
    def test_guided_derivatives_retain_original_bytes(self):
        outputs=pedagogy_labs.products()
        receipt=json.loads(outputs[ROOT/"data/pedagogy-lab-provenance.json"])
        self.assertEqual(len(receipt["demos"]),3)
        for record in receipt["demos"]:
            raw=(ROOT/record["original"]).read_bytes()
            guided=outputs[ROOT/record["guided"]]
            start,tail=raw.split(b"</body>")
            self.assertTrue(guided.startswith(start))
            self.assertTrue(guided.endswith(b"</body>"+tail))
            self.assertEqual(sha256(raw).hexdigest(),record["original_sha256"])
            self.assertEqual(sha256(guided).hexdigest(),record["guided_sha256"])
            self.assertEqual(guided,(ROOT/record["guided"]).read_bytes())
        self.assertEqual((ROOT/"data/pedagogy-lab-provenance.json").read_bytes(),outputs[ROOT/"data/pedagogy-lab-provenance.json"])
    def test_visible_shell_stays_compact_and_local(self):
        self.assertIn('<details class="inline-pedagogy">',ped.shell({"sigma-k"}))
        self.assertIn('id="ped-desc-sigma-k"',ped.shell({"sigma-k"}))
        self.assertNotIn('id="ped-desc-sigma-steps"',ped.shell({"sigma-k"}))
        self.assertEqual(ped.page_keys('<!--ASTRO_ISLAND:atlas-->'),{k for k in ped.topics() if k.startswith("atlas-")})
        self.assertIn("poster-gridlock-city",ped.page_keys("<!--ASTRO_ISLAND:bml-->"))
