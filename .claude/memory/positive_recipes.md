# Verified creative recipes

Use recipes within the scope of their recorded evidence. Draft review supports a writing technique. Render or frame review supports the observed motion technique. Owner approval applies only to what the owner reviewed. The [remaining attempts](recipe_attempts.md) are preserved for investigation. Record new evidence through `record_lesson.py`.

## Verified recipes

### night-1-part-2 — Faces on the stick cast: 10 expressions, voice-driven mouths, blinking; philosopher mouth dark #2a1f3d so it shows on his white beard.

- Recorded (UTC): 2026-11-23T04:59:21+00:00
- Evidence: face-expressions-test.png reviewed by owner 2026-11-23; owner approved adding faces.
- Cause / rationale: Faceless figures could not show emotion; owner flagged the philosopher's smile as invisible in purple.
- Correction / recipe: engine/faces.js + LEXPR per line (speaker and listener) + SCENE_EXPR for narrator moments + ENV mouth envelope.
- Verification: Frame check of 16 times showed correct expressions; full render in progress.

### half-landing-a03-reel — Seamless Reel loop: end on the first frame and hide the reset inside the story

- Recorded (UTC): 2026-11-27T15:41:01+00:00
- Evidence: A03 Reel: last frame vs first frame 0.00% of pixels differ; A04/A06/A08 0.43-0.46%
- Cause / rationale: a loop shows a jump when the end state differs from the start (e.g. a fresh stain that wasn't there at frame 0)
- Correction / recipe: design the last shot to land on frame 0's exact pose and props; give the wardrobe an old stain where the new one appears (asset v2: it happens every sound check), so the fresh mark fades into it
- Verification: measured by ep_review.seam on all four Reels

### bench-bump — Detailed close-up faces: build forms first (ridge, socket, lids, bridge), then shade in tone planes from the outline inward

- Recorded (UTC): 2026-11-28T05:09:53+00:00
- Evidence: reference-ig-01 full-size frames; compare-v3.jpg
- Cause / rationale: the reference reads as detailed because of anatomy and planes, not line detail
- Correction / recipe: outline from a spline; bands offset from the profile: rim highlight, lit front, mid, terminator shadow, side plane; specular streaks on the domes; ledge light and under-shadow on ridges; domes shaded with round shapes, never horizontal strips. Next step: crisper plane edges (the reference uses hard cel edges, ours are soft)
- Verification: v3 frames vs reference at 0.1, 1.3, 22.7 s

### half-landing-a04-rewind,bench-bump — Payoff first, then rewind, slow replay and fast-forward, told by a playback chip, a ticking clock and two-part typed labels

- Recorded (UTC): 2026-11-28T05:09:53+00:00
- Evidence: reference-ig-01 study; built into engine/overlay.js and the shot 'time' remap; A04 rewind sync 9/9, loop seam 2.57%
- Cause / rationale: the result first makes the viewer ask how; the playback device tells time without words
- Correction / recipe: use shot time remaps (from/to or keys speed ramps), ui chips, labels (noun white, verb yellow, at most 4 words), impact frames (hits), light grade, counters
- Verification: A04 rewind and bench-bump renders pass QC; frames checked

### bench-bump — Measure the reference's camera and impact timing, then copy the timing (not the art): punch-in on the hit, alternating slow push/pull every 1.5-2.5 s, accelerate into a transition and decelerate out, 3-frame contact hold with smear before it

- Recorded (UTC): 2026-11-28T05:32:23+00:00
- Evidence: ref_motion.py on reference-ig-01 vs bench-bump v3/v4; frame-by-frame crops 0.2-0.8 s of both
- Cause / rationale: v3 had long camera rests and a frozen 16-frame ending; the impact had no smear, contact hold or punch-in
- Correction / recipe: run ref_motion.py on the reference and on ours; match the camera move list and the impact anatomy; no hold of 3+ frames unless it is a deliberate beat
- Verification: v4: holds of 3+ frames 4 -> 0, still steps 7.7% -> 5.0%, zoom/roll moves 9 -> 10 (ref 12); hit frames 0.0-0.6 s match the reference sequence. Local motion still 2.8% vs 7.6% (open)

### bench-bump,half-landing-a04-rewind — Boil and transfer: re-pick small offsets every 2 frames so repeated elements jump like hand-drawn ones; carry the impact grammar (punch-in on the hit, smear trail, camera kick on landing) into the series

- Recorded (UTC): 2026-11-28T07:58:21+00:00
- Evidence: ref_motion local motion: bench-bump 3.7% -> 4.6% with boil (ref 7.6%); A04 rewind 5.9%, no holds of 3+ frames, sync 9/9; launch frames show the smear trail
- Cause / rationale: smooth sine motion reads as floating; the series had no punch-in or smear on its key beats
- Correction / recipe: boil = offset from rnd(id, floor(NOW*15)); on every gag hit: camera punch ~1.1x easing out then relax, smear ghosts on the fastest frames, a small camera kick on landing that settles back to the loop framing
- Verification: measured as above; A04 rewind exported and passes ep_check; owner phone review pending

### bench-stick — Stick strike grammar from reference-ig-03: coil -> spring (3 frames) -> wind-up -> one arc-smear frame -> extended contact pose held 3 frames -> hit body folds at the waist and holds 3 frames -> 2-frame blur launch -> land in a crouch with dust

- Recorded (UTC): 2026-11-28T08:07:28+00:00
- Evidence: reference-ig-03 9.6-10.4 s frame by frame at full crop; rebuilt in bench-stick (review/exchange-compare.mp4)
- Cause / rationale: a strike reads through holds at the extremes and clean silhouettes, not through many in-betweens
- Correction / recipe: author strikes as pose keys with holds at the extremes (track() keys in bench-stick/_common.js), knees bent in every fight pose, one smear frame, a reaction that folds around the impact point
- Verification: take 2 frames match the beat order and hold lengths of the reference exchange

### bench-stick — Stick flight and landing: arched C off the hit, tucked pose with hang time at the apex (pose nearly frozen for ~4 frames while it drifts), flat landing with an impact burst, a small bounce, and a dust column that rises and fades over ~15 frames; secondary motion: head snaps back on contact and settles, arms trail the body by 1-2 frames

- Recorded (UTC): 2026-11-28T08:14:26+00:00
- Evidence: reference-ig-03 11.85-12.55 s frame by frame (full crop); bench-stick take 3 frames 1.05-2.15 s; review/flight-compare.mp4
- Cause / rationale: take 2 flew in a stiff upright pose and landed straight into a crouch with no impact; a follow camera weighted at 0.55 pushed the other fighter off the frame edge
- Correction / recipe: author flight as keys with 'air' height: arch -> tuck (two near-identical keys for hang time) -> flat with 'inn' ease into the floor -> bounce key -> rest; add head snap and arm lag as offsets; camera follows the midpoint at ~0.3 weight with a lag and pulls back while a body is airborne
- Verification: take 3: hang time visible frames 9-16, impact burst + bounce + dust column, both fighters stay in frame; QC PASS

### bench-stick — Stick clinch and throw: the attacking arm is aimed at the opponent's neck every frame (two-bone aim), momentum shoves both bodies back together, the lift goes clearly above and forward of the thrower so the silhouettes separate, slam in front with burst, bounce and dust

- Recorded (UTC): 2026-11-28T08:24:43+00:00
- Evidence: reference-ig-03 12.6-12.9 s; bench-stick X02 (review/run-clinch-compare.mp4)
- Cause / rationale: the first heave overlapped the lifted body with the thrower's head and the silhouettes tangled
- Correction / recipe: aimFront() in bench-stick/_common.js for contacts; keep lifted bodies 200+ px above or clear of the other figure; slam where the floor is empty
- Verification: take 6: clinch contact reads, the lifted body is separate above the thrower, slam with dust; QC PASS

### half-landing-a09-reel — First episode built from director's sheets with the stick lessons on Dev: visible cause (eyes closed while the cup creeps), eyes pop -> crouch -> lunge with a smear frame -> low catch held -> punch-in -> a drop that becomes a new stain; a falling prop must travel through clear space, never across the character's body

- Recorded (UTC): 2026-11-28T08:35:04+00:00
- Evidence: A09 frames 3.1-3.9 s at 30 fps (three takes); ep_review: sync 7/7, loop seam 0.14%; QC PASS
- Cause / rationale: take 1 the lunge pushed Dev's head into the counter; take 2 the falling cup crossed his chest and read as already held; take 3 the step back pushed him out of frame
- Correction / recipe: before a catch or reach, place the character so the prop's path is clear of the body silhouette, keep heads clear of set pieces at full lean, then reframe the camera for both
- Verification: take 4: the cup falls through clear space, Dev lunges into it, both in frame; exported and ep_check PASS

### half-landing-a12-reel — Second episode from director's sheets: the world reacts in small comic beats (a foam blob lands on his head and stays, a stain moves by itself) before the payoff; payoff = tremble -> impact frame -> 3-frame snap -> hold -> chime; sparse foley needs a rhythm bed (scrub strokes, drips) to reach -14 LUFS

- Recorded (UTC): 2026-11-28T08:52:17+00:00
- Evidence: A12 precheck and render frames; QC fail at -16.2 LUFS before the scrub/drip cues, PASS after; sync 24/26
- Cause / rationale: the first precheck hid the scrubbing arm behind foam, put the smiley on the pocket and left his raised arm holding nothing
- Correction / recipe: check every shot against its sheet's eye target before rendering; give action sounds their full rhythm
- Verification: A12 exported, ep_check PASS, QC PASS

### half-landing-a07-reel — Clusters of small impacts (six glasses landing) need short ticks (cue dur ~0.06 s) spaced >= 0.1 s, in picture and sound; ringing clinks 75 ms apart merge into one sound

- Recorded (UTC): 2026-11-28T09:06:46+00:00
- Evidence: A07 sync 11/20 -> 14/20 after re-spacing to 0.1 s and cutting thump tails -> 20/20 after cutting each clink to 0.06 s
- Cause / rationale: each snap rang into the next and the onsets merged
- Correction / recipe: space rapid impacts >= 0.1 s apart and cut each to a short tick; cut thump tails before clinks
- Verification: A07 ep_review 20/20 within 50 ms

### half-landing-a10-reel — Action timed to music: drive every contact from one beat list (knife lift = ease-in down into the beat, 2-frame contact hold, ease-out up), escalate tempo to a smear on ones, then a silence before the payoff; sounds that happen together share one timestamp

- Recorded (UTC): 2026-11-28T09:15:36+00:00
- Evidence: A10 sync 36/46 with chop cues 20 ms after the kicks and long kick tails at 0.25 s spacing -> 45/46 with chops on the kick timestamp and shorter kicks; frames show contact holds and the smear
- Cause / rationale: two sounds 20 ms apart merge into one onset (to the detector and to the ear); kick tails rang into the next beat
- Correction / recipe: one beat list per shot feeds both picture (lift()) and cues; same-moment sounds share t; kick dur <= beat interval minus ~0.1 s
- Verification: A10 ep_review 45/46 (the miss is a soft bowl plop under the groove); QC PASS; exported

### reference-ig-03,half-landing-a09-reel — Mark the peak by changing the world: for the hero moment the scene grade turns cool teal and desaturated, other figures drop to silhouettes, and the hero leaves coloured afterimages (pink/cyan/violet), then everything snaps back on the next beat

- Recorded (UTC): 2026-11-28T09:18:00+00:00
- Evidence: reference-ig-03 44.2-47.2 s at 5 fps (teal grade, black silhouettes, chromatic ghost trails, shockwave arcs, snap back at 47.2 s); A09 E04 frames 3.3-3.7 s with the new tools
- Cause / rationale: our payoffs used only camera punches and impact frames; nothing told the viewer 'this is the special moment' at a glance
- Correction / recipe: shot key "special": [t0, t1] in workspace.json grades the stretch; afterimages(draw, n, step) in overlay.js tints earlier poses of black line art with a CSS filter (invert, sepia, saturate, hue-rotate); keep it short (0.2-0.5 s) and snap back
- Verification: A09 re-rendered E04 only (cache), QC PASS, ep_check PASS; frames show grade, ghosts and snap back

### half-landing-a13-reel — A chase reads only when pursuer and pursued share the frame: keep the gap small (about a body length), have the camera follow the runner and widen while he runs, and remember cam() scales zoom by 1.18 (visible width = 1080/(z*1.18)); an empty-frame beat before an entrance from the other side sells a loop-around

- Recorded (UTC): 2026-11-28T09:33:33+00:00
- Evidence: A13 O04 takes 1-3: the onion trailed 250 px behind and Dev's head clipped the right edge; take 4 with the gap at the heels, pan to 1150 and a 14% widening reads
- Cause / rationale: positions were planned in world units without the camera's real visible width; a lean of 0.7 puts the head ~166 px ahead of the hips
- Correction / recipe: compute the frame's world bounds from cam() before staging a chase; budget the head lead for running leans
- Verification: A13 exported; frames 4.2-5.1 s show both in frame and the stop at his feet

### half-landing-a03-reel,half-landing-a04-reel,half-landing-a06-reel,half-landing-a08-reel — Retrofit lessons into finished episodes cheaply: one shared-helper change (the breath in dev()) re-renders every shot once; an overlay key (hits) on one shot re-renders only that shot

- Recorded (UTC): 2026-11-28T09:47:54+00:00
- Evidence: still frames A03 21.2% -> 6.2%, A04 29.9% -> 6.8%, A08 15.2% -> 6.3% after the breath; impact frames on each key hit re-rendered 1 shot per Reel; all QC PASS, loops ok, ep_check PASS
- Cause / rationale: the first batch was made before the breath and impact lessons
- Correction / recipe: when a lesson lands, list the finished episodes it improves, apply it through _common.js or an overlay key, re-measure with ep_review and re-export
- Verification: four Reels re-exported 2026-11-28

### half-landing-a13-reel — An empty frame is not a dead frame: when a character leaves, the world remembers him (his dust hangs and settles); particles need on-twos boil and enough contrast to read as motion

- Recorded (UTC): 2026-11-28T12:37:45+00:00
- Evidence: A13 still 18.3% (empty-kitchen beat 44%, after-exit 33%) -> 17.9% with slow faint motes -> 4.9% with boiled, darker motes
- Cause / rationale: the deliberate pause had nothing moving; smooth, faint drift is below what reads frame to frame
- Correction / recipe: keep deliberate pauses but leave a trace of the last action moving through them (dust, steam, a swinging door); give particles a 2-frame boil
- Verification: A13 re-exported; still 4.9%, sync 18/18, QC PASS

### learn/comic-misdirection-01 — Misdirection: show both objects from frame 1, make the turn one fast image, end on it

- Recorded (UTC): 2026-11-29T01:45:39+00:00
- Evidence: independent critic verdicts1/verdicts2.json in studio-output/learn/comic-misdirection-01
- Cause / rationale: Draft 1 hid the chilli until the turn (unfair, slow two-second reach) and followed the punch with a bigger gag (the pan bursting into flame) that stole it.
- Correction / recipe: Put the real target in frame from the start, next to the expected one; the turn is one quick action (about one second); end on a frame-filling close-up of the punch with a deadpan reaction; cut everything after it. Give the hold a small movement so it is not a frozen still.
- Verification: Critic passed all three checks on draft 2 (independent).

### learn/running-gag-callback-01 — Running gag: a distinctive prop, a fixed trigger, each return changed, and a final return that is bigger and causally earned

- Recorded (UTC): 2026-11-29T01:45:39+00:00
- Evidence: independent critic verdicts1/verdicts2.json in studio-output/learn/running-gag-callback-01
- Cause / rationale: Draft 1 ended quietly after a bigger crash, and the drummer had a spoon Dev was still holding (a continuity cheat); a newcomer could not tell the spoon was his.
- Correction / recipe: Give the gag object a mark (red handle) and show its owner loving it; keep the trigger identical (the thump); vary each result; the last return must be the biggest and caused on screen (the strongest thump rips it from his grip through the hatch to the band); end on the owner's reaction.
- Verification: Critic passed all three checks on draft 2 (independent).

### learn/reversal-twist-01 — Twist: keep the false reading alive until the reveal, and hide fair clues inside it

- Recorded (UTC): 2026-11-29T01:46:11+00:00
- Evidence: independent critic verdicts1-3.json in studio-output/learn/reversal-twist-01
- Cause / rationale: Draft 1 left the critic-looking behaviour (tasting) unexplained and paid off a rhythm never shown; draft 2 fixed the plants but made them so loud (watching the knife, pen tapping in perfect sync, eyes shut nodding) that she read as a musician by 7 s and the twist was gone.
- Correction / recipe: Build the false reading on screen (she tastes, frowns, writes like a critic) and slip the true clues in quietly: one soft pen tap a beat late, a hard cross-out that later turns out to be his slow rhythm. Make the twist come from the lead's flaw (his panic chopping writes the song). The reveal must show the clue clearly at Reel size.
- Verification: Critic passed all three checks on draft 3 (independent), after failing drafts 1 (0/3) and 2 (2/3).

### learn/irony-deadpan-01 — Deadpan: the chorus must be in frame for every big contradiction, reacting each time

- Recorded (UTC): 2026-11-29T02:43:43+00:00
- Evidence: independent critic verdicts1/verdicts2.json in studio-output/learn/irony-deadpan-01
- Cause / rationale: Draft 1 kept the porter out of the two biggest jokes, so nobody voiced the reaction there.
- Correction / recipe: Keep the reacting character in the two-shot for every contradiction beat, with a new physical reaction each time (hop back, flatten against the wall, point straight at the problem); the deadpan character never looks at the problem and ends perfectly flat.
- Verification: Critic passed all three checks on draft 2 (independent); draft 1 scored 2/3.

### learn/subtext-dialogue-01 — Subtext: make the cause of the feeling visible on screen, then let lines deny it

- Recorded (UTC): 2026-11-29T02:43:43+00:00
- Evidence: independent critic verdicts1/verdicts2.json in studio-output/learn/subtext-dialogue-01
- Cause / rationale: Draft 1's cause ('no thanks') was invisible: an empty bowl reads as praise, and a sticky note was unexplained.
- Correction / recipe: Put the cause in the set (a corkboard of thank-you napkins with one empty pin marked with a drumstick); let glances carry it; lines deny the feeling ('Fine', 'Onions'); the payoff fills the exact empty spot.
- Verification: Critic passed all three checks on draft 2 (independent); draft 1 scored 2/3.

### learn/suspense-01 — Suspense: plant the physical danger, warn once, and make the escape use what was planted

- Recorded (UTC): 2026-11-29T02:43:43+00:00
- Evidence: independent critic verdicts1/verdicts2.json in studio-output/learn/suspense-01
- Cause / rationale: Draft 1's rescue (hiding under a table from vibration) could not work, so the release was unearned.
- Correction / recipe: Show the danger above the hero from frame 1 (a bent hook, heavy pans), escalate it on the countdown, drop one as a warning so he understands, then let him use the planted shelter (a steel table) as the pans rain down; keep the object physically safe in the action (slide in holding the ramekin level, not to his chest).
- Verification: Critic passed all three checks on draft 2 (independent); draft 1 scored 2/3.

### learn/three-act-01 — Three-act: act 1 shows the danger working, act 2 is setbacks not a montage, act 3 pays off act 1's rule

- Recorded (UTC): 2026-11-29T03:00:13+00:00
- Evidence: independent critic verdicts1/verdicts2.json in studio-output/learn/three-act-01
- Cause / rationale: Draft 1's act 2 succeeded at every step (a montage) and act 1 never showed that sound wrecks eggs; Rae's rule never paid off.
- Correction / recipe: Act 1: show the threat succeed once (a thump splats Rae's egg) and the rule it creates; the lead chooses to break it; act 2: each attempt costs something (a burned wrist, salt dumped) and he adapts (rides the thumps with bent knees); act 3 answers act 1's question and pays off the rule (Rae accepts half the egg).
- Verification: Critic passed all three checks on draft 2 (independent).

### learn/emotional-arc-01 — Heartfelt arc: draw the end feeling in one action that mirrors the opening

- Recorded (UTC): 2026-11-29T03:00:13+00:00
- Evidence: independent critic verdicts1/verdicts2.json in studio-output/learn/emotional-arc-01
- Cause / rationale: Draft 1's final state was audio only (humming), unreadable with the sound off.
- Correction / recipe: Mirror the opening action with its feeling reversed: he glared at the band's beat at the start; at the end he taps the same beat on the pot with a small smile, prompted by the roadie tapping it. No score tells us how to feel.
- Verification: Critic passed all three checks on draft 2 (independent).

### learn/endings-button-loop-01 — Endings: one quiet button that returns to frame 1; nothing new after the payoff

- Recorded (UTC): 2026-11-29T03:00:13+00:00
- Evidence: independent critic verdicts1/verdicts2.json in studio-output/learn/endings-button-loop-01
- Cause / rationale: Draft 1's button packed four actions into 2 s (new syrup gag, stepping back) and broke the loop (deadpan vs smile).
- Correction / recipe: After the payoff hold the deadpan about a second, then one small action (a head-tip) that puts everything back exactly as in frame 1, pose and smile included.
- Verification: Critic passed all three checks on draft 2 (independent).

### learn/curiosity-mystery-01 — Mystery: fair clues must point two ways; build a false suspect who fits, clear him on screen, then one planted detail decides

- Recorded (UTC): 2026-11-29T03:00:46+00:00
- Evidence: independent critic verdicts1-3.json in studio-output/learn/curiosity-mystery-01
- Cause / rationale: Draft 1's clues contradicted the answer and a salted drum pad gave it away; draft 2's clues were fair but pointed only at the drummer (only he wore a ring, the drumming stopped at every theft), so the thief was obvious by 12 s and the rest was a dead wait.
- Correction / recipe: Give a second character the same surface clues (break at the same moment via a shared break bell, a two-pronged fork that leaves two dots, a ring); build suspicion on him; clear him on screen (the fries vanish while the hero watches him); let one small detail planted in frame 1 decide (a square-cornered dent matches only the drummer's square-stoned ring). Show that deciding detail in a held close-up long enough to read on a phone.
- Verification: Critic passed all three checks on draft 3 (independent), after 1/3 and 2/3.

### learn/horror-tension-01 — Horror-lite: every wrong step is visible and caused by the eventual answer; keep the hold alive; release with a planted comic object

- Recorded (UTC): 2026-11-29T03:40:45+00:00
- Evidence: independent critic verdicts1/verdicts2.json in studio-output/learn/horror-tension-01
- Cause / rationale: Draft 1's wrong steps were partly sound-only (a hum stopping) and the reveal did not explain them (a pan swinging by itself, frost on the outside of the door).
- Correction / recipe: Make each step visible and traceable to the answer (the fridge window light blinks off, the handle twitches, a frost handprint forms on the inside of the window); hold stillness before the scare but keep tiny motion (trembling fingers, creeping frost); plant the release object early (the drummer's sticks by the door become his white flag).
- Verification: Critic passed all three checks on draft 2 (independent).

### learn/heros-journey-01 — Hero's journey in a Reel: few obstacles, each with a visible solve, and the reward physically carried home

- Recorded (UTC): 2026-11-29T03:41:53+00:00
- Evidence: independent critic verdicts1-3.json in studio-output/learn/heros-journey-01
- Cause / rationale: Draft 1 crammed four actions into the threshold, left the bouncer unsolved and the drumstick appeared at home without anyone giving it; draft 2 solved the smoke by 'following the bass' (sound only).
- Correction / recipe: Give each stage room (threshold ~4 s); keep two ordeal obstacles, each with a solve you can see (catch the tipping pot; win the bouncer with the stew's steam); hand the reward over on screen (the drummer tucks a signed stick into his apron) and take it out at home.
- Verification: Critic passed all three checks on draft 3 (independent).

### learn/series-format-01 — Series format: a fixed wide shot with the cause in frame and a beat at 1.0 s, plus a fixed close-up for the key beats

- Recorded (UTC): 2026-11-29T03:41:53+00:00
- Evidence: independent critic verdicts1-3.json in studio-output/learn/series-format-01
- Cause / rationale: Draft 1's only signature was a text counter and the cause (the venue wall) was off screen; draft 2's held wide made small objects unreadable in vertical.
- Correction / recipe: Rails: the same wide shot with the cause in frame (the speaker through the hatch), the first beat at 1.0 s with the counter ticking on it, the same close-up framing for the decisive beats, and back to the wide for the loop; name what changes per episode (task, object, surprise) and nothing else.
- Verification: Critic passed all three checks on draft 3 (independent).

### learn/smears-ghosts-01 — Reference ghosts: copies 1, 2 and 3 frames back at alpha .75/.6/.35, blur 4/14/28 px, triggered only above about a body width per frame, with a 2-frame tail at x.5 then x.2 drawn behind the moving figure.

- Recorded (UTC): 2026-11-29T08:14:38+00:00
- Evidence: Critic verdicts1-3 (studio-output/learn/smears-ghosts-01/review): both craft criteria passed on attempts 2 and 3 (take3 f8-f12, ref 10.40-10.53 s). Escalated only because ref_motion counted 4 false camera moves on a locked camera and local motion is not scale-normalised (our figures fill 72% of frame height against the reference's 17%).
- Cause / rationale: Attempt 1 used a low threshold (0.3 body width) and soft, short, faint copies, so slow moves got a halo and no move qualified.
- Correction / recipe: speedSmear(poseAt, draw, t, {thr:110}) in techniques.js; give the shot a move that really exceeds a body width per frame (a push on the knock-back). ref_motion now ignores 'camera' moves when the edge strips are unchanged (static_background). Still open: normalise local motion by subject size before comparing to small-figure references.
- Verification: Critic attempts 2 and 3: both criteria PASS. ref_motion on take3: 0 camera moves after the fix (was 4); reference-ig-06 still shows its moves.
