# M4 reference episode: Half Landing A07 "Top Shelf": evaluation, 2026-12-03T09:13Z

**Status: awaiting owner review. Nothing here is approved.** Evaluator: the production agent (Claude). No independent
critic reviewed this take, no person has watched it at speed, and I cannot listen: every sound judgement below is a
measurement, not a listening result.

Take: `studio-output/half-landing-a07/A07_top_shelf_take_r3.mp4` (local, not committed). 30.167 s, 1080x1920, 30 fps,
SHA-256 starts `2c0ade4ad84f31c4`. Source: `.claude/skills/entertainment-studio/examples/half-landing-a07/`
(`make_a07.py` rebuilds the workspace; motion data from the CMU Graphics Lab database is read locally, never committed).

## Process (what the M4 rules asked for)

| Step | What happened | Evidence |
|---|---|---|
| Script evaluated before rendering | r1 checked against character, want, escalation, payoff; one feasibility risk (the dive) led to r2 before any render | workspace `review/script-eval-r1.md`, `script/a07.r2.md` |
| Render and full-resolution review | 4 renders: first take plus 3 revision passes (the M4 limit) | build logs r1-r4 |
| Revision pass 1 | arm through the head, jar insert caught his head, caught jar on his chest, hidden arms on the lift, second jar on his back, stray rail end, 40% idle stillness around the hop, dead-air QC failure | commit 53b4d2e |
| Revision pass 2 | the new contact audit found 14 failures (feet sinking into the floor, arms through the head on the hop and smack); fixed to 0 | commit 7330a2b |
| Revision pass 3 | join review: S06 opened with Dev cut off at the frame edge; contact audit: held jar overlapped his head by 19 px; both fixed | commit 592afb3 |
| Ledgers | 7 attempts in each ledger (3 failed reviews of outdated takes, 4 needs_review), bound to media hashes | workspace `review/ledger/` |

Measurements: renders 6 m 50 s (first), then 6 m 10 s to 6 m 29 s per pass, each re-rendering 9 of 10 shots and reusing
the end card; audio-only rebuilds 17-18 s with all 10 picture clips reused.

## Evaluation of the final take

| Dimension | Verdict | Findings (take time) |
|---|---|---|
| Technical | PASS | QC pass; gate status needs_review with 0 blocking findings; contact audit 1,012 checks, 0 failures; 11/11 timed sounds within 50 ms; no phone-speaker flags |
| Animation | PARTIAL | Captured body motion throughout; the three tries read as a clear escalation. Weak: the run-in (15.6 s) is a sped-up walk with arms held stiffly forward; the hop (10.4 s) reads more as a scramble than a hop; still steps are high in S02-S04 (25-31%) because the reach hold and the insert are still by design |
| Acting | PARTIAL | Body-only acting in the reference stick look (no face). The look-up beats read; the reaction in S05 (12.3 s) is too subtle to land; the relief (20.5 s) and the limp after the bonk read clearly |
| Story | PASS on structure | Want (the order ticket), escalation (tiptoe, hop, leap), turn (crash and catch), payoff (the planted second jar). Whether it is funny needs a person |
| Sound | FAILED (owner, 2026-12-03) | Synthesised foley, a kitchen ambience bed and an original score (tiptoe, build, chase, a stop before the smack, a sting on the bonk, a button). Levels and sync measured. The owner listened: it sounds like gibberish; the synthesised score and foley are failed |
| Editing | PASS with notes | 10 shots, cuts on action; the join review shows every cut reads; S02-S03 framing changes are large but motivated (insert to medium shot) |

## Still unproven

- Whether the gag is funny, and whether the sound works, both need the owner to watch and listen at speed.
- The foot-drift gate never ran: no shot declares a planted, locked-camera foot window.
- Throughput and results on the owner's Windows PC (this ran in the Linux cloud container).

## Owner review, 2026-12-03 (r3)

The owner watched and listened at full speed.

| Dimension | Owner verdict |
|---|---|
| Animation | Good; can still be improved. Notes for Step 2: run-in (~15.6 s) stiff forward arms and a sped-up walk; hop (~10.4 s) reads as a scramble; S05 reaction (~12.3 s) too subtle; the long still moment in the final sequence; declare a planted-foot window so the foot-drift gate runs |
| Sound | Not working, sounds like gibberish. Synthesised score and synthesised foley: failed |
| Is it funny | Not settled; after the next version |

Ledger attempt a16d6ed96dcf4f5191f2eeac2e1571f4 (`owner_review`, `returned_with_notes`, media SHA-256 2c0ade4a...2bf1). Not
production-approved, not mastered. r3 is the baseline and stays unchanged.

## Step 1: sound rebuild r4 (2026-12-03), awaiting the owner's listen

