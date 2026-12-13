import json, unittest, subprocess, sys
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
class StructureCoverage(unittest.TestCase):
    def test_generated_inventory_and_boundaries(self):
        subprocess.run([sys.executable,str(ROOT/'scripts/prepare_structure_coverage.py'),'--check'],check=True)
        m=json.loads((ROOT/'data/atlas-structure-coverage.json').read_text())
        e=m['entries']
        self.assertEqual(len({x['atlas_id'] for x in e}),48)
        self.assertEqual(sum(x['kind']=='class' for x in e),18)
        self.assertEqual(sum(any(r['result']=='checked-finite' for r in x['rows']) for x in e),12)
        self.assertFalse(any(r['result']=='checked-import' for x in e for r in x['rows']))
        for x in e:
            self.assertTrue(x['rows'])
            for r in x['rows']:
                self.assertEqual(r['atlas_id'],x['atlas_id'])
                if r['result']=='pending': self.assertTrue(r['dependencies'])
                if r['result']=='checked-finite': self.assertIsNotNone(r['witness'])
