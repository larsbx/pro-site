"""Independent exact controls for the arborescent research exposition.

These test the illustrated finite carriers and the source-binding contract.
They do not re-prove the manuscript asymptotics or the source topology.
"""
import copy
from collections import deque
from itertools import product
from math import factorial, gcd, comb
from pathlib import Path
import sys
import unittest
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/"scripts"))
import build, portfolio_index, reading_site, tangle_typology as t, theorems
from verify_pedagogy import Document

class TangleTypology(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data=build.load_catalog()
        cls.project=next(p for p in cls.data["projects"] if p["id"]==t.PROJECT)
        cls.bundle=theorems.bundle()
        cls.manifest=t.validate(cls.project,cls.bundle)
    def test_literal_branching_and_marked_flip_counts(self):
        for m in (1,2,3):
            for n in range(3):
                # Independent integer arity formula; compare literal tree carrier.
                closed=sum(factorial(2*n+j)*m**(n+j+1)//
                           (factorial(n-j)*factorial(j)*factorial(n+j+1))
                           for j in range(n+1))
                self.assertEqual(len(t.trees(m,n)),closed)
                self.assertEqual(len(set(t.trees(m,n))),closed)
        c=t.example_counts()
        self.assertEqual((c["raw"],c["pair"],c["marked"],c["marked_orbits"]),(192,81,768,192))
        self.assertEqual((c["independent"],c["guarded"]),((192,384,192),(192,384,0)))
        domain=set(t.trees(2,2))
        for tree in domain:
            for a in range(4):
                for b in range(4):
                    self.assertIn(t.reflect(tree,a),domain)
                    self.assertEqual(t.reflect(t.reflect(tree,a),b),t.reflect(tree,a^b))
            self.assertEqual(len({(t.reflect(tree,g),g) for g in range(4)}),4)

    def test_necklace_and_bracelet_control(self):
        def phi(d):return sum(gcd(i,d)==1 for i in range(1,d+1))
        for m in (2,3):
            for k in (3,4,5):
                seen=set()
                for w in product(range(m),repeat=k):
                    if w in seen:continue
                    seen.update(v[i:]+v[:i] for v in (w,w[::-1]) for i in range(k))
                # Compute each distinct orbit independently by a minimum key.
                reps={min(v[i:]+v[:i] for v in (w,w[::-1]) for i in range(k))
                      for w in product(range(m),repeat=k)}
                fixed=sum(phi(d)*m**(k//d) for d in range(1,k+1) if k%d==0)
                fixed+= k*m**((k+1)//2) if k%2 else (k//2)*(m**(k//2+1)+m**(k//2))
                self.assertEqual(len(reps),fixed//(2*k))
                self.assertEqual(len(seen),m**k)

    def test_pinned_bounded_valence_example(self):
        for k in range(2,7):
            order=t.path_base_orders(k)
            selected=list(product(*order))
            self.assertEqual(len(set(selected)),2**k)
            self.assertLessEqual(max(len(base) for row in selected for base in row),4)
            abbr={tuple(tuple(b for b in base if not b.startswith("R")) for base in row) for row in selected}
            self.assertEqual(len(abbr),1)
            self.assertTrue(all(sum(b.startswith("R") for b in base)==1 for row in selected for base in row))
        self.assertEqual(t.path_base_orders(3),(
            (("f0","s0","R0"),("f0","R0","s0")),
            (("s0","s1","f1","R1"),("s0","s1","R1","f1")),
            (("s1","f2","R2"),("s1","R2","f2")),
        ))

    def test_gaussian_rank_by_independent_graph_distance(self):
        for o,r in product(range(4),repeat=2):
            start="O"*o+"R"*r
            queue=deque([start]);distance={start:0}
            while queue:
                w=queue.popleft()
                for i in range(len(w)-1):
                    if w[i]==w[i+1]:continue
                    v=w[:i]+w[i:i+2][::-1]+w[i+2:]
                    if v not in distance:
                        distance[v]=distance[w]+1;queue.append(v)
            groups=t.rank_words(o,r)
            self.assertEqual(len(distance),comb(o+r,r))
            self.assertEqual({w:d for d,words in groups.items() for w in words},distance)
        self.assertEqual([len(v) for v in t.rank_words(2,2).values()],[1,1,2,1,1])

    def test_parallel_formula_control(self):
        for n in range(9):
            for word in product("OR",repeat=n):
                ring_positions=[i for i,v in enumerate(word) if v=="R"][::-1]
                r=len(ring_positions)
                ds=[n-k-p for k,p in enumerate(ring_positions,1)]
                formula=max((d+r-k for k,d in enumerate(ds,1) if d>0),default=0)
                w=list(word);rounds=0
                while True:
                    steps=[i for i in range(len(w)-1) if w[i:i+2]==["R","O"]]
                    if not steps:break
                    for i in steps:w[i:i+2]=["O","R"]
                    rounds+=1
                self.assertEqual(rounds,formula)
                self.assertEqual(sum(ds),t.word_inversions(word))

    def test_taxonomy_rejects_unbound_membership_and_revision(self):
        for mutation in (
            lambda d:d.update(revision="main"),
            lambda d:d["axes"].pop(),
            lambda d:d["axes"][1]["results"].append(d["axes"][0]["results"][0]),
            lambda d:d["axes"][0]["sources"].remove("presentation-growth"),
            lambda d:d["axes"][0]["classes"].append(d["axes"][0]["classes"][0]),
            lambda d:d["counting"][0].update(result="not-a-result"),
            lambda d:d["counting"].pop(),
            lambda d:d["checks"].pop("ring-rank"),
            lambda d:d["checks"]["association-word"].update(result="missing"),
            lambda d:d["checks"]["association-word"].update(answer=""),
        ):
            bad=copy.deepcopy(self.manifest);mutation(bad)
            with self.assertRaises(ValueError):t.validate(self.project,self.bundle,bad)

    def test_transfer_examples_independently(self):
        def binary_trees(word):
            if len(word)==1:
                return (word[0],)
            return tuple((a,b) for i in range(1,len(word))
                         for a in binary_trees(word[:i]) for b in binary_trees(word[i:]))
        def leaves(tree):
            return (tree,) if isinstance(tree,str) else leaves(tree[0])+leaves(tree[1])
        for word,count in ((("A","B","A"),2),(("A","B","A","B"),5)):
            presentations=binary_trees(word)
            self.assertEqual(len(set(presentations)),count)
            self.assertEqual({leaves(p) for p in presentations},{word})
        # All nonidentity actions leave the identity-only root-label slice.
        self.assertEqual({0^g for g in range(1,4)},{1,2,3})
        self.assertEqual(len(set(product(*t.path_base_orders(4)))),16)
        guarded=[(i,j) for i,j in product(range(3),repeat=2) if not (i and j)]
        self.assertEqual(len(guarded),5)
        self.assertEqual(len(guarded)*len(t.trees(2,2)),960)
        self.assertEqual(9*len(t.trees(2,2)),1728)
        self.assertEqual(t.word_inversions("RORO"),3)
        self.assertEqual(t.word_inversions("OROR"),1)
        self.assertEqual(t.word_inversions("OORR"),0)

    def test_proof_guides_are_complete_and_source_bound(self):
        notes=copy.deepcopy(self.bundle["notes"])
        records=self.bundle["records"];sources=self.bundle["sources"]
        covered=[r for r in records if r["project"]==t.PROJECT]
        self.assertEqual(len(covered),18)
        for r in covered:
            self.assertGreaterEqual(len(notes[r["id"]]["steps"]),2)
        import exposition
        self.assertEqual(exposition.theorem_notes(records,sources,notes),notes)
        bad=copy.deepcopy(notes);del bad[covered[0]["id"]]["steps"]
        with self.assertRaises(ValueError):exposition.theorem_notes(records,sources,bad)
        bad=copy.deepcopy(notes);bad[covered[0]["id"]]["steps"][1]=bad[covered[0]["id"]]["steps"][0]
        with self.assertRaises(ValueError):exposition.theorem_notes(records,sources,bad)
        bad=copy.deepcopy(notes);bad[covered[0]["id"]]["record_sha256"]="0"*64
        with self.assertRaises(ValueError):exposition.theorem_notes(records,sources,bad)

    def test_reading_entry_features_examples_before_proofs(self):
        page=reading_site.subject(self.data,portfolio_index.load_index(),t.PROJECT,self.bundle)
        doc=Document(page)
        positions={n.a.get("id"):i for i,n in enumerate(doc.nodes) if "id" in n.a}
        self.assertLess(positions["tangle-typology"],positions["project-result"])
        self.assertEqual([n.a["data-tangle-axis"] for n in doc.nodes if "data-tangle-axis" in n.a],list(t.AXIS_IDS))
        figures=[n for n in doc.nodes if "data-tangle-figure" in n.a]
        self.assertEqual([f.a["data-tangle-figure"] for f in figures],
                         list(t.FIGURE_IDS))
        for fig in figures:
            children=[n for n in doc.nodes if fig in list(n.parents())]
            self.assertEqual(sum("data-tangle-help" in n.a for n in children),1)
            self.assertTrue(any(n.tag=="figcaption" for n in children))
        statements=[n for n in doc.nodes if "data-theorem-statement" in n.a]
        self.assertCountEqual([n.a["data-theorem-statement"] for n in statements],
                            [t.PREFIX+key for a in self.manifest["axes"] for key in a["results"]])
        self.assertIn("Correspondence to the published topological classification and independent priority are not established",page)
        checks=[n for n in doc.nodes if "data-tangle-check" in n.a]
        self.assertEqual([n.a["data-tangle-check"] for n in checks],list(t.FIGURE_IDS))
        self.assertTrue(all(n.tag=="details" and "open" not in n.a for n in checks))
        self.assertLess(doc.nodes.index(figures[0]),next(i for i,n in enumerate(doc.nodes) if "data-main-result" in n.a))
        self.assertEqual(len([n for n in doc.nodes if "data-exposition-proof" in n.a]),18)
        self.assertIn("Undetermined cutoff",page)
        self.assertFalse(any(n.tag=="astro-island" or n.tag=="script" for n in doc.nodes))
        self.assertTrue(all(n.a["href"].split("#")[-1] in positions for n in doc.nodes if n.tag=="a" and n.a.get("href","").startswith("#")))