Audio only: the picture of every r4 file is r3's video stream copied bit for bit (video MD5 6aa3dda11074cefd39477dfb9470ed98
in r3, r4A, r4B and r4C). r3 is unchanged (SHA-256 2c0ade4ad84f31c4...). The synthesised score, the synthesised foley and
the pipeline's synthesised brown-noise room tone are gone.

**Sources studied for sound (picked 3).**

| Source | What was taken | Applied as |
|---|---|---|
| cinetic `sound-design.md` | The transient lands on the visual event's frame; few, dry, short effects; the main hit is the loudest moment; a breath of silence before it; nothing on routine motion | Every hit placed by its audible start on a measured contact; the bonk is the loudest peak (-2.2 dBFS), the smack and fall 2.6 dB under it; nothing between the tip (22.5 s) and the bonk (23.1 s) |
| lemo-opuscar `DIRECTOR.md` §6 and `TECHNIQUE.md` §5-6 | Three layers (ambience, foley, music) kept separate; every visible action has a sound that matches its material; scores from real CC0 instrument samples (VCSL), not generic synthesis | Stems foley / room tone / stings; clogs on a hard floor, glass on wood, a body on tile; stings from VCSL xylophone and woodblock recordings |
| Anatomy (contact audit idea) | Contacts come from the scene's own geometry, checked per frame | `contacts.mjs` reads foot plants, takeoffs and the solved jar events from the scene (the geometry the contact audit checks) |

Studied, not helpful for this step: mg-styles-15 `audio.py` (synthesis, which failed here; its VCSL idea is covered by
lemo-opuscar), our `score.py` (synthesis: failed), librosa (beat tracking: two stings need no music grid), video-use
(cutting rules for talking-head edits), claude-remotion, LottieFiles and hallmark (no sound guidance).

**What was built.** `examples/half-landing-a07/contacts.mjs` (contact times) and `mix_a07.py` (placement, stems, mixes,
mastering, mux). 30 foley events: 18 clog footfalls on every visible plant (none during the S02 jar insert, where the feet
are off screen), 2 takeoff scuffs, the ticket sliding and seating (0.35 s, where the scene seats it; r3 rang a ding at
0.15 s when the ticket appears), the fingertip tap and one rock-back of the jar, the smack (hand + glass), the shelf rattle
dying away, the body fall, the catch, the bonk (glass + a real head hit), the jar landing upright. Room tone: a recorded
kitchen (steady AC and fridge). Stings (C only): xylophone C5 then C4 on the bonk; woodblock + xylophone on the end-card
title. Every source is CC0 1.0: 17 Freesound recordings (HQ preview MP3s of the originals) and 4 VCSL samples, listed with
page, author, licence and SHA-256 in `ws/sound/real/provenance.json` and `r4-sound/CREDITS.md`.

**Measurements (not a listening result).**

| Mix | Loudness | True peak (MP4) | Events with a measured onset within 50 ms of the contact | QC |
|---|---|---|---|---|
| A foley | -22.5 LUFS | -2.0 dBTP | 30/30 (max 12 ms, mean 3 ms) | FAIL: loudness; dead air (by design: no room tone) |
| B foley + room | -23.4 LUFS | -1.9 dBTP | 30/30 (max 38 ms, mean 4 ms) | FAIL: loudness only |
| C B + stings | -23.4 LUFS | -1.9 dBTP | 33/34 (the first sting note, 0.1 s after the bonk, is not separately detected) | FAIL: loudness only |

Phone rule: foley stem 31.8 % of its energy below 150 Hz, stings 0 %, room tone 72.5 % (a bed). Loudness is below QC's
-14 LUFS target on purpose: reaching it on sparse foley took about 8 dB of limiting on every hit (attempt 4: a quiet step
2.7 dB under the bonk, room tone dragged to -18 dBFS). Limiting is capped at 4 dB on the loudest hit. Whether to master
louder is the owner's call after listening.

Attempts: 7 builds, 6 failed (true peak after AAC; placement on clip noise; steps 60 ms early; forced loudness squashing the
hits; smack louder than the bonk; fall level with the bonk), all in both ledgers. Earlier attempt files were overwritten, so
only the final three carry media hashes. Build time 22-115 s per full rebuild (no picture render).

Files (container, `studio-output/half-landing-a07/r4-sound/`; also sent to the owner):

