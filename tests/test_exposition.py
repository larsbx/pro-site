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
        self.assertEqual([(e['id'],e['status']) for e in entries],[('stepanov','reviewed'),('psc','reviewed'),('wakes','draft'),('traffic','draft'),('fujimoto','draft'),('finite-mandelbrot','draft')])
        self.assertEqual([e['id'] for e in ex.reviewed_entries()],['stepanov','psc'])
        content=next(e for e in entries if e['id']=='psc')
        self.assertIn('general PSC',content['boundary'])
        self.assertEqual(len(content['topics']),20)
        keys={key for t in content['topics'] for key in t['theorems']}
        self.assertEqual({'T-pisot-'+k for k in keys},{r['id'] for r in self.records if r['project']=='pisot'})
        raw=json.loads((ROOT/'data/expositions.json').read_text())
        for mutate in (
            lambda d:d['entries'].append(copy.deepcopy(d['entries'][0])),
            lambda d:d['entries'][0]['topics'].append(copy.deepcopy(d['entries'][0]['topics'][0])),
            lambda d:d['entries'][0]['topics'][0].update(lead='Clearly true.'),
            lambda d:d['entries'][0]['topics'][0].update(figure='unbound-example'),
            lambda d:d['entries'][1].update(status='accepted'),
            lambda d:d['entries'][1].pop('boundary'),
            lambda d:d['entries'][1].update(boundary='This is obviously complete.'),
            lambda d:d['entries'][2]['upstream'].update(revision='open-questions'),
            lambda d:d['entries'][2]['upstream'].update(url='https://example.com'),
            lambda d:d['entries'][2]['topics'][0]['lean'][0].update(path='../escape.lean'),
            lambda d:d['entries'][2]['topics'][0]['lean'][0].update(line='104'),
            lambda d:d['entries'][2].pop('upstream'),
            lambda d:d['entries'][1]['topics'][0].update(lean=[{'path':'A.lean','line':1,'name':'a'}]),
        ):
            d=copy.deepcopy(raw);mutate(d)
            with TemporaryDirectory() as directory:
                root=Path(directory);(root/'data').mkdir()
                (root/'data/expositions.json').write_text(json.dumps(d))
                with patch.object(ex,'ROOT',root), self.assertRaises(ValueError): ex.load()
        invalid=copy.deepcopy(content);invalid['topics'][0]['theorems']=['missing']
        with self.assertRaisesRegex(ValueError,'unknown exposition theorem'):
            ex.render(invalid,self.catalog,'records/11.11.html')

    def test_traffic_draft_cites_every_traffic_result_and_is_labelled(self):
        traffic=next(e for e in ex.load() if e['id']=='traffic')
        keys={k for t in traffic['topics'] for k in t['theorems']}
        self.assertEqual({'T-traffic-'+k for k in keys},{r['id'] for r in self.records if r['project']=='traffic'})
        self.assertEqual([t['figure'] for t in traffic['topics'] if t['figure']],sorted(ex.TRAFFIC_FIGURES,key=[t['figure'] for t in traffic['topics']].index))
        html=ex.render(traffic,self.catalog,'records/12.11.html')
        self.assertIn('data-exposition-status="draft"',html)
        self.assertIn(ex.DRAFT_NOTE.split(';')[0],html)
        self.assertNotIn('#nonunit-arithmetic',html)
        for kind in ex.TRAFFIC_FIGURES:
            self.assertIn(f'data-psc-animation="{kind}"',html)
        self.assertIn('class="traffic-E" aria-label="east car"',html)
        psc=ex.render(next(e for e in ex.load() if e['id']=='psc'),self.catalog,'records/11.11.html')
        self.assertNotIn('data-exposition-status="draft"',psc)
        self.assertIn('#nonunit-arithmetic',psc)

    def test_fujimoto_draft_separates_registered_and_unregistered_evidence(self):
        fold=next(e for e in ex.load() if e['id']=='fujimoto')
        self.assertEqual([t['figure'] for t in fold['topics']],sorted(ex.FOLD_FIGURES,key=[t['figure'] for t in fold['topics']].index))
        # Every Fujimoto theorem in the register is cited, and every topic cites some formal source.
        self.assertEqual({'T-fujimoto-'+k for t in fold['topics'] for k in t['theorems']},{r['id'] for r in self.records if r['project']=='fujimoto'})
        self.assertTrue(all(t.get('lean') or t['theorems'] for t in fold['topics']))
        twist=[t for t in fold['topics'] if t['figure'].startswith('twist-')]
        self.assertEqual(len(twist),6)
        self.assertTrue(all(t['theorems'] and not t.get('lean') for t in twist))
        html=ex.render(fold,self.catalog,'records/fujimoto.html')
        self.assertIn('data-exposition-status="draft"',html)
        rev=fold['upstream']['revision']
        self.assertEqual((fold['upstream']['ref'],rev),('main','05750caa3aa48a98fc6dfe1af6da400b9c70e7b3'))
        self.assertEqual(html.count('data-upstream-lean="true"'),sum(bool(t.get('lean')) for t in fold['topics']))
        self.assertIn(f'https://github.com/larsbx/fujimoto-oragami-theory-research/blob/{rev}/FujimotoOrigami/ExactCost.lean#L175',html)
        self.assertIn('upstream main at 05750ca; not yet in this site’s theorem register',html)
        self.assertNotIn('not merged upstream',html)
        for kind in ex.FOLD_FIGURES:
            self.assertIn(f'data-psc-animation="{kind}"',html)
        # The no-script fallback carries the specimen values the scene builders check.
        self.assertIn('1 → 1/2 → 2/3 → 3/5 → 5/8 → 5/13',html)
        self.assertIn('<td>−0.43</td>',html)

    def test_wake_draft_binds_its_pictures_and_exact_fallbacks(self):
        wake=next(e for e in ex.load() if e['id']=='wakes')
        self.assertEqual([t['figure'] for t in wake['topics'] if t['figure']],['wake-bulbs','wake-rays','wake-doubling','wake-rotation'])
        html=ex.render(wake,self.catalog,'records/11.13.html')
        self.assertIn('data-exposition-status="draft"',html)
        for kind in ex.WAKE_FIGURES:
            self.assertIn(f'data-psc-animation="{kind}"',html)
        # The no-script tables carry the exact orbit and the rotation by three places.
        for cell in ('<td>2 × 41 = 82</td>','<td>2 × 84 = 168</td><td>41/127</td>','<th scope="row">41/127</th><td>2</td><td>82/127</td><td>5</td>'):
            self.assertIn(cell,html)
        self.assertEqual({r['image'] for r in ex.wake_context()['images']},{'assets/wake/set.png','assets/wake/zoom.png'})
        with TemporaryDirectory() as directory:
            root=Path(directory)
            for name in ('data/wake-context.json','assets/wake/set.png','assets/wake/zoom.png','scripts/render_wake_context.py'):
                (root/name).parent.mkdir(parents=True,exist_ok=True);(root/name).write_bytes((ROOT/name).read_bytes())
            with patch.object(ex,'ROOT',root):
                ex.wake_context()
                (root/'scripts/render_wake_context.py').write_text('# changed renderer\n')
                with self.assertRaisesRegex(ValueError,'predate their renderer'):ex.wake_context()
                (root/'scripts/render_wake_context.py').write_bytes((ROOT/'scripts/render_wake_context.py').read_bytes())
                (root/'assets/wake/zoom.png').write_bytes(b'not the rendered picture')
                with self.assertRaisesRegex(ValueError,'digest'):ex.wake_context()

    def test_outlines_cite_only_reviewed_expositions(self):
        raw=json.loads((ROOT/'data/exposition-plans.json').read_text())
        plan=next(p for p in raw['entries'] if 'traffic' in {pid for s in p['sections'] for pid in s['projects']})
        plan['builds_on']=['traffic']
        with TemporaryDirectory() as directory:
            root=Path(directory);(root/'data').mkdir()
            (root/'data/exposition-plans.json').write_text(json.dumps(raw))
            (root/'data/expositions.json').write_text((ROOT/'data/expositions.json').read_text())
            with patch.object(ex,'ROOT',root), self.assertRaisesRegex(ValueError,'outside its area'): ex.load_plans(reading.AREAS)

    def test_one_outline_per_area_with_bound_programmes(self):
        plans=ex.load_plans(reading.AREAS)
        self.assertEqual(sorted(p['area'] for p in plans),sorted(reading.AREAS))
        for p in plans:
            self.assertEqual({pid for s in p['sections'] for pid in s['projects']},set(reading.AREAS[p['area']]))
            html=ex.render_plan(p,self.catalog,lambda pid:'records/x.html',lambda pid:pid)
            self.assertIn('data-exposition-status="outline"',html)
            self.assertNotIn('data-theorem-statement',html)
        raw=json.loads((ROOT/'data/exposition-plans.json').read_text())
        first=lambda d:d['entries'][0]
        for mutate in (
            lambda d:d['entries'].pop(),
            lambda d:d['entries'].append(copy.deepcopy(first(d))),
            lambda d:first(d).update(id='psc'),
            lambda d:first(d)['sections'][0]['projects'].append('traffic'),
            lambda d:first(d)['sections'][-1]['projects'].remove('pisot'),
            lambda d:first(d)['sections'][0].update(question='A statement, not a question.'),
            lambda d:first(d).update(point='Clearly the method works.'),
            lambda d:first(d).update(builds_on=['missing']),
            lambda d:first(d).update(review=[]),
            lambda d:first(d)['sections'].__setitem__(slice(1,None),[]),
        ):
            d=copy.deepcopy(raw);mutate(d)
            with TemporaryDirectory() as directory:
                root=Path(directory);(root/'data').mkdir()
                (root/'data/exposition-plans.json').write_text(json.dumps(d))
                (root/'data/expositions.json').write_text((ROOT/'data/expositions.json').read_text())
                with patch.object(ex,'ROOT',root), self.assertRaises(ValueError): ex.load_plans(reading.AREAS)
        bad=copy.deepcopy(plans[0]);bad['sections'][0]['theorems']=['T-ida-scope-descent']
        with self.assertRaisesRegex(ValueError,'outside its section'):
            ex.render_plan(bad,self.catalog,lambda pid:'',lambda pid:pid)

    def test_empty_assurance_detection_and_duplicate_entry(self):
        for value in ('Clearly this holds.', 'OBVIOUSLY.', 'It is easy to see.'):
            with self.assertRaises(ValueError): exposition.prose(value,'fixture')
        data=copy.deepcopy(self.data)
        data['projects'][0]['overview'][0]=data['projects'][0]['deck']
        with self.assertRaisesRegex(ValueError,'repeats index deck'): exposition.audit(data)
