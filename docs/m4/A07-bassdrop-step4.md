# A07 "Bass Drop" r10: step 4 (render, gates, audit, mix, passes)

Script a07.r3, storyboard and sound plan as approved in step 3 ("Nice"). The approved r9C (SHA-256 eec8866a…) is unchanged
and is the comparison. Media is in the ignored `studio-output/half-landing-a07-r10/`.

## Export

| What | Path | SHA-256 |
|---|---|---|
| r10 take (picture + mix) | `studio-output/half-landing-a07-r10/r10/A07_bass_drop_take_r10.mp4` | `a3f87826641070aaf5a5da34f79ddb7d84b0575d4470fb1c21a7d7a9bdc378e3` |
| silent picture take it was muxed onto | `ws/takes/builds/adbd984d7b1a47faa407c778af1f4b4c/01/take.mp4` | `160faf92cc6db34aaa521b7d06ec2cf3835b6aeb289b9af5bab8dd1c00ae8880` |

44.87 s (41.4 s film plus a 3.4 s end card), 1080 x 1920, 15 shots. Credits and provenance (14 CC0 Freesound sources, each license read
from its page, file hashes) are in `r10/provenance.json` and `r10/CREDITS.md`; every cue is in `r10/cues.json` (93 cues).

## Measurements (current take)

- QC (`qc_video.py --format vertical --min-duration 5`): **PASS**. -14.7 LUFS integrated, -2.0 dBTP true peak measured on the AAC MP4.
- Quality gates (`ep_review.py`): 0 findings. Status needs_review: the six declared holds (S03, S07, S10, S12, S13, S15) wait for the owner.
  Foot-drift gate in its planted windows (S03 7.45-7.78 s, S09 24.87-25.17 s): pass.
- Contact audit: 1,250 checks, 0 failed.
- Finish note (non-blocking): 0 breath gaps measured. This is measured on the silent picture take, so it says nothing about the mix.
- Sync: each recorded sound is placed by its audible onset at the beat sheet's time (cues.json). There are no picture-event sync markers in
  this workspace, so the reviewer's "sync 0/0" is not evidence either way.

## Passes (three of three used)

| Pass | Change | Result | Hash |
|---|---|---|---|
| 1 | first build; contact audit failed (lying legs in the floor 30 / 16.5 / 19.4 px) and was fixed: lying leg angles, foot lock starts earlier | audit 0 failures; mix QC FAIL: -16.3 LUFS, dead air in the freeze and under the end card | not recorded (the file was overwritten by pass 2 before it was hashed) |
| 2 | room tone kept through the freeze and the end card; bass and kick +3 dB; a bad edit that hung the bass loop found and fixed; foot gate windows moved to steady-camera frames; gate gets an optional `box` (the jar's red lid had been read as a clog) | QC PASS -14.7 LUFS / -2.0 dBTP; gates 0 findings | `b2e2373e24a82390bae4a02acd0306188ef859c26be99c751d957e3db80b0ac7` |
| 3 | frame review found Dev's head poking into the bottom corner of the S02 jar insert (5.5 s); S02 framed 45 px higher. Only S02 re-rendered | the insert is clean; QC PASS -14.7 / -2.0; gates 0 findings; audit 0 / 1,250 | `a3f87826641070aaf5a5da34f79ddb7d84b0575d4470fb1c21a7d7a9bdc378e3` |

## Frame review (my look at the frames, 24 stills plus close checks)

- Each beat in the storyboard is on screen at its time: reach and thud (7.8 s), hop on the thud, glare and flinch, crash, the three twitches
  on the floor, get-up, goalkeeper, groove, freeze, BOOM and the jar's arc into the pot, the looks, the bow, the long ticket, the groove again, the card.
- Goalkeeper: the arms are forward at chest height for a few frames around 23.6-24.0 s on the way up to overhead (the drilled overlap,
  arms arriving after the landing). This is the same in-between as the drill the owner called "Nice", but it passes through the old
  "zombie" silhouette briefly. Left as drilled, and flagged for the owner.
- Against r9C (same times, shots S01, S03, S04, S06 that reuse r9C's camera keys): pose and framing match; the differences are the
  intended ones (one jar instead of two, the venue wall band). Sheet: `r10/review/x/r9c_vs_r10.png`.

## Unproven

- Whether it's funny, and whether the sound is right: the owner's call. I can't listen; only placement and loudness are measured.
- The six declared holds are needs_review until the owner looks at them.
- The bass loop and kick are -3 dB louder than the step-3 plan said, and the room tone stays through the freeze instead of true silence
  (QC's dead-air rule); this changes the plan's "real silence" freeze to "only the kitchen hum".
- Nothing is marked mastered or production-approved.

## Owner feedback

2026-12-04, on `a3f87826…`: "nicely made i like the way everything went in flow no pause it was synchronized". This is the owner's
read on flow and sync. The take is not approved and the funny verdict is still open.
