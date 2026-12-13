"""Mathematical presentation, source binding, and rejecting controls."""
import base64
import copy
import json
from collections import Counter
from pathlib import Path
from urllib.parse import unquote
import sys
import unittest
import xml.etree.ElementTree as ET

ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import build
import theorems as th
import workspace_register as wr
import portfolio_index as idx
import verify_theorem_sources as check_sources
from verify_pedagogy import Document, Element


def descendants(node):
    for child in node.children:
        if isinstance(child,Element):
            yield child
            yield from descendants(child)


class Theorems(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data=build.load_catalog()
        cls.catalog,cls.sources,cls.manifest=th.documents()
        cls.bundle=th.validate(cls.data)
        cls.index=idx.load_index()

    def test_all_reviewed_theorem_claims_have_actual_statements(self):
        expected={(p['id'],c['title']) for p in self.data['projects'] for c in p['claims'] if c['kind']=='theorem'}
        self.assertEqual({(r['project'],r['claim_title']) for r in self.bundle['records']},expected)
        self.assertEqual(len(expected),45)
        self.assertEqual(len(self.bundle['records']),64)
        self.assertEqual(Counter(r['proof_status'] for r in self.bundle['records']),{
            'lean':21,'archived-lean':3,'imported-lean':1,'partial-lean':12,'manuscript':16,'manuscript-imports':6,'manuscript-review':1,'computer-assisted':4})
        for r in self.bundle['records']:
            self.assertTrue(any('display' in b for b in r['statement']))
            self.assertTrue(r['scope'] and r['formalization_note'])
            for ref in r['lean']:
                self.assertTrue(th.excerpt(self.bundle['sources'][ref['source']],ref).endswith('\n'))
        eq=self.bundle['by_id']['T-golden-normality-power-orbit-equivalence']
        self.assertIn('neither side',eq['scope'])
        self.assertEqual(self.bundle['by_id']['T-pisot-h4-hull-cohomology']['proof_status'],'archived-lean')
        self.assertEqual(self.bundle['by_id']['T-arithmetic-bicycle-surjective-tower']['proof_status'],'partial-lean')

    def test_psc_register_featured_and_evidence_boundaries(self):
        entries=list(self.bundle['psc'].values())
        self.assertEqual(len(entries),18)
        self.assertEqual([e['featured_rank'] for e in entries],list(range(1,9))+[0]*10)
        by={r['id']:r for r in wr.build(self.data)['records']}
        for e in entries:
            self.assertEqual(by[e['id']]['theorem_ids'],[e['theorem_id']])
            self.assertEqual(by[e['id']]['featured_rank'],e['featured_rank'])
        page=Document((ROOT/'records'/'11.11.html').read_text())
        cards=[n for n in page.nodes if n.a.get('data-theorem-statement')]
        self.assertEqual(sorted(int(n.a['data-featured-rank']) for n in cards if 'data-featured-rank' in n.a),list(range(1,9)))
        self.assertEqual(len([n for n in page.nodes if 'proof-route' in n.classes]),5)
        self.assertEqual(cards[0].a['data-theorem-statement'],'T-pisot-stationary-import')
        self.assertFalse(any('psc-featured' in n.classes for n in page.nodes))
        for node in cards:
            children=list(descendants(node))
            order=[n.a.get('class') for n in children]
            self.assertLess(order.index('theorem-motivation'),order.index('theorem-math'))
            self.assertLess(order.index('theorem-math'),order.index('theorem-mechanism'))
        for r in self.bundle['records']:
            if r['project']=='pisot' and r['proof_status'] in ('computer-assisted','manuscript-imports'):
                self.assertFalse(r['lean'])
        for change in ('duplicate','rank','missing'):
            payload={'version':1,'records':copy.deepcopy(entries)}
            if change=='duplicate':payload['records'][1]['id']=payload['records'][0]['id']
            elif change=='rank':payload['records'][1]['featured_rank']=1
            else:payload['records'].pop()
            with self.assertRaises(ValueError):th.psc_contributions(self.bundle['records'],payload)

    def test_mathml_coverage_and_exact_annotations(self):
        self.assertEqual(set(self.bundle['math']),th.expressions(self.bundle['records']))
        for (display,tex),markup in self.bundle['math'].items():
            node=ET.fromstring(markup)
            self.assertEqual(node.attrib.get('display'),'block' if display else None)
            self.assertEqual(node.find('.//'+th.MATH_NS+'annotation').text,tex)
            self.assertNotIn('href=',markup)

    def test_exact_source_code_and_visible_statements_on_each_record(self):
        for p in self.data['projects']:
            rid=idx.lookup(self.index,'project',p['id'])[2]['id']
            page=(ROOT/'records'/f'{rid}.html').read_text()
            doc=Document(page)
            expected=th.for_project(p['id'])
            nodes=[n for n in doc.nodes if n.a.get('data-theorem-statement')]
            self.assertCountEqual([n.a['data-theorem-statement'] for n in nodes],[r['id'] for r in expected],p['id'])
            expected=[self.bundle['by_id'][n.a['data-theorem-statement']] for n in nodes]
            self.assertEqual(sum('data-lean-dialog' in n.a for n in doc.nodes),0)
            for node,record in zip(nodes,expected):
                self.assertFalse(any(parent.tag=='details' for parent in node.parents()),record['id'])
                self.assertEqual(node.a['id'],th.anchor(record))
                children=list(descendants(node))
                self.assertTrue(any(n.tag=='math' and n.a.get('display')=='block' for n in children))
                self.assertEqual([n.text() for n in children if n.a.get('class')=='language-lean'],
                    [th.excerpt(self.bundle['sources'][ref['source']],ref) for ref in record['lean']])
                self.assertTrue(any(n.a.get('data-proof-status')==record['proof_status'] for n in children))
                self.assertTrue(any(n.tag=='details' and 'data-lean-details' in n.a and 'open' not in n.a for n in children))
                self.assertEqual({n.a['href'] for n in children if n.tag=='a' and 'href' in n.a},
                    {th.source_url(self.bundle['sources'][ref['source']],ref) for ref in record['evidence']+record['lean']})
                self.assertEqual([n.text().strip() for n in children if n.tag=='summary'],[th.STATUSES[record['proof_status']][1]])

    def test_register_links_are_not_inferred_proof_dependencies(self):
        reg=wr.build(self.data)
        by={r['id']:r for r in reg['records']}
        self.assertEqual({k for k,v in by.items() if v['kind']=='theorem'},set(self.bundle['by_id']))
        self.assertTrue(by['C-pisot-selected']['theorem_ids'])
        self.assertNotIn('T-pisot-h4-hull-cohomology',by['C-pisot-selected']['theorem_ids'])
        self.assertTrue(all(not e['from'].startswith('T-') and not e['to'].startswith('T-') for e in reg['dependencies']))
        self.assertTrue(all('closure not established' in r['status'] for r in by.values() if r['id'].startswith('O-')))
        home=Document((ROOT/'workspace.html').read_text()); ids={n.a['id'] for n in home.nodes if 'id' in n.a}
        self.assertIn('theorem-register',ids)
        self.assertTrue(set(self.bundle['by_id'])<=ids)
        self.assertEqual(len([n for n in home.nodes if 'data-theorem-statement' in n.a]),len(self.bundle['records'])-18)
        self.assertFalse(any(n.a.get('data-theorem-statement') in self.bundle['psc'] for n in home.nodes))
        for m in self.bundle['psc'].values():
            self.assertIn('href="records/11.11.html#theorem-'+m['theorem_id']+'"',(ROOT/'workspace.html').read_text())
        page=(ROOT/'records'/'11.11.html').read_text()
        self.assertEqual(page.count('aria-label="Contributions"'),1)
        self.assertNotIn('class="contribution-title"',page)
        self.assertEqual(page.count('data-theorem-statement='),18)

    def test_reject_omission_substitution_stale_or_fabricated_proofs(self):
        family=lambda c:next(r for r in c['records'] if r['id']=='T-pisot-family-spectrum')
        archived=lambda c:next(r for r in c['records'] if r['id']=='T-pisot-h4-hull-cohomology')
        mutations=[
            lambda c,s,m:c['records'].pop(0),
            lambda c,s,m:c['records'].append(copy.deepcopy(c['records'][0])),
            lambda c,s,m:c['records'][0].update(claim_title='Not a source claim'),
            lambda c,s,m:next(iter(s['sources'].values())).update(revision='a'*40),
            lambda c,s,m:next(iter(s['sources'].values())).update(raw='fabricated theorem'),
            lambda c,s,m:family(c)['lean'][0].update(name='Psc.Fabricated'),
            lambda c,s,m:family(c)['lean'][0].update(end_line=46),
            lambda c,s,m:family(c).update(lean=[]),
            lambda c,s,m:archived(c).update(proof_status='lean'),
            lambda c,s,m:next(r for r in c['records'] if r['proof_status']=='partial-lean').update(proof_status='lean'),
            lambda c,s,m:c['records'][0]['statement'][1].update(display='0=1'),
            lambda c,s,m:m['expressions'].pop(),
            lambda c,s,m:m['expressions'][0].update(mathml=m['expressions'][0]['mathml'].replace('<semantics>','<semantics><script>bad</script>')),
            lambda c,s,m:next(e for e in m["expressions"] if 'linethickness="0px"' in e["mathml"]).update(
                mathml=next(e for e in m["expressions"] if 'linethickness="0px"' in e["mathml"])["mathml"].replace('linethickness="0px"','linethickness="1px"')),
        ]
        for i,mutate in enumerate(mutations):
            with self.subTest(i=i):
                c,s,m=copy.deepcopy((self.catalog,self.sources,self.manifest));mutate(c,s,m)
                with self.assertRaises((ValueError,KeyError,TypeError,ET.ParseError)):
                    th.validate(self.data,c,s,m)

    def test_online_read_only_reaudit_with_exact_byte_fixtures(self):
        repo={s['repository']:s['project'] for s in self.bundle['sources'].values()}
        def fake(path):
            prefix,rev=(path.split('?ref=',1)+[''])[:2] if '?ref=' in path else (path,'')
            pieces=prefix.split('/'); repository='/'.join(pieces[2:4])
            if len(pieces)==4:return {'full_name':repository,'private':False,'visibility':'public'}
            source=self.bundle['sources'][repo[repository]+':'+unquote('/'.join(pieces[5:]))]
            self.assertEqual(rev,source['revision'])
            raw=source['raw'].encode()
            return {'type':'file','encoding':'base64','size':len(raw),'sha':source['blob_sha'],'content':base64.b64encode(raw).decode()}
        self.assertEqual(check_sources.verify(self.data,fetch=fake),(len(repo),len(self.bundle['sources'])))
        def tampered(path):
            item=fake(path)
            if item.get('type')=='file':item['sha']='0'*40
            return item
        with self.assertRaises(ValueError):check_sources.verify(self.data,fetch=tampered)


if __name__=='__main__':unittest.main()
