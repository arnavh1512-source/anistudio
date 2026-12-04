---
name: entertainment-studio
description: FounderNotes studio for Entertainment IP and standalone product ads, with an episode workspace linking the script, versioned assets, shot plan, audio cues, takes, review and export. Unchanged shots are reused across takes. Think! keeps its own educational production workflow.
---

# Entertainment Studio

**Think! is the default.** Educational videos keep every Think! rule in CLAUDE.md (viewer-first gate, 8-minute minimum, owner narrator, Think! logo). This skill applies only when a workspace says `"profile": "entertainment-ip"`. Entertainment IP episodes carry their own series brand, never the Think! logo or narrator, and are checked by `ep_check.py` instead of the long-form gates.

The idea, borrowed as a workflow lesson (no service is used): a project keeps its visual references, shot direction, alternate takes and approvals connected, so any frame can be traced back to the script line and the exact asset versions it was drawn from.

## Workspace

One folder per episode under `studio-output/<series>-<episode>/` (git-ignored, unpublished material stays local):

```
workspace.json        the manifest: everything below is linked from here
script/<ep>.r<N>.md   script revisions; the manifest pins one revision and its sha256
assets/<ID>.v<N>.json reusable references (character, wardrobe, prop, location, style), one file per version
scenes/_common.js     drawing helpers shared by every shot of the episode
scenes/<scene>.js     one file per shot scene (so a change re-renders only that shot)
film/                 generated per-shot pages (engine rig + one scene); do not edit
takes/clips/          rendered shot clips, named <shot>-<render key>.mp4 (the cache)
takes/builds/         completed take generations; workspace.json links to each current MP4
export/               the approved take, copied with its labels (e.g. TEMP-AUDIO)
review/               review notes, frames and small-screen checks
```

