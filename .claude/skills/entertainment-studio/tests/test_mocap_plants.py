"""Verify the support-foot behavior in the shared capture engine."""
import subprocess
import unittest
from pathlib import Path


ENGINE = Path(__file__).resolve().parents[1] / "engine/techniques.js"
FIXTURE = """
const assert = require("node:assert/strict");
const clip = {
  fps: 10,
  names: ["hip", "anR", "toR", "anL", "toL"],
  frames: Array.from({length: 16}, (_, i) => [
    i / 10, 1, 0,
    i / 20, .01, 0, i / 20 + .04, 0, 0,
    i / 14, .06, .1, i / 14 - .04, .05, .1,
  ]),
};
const segs = [{clip, from: 0, at: 0}];
const options = {x0: 100, floor: 300, ppm: 100, ground: true};
const plant = {joint: "toR", from: .2, to: .5, release: .2};
const baseline = t => mocapSeq(segs, t, options);
const planted = t => mocapSeq(segs, t, {...options, plants: [plant]});
const close = (a, b, tol = 1e-8) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);
"""


class MocapPlants(unittest.TestCase):
    def run_js(self, assertions):
        result = subprocess.run(
            ["node", "-"], input=ENGINE.read_text(encoding="utf-8") + FIXTURE + assertions,
            capture_output=True, text=True, encoding="utf-8", check=False,
        )
        self.assertEqual(result.returncode, 0, result.stderr)

    def test_support_point_stays_fixed_without_distorting_the_pose(self):
        self.run_js("""
const anchor = baseline(.2).toR[0];
assert.notEqual(baseline(.4).toR[0], anchor);
for (const t of [.2, .3, .4, .499, .5]) {
  const raw = baseline(t), pose = planted(t);
  close(pose.toR[0], anchor);
  for (const joint of clip.names) {
    close(pose[joint][0] - pose.hip[0], raw[joint][0] - raw.hip[0]);
    assert.deepEqual(pose[joint].slice(1), raw[joint].slice(1));
  }
}
assert.notEqual(planted(.2).hip[0], planted(.4).hip[0]);
""")

    def test_release_is_continuous_and_returns_to_the_uncorrected_path(self):
        self.run_js("""
assert.deepEqual(planted(.1), baseline(.1));
close(planted(.500001).toR[0], planted(.499999).toR[0], .001);
const endOffset = planted(.5).hip[0] - baseline(.5).hip[0];
close(planted(.6).hip[0] - baseline(.6).hip[0], endOffset / 2);
assert.deepEqual(planted(.71), baseline(.71));
""")

    def test_contact_transfer_across_a_splice_is_seek_order_independent(self):
        self.run_js("""
const spliced = [...segs, {clip, from: .1, at: .48, mirror: true}];
const prior = t => mocapSeq(spliced, t, {...options, plants: [plant]});
const next = {joint: "toL", from: .55, to: .7, release: .1};
const render = t => mocapSeq(spliced, t, {...options, plants: [plant, next]});
const anchor = prior(.55).toL[0];
close(render(.55).toL[0], anchor);
close(render(.6).toL[0], anchor);
close(render(.699).toL[0], anchor);
const times = [.15, .48, .55, .68, .75, .85];
const forward = times.map(render);
assert.deepEqual([...times].reverse().map(render).reverse(), forward);
assert.deepEqual(render(.85), mocapSeq(spliced, .85, options));
""")

    def test_jump_is_preserved_and_contact_cannot_cover_the_airborne_interval(self):
        self.run_js("""
const jump = [{...segs[0], air: [.8, .4, 35]}];
const atPeak = mocapSeq(jump, 1, options);
assert.deepEqual(mocapSeq(jump, 1, {...options, plants: [plant]}), atPeak);
close(baseline(1).hip[1] - atPeak.hip[1], 35);
assert.throws(() => mocapSeq(jump, .9, {...options,
  plants: [{joint: "toR", from: .7, to: .9}]}), /during an authored jump/);
assert.throws(() => mocapSeq(segs, .4, {...options,
  plants: [plant, {...plant, from: .3, to: .7}]}), /cannot overlap/);
assert.throws(() => mocapSeq(segs, .4, {...options,
  plants: [{...plant, joint: "hip"}]}), /needs a foot joint/);
""")
