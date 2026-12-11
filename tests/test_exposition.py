"""Reject mechanical regressions; mathematical interpretation remains a review obligation."""
import copy
import json
from pathlib import Path
import sys
import unittest

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import build
import exposition
import theorems
import portfolio_index as idx
from verify_pedagogy import Document

class Exposition(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data=build.load_catalog()
        cls.catalog=theorems.bundle()
        cls.records=cls.catalog['records']
        cls.sources=cls.catalog['sources']
        cls.notes=cls.catalog['notes']

    def test_authored_prose(self):
        exposition.audit(self.data)

    def test_missing_stale_and_empty_notes_rejected(self):
        rid=self.records[0]['id']
        for change in (
            lambda n:n.pop(rid),
            lambda n:n[rid].update(lead='Obviously true.'),
            lambda n:n[rid].update(idea=' '),
            lambda n:n[rid].update(idea=n[rid]['lead']),
            lambda n:n[rid].update(lead='word '*66),
        ):
            notes=copy.deepcopy(self.notes);change(notes)
            with self.assertRaises(ValueError):
                exposition.theorem_notes(self.records,self.sources,notes)
        records=copy.deepcopy(self.records);records[0]['scope']+=' Changed.'
        with self.assertRaisesRegex(ValueError,'review explanation'):
            exposition.theorem_notes(records,self.sources,self.notes)
        sources=copy.deepcopy(self.sources)
        sources[self.records[0]['evidence'][0]['source']]['revision']='0'*40
        with self.assertRaisesRegex(ValueError,'review explanation'):
            exposition.theorem_notes(self.records,sources,self.notes)

    def test_spiral_render_order_on_all_project_and_register_pages(self):
        index=idx.load_index()
        pages=[ROOT/'workspace.html']
        for p in self.data['projects']:
            entry=idx.lookup(index,'project',p['id'])[2]
            page=ROOT/'records'/f"{entry['id']}.html"
            pages.append(page)
            nodes=Document(page.read_text()).nodes
            lead=next(n for n in nodes if 'project-intro' in n.classes)
            visual=next(n for n in nodes if n.a.get('id')=='project-visuals')
            result=next(n for n in nodes if n.a.get('id')=='project-result')
            self.assertLess(nodes.index(visual),nodes.index(lead))
            self.assertLess(nodes.index(lead),nodes.index(result))
        for path in pages:
            nodes=Document(path.read_text()).nodes
            for n in nodes:
                rid=n.a.get('data-theorem-statement')
                if not rid: continue
                parts=[c for c in n.children if not isinstance(c,str)]
                classes=[c.classes for c in parts]
                lead=next(i for i,c in enumerate(parts) if c.a.get('data-exposition-role')=='lead')
                idea=next(i for i,c in enumerate(parts) if c.a.get('data-exposition-role')=='idea')
                seq=[lead,next(i for i,cs in enumerate(classes) if 'theorem-math' in cs),idea]+[next(i for i,cs in enumerate(classes) if name in cs) for name in ('theorem-scope','theorem-actions')]
                self.assertEqual(seq,sorted(seq),rid)
                self.assertEqual(parts[seq[0]].text(),self.notes[rid]['lead'])
                self.assertIn(self.notes[rid]['idea'],parts[seq[2]].text())

    def test_empty_assurance_detection_and_duplicate_entry(self):
        for value in ('Clearly this holds.', 'OBVIOUSLY.', 'It is easy to see.'):
            with self.assertRaises(ValueError): exposition.prose(value,'fixture')
        data=copy.deepcopy(self.data)
        data['projects'][0]['overview'][0]=data['projects'][0]['deck']
        with self.assertRaisesRegex(ValueError,'repeats index deck'): exposition.audit(data)
