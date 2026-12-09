"""Check the exact quotient and its source-linked static/standalone guide."""
import sys
from pathlib import Path
from html.parser import HTMLParser
import unittest

ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/"scripts"))
import build,normalization as norm,portfolio_index as idx
from verify_pedagogy import check

class NormalizationTests(unittest.TestCase):
    def test_complete_rotation_partition(self):
        rows=norm.orbit_catalogue()
        self.assertEqual(tuple((r,len(m)) for r,m in rows),(
            ("0000",1),("0001",4),("0011",4),("0101",2),("0111",4),("1111",1)))
        self.assertTrue(norm.check_catalogue(rows))
        self.assertEqual(sum(len(m) for _,m in rows),16)
        self.assertEqual("0011".count("1"),"0101".count("1"))
        self.assertNotIn("0101",dict(rows)["0011"])
    def test_reject_incomplete_substituted_duplicate_or_noncanonical(self):
        rows=norm.orbit_catalogue()
        rep,members=rows[1]
        for bad in (rows[:-1], rows+(rows[0],), (rows[0],(rep,members[:-1]))+rows[2:],
                    (rows[0],(rep,members[:-1]+("1111",)))+rows[2:],
                    (rows[0],(members[-1],members))+rows[2:],
                    (rows[0],(rep,members+(members[0],)))+rows[2:]):
            self.assertFalse(norm.check_catalogue(bad))
    def test_source_bindings_and_routes(self):
        data=build.load_catalog();index=idx.load_index()
        page=build.render_normalization(data,index)
        self.assertEqual((ROOT/"normalization.html").read_text(),page)
        self.assertIn(norm.ESTATE_SOURCE,page)
        self.assertEqual(page.count('data-orbit='),6)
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
