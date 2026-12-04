"""dsPuppetField: a held pin stays put, a moved pin moves by its amount, far points are untouched, falloff is smooth."""
import json, shutil, subprocess, unittest
from pathlib import Path

JS = Path(__file__).resolve().parents[1] / "engine/dossier.js"
PROBE = r"""
global.window = {}; global.x = {}; global.W = 1080; global.H = 1920;
eval(require('fs').readFileSync(process.argv[1], 'utf8') + ';global.F = dsPuppetField');
const pins = [{p: [100, 100], d: [0, 0], r: 60}, {p: [300, 100], d: [0, 40], r: 60}];
console.log(JSON.stringify({held: F(pins, [100, 100]), moved: F(pins, [300, 100]), far: F(pins, [900, 900]), mid: F(pins, [300, 160])}));
"""


@unittest.skipIf(shutil.which("node") is None, "node not installed")
class Puppet(unittest.TestCase):
    def test_field(self):
        r = json.loads(subprocess.check_output(["node", "-e", PROBE, str(JS)], text=True))
        self.assertEqual([round(v, 2) for v in r["held"]], [100, 100])
        self.assertEqual([round(v, 2) for v in r["moved"]], [300, 140])
        self.assertEqual([round(v, 2) for v in r["far"]], [900, 900])
        self.assertTrue(160 < r["mid"][1] < 200)   # partial falloff one radius away


if __name__ == "__main__":
    unittest.main()
