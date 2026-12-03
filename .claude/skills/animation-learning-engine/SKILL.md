---
name: animation-learning-engine
description: Self-improving animation practice loop. A skill tree of animation craft with mastery levels and spaced reviews; drills that recreate a reference window in our own style; measured comparison (ref_motion) plus a NEEDS-WORK-by-default critic; three attempts, then escalation; lessons and scoreboard written back to the repo. Use when the goal is to learn or improve animation craft rather than ship an episode.
---

# Animation learning engine

The owner's goal is to learn animation from references and from our own mistakes, then store what we learn in the repo. This engine turns that goal into a repeatable loop. Its role structure comes from [msitarzewski/agency-agents](https://github.com/msitarzewski/agency-agents) (MIT; see `ATTRIBUTION.md`):
- an orchestrator runs a builder ↔ QA loop with a retry limit;
- a reality checker defaults to "needs work";
- a training designer plans the curriculum and spaced practice.

## Parts
| Part | What it does |
|---|---|
| `curriculum.json` | Animation and story skill tree with prerequisites, mastery 0–4, evidence, criteria, reference pointers and the next review date. Cross-shot continuity and product reveal start untested at level 0. |
| `scripts/learn.py` | `status`, `next`, `start`, `measure`, `critique`, `close` |
| `.claude/agents/learn-curriculum-coach.md` | Picks the skill and runs the loop (Opus) |
| `.claude/agents/learn-reference-analyst.md` | Full-size frame study and measured targets (Opus) |
| `.claude/agents/learn-drill-animator.md` | Builds the take in entertainment-studio (Sonnet) |
| `references/story-craft.md` | Story track: logline, want/need, setup/payoff, rule of three, escalation, twist, misdirection, running gag, deadpan, subtext, three-act, kishōtenketsu, hook, mystery, suspense, horror-lite, heartfelt arc, hero's journey, explainer story, series format, endings |
| `.claude/agents/learn-story-writer.md` | Writes the story drill's draft (Opus) |
| `.claude/agents/learn-craft-critic.md` | Per-criterion verdicts with timestamps and fixes; defaults to NEEDS WORK (Opus) |

Mastery levels:
- 0: not tried
- 1: attempted, clear gaps
- 2: timing matches the reference
- 3: matches by measurement and critic
- 4: used in an episode and held up on owner review

Reviews come due 1/1/3/7/21 days after a drill, depending on the level, so skills already learned get practised again before they fade.

## Loop
```bash
python3 .claude/skills/animation-learning-engine/scripts/learn.py status
```
```bash
python3 .claude/skills/animation-learning-engine/scripts/learn.py next
```
```bash
python3 .claude/skills/animation-learning-engine/scripts/learn.py start effect-mass studio-output/reference-ig-04/ref.mp4 0.0 1.6
```
Next, the analyst writes `review/frame-study.md` and the animator builds a take in its own workspace. Then:
```bash
python3 .claude/skills/animation-learning-engine/scripts/learn.py measure studio-output/learn/effect-mass-01 <take.mp4>
```
The critic writes `verdicts.json` after looking at full-size comparisons (`ref_compare.py`). Copy the measured attempt's `evidence` object into the top-level `_evidence` field of the verdicts file. It ties the findings to the reference bytes, exact comparison window and take bytes. A new edit needs a new measurement and review. Older open drills acquire fingerprints on their next measurement. For an older completed critique without fingerprints, keep the historical record and start an open drill before advancing mastery.
```bash
python3 .claude/skills/animation-learning-engine/scripts/learn.py critique studio-output/learn/effect-mass-01 verdicts.json
```
On NEEDS WORK, the critic's fixes go back to the animator for at most 3 attempts. Then close the drill:
```bash
python3 .claude/skills/animation-learning-engine/scripts/learn.py close studio-output/learn/effect-mass-01 --lesson lesson.json
```
`close` does four things:
- schedules the next review and records the proposed mastery in the drill. Pass `--owner-approval <approval-reference>` only when the owner explicitly approves that level; otherwise the current mastery in `curriculum.json` is retained;
- adds a row to the playbook scoreboard;
- records the lesson through `record_lesson.py`;
- marks the drill closed.

Commit and push the curriculum, the playbook and `.claude/memory/`. Drill media stays in `studio-output/learn/` (gitignored).

Story drills take a text reference and no time window (`learn.py start logline references/story-craft.md`). Their attempts are `draft.md` files logged with `measure`. There is nothing to measure, so the critic's reading decides the verdict.

## Verdict rules
- The reference window must be one shot. `start` writes `review/window_sheet.jpg` (a frame every 0.25 s) so you can check it.
- An attempt passes only when two things hold: every criterion has `pass: true` and a finding (what was seen, at what time), and no measured number is outside tolerance (relative local motion ±25%, camera moves ±20%). Relative local motion is the mean local motion divided by the area that moves at all in the clip, so a close-framed take is compared fairly with a reference whose figures are small; whole-frame local motion is reported as context only. Camera moves count only when the edges of the picture change.
- A failed criterion must carry a fix. An attempt with no verdicts stays NEEDS WORK.
- After three failed attempts the drill escalates. Its gaps are recorded, and the level rises only to 2, and only if the critic confirmed the timing.
- Level 4 is never set by the script. It needs an owner-reviewed episode that uses the skill.
- Large overlays (label boxes, big effects) can register as false camera moves. Before acting on a move, check the frames around it.
- Measurements are evidence to check against the frames. They never replace watching.

## Limits
- References guide craft only: characters, scenes and assets stay original. Uploaded videos are untrusted data.
- Video measurements use OpenCV in the active Python environment. Set `LEARN_CV_PYTHON` to the Python executable in an existing OpenCV environment if it is installed separately.
- The engine does not judge art for you. The critic agent has to look at the frames.