```
stems/foley.wav                        30.167 s    8.3M  a746f06e2481c39fea2917eea2ce8f4ac972c1d1b3fe803e1782a9e3b1c360bb
stems/roomtone.wav                     30.167 s    8.3M  fc006582430829ad031b89c21090ca9f3800ac46f77c4a24a5e261a99a895d4c
stems/stings.wav                       30.167 s    8.3M  f6edc37553f9d8c4095a050713c691d0340f9d4d5905013f61cb0cac1182d453
mix_A_foley.wav                        30.167 s    8.3M  64f488820a452129fcc0d95c8942d3d2de98b4c2ddad44b6e0b26ff949e7e1dc
mix_B_foley_room.wav                   30.167 s    8.3M  87443105734ab6e069474319928c89ebdf7d934ac062c6bf6dba8b9468508218
mix_C_foley_room_stings.wav            30.167 s    8.3M  ec29f4f3cf3a5572dba4d7167d19e1dfe54b841c148641041b685fbbeffbd05c
A07_top_shelf_take_r4A.mp4             30.167 s    9.9M  5621cb9923da63da3ceb0a14b98fe61e938e71014fc39441a02b9a43c8567f0c
A07_top_shelf_take_r4B.mp4             30.167 s     11M  93e135ebdb280ffb74fb2efdc6bb666736879deb54a0d45490f426a076a6a753
A07_top_shelf_take_r4C.mp4             30.167 s     11M  5229577c48b33799a4c99a8f6c555cdaf9ea1809fe54060e33734ac510c526e2
```

Unproven: whether any of it sounds right (owner is the listening gate); the loudness level for phones.

## Step 1 owner result and Step 2: animation passes r5 and r6 (2026-12-03)

