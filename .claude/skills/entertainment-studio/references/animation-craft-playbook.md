# Animation craft playbook (living document)

The owner's goal (2026-11-28): learn to make high-level animation by studying references and our own mistakes, and keep the
learning in this repo so each video starts from what the last one taught. Read this before planning or reviewing any
animation, together with `.claude/memory/mistakes_and_pitfalls.md` and `positive_recipes.md`.

## The learning loop (every reference the owner shares)

1. **Study at full size.** Frame sheets for the structure, then single frames at full resolution for the drawing:
   `ref_compare.py` (side by side at matched moments), `ref_motion.py` (camera zoom/pan/roll with easing, holds, motion
   inside the picture, cuts; run it on ours too) and `rea-video` offline for cuts, sound and rhythm. Zoom into key actions
   at 30 fps (every frame) to see spacing, smears, contact holds and follow-through.
   Write down the *forms and tone planes*, not just the story beats.
2. **Recreate a short same-brief benchmark** (internal, never posted): same beats and timing, our own drawings.
3. **Compare at full size** with `ref_compare.py` at the key moments (opening, transitions, payoff, ending).
4. **List the gaps, biggest first,** fix one, re-render, compare again.
5. **Record** every verified mistake and recipe with `record_lesson.py` (evidence + whether the fix is verified), and update
   the scoreboard below. Push it, so the next session starts from here.
6. **Carry it into the real series** (Half Landing, Think! Shorts) and measure it there.

## Self-review before the owner sees anything

- **Directing first:** does every shot have a filled director's sheet (purpose, eye target, change, anticipation, key
  moment, camera motive, life, world memory, hand-over)? Does the shot still do its job if you mute it?

- Did I open the reference and our frames **at full size, side by side,** at the opening, every transition and the ending?
- Does the subject **stay continuous** across every cut (match cut, same silhouette, gradual state changes)?
- Is anything **frozen**? `ep_review.py` still_steps_pct (refs: 1.3%, ~1% over two frames). Every hold breathes.
- Is the face/character **built from forms** (ridge, socket, lids, planes) with light and shadow, or is it generic?
- Does every key action have **anticipation, contact and follow-through** (wind-up, impact frame, bounce)?
- Did precheck run clean (no page error) and are the frames I'm looking at **from this run**?
- Sound: each key moment audible on a phone and in sync (`ep_review.py`).

## What high-level animation does (measured from the owner's references)

**reference-ig-01, "inside a bump" (26 s, vertical, pixel art):**
- Payoff first (the bump), then rewind, slow replay, fast-forward with a ticking clock; one hard cut in 26 s.
- Transitions carry shape: the camera rolls so the bump dome *becomes* the cross-section dome; the healed dome becomes the
  forehead again and fades; a scan band reveals the inside.
- Faces are forms in tone planes: rim light, lit front, mid, terminator shadow, side plane, specular streaks; a brow ridge
  with a lit ledge and a shadow under it; the eye in its socket; **hard-edged planes** (cel), not airbrush.
- Something moves in 98.7% of frame steps (cells jitter, layers breathe).
- Labels: white noun + yellow verb, typed on, leader line to the actor.

**reference-ig-02, a studio's "five directing moves" promo (39 s):**
- Same drawing, directed vs undirected, split screen. The five moves: **light** (grade and glow), **camera** (framing that
  pushes in), **the breath** (idle life and anticipation before the action), **on twos** (hold each drawing two frames for a
  hand-made snap), **the hit** (an impact frame and shake on the key action).
- A 0/5 progress row keeps people watching; the fifth move is withheld as "?" for 4 s, then pays off with a flash and a
  full-screen launch. The narration stops for the payoff and the music changes section on the hit.
- Ends with a comment-a-keyword call to action (growth tactic; never fake view counts).

**reference-ig-03, a classic stick-fight scene (76 s, 1280x640):**
- Almost no holds: about 17% of frames repeat the previous one, but only ~1% stay still over two frames.
- Fast moves get **smears / ghost trails**; every 0.1 s the pose changes a lot (big spacing), with clear lines of action.
- Bodies and debris **persist** (fallen figures stay on the floor, dust and smoke linger): the world keeps its history.
- Long continuous takes with the camera panning across a line-art set; colour shifts (a teal grade) mark special moments;
  speech bubbles and small labels for jokes.



## Directing: the decisions behind the shots (owner focus, 2026-11-28)

