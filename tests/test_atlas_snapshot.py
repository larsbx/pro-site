"""Offline refusal and binding controls for the archived atlas."""
import copy
from hashlib import sha256
import json
from pathlib import Path
import sys
import unittest

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/"scripts"))
import prepare_atlas as atlas


class AtlasSnapshotTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.prov = atlas.read_json((ROOT/"data/island-provenance.json").read_bytes())
        cls.html, cls.stamp = atlas.verify_receipt(cls.prov)
        cls.full = atlas.extract(cls.html)
        cls.crosswalk = atlas.CROSSWALK.read_bytes()
        cls.contract = atlas.source_contract()

    def project(self, full=None, crosswalk=None):
        return atlas.project(self.full if full is None else full,
                             self.crosswalk if crosswalk is None else crosswalk,
                             self.contract)

    def test_archive_receipt_and_recovered_exact_bytes(self):
        pin = self.prov["atlas_artifact"]
        raw, projected = self.project()
        self.assertEqual(sha256(raw).hexdigest(),pin["recovered_exact_sha256"])
        self.assertTrue(sha256(raw).hexdigest().startswith(pin["emitter_stamp_prefix"]))
        self.assertEqual(raw,(atlas.GEN/"atlas-exact.json").read_bytes())
        out = json.loads((atlas.GEN/"atlas-data.json").read_bytes())
        for k,v in projected.items():
            self.assertEqual(out[k],v)
        self.assertEqual(set(out["exact"]),self.contract["SECTIONS"])
        self.assertEqual(len(out["display"]["addresses"]),357)
        self.assertEqual(len(out["display"]["components"]),26)
        self.assertEqual(len(out["exact"]["counts"]),49)
        self.assertEqual(len(out["exact"]["graphs"]),6)
        self.assertEqual(len(out["exact"]["incidence"]),4)
        self.assertEqual(len(out["exclusion"]),12)
        self.assertEqual(out["incidence_link"]["atlas_id"],"tip")
        self.assertEqual(out["incidence_link"]["angles"],[[1,2]])

    def test_names_are_complete_root_sets_and_emitter_aliases(self):
        _, data = self.project()
        components = data["display"]["components"]
        named = next(c for c in components if c["atlas_id"]=="bulb-1/2.1/2")
        self.assertEqual(named["rays"],[[6,15],[9,15]])
        self.assertIn("satellite period 4",named["names"])
        self.assertTrue(any(c["name"] is None and c["atlas_id"] is None for c in components))
        self.assertEqual(sum(c["atlas_id"] is not None for c in components),8)

    def test_scope_and_nonclaims_are_preserved_even_on_wide_control(self):
        _, data = self.project()
        for r in data["exact"]["incidence"]:
            self.assertIs(r["certificate_emitted"],False)
            self.assertIs(r["theorem_import"],False)
            self.assertIs(r["proves_c1"],False)
        good = next(r for r in data["exact"]["incidence"] if r["half_width_den_power"]==8)
        wide = next(r for r in data["exact"]["incidence"] if r["half_width_den_power"]==0)
        self.assertTrue(good["packaged"])
        self.assertFalse(wide["packaged"])
        self.assertTrue(wide["ambiguous"])
        self.assertEqual((wide["excluded"],wide["required"]),(1,5))

    def test_refuse_missing_sections_floats_placement_and_carrier_substitutions(self):
        def named(x): return next(c for c in x["components"] if c["atlas_id"]=="bulb-1/2.1/2")
        mutations = {
            "missing section":lambda d:d.pop("density"),
            "float in exact count":lambda d:d["counts"][0].update(count=1.0),
            "float in exact box":lambda d:d["certificates"][0].update(horizon=3.0),
            "missing address":lambda d:d["misiurewicz"].pop(),
            "substituted address":lambda d:d["misiurewicz"][0].update(num=0),
            "duplicate address":lambda d:d["misiurewicz"].append(d["misiurewicz"][0]),
            "disagreement":lambda d:d["misiurewicz"][0].update(agrees=False),
            "false name":lambda d:named(d).update(name="Invented"),
            "partial root set":lambda d:named(d).update(rays=[[6,15]]),
            "wrong period":lambda d:named(d).update(period=5),
            "unpaired coordinates":lambda d:d["tunings"][0].update(re=None),
            "box projection mismatch":lambda d:d["certificates"][0]["re_f"].__setitem__(0,0.0),
            "dangling graph endpoint":lambda d:d["graphs"][1]["separators"].append([0,999]),
            "nonproductive pair missing":lambda d:d["graphs"][1]["nonproductive_pairs"].pop(),
            "carrier substitution":lambda d:d["incidence"][0]["carrier"][1].update(id="other"),
            "invented certificate":lambda d:d["incidence"][0].update(certificate_emitted=True),
            "invented theorem import":lambda d:d["incidence"][0].update(theorem_import=True),
            "invented C1":lambda d:d["incidence"][0].update(proves_c1=True),
        }
        for name, mutate in mutations.items():
            with self.subTest(name=name):
                d=copy.deepcopy(self.full);mutate(d)
                with self.assertRaises((ValueError,KeyError,TypeError)):
                    self.project(d)

    def test_refuse_wrong_manifest_or_crosswalk(self):
        for key,value in (("html_sha256","0"*64),("manifest_sha256","0"*64),
                          ("finite_revision","0"*40),("emitter_stamp_prefix","0"*12),
                          ("conclusion","failure")):
            with self.subTest(key=key):
                bad=copy.deepcopy(self.prov);bad["atlas_artifact"][key]=value
                with self.assertRaises(ValueError):atlas.verify_receipt(bad)
        d=json.loads(self.crosswalk)
        d["edges"]=[e for e in d["edges"] if e["source"]!="fmr-emitter-incidence-tip"]
        with self.assertRaises(ValueError):self.project(crosswalk=atlas.compact(d))

    def test_refuse_duplicate_json_keys_and_nonfinite_values(self):
        for raw in ('{"counts":0,"counts":1}','{"re":NaN}','{"re":Infinity}'):
            with self.assertRaises(ValueError):atlas.read_json(raw)


if __name__=="__main__":
    unittest.main()
