# Creative recipe attempts

These entries came from the M0 positive recipe log. They contain reference studies, self-reviews, partial results or unresolved attempts. Review the original evidence before promoting a technique to the [verified recipes](positive_recipes.md).

### night-1-part-2 — Natural talk acting: gestures start ~0.15 s before stressed words found in the real voice, hold, then relax to rest; listeners mostly still.

- Recorded (UTC): 2026-11-23T04:59:20+00:00
- Evidence: Frame sequences 0.3 s apart at 209-213 s and 785-791 s showed hold/change/rest pattern.
- Cause / rationale: Owner rejected looping gestures ('same gestures', then 'forced').
- Correction / recipe: tools/emph.py (RMS peaks with min spacing per character) + planFor/gestureAt in stick.html; spring in, slow relax, single damped beats instead of continuous shaking.
- Verification: Rendered 2026-11-22, QC 3.90% fast motion; awaiting owner viewing feedback.

### bench-bump — High-level 'life': every element moves on its own each frame (cells drift and tumble, fat-cell outlines shimmer, marrow jiggles, blood flows inside vessels), not just a few

- Recorded (UTC): 2026-11-28T07:40:57+00:00
- Evidence: difference maps (frame t vs t+2) of reference-ig-01 and bench-bump at 6.0 s and 14.5 s: the reference lights up across every layer, ours only in parts; ref_motion local motion per 2 s segment: ref 6.5-13% vs ours 1.4-2.7% in 4-20 s
- Cause / rationale: only the pool cells moved; bone, fat and vessels were static drawings
- Correction / recipe: give every repeated element its own phase-shifted motion (position, rotation, outline wobble) and flow inside tubes; check with a difference map before rendering
- Verification: local motion 2.8% (v4) -> 3.7% (v5); reference 7.6%, gap still open

### reference-ig-04 — A series template: the same creator repeats the exact beat grammar and length (26.1 s) with a new subject each time, so viewers learn the format once; make the invisible visible on the surface before going inside; keep atmosphere (floating motes) in every frame

- Recorded (UTC): 2026-11-28T12:59:16+00:00
- Evidence: reference-ig-04 vs reference-ig-01: identical length and beat order (hit, surface reveal, roll in, rewind, slow press, fast clock with labels, roll out, scan band, loop); ref_motion: local motion 6.2% vs 7.6%, rolls at 2.5/13.6/21.3 s
- Cause / rationale: a fixed format lets a channel publish consistently and lets viewers enjoy the variation instead of relearning the structure
- Correction / recipe: Half Landing keeps its own template (written in the playbook): hook in frame one, three thumps, visible cause, multi-tool key moment, look to camera, +1 apron stain, seamless loop; vary prop, gag and set only
- Verification: template written into the playbook; existing episodes A03-A13 already follow it

### reference-ig-05 — Dialogue comedy grammar: establishing two-shot -> over-the-shoulder shot/reverse shot, one line per ~2.5 s shot -> in-scene chorus that voices the joke -> close-up punchline + short reaction shot -> running verbal tic -> words contradicting action -> escalating callback ending

- Recorded (UTC): 2026-11-28T13:31:25+00:00
- Evidence: reference-ig-05: 29 shots, mean 2.5 s (1.4-4.4 s), shot-by-shot midframes reviewed at 240 px plus rea-video breakdown
- Cause / rationale: each cut answers who speaks and who reacts; the chorus and the reaction shots tell the viewer where the laugh is
- Correction / recipe: for any dialogue scene (Think! or a future talking episode) plan shots by line: establish once, then OTS pairs, a close-up for each punchline, a reaction after it; give the straight character a repeated verbal tic; end on a callback that tops the earlier beats
- Verification: study only; to be tested in a drill

### bench-zap — Effect frames: copy the timing exactly, then match the effect's mass, not just its shape

- Recorded (UTC): 2026-11-28T14:14:11+00:00
- Evidence: studio-output/bench-zap/review/compare.jpg, compare2.jpg, compare3.jpg vs reference-ig-04 at 0.5 s and 0.9 s (full-size ref_compare)
- Cause / rationale: v1 copied the idea (bat hits elbow, zap runs to the fingers) but every element was undersized: spike-fan hand, thin bat, small burst, two thin strands. Timing was right; mass was wrong.
- Correction / recipe: Impact on one frame with a smear the frame before; burst of flat blocks for 2 frames; one-frame travel; redraw the zap every frame (4 strands, mixed widths 8-16 px, spikes, branches at the fingers); label 0.7 s after the hit. Then judge mass: the effect should cover about a third of the frame, the subject should fill the frame, and the room needs props plus motes.
- Verification: v3 render QC PASS; compare3 shows matched timing, block burst and denser zap. Still open (not verified): zap clustering at elbow and hand, larger arm in frame, bigger burst blocks, richer room.