What we are learning is **directing and details**. The measurements above are only a way to check them. For every shot, a
director decides: what the viewer should feel or ask, where their eye goes, what changes, why the camera moves, and how
the shot hands over to the next one.

### Shot-by-shot directing breakdown: reference-ig-01 ("inside a bump")
| Time | Shot | Director's decision | Why it works |
|---|---|---|---|
| 0-0.2 | Mallet looming top-left, eye open | Show the threat before the hit; the open eye is innocent | Anticipation: we know what will happen, so we lean in |
| 0.2-0.5 | Hit: smear, 3-frame contact, sparks, punch-in, eye shuts | Make one moment *hurt* with every tool at once | A single strong beat is remembered; the punch-in says "this matters" |
| 0.5-1.6 | Bump swells, throbs, clock ticks | Show the result the viewer recognises from life | The relatable payoff comes first, so the question "what's happening inside?" asks itself |
| 1.6-2.6 | Brackets lock on, camera rolls into the bump | Point at the subject, then go *into* it | Brackets tell the eye where to look; the roll turns outside into inside without a cut |
| 2.6-4.0 | REWIND, then SLOW replay inside | Answer "why" by replaying the cause | The same moment twice: first felt, then understood |
| 4-21 | One set, clock runs, one new actor at a time | Never two new things at once; each label is the next step of the story | The viewer is never lost; the clock gives a sense of progress |
| 7-17 | Push in to the actor, pull back to the result | The camera moves only to meet someone or to show consequences | Every camera move has a reason, so it never feels decorative |
| 21-23 | Back out to the face, small bump fading | Close the circle on the thing we first saw | Ending where we started makes the loop and the story feel complete |
| 23-24 | Scan band over the healed forehead | Prove the ending (inside is fixed too) | A last reveal rewards people who watched to the end |

