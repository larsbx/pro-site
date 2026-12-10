"""Check the compact source-linked static and standalone methodology guide."""
import sys
from pathlib import Path
import unittest

ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/"scripts"))
import build,normalization as norm,portfolio_index as idx,pedagogy as ped
from verify_pedagogy import check

class NormalizationTests(unittest.TestCase):
    def test_redundant_rotation_example_is_absent(self):
        data=build.load_catalog();index=idx.load_index()
        for page in (build.render_normalization(data,index),build.render(data,standalone=True)):
            for marker in ('Exact example · rotation of four bits','class="normalization-example"',
                           'data-orbit=','normalization-orbits','Representative 0000, class size'):
                self.assertNotIn(marker,page)
        self.assertNotIn('normalization-orbits',ped.topics())

    def test_methodology_and_project_applications_are_retained(self):
        page=build.render_normalization(build.load_catalog(),idx.load_index())
        for marker in ('id="normalization-why"','id="normalization-how"','id="normalization-where"',
                       'Finitize','Normalize','Decide','Certify','Lift only when justified',
                       'Canonicality:','Methods and certificates','Canonical estate reference'):
            self.assertIn(marker,page)
        self.assertEqual(page.count('class="normalization-case"'),10)
    def test_source_bindings_and_routes(self):
        data=build.load_catalog();index=idx.load_index()
        page=build.render_normalization(data,index)
        self.assertEqual((ROOT/"normalization.html").read_text(),page)
        self.assertIn(norm.ESTATE_SOURCE,page)
        self.assertNotIn('data-orbit=',page)
        check(page)
        self.assertEqual(len(norm.PROJECTS),len(norm.CASES))
        for pid,_,_,_,names in norm.CASES:
            p=next(p for p in data["projects"] if p["id"]==pid)
            entry=idx.lookup(index,"project",pid)[2]
            self.assertIn(f'href="records/{entry["id"]}.html"',page)
            self.assertIn('href="../normalization.html"',(ROOT/"records"/f'{entry["id"]}.html').read_text())
            for name in names:
                source=next(s for s in p["sources"] if s["id"]==name)
                self.assertIn(source["url"],page)
        standalone=build.render(data,standalone=True)
        self.assertIn('id="normalization"',standalone)
        self.assertIn('href="#normalization"',standalone)
        self.assertNotIn('href="normalization.html"',standalone)
        check(standalone)
