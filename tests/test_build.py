"""Text-level regression tests for the Niti-Carbon site builder.

Browser-only acceptance tests are deliberately not represented as passed here.
"""
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[1]

class BuildTests(unittest.TestCase):
    def test_builder_writes_index(self):
        result = subprocess.run([sys.executable, 'build_site.py'], cwd=ROOT, text=True, capture_output=True)
        self.assertEqual(result.returncode, 0, result.stdout + result.stderr)
        self.assertTrue((ROOT / 'index.html').is_file())

    def test_output_has_required_embedded_data_and_no_external_map_or_claude(self):
        html = (ROOT / 'index.html').read_text(encoding='utf-8')
        for token in ['INDIA_STATES_GEOJSON', 'const RULES', 'const FACTS', 'const TRACKS', 'FactGap', '0.3.0']:
            self.assertIn(token, html)
        for token in ['esm.sh', 'import(', 'cdn.jsdelivr', 'claude.use', 'Neuro-symbolic', '0.2.0']:
            self.assertNotIn(token, html)
        self.assertNotIn('__APP_VERSION__', html)

    def test_altered_find_fails_loudly_with_patch_name(self):
        with tempfile.TemporaryDirectory() as td:
            dst = Path(td)
            for name in ['build_site.py', 'original.html', 'india_states_inline.js']:
                shutil.copy2(ROOT / name, dst / name)
            for name in ['fragments', 'data', 'engine']:
                shutil.copytree(ROOT / name, dst / name)
            src = (dst / 'original.html').read_text(encoding='utf-8')
            src = src.replace('PROTOTYPE · VERSION 0.2.0', 'PROTOTYPE · VERSION changed', 1)
            (dst / 'original.html').write_text(src, encoding='utf-8')
            result = subprocess.run([sys.executable, 'build_site.py'], cwd=dst, text=True, capture_output=True)
            self.assertEqual(result.returncode, 2)
            self.assertIn('PATCH P1.2 sidebar version', result.stderr)
            self.assertFalse((dst / 'index.html').exists())

    def test_wrapper_and_requirements(self):
        req = (ROOT / 'requirements.txt').read_text(encoding='utf-8').strip().splitlines()
        self.assertEqual(req, ['streamlit>=1.35,<2.0'])
        app = (ROOT / 'app.py').read_text(encoding='utf-8')
        self.assertIn('index.html', app)

if __name__ == '__main__':
    unittest.main()
