"""The wake lab draws traced rays only from a manifest bound to its view, rows and renderers."""
import copy
import json
from pathlib import Path
import re
import sys
import unittest

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "scripts"))
import prepare_islands as islands

ROWS = json.loads((ROOT / "src/generated/wake-data.json").read_text())["rows"]
MANIFEST = json.loads((ROOT / "data/wake-lab-rays.json").read_text())


class WakeLabRays(unittest.TestCase):
    def test_manifest_covers_every_row_and_is_current(self):
        rays = islands.traced_rays(ROWS)
        self.assertEqual(len(rays), 45)
        self.assertEqual(json.loads((ROOT / "src/generated/wake-rays.json").read_text()), rays)

    def test_refusals(self):
        def refused(change):
            m = copy.deepcopy(MANIFEST)
            change(m)
            with self.assertRaises(AssertionError):
                islands.traced_rays(ROWS, m)
        refused(lambda m: m["renderers"].update({"scripts/render_wake_context.py": "0" * 64}))
        refused(lambda m: m["rays"].pop("3/7"))
        refused(lambda m: m.update(view=[-2.0, 0.8, -1.15, 1.15]))
        refused(lambda m: m["rays"]["3/7"][0].append([-0.5, 0.5]))  # ends away from the 3/7 root
        refused(lambda m: m["rays"]["1/2"].pop())

    def test_lab_draws_traced_rays_not_the_template_curves(self):
        lib = (ROOT / "src/lib/wake.mjs").read_text()
        self.assertNotIn("bezierCurveTo", lib)
        self.assertIn("export function drawWake(canvas,row,background,rays)", lib)
        island = (ROOT / "src/components/islands/WakeIsland.jsx").read_text()
        self.assertIn('import traced from "../../generated/wake-rays.json"', island)
        self.assertEqual(tuple(map(int, re.search(r'width="(\d+)" height="(\d+)" class="wake-raster"', island).groups())), islands.LAB_SIZE)


if __name__ == "__main__":
    unittest.main()
