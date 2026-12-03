"""Test authorable effect envelopes and their use with subject trails."""
import subprocess
import unittest
from pathlib import Path


ENGINE = Path(__file__).resolve().parents[1] / "engine/techniques.js"


class EffectCues(unittest.TestCase):
    def run_js(self, assertions):
        result = subprocess.run(
            ["node", "-"],
            input=ENGINE.read_text(encoding="utf-8") + '\nconst assert = require("node:assert/strict");\n' + assertions,
            capture_output=True, text=True, encoding="utf-8", check=False,
        )
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_attack_hold_and_release_are_independent_of_seek_order(self):
        self.run_js("""
const cue = Object.freeze({at: 1, attack: .25, hold: .25, release: .5, intensity: .8});
const frames = new Map([[.99, 0], [1, 0], [1.125, .4], [1.25, .8], [1.4, .8],
  [1.5, .8], [1.75, .4], [2, 0], [3, 0]]);
for (const [t, wanted] of [...frames, ...[...frames].reverse()]) {
  assert.equal(effectLevel(t, cue), wanted, `cue at ${t}`);
}
""")

    def test_instant_edges_defaults_and_invalid_settings(self):
        self.run_js("""
assert.equal(effectLevel(0, undefined), 0);
assert.equal(effectLevel(0, {at: 0}), 1);
assert.equal(effectLevel(.1, {at: 0}), 0);
assert.equal(effectLevel(.05, {at: 0, intensity: 0}), 0);
assert.equal(effectLevel(.24, {at: 0, hold: .25, release: 0}), 1);
assert.equal(effectLevel(.25, {at: 0, hold: .25, release: 0}), 0);
for (const cue of [null, [], {}, {at: -1}, {at: 0, attack: '1'},
  {at: 0, hold: Infinity}, {at: 0, release: 0}, {at: 0, intensity: 1.1}]) {
  assert.throws(() => effectLevel(0, cue), /effect cue/);
}
""")

    def test_trail_uses_only_subject_callback_and_retains_default(self):
        self.run_js("""
const frames = [];
const drawSubject = (t, alpha) => frames.push([t, alpha]);
const opts = {n: 2, dt: .125, alpha: .5};
dragTrail(drawSubject, 1, opts);
assert.deepEqual(frames.splice(0), [[.75, .25], [.875, .5]]);
const cue = {at: .75, hold: .5, intensity: .5};
dragTrail(drawSubject, 1, {...opts, level: effectLevel(1, cue)});
assert.deepEqual(frames.splice(0), [[.75, .125], [.875, .25]]);
dragTrail(drawSubject, 3, {...opts, level: effectLevel(3, cue)});
assert.deepEqual(frames, []);
""")
