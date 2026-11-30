# Classical animation principles: checklist and gap audit (2026-11-30)

Source the owner shared: Michelle L. Walsh, *The Illusion of Life: Disney Animation, Interactive Edition*, senior
design project, University of Cincinnati, 2006 (35 pages). It is a plan to present chapter 3 of Thomas and Johnston's
*The Illusion of Life* (1981) as interactive media. The paper itself teaches little technique. What it gives us is:
1. the full map of the book's craft topics (its synopsis and topic charts, pages 5-12)
2. its central argument: motion is learned by seeing the finished motion next to its frame-by-frame breakdown
3. three production lessons (pages 22-26)

The book's text is copyrighted: the notes below are our own summaries of widely taught principles, not quotations.

Status key: HAVE = in the engine and checked by a measure; PART = possible but not systematic; MISSING.

## The 12 principles, and how we check each one

| Principle | What it asks | How we check it | Status before this audit | Our tool |
|---|---|---|---|---|
| Squash and stretch | form deforms with force but keeps its volume (w x h stays constant) | on impacts, landings and fast moves: is there a squash or stretch frame, and does area hold within about 10%? | MISSING: 5 mentions, no helper, no criterion | `dsSquash` (added), `dsEnter({squash})` |
| Anticipation | a small opposite move before the main one | 2-6 frames moving the other way before the action | HAVE for strikes (mocap `push 'back'`), MISSING for graphic and cutout entries | `dsEnter({antic})` (added) |
| Staging | one idea per moment, read in silhouette, eye led to it | silhouette test (fill the subject black: still readable?); only one thing moves at a time | PART: director's sheet, no silhouette test | add a silhouette pass to `ep_review` (to do) |
| Straight ahead vs pose to pose | plan the key poses, then breakdowns, then inbetweens (or draw forward for fluid effects like fire or water) | key poses listed in the shot plan with frames; breakdowns favour one key | PART: mocap and procedural motion; no key-pose authoring | `mocapSeq` segments act as keys; a keys/breakdown helper is a candidate |
| Follow-through and overlapping action | parts keep going after the body stops; parts arrive at different times; moving holds | after the main stop, do appendages settle 3-12 frames later? | HAVE for sticks (`foldLayer`, `coilLayer`), MISSING for cutouts | `dsPart` with a lagged spring (added: `dsLag`) |
| Slow in and slow out | spacing tight near keys, wide in the middle | measured ease (`ref_motion` half_done_at) | HAVE | `EZ`, `dsEnter` |
| Arcs | living things move on curved paths | a tracked path's deviation from a straight line | HAVE for mocap; MISSING for `dsEnter` (straight slide) | `dsEnter({arc})` (added) |
| Secondary action | a smaller action that supports the main one (an antenna twitch while walking) | is there one per held shot over about 2 s? | PART | `dsPart` + `dsLag` |
| Timing | the number of frames gives weight, mood and meaning | key-to-key frame counts against the reference | HAVE | `ref_motion`, `stick_motion` |
| Exaggeration | push the pose or action past realism so it reads | compare pose extremes against the reference's extremes (lean range, travel) | PART: measured for sticks (lean range short of the reference) | `leanMore`, accents |
| Solid drawing | volume, weight and perspective; avoid twinning (left and right doing the same thing) | twinning check: mirrored limbs moving in sync | MISSING as a check | candidate twinning measure in `stick_motion` |
| Appeal | a clear, pleasing, readable design with charisma | shape-language review; the owner's review | PART: owner review only | design rules in style references |

## The book's other craft topics (from the paper's map) against our studio

| Topic | Status | Notes |
|---|---|---|
| Cycles and repeat action | HAVE | run cycle drill, boil on twos |
| Ripple (wave) action through tails, hair, cloth, antennae | MISSING | add `dsWave` for chains of parts (antennae, tails, garlands in ig-12) |
| Rubber-hose limbs | HAVE in spirit | stick limbs bend smoothly |
| Walks: weight, rhythm, personality, four legs, crowds | PART | stick `walk()`; no weight study, no insect or animal gait (six legs move in alternating tripods) |
| Live-action reference | HAVE | CMU mocap pipeline |
| Expressions: eyes, blinks, face changes | PART | blinks exist; `acting-expression` skill locked at mastery 0 |
| Dialogue and lip sync | PART | mouths follow voice loudness, not mouth shapes (visemes); a phoneme route from our faster-whisper word timings is the next step |
| Music and sound sync ("Mickey Mousing", bar sheets, accents) | PART | cues land on actions; no beat map that drives animation timing |
| Multiplane camera (layered depth moving at different speeds) | PART | parallax exists in places; the ig-12 paper look needs it on every push (`dsLayers`, to do) |
| Story meetings and story reels | HAVE | animatic workflow, story track drills |
| Character development (personality, costume, the appealing villain) | MISSING as a drill | story track covers want/need, not character design |
| Building emotion with the fewest drawings (holds, reactions, staging) | PART | directing notes; no drill |
| Limited animation and styled animation | HAVE | dossier and paper styles are exactly this: few drawings, strong design |

## The paper's production lessons, applied

1. **Register every drawing to one frame first** (pages 24-25: the frames of a sequence were laid out to save page space,
   not where they sit in the shot; fixing the frame first made the work fast). For us: every cutout, part and pose of a
   subject shares one registration frame and pivot set, chosen before animating; several photos of one insect are
   aligned to the same body axis and scale before they are swapped.
2. **Source quality limits the result** (scans showed bleed-through and curl into the binding). For us: prefer the
   original high-resolution file, never a thumbnail for close shots; reject images with compression blocks, clipped
   legs or busy backgrounds; `cutout.py` drops caption bars, and a cutout gets a visual check on dark and light grounds.
3. **Show the motion and its breakdown together** (her argument against the static book). For us: every review shows
   the clip at speed *and* a frame strip (`ep_review`, timing sheets), and the critic judges both.
4. **Neutral frame, colourful content** (black interface so scanned art reads). For us: in the dossier and paper styles
   the page stays quiet so the subject and the one red mark carry the shot (staging).

## What changed because of this audit

- Engine (`dossier.js`): `dsEnter` gains `arc`, `antic` (anticipation) and `overshoot`; `dsSquash` keeps volume on
  landings; `dsLag` gives cutout parts follow-through; `dsWave` passes a ripple along a chain.
- Curriculum: new skills `squash-stretch`, `staging-silhouette`, `exaggeration`, `ripple-wave`, `walk-weight`,
  `lip-sync-visemes`, `multiplane-depth`, `music-accent-sync`, `character-design`, all at mastery 0.
- Still to build: a silhouette pass in `ep_review`, a twinning measure, visemes from word timings, a multiplane helper.