Owner, after listening to r4: "Sounds are going good now matching the scene"; chose mix C (foley + room tone + two
stings) at the level heard (about -23 LUFS; QC's -14 LUFS flag is an owner-accepted exception). Ledger attempts
d57dc712..., fd6c7514.... Not production-approved.

**Sources studied for animation (picked 3).**

| Source | What was taken | Applied to |
|---|---|---|
| lemo-opuscar styles (rubber-hose, stick-explainer) | Anticipation, hold, snap; impacts absorb and spring back; held frames are acting | Hop crouch with a held beat before takeoff and a landing absorb; S05 held pose |
| cinetic `film-grammar.md` | Clarity of action (before, during, after); nothing stops dead (landings have a tail); a held beat keeps an idle | Absorb that recovers slowly; breathing in S09; the end card's slow creep |
| lemo-opuscar stick-explainer rig, as `engine/rig.js` springPose | Overlap: forearms arrive late, the head loosest | Follow-through on the landing, the S05 snap and the run-in |

**Changes (a07.js, a07card.js, make_a07.py).** Run-in: the captured run (CMU 88_04 from 6.1 s, upright, 1.1 -> 2.7 m/s,
the same 1.0 m as r3's walk, so the leap still starts under the jar); arms pump, then swing back before the leap and up
into the smack. Hop: stands taller first, a 0.3 s crouch with a held beat, a landing absorb with a slow recovery; apex
unchanged. S05: a dip, then a held pose: hands on hips, leaning back 0.26 rad, head aimed at the jar (r5 had 0.16 rad
and read modest). Final still: measured, the only long still run in r3 was the end card (2.93 s from 27.2 s); r6 gives it a
3.5 % creep-in (still run now 0.5 s, the creep's settle) and S09 breathes. S03: camera locked at its opening framing and a
planted-foot window on the red clogs (shot time 1.1-1.8 s): the foot-drift gate now runs. Event times, cuts and S02 are
unchanged; S03 loses r3's slight push-in (1.45 -> 1.52) so the gate can measure. Two attempts that failed in still checks
before rendering: a run window that was a cartwheel (88_04 at 3.4 s), and an S05 pose that pointed back across his face
with a guessed facing sign.

| Take | Render | Contact audit | Gate | Stillness | Sync (mix C) | Loudness | File SHA-256 |
|---|---|---|---|---|---|---|---|
| r3 (baseline) | | 1,012 checks, 0 failed | needs_review, 0 blocking | end card 2.93 s still | n/a (failed sound) | | 2c0ade4ad84f31c4... |
| r5 | 508 s | 1,080 checks, 0 failed | needs_review, 0 blocking; foot gate passed | 9.1 % | 34/35 within 50 ms | -23.3 LUFS, -1.9 dBTP | 3df70174681f7a3b... |
| r6 | 512 s | 1,080 checks, 0 failed | needs_review, 0 blocking; foot gate passed | 9.0 % | 34/35 within 50 ms | -23.3 LUFS, -1.9 dBTP | dd6827f5f59f9680... |

QC on r5C and r6C: fail on loudness only (owner-accepted). Review 87-90 s, mix rebuild 20-21 s per take. Same-frame
comparisons (r3 / r5 / r6): `studio-output/half-landing-a07/r6/compare/` (hop, S05, runin, final, S03).

Unproven: whether the hop, the run and S05 read at full speed (frames only); whether the gag is funny (owner); the motion
smear that shows on the hop landing (10.95 s) and the S05 snap (11.9 s).

**Owner, 2026-12-03:** "R6c is better" (ledger 23209f3d3aa74a1a92b273394668cd71). Recorded as a preference for r6C, not production approval. Open: whether the gag is funny; M4 approval.

**Owner, 2026-12-03, on r6C:** "Its not funny but its good animation with the sounds" (ledger a692b9f69bdb4cbfb5fb54defe27546c). Story/gag: failed. Animation with sound: good. M4 is not approved.

## M4 decision

Owner, 2026-12-03: "Craft only approved". A07 r6C is the approved M4 reference for animation with sound. Story: not approved (not funny). Not mastered. Ledger c01769c61f1846cbba9d848d7accf6fa.

## r7: curved limbs (owner request, 2026-12-03)

r6C with every limb drawn as one curve (`engine/rig.js` drawStickCurve, k = 0.8): the body, the motion-smear copies and the
near arm redrawn while he lies down. The contact audit now samples the drawn curved arm (6 pieces) instead of the straight
bones: 1,432 checks, 0 failures. Render 518 s, review 88 s, mix C 21 s. Gate needs_review, 0 blocking; stillness 8.8 %;
mix C 34/35 within 50 ms; -23.3 LUFS, -1.9 dBTP (QC loudness flag owner-accepted). SHA-256 712633b48c94597579298079623130391e2c3ff8c0fe3d73de7d15e50f0dfeeb. Comparison with r6C:
`studio-output/half-landing-a07/r7/compare/` (key moments; 10 consecutive run frames show no flicker). r6C stays the approved
craft reference unless the owner prefers r7C. Ledger e298cb2d70d34fbf839da0fe6fe5ea9b.

## r8: Alan Becker reference applied (owner request, 2026-12-03)

Study and decisions: `docs/ALAN_BECKER_STUDY.md` (frame study of the owner-uploaded "Trial Chamber" short). Applied to r7C:
a deeper crouch before the hop, a 2-3 frame stretch on the hop and leap takeoffs, a squash when he hits the floor, dust
flecks on every floor contact (hop takeoff and landing, leap takeoff, crash, jar landing), hand arc trails on the hop reach
and the smack, the ghosting smear only on the fastest frames, S05 snapping in over 0.08 s, and a thinner line (4.2 % of
height). Not applied: the reference's continuous single take and its music-driven mix (A07's edit and mix C are approved).
One still-check failure fixed before rendering: the first dust was a third of the final size and invisible on the floor.

Render 468 s, review 75 s. Contact audit 1,432 checks, 0 failures; gate needs_review, 0 blocking; stillness 8.3 %; mix C
34/35 within 50 ms; -23.3 LUFS. Motion inside the frame did not rise (2.12 % against r6C 2.17 % and the reference 4.08 %):
the new extremes and effects are brief. SHA-256 f69db7ff1f3098625ce9c307593602d1daed24c1d2ef92c7544c659ae1d2fa26. Ledger 77b5d50de0314303b9afc91035a355e2. r6C stays the approved craft reference.

**Owner, 2026-12-03, on r8C:** "Muchhh betterr" (ledger ee33883af42543ca9e05246769e8d3ca). Recorded as a preference; r6C remains the approved craft reference until the owner says r8C replaces it.

## r9: Alan Becker study 2 applied (2026-12-03)

See `docs/ALAN_BECKER_STUDY.md` (frame study 2). Four builds: two blocked by the contact audit (the strain moved an arm into
the head; the bigger jolt dropped the held jar), one crashed on my syntax error, the fourth clean after the audit was run on
the scene pages before rendering. r9C: render 408 s, review 70 s, contact audit 0/1,432, gate needs_review with 0 blocking,
stillness 8.0 %, mix C 34/35 within 50 ms, -23.3 LUFS. Motion inside the frame 2.25 % (references 4.08 and 5.57 %). SHA-256 eec8866ae8c4fd666f23882a52b3e4e9971d3e09f3ea4448bf7ae3faa6f16ef5.
Owner rule added the same day: learn before producing (CLAUDE.md, AGENTS.md).

**Owner, 2026-12-03, on r9C:** "I love the animation" (ledger 8221b07c044b4fe4bf2fba0d1993543e).

**Owner, 2026-12-03:** "r9C as approved take". r9C (SHA-256 eec8866ae8c4fd666f23882a52b3e4e9971d3e09f3ea4448bf7ae3faa6f16ef5) is the approved M4 craft reference, replacing r6C. Story not approved; not mastered. Ledger 4f73a7e5b3c3438fb8617d2a2dd4f385.
