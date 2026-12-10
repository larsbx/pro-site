"""The short local OW clip is also embedded byte-for-byte in standalone mode."""
from pathlib import Path
from base64 import b64decode
import re,unittest
ROOT=Path(__file__).resolve().parents[1]
class OWAudioTest(unittest.TestCase):
    def test_standalone_audio_matches_asset(self):
        clip=(ROOT/'assets/ow.mp3').read_bytes()
        src=(ROOT/'assets/site.js').read_text()
        embedded=re.search(r'inlineOW="data:audio/mpeg;base64,([A-Za-z0-9+/=]+)"',src)
        self.assertIsNotNone(embedded)
        self.assertEqual(b64decode(embedded[1]),clip)
        self.assertLess(len(clip),10_000)
        self.assertIn('brand.addEventListener("click",playOW)',src)
        self.assertIn('brand.addEventListener("auxclick",playOW)',src)
