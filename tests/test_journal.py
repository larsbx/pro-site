"""Stable identities, validation and source-controlled journal boundaries."""
import copy,json,sys,unittest
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]
sys.path.insert(0,str(ROOT/'scripts'))
import journal,build,portfolio_index as idx

class JournalTests(unittest.TestCase):
    def setUp(self):
        self.data=build.load_catalog();self.index=idx.load_index()
        self.post={"id":"test-post","target":"11.11","kind":"post","title":"Example","body":"<script>not executable</script>","created_at":"2026-12-10T10:00:00Z"}
    def test_stable_targets_and_assets(self):
        rows=journal.targets(self.data,self.index)
        ids={r["key"] for r in rows}
        self.assertEqual(len(ids),len(rows))
        self.assertTrue({'11.11','11.11:result','11.11:next','T-pisot-family-spectrum','O-pisot-next','term-psc-c1','lab:fold:b1'}<=ids)
        self.assertTrue((idx.RETIRED_IDS-{"01.11","01.12"}).isdisjoint(ids))
        self.assertEqual(next(r for r in rows if r["key"]=="01.11")["ids"],["welcome"])
        self.assertEqual(next(r for r in rows if r["key"]=="01.12")["ids"],["projects"])
        self.assertNotIn("01.11",{e["id"] for _,_,e in idx.entries(self.index)})
        self.assertEqual((ROOT/'assets/journal-index.js').read_text(),journal.script(self.data,self.index))
        for p in [ROOT/'metadata.html',*ROOT.glob("lab-*.html"),ROOT/'workspace.html',ROOT/'normalization.html',ROOT/'glossary.html',*(ROOT/'records').glob('*.html')]:
            self.assertIn('assets/journal-index.js',p.read_text())
    def test_reviewed_post_and_comment_validation(self):
        comment={**self.post,"id":"test-comment","kind":"comment","reply_to":"test-post"}
        source={"schema_version":1,"entries":[self.post,comment]}
        self.assertEqual(len(journal.load(self.data,self.index,source)["entries"]),2)
        for field,bad in [('target','unknown'),('id','test-post'),('reply_to','missing'),('kind','not-a-kind'),('created_at','yesterday'),('body','')]:
            mutant=copy.deepcopy(source);mutant["entries"][1][field]=bad
            with self.subTest(field=field),self.assertRaises(ValueError):
                journal.load(self.data,self.index,mutant)
        mutant=copy.deepcopy(source);mutant["entries"][1]["target"]="11.12"
        with self.assertRaises(ValueError):journal.load(self.data,self.index,mutant)
    def test_guided_entries_are_scoped(self):
        raw=journal.guided_script('fold-lab')
        entries=json.loads(raw.split('=',1)[1].rstrip(';\n'))['targets']
        self.assertTrue(all(e['lab']=='fold-lab' for e in entries))
        self.assertEqual(len(entries),5)
