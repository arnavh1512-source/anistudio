# Inside a Snakebite: step 4, drills (2026-12-04)

Code: `.claude/skills/entertainment-studio/examples/snakebite/drills/drills.js` (all attempts kept; `args.v` picks one) and
`make_drills.py`. Media (ignored): `studio-output/learn/snakebite-drills/` (`ws/takes/clips`, `review/a1-a3`, `review/drill_frames.png`,
`review/vs_refs.png`). Measured with `pixel_detail.py --art 4` (median over sampled frames). Studio bar: purity >= 0.95, colours >= 24.

## Sources studied (3, all studied before: pixel-style.md, 2026-11-29)

| Source | Frames compared | Taken | Not taken |
|---|---|---|---|
| reference-ig-07 (mosquito bite) | 4.0 s, 5.4 s | a thick tip (~12 art px, dark core, light rim) entering at ~20 degrees; SLOW chip while it goes in; particles leaving the tip and spreading a short way | the proboscis, the teal saliva colour (teal isn't our venom), its framing |
| reference-ig-06 (nosebleed) | 15.0 s, 17.0 s | clotting as thin cream strands with bead nodes forming a mesh over the wound, big in frame | the face, the nose cutaway, its layout |
| reference-ig-04 (funny bone) | 9.5 s, 12.5 s | a nerve as a thick segmented tube with sparks travelling inside it | the elbow, the room, its labels, the bone |

## Attempts (every render kept; SHA-256 first 12 hex of the clip)

| Drill | Attempt | Clip SHA | Colours / purity | Defect seen on the frames (vs reference) | Result |
|---|---|---|---|---|---|
| cutaway | 1 | 57317168b464 | 25 / 0.998 | fangs read as needles (3-5 px vs ig-07's ~12 px); capillary loops next to the venom read as "in blood" | fail |
| cutaway | 2 | b95af9c22245 | 27.5 / 0.998 | fangs still thin; a dark jaw band reads as a stripe; **bug:** the venom pool followed the withdrawing tips up above the skin | fail |
| cutaway | 3 | 376cb26ea65f | **23.5** / 0.998 | fangs thick and curved, venom stays in tissue, vessel untouched (reads). Left: the fang top shows as a flat cut mid-strike (fix: longer fang, one number); colours 0.5 under the bar | **story reads; detail bar missed by 0.5** |
| lymph | 1A | 8aa3529304c2 | 9 / 0.998 | side-panel legs ~25 px tall, unreadable; two ideas at once | fail (layout A rejected) |
| lymph | 1B | e691b048fc0b | 5.5 / 0.999 | sequential layout reads; legs plain, dots small, background flat | fail on detail |
| lymph | 2B | ae2d7d60821d | **11.5** / 0.999 | flow and still/moving comparison both read; the comparison frame is mostly dark grid | **story reads; detail far under the bar** |
| viper | 1 | ab8ec6d18591 | 24 / 0.997 | cells read as eyeballs; clotting links ~6 px, invisible | fail |
| viper | 2 | d7a6c8824f78 | 25 / 0.995 | cells, bursts, swelling and bruise read; mesh 70x22 px, too small to see snap | fail |
| viper | 3 | 8b024000537f | **17** / 0.995 | tissue beat as attempt 2, then a close clotting frame: mesh strands snap and red cells pour out (reads in motion; snap hard to see in stills); the close frame is mostly flat dermis and blood | **story reads; detail under the bar** |
| nerve | 1 | 31de5a57daa4 | 6 / 0.9995 | flat red box muscle; face looks asleep, breathing invisible | fail |
| nerve | 2 | 92eaec85f9d4 | **21** / 0.999 | signal blocked at the gap reads; eyes open then lids fall, brows and jaw sag, breath trace flattens | **story reads; detail under the bar** |
| antibody | 1 | 5a5af10f995e | 6.5 / 0.998 | sprites ~10 px, too small on a phone | fail |
| antibody | 2 | a12e89f70fc3 | **18.5** / 0.998 | Ys latch, caught venom dims, "damage stays" debris visible | **story reads; detail under the bar** |

Purity is 0.995-0.9995 on every clip (whole-number pixels, no blur), so the pixel grid itself is clean.

## Verdict: STOP (brief: "stop if any drill fails after 3 attempts")

Cutaway and viper have used 3 attempts and still miss the studio's colour bar (23.5 and 17 against 24). On readability (what each beat
shows with the sound off) all five now read on my frame check, but the owner judges that. Lymph, nerve and antibody (2 attempts) are
also under the bar, at 11.5-21.

The cause is the same across all five: the references fill the frame with one big structure drawn in many tones (about 71 colours), while
the drills show small actors on wide, flat backgrounds. Side by side on the same frames (`review/vs_refs.png`), they're clearly simpler.

### Fallback options (owner to choose)

1. **Accept the drills on readability and fix detail at render:** frame each beat closer so one structure fills the frame (the fang, the
   mesh, the nerve tube), add 2-3 tones per material ramp, and gate every beat on `pixel_detail` (>= 24 colours) in step 6. Lowest risk
   to the schedule; the detail fix is unproven until rendered.
2. **One more drill round for detail only** (needs the owner's OK to go past 3 attempts): the same five moves, framed close, measured
   again before the storyboard.
3. **Lower the bar for this pilot** to what the drills reach (about 17-24 colours) and record it as a pilot exception. Not recommended:
   the references' richness is part of the look the owner asked for.
