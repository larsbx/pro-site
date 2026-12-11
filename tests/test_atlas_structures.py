"""Regression tests for the pinned structure-image recipes and portfolio leads."""
from __future__ import annotations

import cmath
import copy
from fractions import Fraction
from hashlib import sha256
from html.parser import HTMLParser
import json
import math
from pathlib import Path
import sys
import unittest

ROOT=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(ROOT/"scripts"))
import prepare_atlas_snapshots as s
import atlas_gallery as gallery
import build
import portfolio_index as idx
import verify_pedagogy as pedagogy


class SnapshotTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data,cls.crosswalk,cls.source=s.checked_inputs()
        cls.m=s.verify()
        cls.by_id={r["id"]:r for r in cls.m["snapshots"]}

    def test_exact_source_keys_and_distinct_classes(self):
        from collections import Counter
        self.assertEqual(Counter(r["group"] for r in self.by_id.values()),
                         {"components":9,"valleys":6,"points":5,"julia":9})
        nodes={r["id"]:r for r in self.crosswalk["nodes"]}
        for r in self.by_id.values():
            b=r["binding"]
            if r["group"]=="components":
                c=self.data["display"]["components"][b["component_row"]]
                self.assertEqual(b["period"],c["period"])
                self.assertEqual(s.frac_set(b["root_rays"]),s.frac_set(c["rays"]))
                self.assertEqual(r["render"]["anchor"],[c["re"],c["im"]])
                if b["atlas_node"]:
                    key=nodes[b["atlas_node"]]["key"]
                    self.assertEqual(s.frac_set(c["rays"]),s.frac_set(key["root_angles"]))
                    self.assertEqual(key["period"],c["period"])
                else:
                    self.assertEqual(b["emitter_alias"],"primitive period 4")
            elif r["group"]=="valleys":
                k=nodes[b["atlas_node"]]["key"]
                acc=k["accumulation"]
                p=nodes[acc["parent"]]["key"]["period"]
                lam=cmath.exp(2j*math.pi*float(Fraction(acc["rotation"])))
                independently=lam/2-lam**2/4 if p==1 else lam/4-1
                x,y=r["render"]["anchor"]
                self.assertAlmostEqual(x,independently.real,places=12)
                self.assertAlmostEqual(y,independently.imag,places=12)
                self.assertEqual(b["accumulation"],acc)
                self.assertIn((acc["parent"]),b["region_at"])
            elif r["group"]=="julia":
                self.assertIn({"source":b["atlas_node"],"relation":"julia-set-of","target":b["julia_set_of"]},
                              self.crosswalk["edges"])
                if "exact_parameter" in b:
                    self.assertEqual(r["render"]["parameter"],[float(Fraction(a)) for a in b["exact_parameter"]])
                else:
                    c=self.data["display"]["components"][b["component_row"]]
                    self.assertEqual(b["julia_set_of"],c["atlas_id"])
                    self.assertEqual(r["render"]["parameter"],[c["re"],c["im"]])
        self.assertEqual(self.by_id["seahorse-valley"]["render"]["anchor"],
                         self.by_id["double-spiral-valley"]["render"]["anchor"])
        self.assertNotEqual(self.by_id["seahorse-valley"]["render"]["camera_center"],
                            self.by_id["double-spiral-valley"]["render"]["camera_center"])
        self.assertEqual({r["id"] for r in self.m["omissions"]},{"golden-mean-siegel","siegel-disk"})
        self.assertFalse({"golden-mean-siegel","julia-siegel-disk"}&self.by_id.keys())

    def test_images_and_conjugate_controls(self):
        for r in self.by_id.values():
            image=(ROOT/r["image"]).read_bytes()
            self.assertEqual(sha256(image).hexdigest(),r["image_receipt"]["sha256"])
            raw=s.decode_png(image,r["render"]["size"])
            self.assertEqual(sha256(raw).hexdigest(),r["image_receipt"]["pixel_sha256"])
            self.assertGreater(len(set(zip(raw[0::3],raw[1::3],raw[2::3]))),30,r["id"])
        for a,b in (("rabbit-bulb","co-rabbit-bulb"),("julia-douady-rabbit","julia-co-rabbit"),("c-i","c-minus-i")):
            ra,rb=self.by_id[a],self.by_id[b]
            aa=s.decode_png((ROOT/ra["image"]).read_bytes(),ra["render"]["size"])
            bb=s.decode_png((ROOT/rb["image"]).read_bytes(),rb["render"]["size"])
            w,h=ra["render"]["size"];stride=w*3
            self.assertEqual(aa,b"".join(bb[i*stride:(i+1)*stride] for i in range(h-1,-1,-1)),(a,b))

    def test_pixel_modes_are_distinct(self):
        # Independently evaluate a small lattice of finite iterations. Test
        # bounded/escaped status only; colours beyond that are presentation.
        for name,mode in (("main-cardioid","parameter"),("julia-basilica","julia")):
            spec=copy.deepcopy(self.by_id[name]);render=spec["render"]
            render.update(size=[15,11],camera_center=[0,0],horizontal_span=4.0,iterations=80)
            actual=s.pixels(spec)
            w,h=render["size"];delta=render["horizontal_span"]/w
            for y in range(h):
                for x in range(w):
                    value=complex((x+.5-w/2)*delta,(h/2-y-.5)*delta)
                    c=value if mode=="parameter" else complex(*render["parameter"])
                    z=0j if mode=="parameter" else value
                    for _ in range(render["iterations"]):
                        if z.real*z.real+z.imag*z.imag>64:break
                        z=z*z+c
                    remains=z.real*z.real+z.imag*z.imag<=64
                    i=3*(y*w+x)
                    self.assertEqual(actual[i:i+3]==bytes(s.BOUNDED),remains,(name,x,y))

    def test_refuse_omission_and_substitution(self):
        mutations=[
            lambda m:m["source"].update(finite_revision="0"*40),
            lambda m:m["snapshots"].pop(),
            lambda m:m["snapshots"][0]["binding"].update(component_row=1),
            lambda m:m["snapshots"][0]["binding"].update(root_rays=[[1,3]]),
            lambda m:m["snapshots"][0]["render"].update(camera_center=[-1,0]),
            lambda m:m["snapshots"][0]["image_receipt"].update(sha256="0"*64),
            lambda m:m["snapshots"][0]["image_receipt"].update(pixel_sha256="0"*64),
            lambda m:m["featured"].reverse(),
        ]
        for i,mutate in enumerate(mutations):
            with self.subTest(case=i):
                m=copy.deepcopy(self.m);mutate(m)
                with self.assertRaises((ValueError,KeyError,TypeError)):s.verify(m)

    def test_gallery_leads_entry_and_retains_live_atlas(self):
        catalog=build.load_catalog();index=idx.load_index()
        record=idx.lookup(index,"project","math-vizops")[2]
        home=build.render(catalog,astro=True)
        entry=home.split('id="project-math-vizops"',1)[1].split("</li>",1)[0]
        self.assertEqual(entry.count("data-atlas-snapshot="),0)
        gallery=build.render_lab(catalog,index,idx.lookup(index,"demo","mandelbrot-atlas")[2])
        self.assertEqual(gallery.count("data-atlas-snapshot="),3)
        for id in self.m["featured"][:3]:
            self.assertIn('data-atlas-snapshot="'+id+'"',gallery)
        page=build.render_record(catalog,index,record,astro=True)
        self.assertEqual(page.count("data-atlas-snapshot="),29)
        self.assertLess(page.index('id="atlas-structures"'),page.index("<!--ASTRO_ISLAND:atlas-->"))
        self.assertEqual(page.count("<!--ASTRO_ISLAND:atlas-->"),1)
        self.assertEqual(page.count("<!--ASTRO_ISLAND:wake-->"),1)
        self.assertIn('data-ped-note="atlas-snapshot-gallery"',page)
        self.assertIn('../data/atlas-snapshots.json',page)
        for r in self.by_id.values():
            self.assertIn('id="atlas-snapshot-'+r["id"]+'"',page)
            self.assertIn('src="../'+r["image"]+'"',page)
            self.assertIn('data-ped-note="'+r["topic"]+'"',page)
        # The static counterpart contains every image and accessible help
        # before the compact existing archive/wake posters.
        static=build.render_record(catalog,index,record)
        pedagogy.check(static)
        self.assertIn('class="record-visuals"',static)


if __name__=="__main__":unittest.main()
