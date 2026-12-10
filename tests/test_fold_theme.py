"""Notebook theme parity with the source-pinned Fujimoto Fold Lab."""
import re
import unittest
from pathlib import Path

ROOT=Path(__file__).resolve().parents[1]

class FoldTheme(unittest.TestCase):
    def test_palette_matches_fold_lab(self):
        fold=(ROOT/'demos/fold-lab.html').read_text()
        theme=(ROOT/'assets/fold-theme.css').read_text()
        for old,new in [('paper','paper'),('sheet','sheet'),('ink','ink'),('ink-2','muted'),('rule','rule'),('crease','crease'),('kami','kami'),('kami-soft','kami-soft'),('point','point'),('ok','ok'),('explore','explore')]:
            expected=set(re.findall(r'--'+old+r'\s*:\s*(#[0-9a-fA-F]{6})\s*;',fold))
            actual=set(re.findall(r'--ow-'+new+r'\s*:\s*(#[0-9a-fA-F]{6})\s*;',theme))
            self.assertEqual(actual,expected,(old,new))

    def test_theme_link_and_legacy_source_retained(self):
        for page in [ROOT/'index.html',ROOT/'workspace.html',ROOT/'normalization.html',ROOT/'glossary.html',*(ROOT/'records').glob('*.html')]:
            self.assertIn('assets/fold-theme.css',page.read_text(),str(page))
        for name in ('fold-lab.html','mechanical-metamaterials.html','gridlock-city.html'):
            raw=(ROOT/'demos'/name).read_bytes()
            guided=(ROOT/'demos/guided'/name).read_bytes()
            self.assertTrue(guided.startswith(raw.split(b'</body>')[0]))
            self.assertIn(b'--ow-paper:#f5f5f0',guided)
