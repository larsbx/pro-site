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
import reading_site as reading
import reading_expositions as ex
from tempfile import TemporaryDirectory
from unittest.mock import patch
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

    def test_spiral_render_order_on_active_subjects(self):
        index=idx.load_index()
        by={p['id']:p for p in self.data['projects']}
        covered=[]
        for pid in reading.ACTIVE:
            d=Document(reading.subject(self.data,index,pid,self.catalog)).nodes
            lead=next(n for n in d if 'project-intro' in n.classes)
            result=next(n for n in d if 'data-main-result' in n.a)
            self.assertEqual(lead.text(),by[pid]['overview'][0])
            self.assertLess(d.index(lead),d.index(result),pid)
            for n in d:
                rid=n.a.get('data-theorem-statement')
                if not rid: continue
                covered.append(rid)
                parts=[c for c in n.children if not isinstance(c,str)]
                lead=next(i for i,c in enumerate(parts) if c.a.get('data-exposition-role')=='lead')
                idea=next(i for i,c in enumerate(parts) if c.a.get('data-exposition-role')=='idea')
                seq=[lead,next(i for i,c in enumerate(parts) if 'statement' in c.classes),idea]+[next(i for i,c in enumerate(parts) if name in c.classes) for name in ('scope','verification','source-line')]
                self.assertEqual(seq,sorted(seq),rid)
                self.assertEqual(parts[lead].text(),self.notes[rid]['lead'])
                self.assertIn(self.notes[rid]['idea'],parts[idea].text())
        self.assertCountEqual(covered,[r['id'] for r in self.records if r['project'] in reading.ACTIVE])

    def test_archival_theorem_spiral_order(self):
        # The retired full index/record renderer is still checked separately.
        index=idx.load_index()
        pages=[ROOT/'workspace.html']
        for p in self.data['projects']:
            entry=idx.lookup(index,'project',p['id'])[2]
            pages.append(ROOT/'records'/f"{entry['id']}.html")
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
                self.assertEqual(parts[lead].text(),self.notes[rid]['lead'])
                self.assertIn(self.notes[rid]['idea'],parts[idea].text())

    def test_exposition_catalogue_and_source_boundaries(self):
        entries=ex.load()
        self.assertEqual([e['id'] for e in entries],['psc'])
        content=entries[0]
        self.assertEqual(len(content['topics']),15)
        keys={key for t in content['topics'] for key in t['theorems']}
        self.assertEqual({'T-pisot-'+k for k in keys},{r['id'] for r in self.records if r['project']=='pisot'})
        raw=json.loads((ROOT/'data/expositions.json').read_text())
        for mutate in (
            lambda d:d['entries'].append(copy.deepcopy(d['entries'][0])),
            lambda d:d['entries'][0]['topics'].append(copy.deepcopy(d['entries'][0]['topics'][0])),
            lambda d:d['entries'][0]['topics'][0].update(lead='Clearly true.'),
            lambda d:d['entries'][0]['topics'][0].update(figure='unbound-example'),
        ):
            d=copy.deepcopy(raw);mutate(d)
            with TemporaryDirectory() as directory:
                root=Path(directory);(root/'data').mkdir()
                (root/'data/expositions.json').write_text(json.dumps(d))
                with patch.object(ex,'ROOT',root), self.assertRaises(ValueError): ex.load()
        invalid=copy.deepcopy(content);invalid['topics'][0]['theorems']=['missing']
        with self.assertRaisesRegex(ValueError,'unknown exposition theorem'):
            ex.render(invalid,self.catalog,'records/11.11.html')

    def test_empty_assurance_detection_and_duplicate_entry(self):
        for value in ('Clearly this holds.', 'OBVIOUSLY.', 'It is easy to see.'):
            with self.assertRaises(ValueError): exposition.prose(value,'fixture')
        data=copy.deepcopy(self.data)
        data['projects'][0]['overview'][0]=data['projects'][0]['deck']
        with self.assertRaisesRegex(ValueError,'repeats index deck'): exposition.audit(data)
