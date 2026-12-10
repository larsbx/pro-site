import json,sys,unittest
from pathlib import Path
from urllib.parse import urlsplit
from html.parser import HTMLParser
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import build,workspace_search as ws,workspace_register as wr,portfolio_index as idx,glossary as gl

class IDs(HTMLParser):
    def __init__(self):
        super().__init__();self.ids=set()
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:self.ids.add(a['id'])

class SearchTests(unittest.TestCase):
    def test_complete_public_search_index_and_live_links(self):
        data=build.load_catalog();index=idx.load_index();rows=ws.entries(data,index)
        expected={e['id'] for _,_,e in idx.entries(index)}|{r['id'] for r in wr.build(data)['records']}|{'term-'+e['id'] for e in gl.load()['entries']}
        self.assertEqual({r['id'] for r in rows},expected)
        self.assertEqual(len(rows),len(expected))
        self.assertEqual((ROOT/'assets/workspace-search-index.js').read_text(),ws.script(data,index))
        pages={}
        for r in rows:
            u=urlsplit(r['href'])
            self.assertFalse(u.scheme or u.netloc)
            f=ROOT/u.path
            self.assertTrue(f.is_file(),r)
            if u.fragment:
                if f not in pages:
                    parser=IDs();parser.feed(f.read_text());pages[f]=parser.ids
                self.assertIn(u.fragment,pages[f],r)
        self.assertTrue(all(r['href'].startswith('workspace.html#') for r in rows if r['kind']=='Theorem'))