### Directing principles drawn from the three references
1. **Show the result first, then explain it** (ref 1). A question beats a statement.
2. **One new thing at a time.** One actor, one label, one beat (ref 1, ref 2's 1/5...5/5).
3. **Every camera move has a motive:** meet someone, show a consequence, or punch a hit. No drifting for its own sake.
4. **Carry the subject across every transition** (the bump becomes the dome): the eye never has to search after a cut.
5. **Anticipation before every big action** (looming mallet; the rocket's rumbling squat; a fighter's wind-up).
6. **Make the key moment land with several tools at once:** smear, contact hold, sparks or dust, punch-in, sound, silence.
7. **Withhold the payoff** and make people wait for it (ref 2's "4/5 ?"; narration drops out for the launch).
8. **The world keeps its history** (ref 3): bodies, debris, stains stay where they land.
9. **Nothing is ever dead still**, but calm shots keep the motion small (ref 2's rocket breathes).
10. **End where you began,** changed: that is both the loop and the story.

### Director's sheet: fill in for every shot before drawing it
| Field | Question |
|---|---|
| Purpose | What should the viewer feel, ask or learn here? (one line) |
| Eye target | Where must the eye be, and what leads it there (contrast, motion, framing, brackets, a look)? |
| Change | What is different at the end of the shot from the start? |
| Anticipation | What warns us before the main action? |
| Key moment | Which frame must land, and which tools make it land (smear, hold, impact frame, punch-in, sound, silence)? |
| Camera motive | Why does the camera move (meet, reveal, punch) or why does it stay? |
| Life | What keeps moving in the background (steam, breath, cells, drips)? |
| World memory | What stays changed afterwards (stain, splat, debris)? |
| Hand-over | How does the shot pass the eye and the subject to the next one? |


## Stick animation craft (studied 2026-11-28 from reference-ig-03, rebuilt in `studio-output/bench-stick`)

**What the frames show (9.6-10.4 s, every frame, full-size crop):**
- **Silhouette first.** Thick strokes, round heads, no faces: every pose reads as a shape. Limbs never cross the head or
  torso unless that is the point (a block, a clutch).
- **Knees always bent, weight low** in a fight; extremes go to full extension (straight punching arm, straight back leg).
- **A strike:** coil -> spring up in 3 frames -> wind-up (fist pulled back, torso back) -> **one** translucent arc-smear frame
  along the limb's path -> the extended contact pose **held 3 frames** -> follow-through.
- **A reaction:** the hit body **folds around the impact point** (90 deg at the waist, hips pushed back) and holds 3 frames,
  then leaves as a **2-frame motion-blur streak**, tumbles, and lands crumpled with dust that lingers.
- **Spacing tells speed:** fast moves jump a body-width between frames; holds cluster. The camera nudges with the action.
- **Overlap in a clinch:** bodies cross, read apart by colour.

**What our first attempt got wrong (and the fix):** tangled guard arms over the heads (fix: check each key pose as a
silhouette); fighters overlapping so the fold hid behind the puncher (fix: about a fist's reach apart); a "blur" of sharp
clones (fix: 12 close ghosts under a canvas blur for 2 frames); too small in frame.

**How to author it in our rig:** poses are angles from straight down (positive = facing direction); write pose keys with
holds at the extremes and interpolate between them (`track()` in `bench-stick/scenes/_common.js`), add a breath to every
held pose, and review every frame of the action at full size, not the 0.25 s precheck.

**Flight and landing (reference-ig-03 11.85-12.55 s, rebuilt in take 3):** off the hit the body arcs back into a C;
at the apex it **tucks and hangs** (the pose barely changes for ~4 frames while it drifts: weight comes from that slow
apex); it lands **flat** with a 1-2 frame smear, an impact burst and a small **bounce**, then lies still while a **dust
column** rises and fades over ~15 frames. **Secondary motion:** the hit head snaps back and settles; arms trail the body
by 1-2 frames. **Camera:** follow the fighters' midpoint lightly (~0.3) with a lag, and pull back while someone is
airborne, so nobody is pushed off the frame.

**The special moment (reference-ig-03 44.2-47.2 s):** for a hero beat the whole world changes: a cool teal,
desaturated grade, the other figures drop to black silhouettes, the hero leaves pink/cyan/violet afterimages and white
shockwave arcs, then everything snaps back to normal on the next beat. Our tools: shot key `"special": [t0, t1]` and
`afterimages(draw, n, step)` (overlay.js). Use it once per episode at most, and keep it short.

**Run (reference-ig-03 12.3-12.9 s):** ~45 deg lean, head low and forward, the back leg thrown straight out behind,
the front knee driving high, arms pumping opposite the legs, **on twos**. Each leg has its own phase: the knee bends
while that leg swings forward, so the legs never line up; never swing a straight leg up high (it reads as a slide).
Lift the body at full stride: a runner is airborne there.

**Clinch and throw:** the attacking arm stays on the opponent's neck every frame (aim the arm at the contact point);
momentum shoves both bodies back together; the lift goes clearly above and forward of the thrower so the silhouettes
separate; the slam lands where the floor is empty, with burst, bounce and dust.

**Carried into Dev (A09 Espresso, 2026-11-28):** eyes pop -> crouch -> lunge with a smear frame -> low catch held ->
punch-in -> a drop that becomes a new apron stain. Staging rule learned: a falling or thrown prop travels through clear
space, never across the character's body, and heads stay clear of set pieces at full lean; place the character first,
then reframe.



## Dialogue comedy grammar (reference-ig-05, 2026-11-28: AI-generated 3D characters, square, 73 s, 29 shots)

Measured: 29 shots, mean 2.5 s (1.4-4.4 s); one spoken line per shot; reaction shots shorter (~1.5 s); TTS-style voices
over a 112 BPM music bed (rea-video inference, unconfirmed); subtitles on every line.
- **Establish, then cut in:** an establishing two-shot shows both characters and the place (a beach bar) before any
  close shot.
- **Shot / reverse shot over the shoulder:** the listener's shoulder in the foreground, the speaker facing camera.
- **A chorus inside the scene:** side characters comment and film; they say what is funny ("His face didn't move once!"),
  doing the job of a laugh track.
- **Close-up for the punchline, then a short reaction shot** of the other character.
- **The straight man's verbal tic** ("Mm." opening every line) becomes a running gag by repetition.
- **Words contradict action:** "The jacket stays on" -> he takes it off and dances with a face that never moves.
- **End on an escalating callback** ("Your grandma said the same thing" -> "You know my grandma too?" -> a group shot ->
  "She says you never call") so the last beat tops the ones before.

**Funny-bone hit, frame by frame (reference-ig-04 0.0-1.6 s at 15 fps):** the arm is still for ~0.35 s; the bat enters on
one frame; contact = two frames of white starburst rays with yellow/teal shards; the nerve line travels elbow -> wrist in
ONE frame; then ~1 s of two zigzag lines (teal + yellow) redrawn with new random kinks every frame (a boil on ones),
branching into the splayed fingers; dashed multicoloured rings expand slowly; the label types on ~0.7 s after the hit.

## Series template confirmed (reference-ig-06, nosebleed, 27.7 s)
Third episode on the same rails (ig-01 26.1 s, ig-04 26.1 s, ig-06 27.7 s). Measured: dives in accelerate (7.75x, half at 79%),
pull-outs decelerate (16x, half at 28%). New tools: a schematic cut-away that bookends the inside story (in at 2.35 s, out at
25.3 s); volume shown as a crowd of hundreds of cells; fibrin goes from sparkling dotted threads to a clean net (chaos ->
clarity); the clock ticks on a log scale (seconds -> minutes -> days).

## A series template (reference-ig-04, 2026-11-28: same creator as reference-ig-01)

The "funny bone" video runs **exactly 26.1 s with the same beat grammar** as the bump video: hit in a real setting ->
the invisible made visible on the surface -> brackets lock on -> the camera rolls 90 deg into the body -> REWIND, SLOW
press -> FAST clock with two-part labels, one actor at a time -> back out the same way -> a scan band proves the healing
-> loop. Only the subject changes. Viewers learn the format once and then enjoy it every time; the creator makes each new
episode on rails. Camera moves differ in detail (ref 04 rolls more, zooms less) but the beats and their order are the same.

New details in ref 04:
- **Show the invisible on the surface first:** a glowing double zigzag (cyan + yellow) shoots up the arm from the elbow
  to the fingers, which splay in a tingle, before the camera goes inside to explain it.
- **Atmosphere never stops:** golden motes float through the room in every frame (life in empty air).
- **The setting tells a story before the science:** a night window with lit houses, a picture, a plant, a dresser, a rug.
- **Eye guides:** a target ring and brackets on the impact point at the moment of the hit.

**Half Landing's own template (keep it, so the page reads as one show):** 8-10 s vertical; frame one already moving
(the hook); three thumps from the sound check (set up, escalate, pay off); a visible cause for every mishap; the key
moment lands with several tools (smear, hold, impact frame, punch-in, sound, silence); Dev's deadpan look to camera;
one apron stain more; the last frame equals the first (loop). Vary the prop, the gag and the set, never the grammar.

## Frame-level details (measured 2026-11-28 with `ref_motion.py` and full-frame close-ups)

**Camera grammar (reference-ig-01, 12 zoom/roll moves in 26 s; ours v3 had 9):**
- The camera never rests: slow push-ins and pull-backs alternate every 1.5-2.5 s during "holds" (1.27x in over 1.9 s while
  the clot forms; out to 0.6x over 1.4 s to reveal the pool; 2.9x in over 0.8 s to meet the macrophage; a slow 0.83x drift
  out; 0.37x pull-back over 1.2 s). Slow moves are ease in-out (half done at ~0.5).
- **Punch-in on impact:** 1.23x in 0.23 s right on the hit, easing out (slow end).
- **Into a transition, accelerate; out of it, decelerate:** the roll into the section turns 89 deg in 0.27 s while the zoom
  (3.9x) speeds up into the cut (half done at 77%); the roll back out decelerates (half done at 29%).
- A last small settle (0.89x over 0.7 s) before the loop.

**Impact anatomy (reference-ig-01, 0.0-0.6 s at 30 fps):** creep-in with small spacing (0-0.13 s) -> acceleration with a
hatched smear along the leading edge on the 2 fastest frames -> contact held for 3 frames with white and yellow spark rays
-> rebound -> two dotted rings expanding slowly over ~0.25 s -> visible dent -> the result (bump) starts ~0.3 s after contact,
with small tick marks pulsing around it.

**Fight anatomy (reference-ig-03, 26.1-27.0 s):** lunge in 4 frames -> contact -> grapple that is never still (bodies shift
every frame) -> a throw along an arc over ~6 frames -> **one translucent crescent smear** in the team colour on the fastest
frame -> dust puffs at the floor on landing that linger and fade over ~5 frames. Entrances arrive as a motion-blurred smear
for 3 frames, then snap sharp. Speech bubbles fade out over ~4 frames, never pop off. The camera nudges 60-130 px in
0.15-0.25 s bursts to follow the action and kicks back (zooms out ~0.86x) on big hits. No hold of 3+ frames in 76 s;
4.5% of frames repeat once (mostly on ones).

**The breath and on twos (reference-ig-02, rocket):** the rocket squats and rumbles with drifting smoke puffs for ~1 s, then
stretches up taller and settles; on the "on twos" step 11% of frames repeat (33 single repeats): each drawing held two frames.
Picture-wide local motion is only 1.7%: small, constant life is enough when the composition is calm.

**Where life lives (difference maps, `ref_compare.py --diff`):** in the reference every layer lights up between
frames t and t+2: each red cell moves a whole cell-width (a fast boil), fat outlines shimmer, marrow moves and the whole
section drifts. Shading measures (tone counts) are only valid on grain-free frames: our engine's film grain spreads flat
colours across many bins.

**Ours vs reference (same tool):** v3 local motion 2.3% vs 7.6%; v3 froze for up to 16 frames at the end vs a 9-frame max.

## Motion language of the stick reference (reference-ig-03, measured 2026-11-29 with scripts/stick_motion.py)

Owner request: learn the flow, motion and natural movement of the stick reference. Measured over 5.5-76 s (the craft, not
the choreography). Units are body heights (bh):

| Measure | Reference (red / green) | Our mocap boxing (before) | Flow test F01 (orange / navy) |
|---|---|---|---|
| body travel, mean bh/s | 1.85 / 1.60 | 0.30-0.37 | 1.03 / 0.69 |
| share of frames the body travels | 46% / 40% | 5-13% | 57% / 39% |
| lean range from vertical (p10-p90) | 131° / 144° | 4-17° | F04: 87° / 37° (navy's leap now tucks and tilts) |
| action bursts per second | 3.3 / 2.5 | 0-0.8 | F04: 2.3 / 1.6 |
| burst length | 2.8 frames | 2-5 | 2.6 / 5.8 |
| drawing changes (camera removed) | 73%, 28-29% of them on twos, holds up to 10-16 frames | 100%, no holds | F04: 80% / 65%, twos 22% / 26% |
| path arc (bulge vs chord) | 0.13-0.15 | 0.03-0.09 | 0.10 / 0.09 |

What the flow is made of:
1. **The whole body travels.** Dashes, leaps, dives and rolls; nobody boxes in place.
2. **Bodies tip far.** They go horizontal in kicks, dives and falls; the lean range is over 130°.
3. **Pose to pose.** Each action is a burst of about 3 frames, then a short hold on a readable pose.
4. **Curved paths, partly on twos.** This gives the hand-drawn feel.

How to get it with captured motion (techniques.js):
- Choose clips that travel and tip (88_04 run, cartwheel, spin kick, fall; 86_01 jumps), not in-place boxing.
- Use `mocapSeq` segment style: `accent: {fast: 1.5, slow: .8, hold: 3}`, `travel: 1.5`, `lean: 1.5`, and `air: [t0, dur, height]` for real leaps
  (the ground lock alone flattens them).
- Use `mixedTwos(poseAt, t, 70)`: twos when slow, ones when fast. Use `speedSmear` on the bursts.
- Time the exchange in code (when the kick passes, place the jump's peak above the kicking foot).

Closed in F04: twos (22-26% vs 28-29%), drawing-change rate, path arcs, a tucked and tilted leap (`air: [t0, dur, h, tuck, tilt]`).
F05 (navy lands off balance into a captured backward roll, 88_04 7.75 s; orange travel 1.9, lean 1.7): travel 1.33 / 1.17 bh/s
(reference 1.6-1.85), lean range 101° / 57° (131-144°), moving share 65% / 56%. Twos fell to 10-13% because more of the shot is
fast (ones); keep slow beats between bursts so twos and holds have room.
Still to close: lean range for the second figure, bursts per second (1.2-1.9 vs 2.5-3.3), and keeping twos near 28% while travelling.
Note: stick_motion.py compares masks after removing the camera move; before that fix a following camera made every frame look like a new drawing.
Re-measure every take with `stick_motion.py`.

## Pre-render checklist (built from verified mistakes, 2026-11-29)
- **Measure motion against the reference with `stick_motion.py`** (travel, lean range, bursts, twos, holds). Upright in-place motion reads as stiff even when it is captured.
- **Body motion comes from motion capture, not typed poses** (owner, 2026-11-29). Start from a CMU clip with `mocap_to_json.py` and `mocapAt`. Typed pose blends read as AI-made: no weight shift, sliding feet, every limb moving at once.
1. **Scale:** the subject fills its shot (CU = head and shoulders). Run `shot_scale.mjs`; a label is not a framing.
2. **Life:**
   - every large area has a slow mover;
   - crowds jostle in place (about a particle width per 2 frames);
   - the camera travels to each event (`camTrack`);
   - run `ep_review.py --ref` and close any gap over 25%.
3. **No visible cuts inside one place:** change the look while still, lock brackets on the target, dive into a glow (`diveZoom` + `colourSwap`), land with a decelerating settle.
4. **Mechanism first:** show how it works in a macro shot (e.g. saliva down one channel, blood up the other), then the effect. Return to the outside mid-story to bridge a time jump.
5. **Stick rules (owner):**
   - plain stick hands;
   - elbows forward, knees back;
   - two characters never tangle;
   - a prop is held by putting the arm end at its handle;
   - a gag beat is the biggest motion in its frame.
6. **Contact and surfaces:** props sit on a visible surface; secondary reactions sit on or next to what was hit.
7. **Facts and reviews:**
   - every on-screen claim has a source in a FACTS.md before the script;
   - the independent critic agent judges, not self-review;
   - the reference window is one shot (check the contact sheet).

## Inside-the-body explainer recipe (references ig-01/04/06, competitor ig-07, our mosquito v1 -> v2)
The structure: hit or bite outside -> brackets lock -> accelerating dive (colour-match swap) -> SLOW macro of the mechanism ->
back outside for the visible sign -> dive again -> FAST clock (seconds -> minutes -> hours -> days) through the reaction and
the healing, each with a cause -> decelerating pull-out to the healed surface. Dense textured layers (cell rows with
nuclei, fibres, vessel, lymph, nerve, fat); small labels near their targets; no hard cuts. Measured on mosquito v2:
motion 1.43% (v1) -> 4.43% with a motivated camera (competitor 6.53%).

## Scoreboard (update after every benchmark)

| Date | Benchmark | Still steps (ref) | What improved | Biggest gap now |
|---|---|---|---|---|
| 2026-11-29 | learn: smears-ghosts (escalated, 3 tries, level 2) | 11.12% local (4.29%) | fast moves (more than a body width per frame) get a smear or ghosts; ghosts fade within 3 frames | - |
| 2026-11-29 | learn: timing-spacing (escalated, 1 tries, level 2) | 7.79% local (6.49%) | - | key poses land on the same frames as the reference (within 1 frame); no unintended holds of 3+ frames; spacing eases where the reference eases |
| 2026-11-29 | learn: explainer-story (escalated, 3 tries, level 1) | - | opens on the viewer's problem; the viewer leaves knowing what to do | one mechanism explained through a concrete scene |
| 2026-11-29 | learn: series-format (passed, 3 tries, level 3) | - | the same beat grammar works for three different premises; what changes per episode is named; the format is recognisable within 2 seconds | - |
| 2026-11-29 | learn: heros-journey (passed, 3 tries, level 3) | - | call, refusal or doubt, threshold, ordeal, return each present; the return brings something back; fits the target length without rushing a beat | - |
| 2026-11-29 | learn: horror-tension (passed, 2 tries, level 3) | - | a normal space becomes wrong in small steps; the scare is set up by silence or stillness; comedy release follows the peak (for our tone) | - |
| 2026-11-29 | learn: curiosity-mystery (passed, 3 tries, level 3) | - | an open question is planted early; clues are fair and visible; the answer is surprising yet inevitable | - |
| 2026-11-29 | learn: endings-button-loop (passed, 2 tries, level 3) | - | the last beat is the strongest or a quiet button after it; a loop ending flows into the first frame; nothing happens after the payoff | - |
| 2026-11-29 | learn: emotional-arc (passed, 2 tries, level 3) | - | the lead ends in a different emotional state; the change is shown in one concrete action; no music or narration tells us how to feel | - |
| 2026-11-29 | learn: three-act (passed, 2 tries, level 3) | - | setup, confrontation, resolution are each visible; the turn into act 2 is a choice by the lead; the resolution answers the opening question | - |
| 2026-11-29 | learn: suspense (passed, 2 tries, level 3) | - | the audience sees the danger the character doesn't; time pressure is visible; release comes from character action | - |
| 2026-11-29 | learn: subtext-dialogue (passed, 2 tries, level 3) | - | no line states the character's feeling directly; each line is something a real person would say; the scene works with the sound off (action carries meaning) | - |
| 2026-11-29 | learn: irony-deadpan (passed, 2 tries, level 3) | - | words and action contradict on screen; the deadpan character never signals the joke; another character or the chorus voices the reaction | - |
| 2026-11-29 | learn: reversal-twist (passed, 3 tries, level 3) | - | the twist recontextualises earlier beats; rewatching shows it was planted; the twist comes from character, not coincidence | - |
| 2026-11-29 | learn: running-gag-callback (passed, 2 tries, level 3) | - | the gag appears at least three times, changed each time; the final callback tops the earlier ones; a newcomer still gets the last one | - |
| 2026-11-29 | learn: comic-misdirection (passed, 2 tries, level 3) | - | the setup leads to an expected meaning; the punch word/image arrives last; the turn is understood in under a second | - |
| 2026-11-28 | learn: camera-grammar (escalated, 3 tries, level 2) | 9.13% local (22.47%) | push and pull alternate; accelerate into a transition, decelerate out | camera move count within 20% of the reference |
| 2026-11-28 | learn: dialogue-grammar (escalated, 3 tries, level 1) | 1.91% local (4.21%) | cuts land on the line, not after it | establishing shot, then over-the-shoulder cuts; close-up on the punchline, then a reaction shot; a callback at the end |
| 2026-11-28 | learn: dialogue-grammar (escalated, 3 tries, level 1) | 2.94% local (4.21%) | cuts land on the line, not after it | establishing shot, then over-the-shoulder cuts; close-up on the punchline, then a reaction shot; a callback at the end |
| 2026-11-28 | learn: dialogue-grammar (escalated, 3 tries, level 1) | 2.84% local (4.21%) | cuts land on the line, not after it | establishing shot, then over-the-shoulder cuts; close-up on the punchline, then a reaction shot; a callback at the end |
| 2026-11-28 | learn: hook-cold-open (passed, 2 tries, level 3) | - | something changes or is wrong in the first second; the question it raises is answered only at the end; no title, logo or setup before the hook | - |
| 2026-11-28 | learn: escalation (passed, 2 tries, level 3) | - | each beat raises the stakes or absurdity over the last; no beat repeats the same level; the top is reached just before the end | - |
| 2026-11-28 | learn: rule-of-three (passed, 2 tries, level 3) | - | two beats set a pattern; the third breaks it in a surprising but fair way; the break is the shortest beat | - |
| 2026-11-28 | learn: motion-in-picture (escalated, 3 tries, level 2) | 4.95% local (7.47%) | many small independent movers, not one big one | local motion within 25% of the reference |
| 2026-11-28 | learn: want-need (passed, 2 tries, level 3) | - | each lead wants something concrete on screen; the flaw causes the trouble; the want is visible in action, not stated | - |
| 2026-11-28 | learn: secondary-overlap (escalated, 3 tries, level 2) | 0.96% local (7.35%) | loose parts (hair, cloth, props) drag 2-4 frames behind; a secondary action supports the main one without competing | - |
| 2026-11-28 | learn: setup-payoff (passed, 2 tries, level 3) | - | every payoff was planted earlier and visible on screen; every plant pays off; the plant is disguised as something else when it appears | - |
| 2026-11-28 | learn: kishotenketsu (passed, 2 tries, level 3) | - | four beats: introduce, develop, an unrelated-seeming turn, reconciliation; the story works without a villain or conflict; the reconcile links beat 3 back to beats 1-2 | - |
| 2026-11-28 | learn: logline (passed, 3 tries, level 3) | - | one sentence: who, wants what, what stands in the way, why it's funny or matters; the premise has an engine that can make more than one scene; an outsider can retell it after one read | - |
| 2026-11-28 | learn: dialogue-grammar (escalated, 3 tries, level 1) | 1.57% local (4.21%) | establishing shot, then over-the-shoulder cuts; close-up on the punchline, then a reaction shot; a callback at the end; cuts land on the line, not after it | - |
| 2026-11-28 | learn: environment-richness (escalated, 3 tries, level 2) | 5.28% local (9.04%) | 3+ props that say where we are; a moving trace in the background (motes, light); background never competes with the subject | - |
| 2026-11-28 | learn: effect-mass (escalated, 3 tries, level 2) | 4.23% local (12.12%) | the effect covers about the same share of the frame as the reference; effect strands cluster at the source and the target; the effect is redrawn every frame; burst blocks are as large as the reference's | - |
| 2026-11-28 | bench-zap v3 (funny-bone zap, ig-04) | - | timing matched: smear frame, 1-frame hit, 2-frame block burst, 1-frame travel, per-frame zap redraw, delayed label; real open hand | effect mass: zap clusters at elbow and hand, subject scale in frame, bigger burst blocks, room props + motes |
| 2026-11-27 | bench-bump v1 | 7.3% (1.3%) | structure, clock, labels, loop | plain head; bump nearly invisible |
| 2026-11-28 | bench-bump v2 | 8.1% | bump grows from the outline; match-cut roll in/out | face still generic (owner) |
| 2026-11-28 | bench-bump v3 | 7.7% | face built from forms and tone planes; open/shut eye | soft gradients vs the reference's hard cel planes; section texture; upbeat music |
| 2026-11-28 | breath retrofit (A05/A07/A09/A10/A12/A13) | still now 0.8-9.0% | breath everywhere; empty frames keep a moving trace | phone review |
| 2026-11-28 | A11 Delivery | still 12.0%; sync 13/13 | first two-character episode: separate silhouettes, reaction 3 frames after action, contact points | phone review |
| 2026-11-28 | first batch upgrade (A03/A04/A06/A08) | still 21-30% -> ~6% | breath retrofitted; one impact frame per key hit | phone review |
| 2026-11-28 | A13 Runaway | still 21.9% (incl. a deliberate empty beat); sync 18/18 | run cycle on Dev; loop-around surprise; reversal kept in one frame; loudness fixed at the build | phone review |
| 2026-11-28 | A10 Rhythm | still 11.9%; sync 45/46 | action locked to a beat list; tempo escalation to a smear; silence before the payoff | phone review |
| 2026-11-28 | A07 Line Check | still 11.2%; sync 20/20 | new landing set; counterbalance, one-leg balance, hang time, staggered landings | phone review |
| 2026-11-28 | A12 Wash Day | still 10.8%; sync 24/26 | world reacts in small beats; payoff tremble -> impact -> 3-frame snap; loop check fixed for moving loops | phone review |
| 2026-11-28 | A09 Espresso | still 13.4%; loop 0.14%; sync 7/7 | first episode from director's sheets; stick lessons on Dev (dive catch) | phone review; top-down shots could breathe more |
| 2026-11-28 | bench-stick take 6 | - | run cycle on twos with per-leg phase; clinch with an aimed arm; heave and slam with clear silhouettes | carry into Dev (A09) |
| 2026-11-28 | bench-stick take 3 | - | flight with hang time, flat landing + bounce + dust column, head snap, arm lag, light follow camera | clinch; run cycle; carry into Dev |
| 2026-11-28 | bench-stick take 2 | - | strike grammar: coil, wind-up, smear, 3-frame holds, fold, blur launch | tumbling in flight; clinch; head snap; camera nudges |
| 2026-11-28 | bench-bump v7 + A04 rewind | bench 4.6% local motion (ref 7.6%); A04R 5.9%, holds 3+: 0 | boil on twos; impact grammar carried into Half Landing (punch-in, smear, landing kick) | full-frame drift; music; owner phone review |
| 2026-11-28 | bench-bump v5-v6 | 5.6%; holds 3+: 0 | every element moves (cells tumble, fat shimmers, marrow jiggles, blood flows in vessels); flat tone planes; bump colour clipped to the swelling | local motion 3.7% vs 7.6%: reference cells 'boil' a whole cell-width per 2 frames and the frame drifts |
| 2026-11-28 | bench-bump v4 | 5.0%; holds 3+ frames: 0 (ref max 9) | measured camera grammar (10 moves vs 12) and impact anatomy copied in timing | motion inside the picture 2.8% vs 7.6%; hard cel planes; music |

## Next practice items
0. Raise motion inside the picture toward the reference (2.8% -> ~7%): more independent small movers (cells, particles, dust).
1. Hard-edged cel planes (2-4 flat tones per form) for faces, the bump and the section layers.
2. Smears and ghost trails on fast Half Landing actions (from reference-ig-03).
3. Persistent world state: stains, debris and props stay where they land.
4. Anticipation, impact frame and follow-through on every gag beat.