### learn/environment-richness-01 — Lived-in room recipe, the impact camera recoil, and breath on the character, never the frame

- Recorded (UTC): 2026-11-28T14:31:08+00:00
- Evidence: studio-output/learn/environment-richness-01: compare_a1/a2 vs reference-ig-04 0.2 s; review/ref_motion vs take2/take3 motion.json
- Cause / rationale: Our earlier rooms were a flat wall + floor band; the camera pushed before the hit and the whole frame bobbed with the breath, which ref_motion read as 7 camera moves vs the ref's 3. The zap drill's 12-move target came from a two-shot window, so it pushed us to over-move the camera.
- Correction / recipe: Room: depth layers (ceiling moulding, wall, panelled dado with top rail, floorboards), a ring of props around the subject (picture, window with a view and lit houses, curtain, dresser + plant, dark armchair, rug with border and fringe), the subject casts a shadow on the wall, the room stays dark and muted so the subject is the brightest form, and the story prop (the bat) waits on the set before it is used. Camera: locked before the hit; on contact one 0.33 s recoil = zoom out ~4% + ~175 px pan + ~1.5 deg roll with a short shake, then hold. Breath moves the character only.
- Verification: Attempt 3 recoil measured: zoom 0.95 / pan 145 px / roll -1.6 deg at 0.467 s vs ref 0.96 / 175 px / -1.4 deg at 0.433 s. Critic passed all 3 room criteria. Still open: local motion 5.3% vs 9.0% once the fake frame bob was removed (the ref's motion lives in the effect), and one false camera move at 1.2-1.6 s caused by the label box and zap (measurement limit). Escalated after 3 attempts.

### learn/dialogue-grammar-01 — Dialogue grammar in a 9:16 frame: tight two-shot, dark corner shoulder, eyes on the upper third, callback subject centred

- Recorded (UTC): 2026-11-28T14:52:51+00:00
- Evidence: studio-output/learn/dialogue-grammar-01: ours_sheet.jpg (attempt 1) vs ours_sheet2.jpg and review/a3.jpg (attempt 3); ref ig-05 0-17 s cuts at 4.4/8.4/14.7 s vs ours every 1.6-3.6 s
- Cause / rationale: Attempt 1 used landscape habits in a vertical frame: characters 12% of frame height, a bright foreground shoulder over 30% of the frame, close-up heads at the bottom, and the waiter who carries the callback outside the frame.
- Correction / recipe: Two-shot: seat the pair close (a narrow table) and push in so both heads sit in the top half; subtitles live in the lower half. OTS: the near shoulder is dark (brightness ~.45), soft and tucked into a lower corner. Close-up: camera centre y = head y + visible height / 6. Callback/topper: bring the paying-off character to the centre of a group shot. Keep background people moving in every shot (passers in the window, a dancing waiter). The ref opens slowly (shots 4.4 and 4.0 s) and cuts faster as the joke builds; don't start at full cutting speed. Engine: shots now take a subs key for burned subtitles.
- Verification: Critic passed all 4 grammar criteria on attempt 3. Still open: in-picture motion 1.6% vs ref 4.2% (flat stick dialogue needs constant listener reactions and gesture), opening shots too short vs the ref; escalated after 3 attempts.

### learn/logline-01 — A logline is about the character's want and irony, not the setting; every episode line needs its own want and obstacle

- Recorded (UTC): 2026-11-28T14:55:23+00:00
- Evidence: studio-output/learn/logline-01 draft1-3 with verdicts1-3
- Cause / rationale: Draft 1 described a setting ('a noisy kitchen'): no want, a vague obstacle ('chaos'), episode ideas that were situations without stakes. Draft 2 had all parts but ran 48 words, and one episode was an event plus a reveal with no want.
- Correction / recipe: Shape: [flawed character] wants [concrete thing], but [specific obstacle], and [ironic turn]. Keep it under 30 words. The engine is the part that changes per episode (a new sound + a new dish) plus a fixed arc (wrecked -> fight -> rhythm). Test each episode line separately for want + obstacle + turn.
- Verification: Draft 3 passed all three checks (self-review by the same agent, not an independent critic). Series line: 'A perfectionist cook wants one flawless service, but the concert hall next door keeps wrecking his dishes, and fighting the noise turns him into part of the band.'

### learn/kishotenketsu-01 — Kishotenketsu: the turn must look unrelated on the surface, and the reconcile needs a plant

- Recorded (UTC): 2026-11-28T15:00:04+00:00
- Evidence: studio-output/learn/kishotenketsu-01 draft1-2, verdicts1-2
- Cause / rationale: Draft 1's turn mirrored the development beat for beat (same tilt, same nod), so the link was obvious at once, and the ending depended on a crack in the wall never shown before.
- Correction / recipe: Beat 3 shows a different action in a different place (a light sweeping an empty hall), with the connection hidden. Plant the linking object in beat 1, inside an action with another purpose (Dev wipes around a seam). Save any echoed gesture (the shared nod) for the last beat as the button.
- Verification: Draft 2 passed all three checks (self-review).

### learn/setup-payoff-01 — Setup/payoff: the real fix must be planted, the obvious plant can pay off as the failed attempt, one plant per action

- Recorded (UTC): 2026-11-28T15:00:05+00:00
- Evidence: studio-output/learn/setup-payoff-01 draft1-2, verdicts1-2
- Cause / rationale: Draft 1 planted a tea light and a lighter together in one beat (the eye flags them) and then saved the soup with nothing planted (a cheat).
- Correction / recipe: Plant the real solution first, disguised as an annoyance (a pyro blast through the hatch that he shuts out). Let the obvious props pay off as the fix that fails (misdirection). Spread plants across beats, each inside an action with another purpose (reaching for salt, a favour for a roadie). Small echoes (singed eyebrows -> smoking eyebrows) add a button.
- Verification: Draft 2 passed all three checks (self-review).

### learn/secondary-overlap-01 — Overlap: stagger the settles (head +2 f, arms +3 f, cloth +4 f and more), keep loose parts in contrast, and give secondary actions a visible cause

- Recorded (UTC): 2026-11-28T15:04:49+00:00
- Evidence: studio-output/learn/secondary-overlap-01 ours_strip1-3 vs reference-ig-03 51.6-52.8 s (the broken beam keeps tipping after the slam)
- Cause / rationale: Attempt 1: a white towel on a cream wall (its drag was invisible) and a plank out of frame. Attempt 2: the plank stood away from the counter he hit, so its fall had no readable cause.
- Correction / recipe: After a hard stop: the body stops on the hit frame; head +2 frames, arms +3, cloth +4 and more, each a damped overshoot (amp*e^-kt*sin wt). Loose parts get a saturated colour and a dark outline. Secondary reactions sit on or next to the thing that was hit (the mill on the counter): wobble at once, topple about 0.3 s later. Skid dust and panting keep the hold alive.
- Verification: Critic passed both criteria on attempt 3. Still open: local motion 1.0% vs ref 7.4% (escalated after 3 attempts).

### learn/want-need-01 — The flaw must create the predicament, not just sit beside a chance event

- Recorded (UTC): 2026-11-28T15:05:57+00:00
- Evidence: studio-output/learn/want-need-01 draft1-2, verdicts1-2
- Cause / rationale: Draft 1's crisis was a chance bass drop; Dev's controlling flaw had no part in causing it, and the two re-doing beats were at the same level.
- Correction / recipe: Make the flaw put the character where the trouble hits. Dev undoes Ollie's safety fix to keep his tubs flush with the edge, so the bass drop throws exactly those tubs. Escalate the flaw beats (correct the work -> undo a safety fix). Show the change in one small action (he leaves the crooked tub).
- Verification: Draft 2 passed all three checks (self-review).

### learn/motion-in-picture-01 — Frame-filling subject + movers everywhere closes most of the motion gap; dense fields jostle in place (about a particle width per 2 frames), and a camera move should reveal something

- Recorded (UTC): 2026-11-28T15:11:40+00:00
- Evidence: studio-output/learn/motion-in-picture-01 take1-3 vs reference-ig-01 12.2-15.8 s; compare1/compare3.jpg; take*_motion/motion.json
- Cause / rationale: Earlier drills were 63-87% below the reference. Here: take 1 had all 150 bubbles rising one way (read by the tool as camera pans while our camera was locked) and a push-in where the ref pulls out and tilts up; I misread the ref's zoom direction from a contact sheet.
- Correction / recipe: Fill the frame with the subject; give every band its own movers (steam, surface, particles, hero chunks, flames). Dense fields: most particles jostle in place with slow drift (about a particle width per 2 frames), only some travel. Copy measured camera moves, not the contact-sheet impression; a pull-out/tilt should reveal a new subject (the ladle). Uniform one-direction particle flow fools the camera estimate.
- Verification: Local motion -23% / -19% / -34% vs earlier drills' -63% to -87%; false pans gone in take 3; camera now matches ref timing. Escalated: take 3 jostle too small (-34%).

### learn/rule-of-three-01 — Rule of three: the break is different in kind, not bigger, and it is the shortest beat

- Recorded (UTC): 2026-11-28T15:14:19+00:00
- Evidence: studio-output/learn/rule-of-three-01 draft1-2
- Cause / rationale: Draft 1's third beat was the same action made bigger (a huge thump, an exploding stack), which is escalation and the expected outcome, and it was the longest beat.
- Correction / recipe: Keep the trigger identical the third time and flip the pattern in kind (the tester becomes the tested: Dev wobbles and goes tink instead of the plates). Break in about 1.5 s, then a short button.
- Verification: Draft 2 passed (self-review).

### learn/escalation-01 — Escalation climbs by closeness to what the character cares about, not by a list of objects

- Recorded (UTC): 2026-11-28T15:14:20+00:00
- Evidence: studio-output/learn/escalation-01 draft1-2
- Cause / rationale: Draft 1 listed objects reacting (glass, pans, forks, fridge) with nothing at stake for Dev; the fourth beat was calmer than the third and there was no peak.
- Correction / recipe: Give the character something fragile they care about and climb by distance and energy toward it (across the room -> beside him -> moving toward it -> inside it); his response climbs too (unaware -> freeze -> block -> shield). Peak just before the end; the button can be a small reversal (his relief blows a strand off).
- Verification: Draft 2 passed (self-review).

### learn/hook-cold-open-01 — Hook: frame 1 is the wrong thing; answer the question with a picture at the end

- Recorded (UTC): 2026-11-28T15:14:20+00:00
- Evidence: studio-output/learn/hook-cold-open-01 draft1-2
- Cause / rationale: Draft 1 spent 2 s on an exterior and a walk-up before anything was wrong, and answered the mystery with a spoken explanation.
- Correction / recipe: Cut every establishing shot before the anomaly; open on it. Keep the answer for the last quarter and show it as an image (the subwoofer on its back), then land the payoff after it.
- Verification: Draft 2 passed (self-review).

### learn/dialogue-grammar-03 — Real shot sizes land with frameShot/ovShoulder; open problems are depth staging in 9:16, small gag beats in wide frames, and same-colour hand overlaps

- Recorded (UTC): 2026-11-28T17:05:59+00:00
- Evidence: independent learn-craft-critic verdicts1.json and verdicts2.json in studio-output/learn/dialogue-grammar-03; review/critic_*.jpg and critic2_*.jpg
- Cause / rationale: Attempt 1: all-wide habit fixed by frameShot, but the bob was 1-2 px and the waiter was too small. Attempt 2: depth staging too timid (Pip's head only 1.15x Moss's, at the same height, limbs tangling); S6 hands overlapped into one cluster; Moss's black grip vanished on his black thigh; the waiter's copied bob was ~2% of the frame. An un-critiqued re-measure used one attempt slot (engine bug, now fixed).
- Correction / recipe: 9:16 two-shot: near character's head ~1.6x the far one's, lower in frame, a body width apart, the table filling the bottom. A gag beat must be framed waist-up at least, the same size as the original beat. Never overlap two same-coloured hands; separate same-colour overlaps with a thin background-coloured gap line. The OTS shoulder and real CU/MCU framing now pass on sight.
- Verification: Critic passed cuts-on-the-line on both attempts; OTS shapes, readable S5 bob, S6 hands in frame and S7/S8 split landed in attempt 2. Escalated (one slot lost to the re-measure bug).

### learn/camera-grammar-01 — Hide a scale change inside one dive: diagram first, brackets lock, accelerate into a colour until it fills the frame, start the next scene in that colour

- Recorded (UTC): 2026-11-28T19:56:18+00:00
- Evidence: reference-ig-06 dive frames 2.0-2.8 s (study/dive_frames.jpg); ig-06 has no hard cuts in 27.7 s; ours: learn/camera-grammar-01 frames2/frames3.jpg; ref_motion: take1 3 cuts + 2.0x, take2 one continuous 6.3x zoom (half at 83%)
- Cause / rationale: Take 1 swapped layers mid-zoom with shapes that did not line up, so the tracker (and the eye) read cuts. The reference never cuts: it turns the face into the cut-away before the dive and swaps scenes on a matching colour field.
- Correction / recipe: Order: (1) change the look (face -> cut-away) while still, (2) brackets lock on the target, (3) accelerating zoom (log-zoom ~ size^(k^2.6..3), half done at ~75-80% of the move) into a glow around the target, (4) the glow fills the whole frame, (5) next scene starts in the same colour with a 2-frame scan glitch, (6) land with a decelerating pan and a ~2 degree roll. Measurement note: a flat colour field breaks camera tracking, so check the frames by eye.
- Verification: Take 3: continuous dive confirmed on frames; zoom measured half at 78% (ref 71%); still open: tissue motion 9.1% vs 22.5% (escalated).

### mosquito-bite-reel-v2 — Inside-the-body explainer: a motivated travelling camera, a macro shot of the mechanism, a mid-story outside bridge, hard pixels from one low-res canvas

- Recorded (UTC): 2026-11-29T00:40:31+00:00
- Evidence: competitor teardown studio-output/mosquito-bite-reel/review/competitor-teardown.md; ref_motion: v1 1.43% motion, 15 moves, 1 cut; v2 before camera 2.09%, 15 moves; v2 with motivated camera 4.43%, 55 moves, 0 cuts; competitor 6.53%, 36 moves, 0 cuts
- Cause / rationale: v1 held one wide static view of the skin, drew the mechanism as a thin line, and only went outside at the end; the camera did not move between events, so the frame was mostly still pink.
- Correction / recipe: Give the camera a keyframe per story beat (push into the mast cells, up to the nerve for the itch, back for the bump, in on the immune cells, down to the lymph vessel) with smoothstep between. Show mechanisms in a macro shot (a fat tube with saliva down one channel and blood up the other). Return outside mid-story (the mosquito leaves full, a red ring forms) to bridge the time jump. Draw everything, labels included, on one low-res canvas and scale it up without smoothing for real pixels. Tie label leader targets to the camera so they stay on their subject.
- Verification: v2 renders (QC PASS, 29.5 s); measured as above. Not yet reviewed by the owner or the critic agent; sound is placeholder.

### learn/timing-spacing-01 — Drive stick figures from free motion capture (CMU Graphics Lab database, free incl. commercial use; credit it).

- Recorded (UTC): 2026-11-29T03:59:10+00:00
- Evidence: studio-output/learn/timing-spacing-01/mocap3.mp4: 144_20 Punch_Sequence + 144_26 Right_Blocks, side view, planted feet and staggered limbs from the capture.
- Cause / rationale: Captured motion carries weight, balance and overlap that hand blends lack.
- Correction / recipe: mocap_to_json.py SUBJ.asf TRIAL.amc out.json (side view = mean facing direction); trim and embed as {fps,names,frames}; mocapAt(clip,t,{x0,floor:G,ppm:300,mirror,warp}); hitLayer for unblocked hits; drawMocap(J,col,{lw:9,headR:24}); cam zoom about 1.5 keeps two 1.8 m figures in a 1080 frame. Check: dof names are rx/ry/rz (a bug there leaves arms in T-pose; test_mocap.py).
- Verification: Rendered and frame-checked by me; owner review pending, so not yet owner-approved.

### learn/flow-01 — The stick reference's flow is whole-body travel, big lean, about 3-frame bursts with short holds, curved paths and partial twos; captured in-place boxing lacks all of these.

- Recorded (UTC): 2026-11-29T23:57:30+00:00
- Evidence: stick_motion.py on reference-ig-03 5.5-76 s: travel 1.6-1.85 bh/s, 40-46% of frames travelling, lean range 131-144 deg, 2.5-3.3 bursts/s of 2.8 frames, 78% drawing changes (24% on twos). Our boxing takes: travel 0.3, 5-13%, lean 4-17 deg. Flow test flow3.mp4: orange travel 1.03, 57% travelling, lean 84 deg, bursts 2.6 frames.
- Cause / rationale: Clips chosen were upright in-place boxing at smooth 30 fps with no holds.
- Correction / recipe: Pick travelling clips (runs, cartwheels, kicks, jumps, falls); mocapSeq segment style accent/travel/lean/air; mixedTwos; speedSmear; time exchanges in code; re-measure with stick_motion.py against the reference's numbers.
- Verification: Measured improvement on flow3.mp4 (orange): travel 0.30 -> 1.03 bh/s, lean range 4 -> 84 deg; navy still stiff (lean 16 deg). Owner review pending.
