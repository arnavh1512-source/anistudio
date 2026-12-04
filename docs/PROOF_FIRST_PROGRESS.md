# FounderNotes proof-first progress

| Milestone | State | Resume point |
|---|---|---|
| M0 Baseline and merge hygiene | Verified | [Full suite and render smoke](https://github.com/arnavh1512-source/foundernotes/actions/runs/46583742739) and [creative proofs](https://github.com/arnavh1512-source/foundernotes/actions/runs/46583742840) passed. |
| M1 Consolidate | Owner approved | Two guides are references behind Studio Motion. The named commands route to the original guides. |
| M2 Quality gates | Implemented | Encoded gate fixtures and evidence ledger regression. |
| M3 Runtime registry | Verified on native Windows | [Hero runtime registry](../.claude/skills/entertainment-studio/references/runtime-registry.md), including narration fallback and WSL limits. |
| M4 One reference episode | Approved, craft only (owner, 2026-12-03) | Half Landing A07 "Top Shelf" r9C (SHA-256 eec8866ae8c4fd66...): animation with sound approved by the owner (replaces r6C; Alan Becker references applied). Story not approved: not funny. Not mastered. [Evaluation](m4/A07-evaluation.md). |
| M6 Craft autonomy from the owner's script | Defined (owner, 2026-12-04) | Claude takes the owner's script and carries the whole craft (drills, storyboard, animation, sound placement, gates, passes) without the owner directing each shot. Claude does not write or rewrite gags or story; the comedy and the teaching content are the owner's. First run: the pixel educational pilot "Inside a Snakebite". |

## M0 baseline, 2026-12-01

Integration branch `codex/proof-first-integration` started at `main` (`fb0505a`). PR #21 (`fb33fd4`, 88 commits) and then PR #22 (`e1cf847`, 16 more commits) fast-forwarded in that order. Both source PRs were open at audit time. The worktree required zero conflict resolutions. The unfinished local 3D character work is outside this branch. The upgrade's hero format is original 2D stick-character Entertainment IP.

The checked-in source studies contain 16 prior and 15 later repository reviews. There are 20 top-level skills. The overlap map belongs to M1. `CLAUDE.md` measured 27,410 bytes and `.claude/memory/positive_recipes.md` measured 49,375 bytes in the Windows checkout. The checked-in production and evaluation ledgers each have zero entries. No owner-approved reference episode was evidenced in the audited records.

## M0 verification

| Check | Result |
|---|---|
| `python tools/run_full_suite.py` | 478 passed, 0 failed, 0 skipped. Includes 438 unittest cases, four cutout script checks and 36 Node tests. |
| Entertainment Studio browser smoke | 5.2-second fixture exported. 22 precheck frames, 8/8 matched cue events, and one of two picture clips reused after a shot edit. Both builds passed QC. The timed repeat took 176.3 seconds end to end and ran concurrently with the full suite. |
| Existing extra CI checks | Real-video decode, streaming QC structure and Python compilation passed locally. |

Local environment used Windows, Python 3.11.9, Node 24.14.0, FFmpeg and installed Chrome. Test dependencies enabled the optional SDK and JSON Schema cases. M0's Python QC workflow now runs the shared full suite and keeps the render smoke as a separate step. Existing proof render workflows stay in place. The local logs are `foundernotes-m0-full-suite.log` and `foundernotes-m0-render-smoke.log` in the task outputs. For hosted evidence, check the [integration branch runs](https://github.com/arnavh1512-source/foundernotes/actions?query=branch%3Acodex%2Fproof-first-integration).

The smoke verifies render, review, audio-onset matching and export. Motion standards against the hero reference, review quality and owner approval are still open.

## M1 consolidation, 2026-12-01

[Studio Motion](../.claude/skills/studio-motion/SKILL.md) routes all six motion guides without changing their commands. Its [skill map](../.claude/skills/studio-motion/references/skill-map.md) covers 20 existing top-level skills and the new router. The [craft reference](../.claude/skills/studio-motion/references/motion-craft.md) brings together direction, acting, composition and seekable motion with source and license links.

Root `CLAUDE.md` is 5,493 bytes in the Windows checkout, down from 27,410. The previous detailed rules are preserved in the linked reference. The active recipe file is 27,195 bytes, down from 49,375. All 52 original entry bodies were checked against the M0 commit. Thirty-one remain in the active file and 21 are preserved in the attempts archive. The existing lesson recorder and both production ledgers retain their current behavior.

The owner approved demoting `motion-design` and `stickman-video-director`. Their full documents moved unchanged to `GUIDE.md`. The same names remain callable as explicit Claude commands that route through Studio Motion. Source notes, licenses and the four other motion skills are unchanged. The upstream tools previously documented as unavailable remain outside the repo.

Local regression verification passed all 478 checks, matching M0, with zero failures or skips. All 82 local routing links resolved. M1 changed documentation and routing guidance, so it introduced no new shot render, revision or cache measurements. The branch's existing CI still runs the full suite and browser smoke.

## M2 quality gates, 2026-12-01

The [Entertainment IP gate plan](../.claude/skills/entertainment-studio/references/quality-gates.md) connects each shot to a hashed reference and allows per-shot overrides. Export verifies the encoded take and current plan. Declared holds go to human review.

| Encoded fixture | Measured result |
|---|---|
| Late cue | +40 ms exceeded the 30 ms shot limit (reference default 55 ms). Blocked. |
| Sliding support foot | 3.84 decoded pixels exceeded the 2 px limit. Blocked. |
| Frozen, undeclared | Sustained frozen steps outside a declared hold. Blocked. |
| Truncated video | 24 of 36 expected frames. Blocked. |
| Identity changed mid-shot | Required character color disappeared during the visible interval. Blocked. |
| Good take | Passed and exported. |
| Same frozen media declared as a deliberate hold | Sent for human review and exported as an animatic. |

The controlled proof also recorded a missing take, a valid hash-bound lesson, and a rejected lesson with the wrong hash. Each ledger contained the same 10 attempts. The proof did not set production approval or mastery. These fixtures verify the gate behavior. Production threshold calibration still requires the actual hero reference and shots.

## M3 runtime registry, 2026-12-01

Native Windows completed a 5.2-second, 1080×1920 stick-engine fixture at 30 fps. Both builds passed QC. Editing one shot reused the other clip. The first mix matched 7 of 8 foley events. The audio-only retest matched all 8 and reused both shots. A local Flite input verified the existing WAV path through narration assembly and episode export. Voicebox was unavailable locally and WSL lacked the native render dependencies. Both paths have documented local fallbacks.

All 479 local regression checks passed. The runtime probe, retest, both review ledgers and temporary-audio MP4s are in the task outputs under `foundernotes-m3-*`. The runtime test made no creative or production approval. Episode-scale throughput, actual hero thresholds, and dialogue quality remain unverified. M4 waits for the next owner go.

## M4 reference episode, 2026-12-03

Half Landing A07 "Top Shelf": an original 30.2-second dialogue-free stick episode on the shared stick engine, with motion
capture underneath. The script was evaluated before rendering, then the take was rendered and revised three times (the
limit), using two new automatic checks studied from the source repositories: a contact and penetration audit and a cut
join review. Final take: QC pass, 0 blocking findings, 1,012 contact checks with 0 failures, 11/11 sounds within 50 ms.
Evaluation, evidence and what is still unproven: [m4/A07-evaluation.md](m4/A07-evaluation.md). Work stops here until
the owner reviews the take.

### Owner review of A07 r3, 2026-12-03

The owner watched and listened to `A07_top_shelf_take_r3.mp4` (SHA-256 2c0ade4ad84f31c4...) at full speed.

- Animation: good; it can still be improved.
- Sound: not working; it sounds like gibberish. The synthesised score and the synthesised foley are treated as failed.
- Whether the gag is funny: not settled; the owner will say after the next version.

Recorded in both workspace ledgers as an `owner_review` attempt with outcome `returned_with_notes` (attempt
a16d6ed96dcf4f5191f2eeac2e1571f4). Nothing is production-approved or mastered. r3 stays unchanged as the M4 baseline; new
takes are saved as r4, r5 and compared against r3 on the same shots. The owner is the listening gate: Claude reports only
sync and loudness measurements for sound.

### A07 Step 1 sound rebuild (r4A, r4B, r4C), 2026-12-03

Real recorded CC0 foley at the measured contact frames, no synthesis; picture is r3's, bit for bit. Stems and three mixes
(A foley, B + room tone, C + two stings) delivered for the owner to listen to. Measured only: 30/30 contact sounds within
50 ms in A and B (33/34 in C); -22.5 to -23.4 LUFS, true peak -1.9 to -2.0 dBTP; QC fails on loudness (and A on dead air by
design). Details and hashes: [A07 evaluation](m4/A07-evaluation.md#step-1-sound-rebuild-r4-2026-12-03-awaiting-the-owners-listen).
Waiting for the owner's reply (A, B, C or "foley is still wrong") before Step 2.

### A07 Step 2 animation passes r5 and r6, 2026-12-03

Owner chose mix C after Step 1. Two passes (the limit): captured run for the run-in, hop anticipation and landing absorb,
a bigger held S05 pose, breathing and an end-card creep, locked S03 camera with the foot-drift gate running. r6: contact
audit 0/1,080, gate needs_review with 0 blocking, 34/35 sounds within 50 ms, -23.3 LUFS. Details: [A07 evaluation](m4/A07-evaluation.md).
Waiting for the owner's review of r6; nothing production-approved.

Owner, 2026-12-03: "R6c is better". r6C is the current best take; M4 still awaits the owner's funny verdict and approval.

Owner verdict on r6C: not funny; good animation with the sounds. M4 not approved; the gag is the open problem.

**M4 decision, 2026-12-03:** the owner approved A07 r6C for craft only (animation with sound); the story/gag is recorded as failed. Ledger c01769c61f1846cbba9d848d7accf6fa. Nothing is marked mastered.

Owner on A07 r8C (Alan Becker reference applied): "Muchhh betterr". Preference recorded; the approved craft reference is still r6C until the owner switches it.

Owner on A07 r9C: "I love the animation". Recorded; the approved craft reference switches only on the owner's word.

**Approved take switched, 2026-12-03:** owner: "r9C as approved take". r9C replaces r6C as the M4 craft reference (ledger 4f73a7e5b3c3438fb8617d2a2dd4f385).

### A07 r10 "Bass Drop" step 4, 2026-12-04

Rendered from script a07.r3 with r9C's look up to the crash and then the owner-reviewed drills. Three passes (the limit): contact audit
fix; mix and gate fixes; S02 reframe. Current take `a3f87826…`: QC PASS (-14.7 LUFS, -2.0 dBTP), gates 0 findings (holds need review),
contact audit 0 / 1,250. Details: [A07 step 4](m4/A07-bassdrop-step4.md). Waiting for the owner's verdict on the sound and the comedy;
nothing production-approved.

Owner on A07 r10 (`a3f87826…`), 2026-12-04: "nicely made i like the way everything went in flow no pause it was synchronized". Recorded as
the owner's feedback on flow and sync. Not recorded as approval of the take, of the comedy or of production; the approved craft reference
stays r9C until the owner says otherwise.

**Owner verdict on A07 r10, 2026-12-04:** "its not funny a good script will make it funny which i will have to provide all you ca do is
help me wth making the video\animation better". Comedy recorded as failed for r10. Standing division of work from now on: the owner
writes the scripts (the comedy); Claude's job is the craft of the video and animation. Claude does not write or rewrite gags unless asked.