The manifest holds:
- `script`: path, revision and sha256 of the pinned script.
- `assets`: stable IDs (`<SERIES>-<KIND>-<NAME>`, e.g. `HL-PROP-SPOON`) with versioned files.
- `shots`: id, scene, duration, framing, script lines covered, and `uses`: the exact asset versions the shot draws.
- `audio_cues`: per shot, at a local time; `temporary: true` plus a note when no approved sound or voice exists.
- `variants`: alternate takes as small overrides (e.g. a hold shot's duration). Everything not overridden is the same shot render, so framing, performance and audio stay identical by construction.
- `takes`, `selected` (take id, reason, reviewer notes with timestamps) and `export`: written by the build and the review.

## Build

For the 2D stick-character format, check the [runtime registry](references/runtime-registry.md) before selecting a rendering or speech path.

```bash
python3 .claude/skills/entertainment-studio/scripts/ep_build.py studio-output/<ws> --precheck # frames from every shot first: nothing renders until checked
python3 .claude/skills/entertainment-studio/scripts/ep_build.py studio-output/<ws>          # render missing shots, assemble takes
python3 .claude/skills/entertainment-studio/scripts/ep_build.py studio-output/<ws> --export # copy the selected take to export/
python3 .claude/skills/entertainment-studio/scripts/ep_check.py studio-output/<ws>          # entertainment checks
python3 .claude/skills/entertainment-studio/scripts/ep_review.py studio-output/<ws>         # measured review: loop seam, sound sync, phone safe zones, frame fill
python3 .claude/skills/entertainment-studio/scripts/ep_review.py studio-output/<ws> --ref <ref.mp4> [--window T0 T1]  # + motion vs the reference
```

`ep_build.py` reuses the studio's tools: the Think! stick-engine rig (`think-stick-engine/engine/stick.html`, `faces.js`) for drawing, `motion/scripts/render.mjs` for frame-accurate rendering, `assemble.py` for concatenation and loudness, and `qc_video.py` (with `--min-duration`) for technical QC. Each shot's render key is a hash of the rig, `_common.js`, its own scene file, its shot definition and the asset version files it uses. A shot re-renders only when one of those changes; the build reports which shots rendered and which were reused. **Phone rule for sound:** most viewers hear Reels on a phone speaker, which reproduces little below ~150 Hz. Start every episode's `sound/` from the canonical `.claude/skills/entertainment-studio/sound/make_foley.sh` (every sound keeps real energy above 150 Hz); `ep_review.py` flags any cue sound that is mostly below it. Found on A03/A04: the sound-check boom was 99.7% sub-bass, so the cause of the gag was near-silent on phones.

An episode's own sounds go in `sound/` (e.g. foley synthesised by a local script) and are used before the shared CC0 bank; a cue's optional `dur` cuts a sound so it can stop on an action. Measure sync rather than assume it: the A03 snap was buried until the stretch sounds were cut to end just before it.

Audio is rebuilt every time (cheap): cues are placed at shot start plus local time over a quiet room tone, compressed, and normalised with a measured two-pass `loudnorm` before assembly, because `assemble.py`'s single pass undershoots on short clips with sparse cues.

Lessons from A03 (first use): build every pose with `P()` (a partial pose has no legs and the figure silently vanishes); IK picks the lower elbow so arms never swing up across the face; per-frame motion measurement catches a "moving hold" that is actually frozen. When a character pulls a prop, pull it toward the character's own shoulder: pulling it away from the body runs out of arm reach, the IK clamps and the hand leaves the prop. Give every gag beat a visible cause and plant what the payoff depends on (A03: the sound-check thump knocks the spoon off; the caramel string shows it is sticky before it sticks), and keep the physics consistent (a spoon glued caramel side down shows its clean back).

## Engine helpers (opt-in; loaded on every shot page, a shot's render key depends on them only when used)

**Motion capture: the default for body motion (owner, 2026-11-29: hand-typed pose blends looked "totally AI generated")**
- `scripts/mocap_to_json.py SUBJ.asf TRIAL.amc out.json` converts CMU Graphics Lab Motion Capture Database clips (mocap.cs.cmu.edu, free including commercial use; credit it in the description) to side-view stick joints. Downloads stay in `studio-output/mocap/` and are never committed.
- `techniques.js`: `mocapAt(clip, t, {x0, floor:G, ppm:300, mirror, warp})` samples the clip, retimed by `warp` (keep slopes 0.8-1.25). `hitLayer(J, hits, t, {dir, amp})` adds a damped hit reaction with the head lagging. `drawMocap(J, col, {lw, headR})` draws in our stick look, with far limbs darker.
- `mocapSeq(segs, t, o)` splices clips into one performance: root-aligned and cross-faded, with optional `push` (knock-back drift) and `rate` per segment. Example: `studio-output/learn/timing-spacing-01/ws/scenes/m02.js` (stance, lunging jab, duck, body shot, 90_18 backward fall). Useful CMU clips: 144_20 punches/crouch, 14_01 shadow-boxing stance and lunges, 144_26 blocks, 90_18 backward fall, 90_16 forward fall, 23_12 being bumped.
- For a supporting foot that should not slide, add `plants` to that figure's `mocapSeq` options:
  `{ x0, floor, ppm, ground: true, plants: [{ joint: "toR", from: 0.40, to: 0.65, release: 0.12 }] }`.
  Use scene seconds and the toe or ankle that actually bears weight
  (`toL`, `toR`, `anL`, `anR`). The engine holds its horizontal position from
  `from` to `to`, then eases back to the captured path over `release`
  seconds (default 0.10). Author one support at a time and leave the airborne
  interval clear. This shifts the pose without changing its joint angles,
  height, or depth. Check its alignment at full size and at playback speed.
- Make splices read as real (critic, 2026-11-29): choose clips by what the action means (77_09 duck, 143_39 walk backwards when winded), solve the contact distance at the hit frame in code (see `m03.js`), pass `ground:true`, blend 0.2 s, hold the follow-through about 3 frames with a `rate:.3` segment, and use `foldLayer` for a body-shot fold.
- Draw captured figures with `drawStickRef(J, col, {h})`: the reference stick look (thick limbs, a big head on the shoulders, one hip point and one shoulder point). Use the same `h` for every character in a shot. `drawMocap` is only for checking the data.
- Screen effects (our own versions of the VisualizeMy effect list the owner shared): `glitchFX` for 2-4 frames on a hit, `dragTrail` for datamosh-style smears on fast moves, `textPop` for letter-by-letter impact text, and `crtFX` for an old-TV look. Example: `m03.js` / `m03c.js`.
- Put reusable effect timing in the shot's `args.effects` in `workspace.json`. A named cue such as `"reveal": {"at": 0.5, "attack": 0.03, "hold": 0.04, "release": 0.07, "intensity": 0.65}` uses scene seconds. `at` is required. Attack and hold default to zero, release defaults to 0.10 seconds, and intensity defaults to 1. Omit the cue or set intensity to 0 to disable it.
  Sample it with `const level = effectLevel(t, args.effects?.reveal)`. Use `dragTrail(drawSubject, t, {level})` before drawing the live subject to limit the trail to that subject. For a deliberate whole-frame effect, call `glitchFX(level, seed)` after drawing the scene. Sampling works in any frame order. Editing a cue changes that shot's render key, so rebuild and review the take after tuning.
- Audio: cues are normalised on their own, and the room tone is mixed in afterwards at a fixed low level (normalising them together used to lift the room tone to about -10 dBFS and bury sparse hits).
- Example: `studio-output/learn/timing-spacing-01/ws/scenes/m01.js`. Hand-pose only what capture cannot supply (cartoon gags, impossible moves), and keep capture underneath where you can.

**`engine/pixel.js`: the pixel engine, built on the owner's pixel references (2026-11-29). Read `references/pixel-style.md` first.**
- `pixelStage(4)` gives a 270x480 art-pixel stage on 1080x1920, with whole-pixel camera snapping, original palettes (`PIXPAL.flesh` for inside the body), dither, palette snapping, crisp lines and circles, outlines and our own 5x7 pixel font.
- The reference look: `pxSkinSection` (epidermis cells, dermis fibres, a vessel with flowing red cells, lymph, nerve, fat, dark above the surface), outlined cell sprites (`pxRBC`, `pxPlatelet`, `pxMacrophage`, `pxGranuleCell`, `pxDrop`, `pxDebris`), `pxPour` crowds, `pxMotes`, the playback chip and clock (`pxChip` + `logClock`), white noun / yellow verb labels on leader lines (`pxLabel`), `pxTarget`, and dives where the pixels grow (`pxBlitZoom` + `diveZoom`).
- Aseprite: `scripts/ase_import.py` (our own reader of the published `.aseprite` spec; nothing from Aseprite is copied) turns hand-drawn `.aseprite` sprites and `.gpl` palettes into `scenes/sprites/*.js`, and `pxAse(P, PXASE.NAME, x, y, t, {tag})` plays them with the file's timing and tags.
- Script to pixel animatic: `scripts/pixel_storyboard.py` (Pixelle-Video's storyboard structure, Apache-2.0, our own code, no hosted AI) splits a script or reads narration timings and writes a pixel workspace with one starter shot per segment and a `storyboard.md`.
- Generic pixel effects: `P.spark`, `P.dust`, `P.flash`, `P.shake`, `P.ghosts`, `onTwos`. Demo: `studio-output/pixel-demo/ws/scenes/pb01.js`. Tests: `tests/test_pixel.py`.

**`engine/dossier.js`: vintage scientific field-notes style (reference-ig-11). Read `references/dossier-style.md`.**
- `dsPaper`, `dsHeadline` (Anton), `dsStrike`, `dsTag` (Special Elite), `dsTerminal`, `dsStamp`, `dsChecklist`, `dsCircle`, `dsArrow`, `dsHalftone`, `dsShadow`. The fonts in `engine/fonts/` are copied to every shot page and awaited before drawing. Study: `studio-output/dossier-study/`.
- Matched to the reference (v2): `dsPage('paper'|'lab'|'xray'|'burrow')` with the measured header row, `dsHead` (measured headline), `dsStrip`, `dsEnter`/`dsGhost` (slide-in with motion ghosts), `dsPrint` (halftone print pass), `dsXrayRoach`, marks (`dsTarget`, `dsCross`, `dsLabel`, `dsMeasure`), props (`dsStopwatch`, `dsMicroscope`, `dsVial`, `dsMagnifier`, `dsTweezers`, `dsRadiation`, `dsFlip`, `dsEgg`, `dsLarva`), `dsSpot`, `dsChamber`.
- **Real subjects (owner rule, 2026-11-30): subjects are real public-domain / CC0 images, not code drawings.** Cut them out with `scripts/cutout.py <photo> scenes/img/<name>.png --js scenes/sprites --source "<credit, licence>"` (add `--halftone 6` for the printed dossier look, `--drop-holes` to clear shadow between legs). In a scene: `dsLoad([...])` at the top, then `dsCut` (anchor, rotation, flip, shadow, sway, print) and `dsPart` (one rigid piece turned on a pivot, paper-puppet style). Colour-scene kit from reference-ig-12: `dsWall`, `dsPaperOver`, `dsHeadGlow`, `dsWhip`, `dsSweep`. Code-drawn insects stay only as diagrams (x-ray). Keep every credit in the cutout's `.json` and the video description.

**`engine/shots.js`: shot sizes and stick rules**
- `frameShot('CU'|'MCU'|'MS'|'WS'|'TWO', [jointsOf(X,pose,s,{dir})], bx)` returns `[cx,cy,z]` for `cam(...)`. It frames from the character's real joints, so a close-up is a close-up. Frame from a resting pose, so acting doesn't make the camera jitter.
- `ovShoulder(side,col)` draws the listener's dark, soft head and shoulder in a lower corner for over-the-shoulder shots. Don't also draw that character in the room.
- `ovTableEdge(top,col,items)` draws a foreground table across the bottom of a 9:16 seated two-shot.
- `useFullHands()` gives plain stick hands (no palm or fingers, owner rule) and wraps `fig` with `stickRules()`:
  - elbows on hanging or forward arms fold forward only;
  - knees fold back only;
  - raised arms may fold either way.

**`engine/techniques.js`: proven camera and look techniques**
- `camTrack(keys,t)`: a motivated travelling camera, one key per story beat.
- `diveZoom(t,t0,t1,size,p)`: the accelerating dive, with half the zoom done at about 79% of the move.
- `pullOut(t,t0,t1,from)`: the decelerating pull-out.
- `colourSwap(x,a,col)`: dive into a glow until its colour fills the frame, then start the next scene in that colour. No visible cut.
- `pixelCanvas(w,h)`: hard pixel art. Draw on a small canvas, labels too, then `blit()` with no smoothing.
- `logClock(ticks,t)`: the fast-clock label.
- Example of all of them in use: `studio-output/mosquito-bite-reel-v2/` (kept local).

**Checks built from our mistakes (run by `ep_review.py`)**
- `scripts/shot_scale.mjs <ws> [<take-id>]` seeks each shot of the chosen take to its midpoint. It reports shots without `frameShot` as unchecked and flags subjects below their framing threshold (CU 0.75, MCU 0.62, MS 0.45, TWO 0.38, WS 0.3 of frame height, head to hip).
- `ep_review.py --ref <video> [--window T0 T1]` compares motion inside the picture, camera moves and cuts with the reference. It flags motion more than 25% below the reference; our frames have measured 2-7x stiller than every reference.

**Tools from the 31-repo study (2026-12-03): checking and finishing** (full per-repo study and the gaps still open: [references/repo-study.md](references/repo-study.md))
- `scripts/contact_audit.py`: a scene defines `window.AUDIT(t)` with its geometric promises (`attach` a prop to a hand, `clear` a limb of the head, `floor`). `ep_review.py` checks every sampled frame in the real shot page and blocks the take on any failure (from Anatomy's geometry verification). Example: `examples/half-landing-a07/a07.js`.
- `ep_review.py` also writes `joins.jpg` (every cut: the outgoing shot's last frame beside the incoming shot's first, with the change) and `timeline.png` (filmstrip, waveform, cut lines, cue labels) via `scripts/review_views.py` (from cinetic's join images and video-use's timeline view).
- `scripts/score.py`: an original score synthesised from a cue plan (moods `tiptoe`, `build`, `chase`, `tender`; hits `stop`, `sting`, `button`), on the beat grid and ducked under foley (from mg-styles-15 and cinetic). Use it as a `music` cue.
- `engine/dossier.js` `dsPuppet(name, x, y, h, pins)`: puppet pins bend a real-photo cutout (a held pin keeps its area still), so legs and antennae move without a second photo (from EffectCraft's puppet tool).
- `series/<slug>.json` + `scripts/series_check.py`: one locked series spec (colours, character, type, sound, camera, editorial rules) and a check that an episode keeps to it (from DESIGN.md and HyperFrames' frame.md).
- `scripts/visemes.py`: mouth shapes per frame from word timings, closed lips on M/B/P, leading the sound. Uses faster-whisper words today; WhisperX alignment is tighter but needs the owner's approval to install.

**Built from the 32-repo study (2026-12-03): the gaps it found**
- Gate tiers (from hallmark): `broken_render` and `identity_continuity` are Floor and can never be waived. Every other finding is Reflex: it blocks unless `quality_gates.waivers` records `{"rule", "shot" (or "*"), "guard", "reason"}`, where the guard is the evidence that makes the exception safe. A waived finding stays visible as a note; a waiver that matches nothing is reported. Finish-tier measures (below) are reported in `gate["finish"]` and never block.
- Reading time (cinetic): a shot's `reads: [{"from", "to", "words", "what"}]` in `quality_gates.shots` blocks when the text is on screen for less than words / 3 + 0.5 s.
- `scripts/film_measure.py`, run by `ep_review.py` (report `film_measure`, Finish tier): still runs over 15 frames outside declared holds and the last 1.5 s, still share over 15 % (good films about 7 %); breath gaps, where the sound drops 10 dB or more below the previous 0.4 s for 6 frames or longer, with two wanted before `quality_gates.hit_s` (the main hit, take seconds); and 20-120 Hz against the rest, flagged above -3 dB.
- Phone-safe band (cinetic): `window.AUDIT` takes `{kind: 'safe', what, pts: [[x, y], ...], top: .12, bottom: .80}` in scene coordinates. The audit maps the points through the shot camera and fails any that sit in the top 12 % or bottom 20 % of a vertical frame, where platform UI covers them.
- `engine/rig.js` (from lemo-opuscar's stick style): `drawStickCurve(J, col, o)` draws each limb as one smooth curve (o.curve = k, default .8); `springPose(poseAt, t, o)` gives the upper body follow-through through damped springs while the hip and legs stay exact, bones keep their length and the head only rotates about the neck. Deterministic (fixed step over a pre-roll). Lock a hand that holds a prop (`lock: ['haR']`). Shots that do not call these keep their render keys.
- Treatment before drawing (lemo-opuscar, cinetic): `ep_check.py` warns (does not fail) when the script lacks a `## Treatment` block with `Story:` (one sentence using until, then and so), `Structures:` (three candidates separated by `|`), `Chosen:` and `Benchmark:` (what to learn, what not to take).
- The take review template carries a calibrated jury scale (from mg-styles-15): seven dimensions scored 5 = student, 7 = professional, 9 = award shortlist, with 5-10 timestamped fixes, one of which must raise the wow.

## Product ads

Set `"profile": "product-ad"` for a standalone ad. Use the existing
studio precheck, take builder, reviewer and export. Fill in `ad.audience`,
`ad.benefit` and `ad.call_to_action`. Pin `ad.identity` to a `style` asset and
`ad.product` to a `prop` asset using `{"asset": "…", "v": 1}`. Use the same
identity in every shot, and the same product from the reveal onward. The
opening may show the need before the product appears.

Label each shot `ad_beat` with `need`, `reveal`, `demonstration`, `payoff` or
`brand`, in that order. A beat can have several shots. Read the asset data
through `window.ASSETS` to keep geometry and identity consistent. A shot may
set `paper_grain: false` for clean product illustration. Its clip key tracks
that setting.

Open the current rendered take at phone size and check the first clear view
of the product, the action that proves the benefit, and the final brand and
call to action. Export requires the technical review to match the selected
take's bytes and QC to have no blocking errors. Record any review warnings,
playback observations and owner approval separately.

Use `python .claude/skills/entertainment-studio/examples/make_dial_ad.py <empty-workspace>`
from the repo root to reproduce the original 30-second Mica Field example.
It includes an original synthesized score and cue sounds.

## Vertical Reels and Shorts

Set `"format": "vertical"` in the manifest for a 1080x1920 canvas (Instagram Reels, Shorts): the same rig and scenes, vertical assembly and QC. `"overlay_tag": false` drops the on-screen ANIMATIC label for a post-ready cut (the export filename still says TEMP-AUDIO while sound is temporary). A vertical render never reuses a landscape clip. Frame for the phone: keep the key action out of the bottom ~20% and the right edge, where Instagram's buttons and caption sit. First Reel: `studio-output/half-landing-a03-reel/` (A03 re-cut with a hook at 0 s, close-ups, a third-thump ending and a seamless loop).

## Learning loop (owner goal, 2026-11-28)

What we are learning is directing and details. Before drawing an episode, fill the playbook's **director's sheet** for
every shot (example: `studio-output/half-landing-a09-reel/script/a09-directing.md`, kept local).

Get better with every video: read `references/animation-craft-playbook.md` before planning or reviewing, study every
reference the owner shares at full size, recreate a short same-brief benchmark when it helps, compare with
`scripts/ref_compare.py <ref.mp4> <ours.mp4> <out.jpg> <times...>` at full size and measure both with
`python scripts/ref_motion.py <video> <out_dir>` in a Python environment with OpenCV (camera moves and easing, holds, motion inside the picture), fix the biggest gap, and record every
verified mistake and recipe with `record_lesson.py`. Update the playbook's scoreboard and push.

## Checks (`ep_check.py`)

Fails when the links break: missing or changed script, duplicate or malformed asset IDs, a shot using an asset version that does not exist or whose file changed, a cue pointing at a missing shot, temporary sound without a note, a take built from an outdated shot render, a selected take without a recorded reason, or an export that is not the selected take. Temporary sound must also show in the export filename.

Use the [take review template](references/take-review.template.md) to hand off a
render or explain the selected take. Record the exact take, frame or playback
evidence, remaining gaps, and approval status in one place.

`ep_review.py --ref` uses the current Python for OpenCV, or the executable
specified by `LEARN_CV_PYTHON`. A reference with zero measured motion
shows the absolute readings and leaves the relative comparison unavailable.
To continue a single-shot study, use `ep_review.py <ws> --take <take-id> --shot <shot-id> --ref <clip> --window <start> <end>`.
The report records both measured windows and the media hashes. It also reports
stillness shot by shot, excluding cuts. Use the numbers to locate frames to
review, and keep intentional holds in the edit when they serve the beat.

Each take's latest report and contact sheet are stored under
`review/takes/<take-id>/`. The files under `review/` are copies of the most
recent review. The sheet preserves the video's shape, marks the Instagram
overlay only on vertical footage, and labels each frame with its take time.

Sound review counts distinct cue timestamps. Cues authored on the same
timestamp, as in A10's synchronized kick and chop, share one event. An onset
in the final mix can confirm that event's timing, but playback is needed to
check whether every layer is audible. Compare old sync counts only after
rerunning review on the same take.

For a missed event, an unused onset within 150 ms is reported as an early or
late candidate. It still fails the 50 ms timing check. The overlap report
estimates competing source power during the first 50 ms of a cue, accounting
for authored gain and trim. Use it to find a moment to listen to. The estimate
does not measure masking after compression or use a perceptual hearing model.
The verified `mix.wav` also measures matched transient shifts through muxing.

New takes record a fingerprint of the cue sheet and the exact foley files
used. If timing, levels, or a source file changes, rebuild before review or
export. Notes alone do not invalidate the mix. Older takes can still be
reviewed, but their reports mark the audio inputs as unverified.

New takes also verify the current picture inputs before review or export.
The revised cache key tracks visible animatic tags, shared image references
and the dossier image bank. The first rebuild from an older workspace uses
new cache keys. After that, an edit limited to one shot reuses its neighbors.
If a rebuilt take differs from the selected file, review and select it again.
The previous export and review files stay on disk for comparison.

Assembly and QC write into a staging folder. If any variant fails to build or
QC cannot produce evidence, the previous take files and manifest stay in
place. After all variants finish, the manifest switches to the new generation.
Completed generations keep their MP4, mix and QC report together for review.
Older workspaces can keep referencing their original take paths.

For a local pipeline check, install FFmpeg, the Python test dependencies with
OpenCV, and the motion skill's locked Playwright dependency with Chromium. From
the repo root run `python .claude/skills/entertainment-studio/tests/smoke_episode.py`.
It runs the browser precheck and renders an existing pixel storyboard fixture into a temporary directory,
checks the encoded take, reviews it, and exports the selected take.

For the original 2D Entertainment IP workflow, configure [the quality gates](references/quality-gates.md) before reviewing a new production take against its reference.

## Rules

- Original characters, scenes and assets only. References guide craft, never copied.
- Temporary sound is labelled as temporary in the manifest, the export filename and on screen. Approved voices only from owner-approved profiles (see CLAUDE.md); never clone a voice for a character.
- No paid services, uploads or publishing without the owner's approval.
- Review at playback speed and say what was actually observed. A structural PASS from `ep_check.py` is not a creative approval.
- A reference clip, when the owner supplies one, can be broken down with `rea-video` (offline only); report exactly what it verified.
