"""Offline tests for the printable sheet and both independent editions."""
import base64
from hashlib import sha256
from pathlib import Path
import re
import runpy
import unittest

HERE=Path(__file__).resolve().parent
api=runpy.run_path(str(HERE/'build.py'))

class PrintTest(unittest.TestCase):
    def setUp(self):
        self.local=api['build']().decode()
        self.web=api['build'](True).decode()

    def test_files(self):
        self.assertEqual((HERE/'Gig-Sign.html').read_text(),self.local)
        self.assertEqual((HERE/'free.html').read_text(),self.web)
        for html in [self.local,self.web]:
            self.assertNotIn('@@',html)
            code,=re.findall(r'<script>(.*?)</script>',html,re.S)
            self.assertIn("script-src 'sha256-"+base64.b64encode(sha256(code.encode()).digest()).decode()+"'",html)
            self.assertNotRegex(code,r'fetch\(|XMLHttpRequest|sendBeacon\(|innerHTML|window\.open|localStorage|sessionStorage|WebSocket')
            self.assertIn("default-src 'none'",html)
            self.assertNotRegex(html,r'<(?:form|iframe)\b')
            seen=re.findall(r'\sid="([^"]+)"',html)
            self.assertEqual(len(seen),len(set(seen)))

    def test_codes(self):
        images=api['IMAGES']
        for html,expected in [(self.web,['tip']),(self.local,['bitcoin','ethereum','tip','music'])]:
            codes=re.findall(r'<img[^>]+src="data:image/png;base64,([A-Za-z0-9+/=]+)"',html)
            self.assertEqual([sha256(base64.b64decode(x,validate=True)).hexdigest() for x in codes],
                             [images[k] for k in expected])

    def test_one_code_version(self):
        self.assertIn('id="image1"',self.web)
        self.assertIn('id="image2"',self.local)
        self.assertNotRegex(self.web,r'(?:id="(?:image2|paid|terms|back)"|[0-9,]+ sats|0x[0-9A-Fa-f]{40}|bc1q)')
        self.assertIn('href="https://sabre-coder.github.io/gig-sign/"',self.web)
        self.assertIn('0.0016 native ETH',self.local)
        self.assertIn('4,800 sats',self.local)
        self.assertIn('Counter Card 1.0 and Gig Sign 1.0 together',self.local)

    def test_unchanged(self):
        for line in (HERE.parent/'SHA256SUMS').read_text().splitlines():
            digest,name=line.split()
            self.assertEqual(sha256((HERE.parent/name).read_bytes()).hexdigest(),digest)
        a=api['adjust_sheet']()
        self.assertEqual(a.replace('const w = 504, h = 720; // 7 × 10 inches','const w = two ? 504 : 360, h = two ? 360 : 504;'),(HERE.parent/'editor/model.js').read_text())

if __name__=='__main__':
    unittest.main()
