import copy, json, sys, unittest
from pathlib import Path
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import twist_catalogue as t

PROJECT = next(p for p in json.loads((ROOT / "data/projects.json").read_text())["projects"] if p["id"] == t.PROJECT)


class TwistCatalogue(unittest.TestCase):
    def test_vendored_file_is_bound_to_its_pin(self):
        t.validate(PROJECT)
        with self.assertRaises(ValueError):
            t.validate(PROJECT, t.PATH.read_bytes() + b"\n")
        moved = copy.deepcopy(PROJECT)
        next(s for s in moved["sources"] if s["id"] == t.SOURCE)["blob_sha"] = "0" * 40
        with self.assertRaises(ValueError):
            t.validate(moved)

    def test_grid_reproduces_booklet_correspondences(self):
        rows = dict(t.grid(t.load()))
        for label, start, finishes in (("Hexagon, ⅓", 17, range(1, 7)),
                                       ("Hexagon, ⅜ shifted", 39, (1, 2, 3, 4, 5, 6, 8, 9, 10, 11)),
                                       ("Hexagon, ¼", 50, (1, 2, 3, 4, 5, 6, 8, 9)),
                                       ("Hexagon, ¼ shifted", 60, (1, 2, 3, 4, 5, 6, 8, 9)),
                                       ("Pentagon, ¼ shifted", 71, (1, 2, 4, 5, 6))):
            for no, k in enumerate(finishes, start):
                self.assertIn(no, rows[label][k], (label, k))

    def test_every_cell_is_rendered_and_empties_are_counted(self):
        page, rows = t.render(PROJECT), t.grid(t.load())
        empty = sum(not v for _, r in rows for v in r.values())
        self.assertEqual(page.count("<td"), 9 * 11)
        self.assertEqual(page.count('class="twist-empty"'), empty)
        self.assertIn(f"Of the 99 pairs, {empty} have no numbered work", page)

    def test_counts_and_rim_fit_quoted_in_the_claims(self):
        catalogue = t.load()
        claims = {c["title"]: c["text"] for c in PROJECT["claims"]}
        self.assertIn(f"{len(catalogue['works'])} rows", claims["A catalogue of the booklet’s twist folds"])
        rim = catalogue["trends"]["rim_protrusion_deg"]["data"]
        self.assertEqual({n: 540 / int(n) - 90 for n in rim}, rim)
        self.assertTrue(all(540 / n - 90 < 0 for n in range(7, 12)))


if __name__ == "__main__":
    unittest.main()
