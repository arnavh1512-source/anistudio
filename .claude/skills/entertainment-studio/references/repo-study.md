# Study of the owner's 32 reference repositories (read 2026-12-03)

What each repo teaches us, what we already have, and what is still missing. "Read" means the README in full, plus the
deeper guide files named in the row. Only lessons are recorded here. No code was copied. Licences are noted where a
lesson would be reused as text: lemo-opuscar's guide docs are CC BY-NC 4.0, so we record ideas in our own words.

## Ranked by value to the hero format (2D stick-character entertainment, 30-60 s)

| Rank | Repo | Read | What it gives us | Status here |
|---|---|---|---|---|
| 1 | lemomo-ai/lemo-opuscar | README, DIRECTOR.md, TECHNIQUE.md, styles stick-explainer, rubber-hose, scifi-toon (STYLE + DEMO) | The closest match to our studio: films built entirely in code, one timeline driving picture/score/foley/subtitles, a director's method and a stick-figure style | Most rules match ours. Gaps are listed below. |
| 2 | Leonxlnx/cinetic | README, SKILL.md, film-grammar.md (story, joins, rhythm, stay-in-motion, action), sound-design.md, taste.md rubric | Story in five lines, the join test, measured motion checks, designed silences | Join images and timeline view built (review_views.py). Motion/stillness and pace checks not built. |
| 3 | Vincentwei1021/mg-styles-15 | README, rubric.md, template.md | Independent jury prompt: 7 dimensions, a calibrated 1-10 scale, 5-10 timestamped fixes, one fix that must raise the wow | Our critic agents are NEEDS-WORK by default, but they lack the calibrated scale |
| 4 | browser-use/video-use | README, SKILL.md hard rules | Transcript-first editing, self-evaluation at every cut, at most 3 fix loops, 12 correctness rules | Fits Think! podcast cutting. The 30 ms audio fade at each segment boundary is worth checking in assemble. |
| 5 | Nutlope/hallmark | README, gates.md | Gate tiers: Floor (never waived), Reflex (waived only on the record with evidence), Finish (reported, never blocking); pre-emit 6-axis critique; fresh-eyes review | quality_gates.py has blocking and needs_review only. The tiers and recorded waivers are missing. |
| 6 | NiazMorshed2007/reanimate | README, installed and tested | record, spec table, build, verify, with an 80 ms timing tolerance | Installed (`~/.claude/skills/reanimate`) |
| 7 | m-bain/whisperX | README | Word timings via forced alignment | Installed (`~/.cache/venv-whisperx`). visemes.py uses it. |
| 8 | haidrrrry/claude-remotion-skill | README | 10 motion rules (never linear, exits faster, idle breathing) | Recorded in classical-principles.md |
| 9 | LottieFiles/motion-design-skill | README | Emotion-to-motion mapping, animation smells | Ideas only |
| 10 | rough-stuff/rough | README | Hand-drawn primitives and hachure | Candidate for dossier marks. Not installed. |
| 11 | librosa/librosa | README | Beat and onset tracking | For cutting to licensed music. Not needed yet (our score is synthesised from the plan). |
| 12 | 3b1b/manim | README + video-use's manim skill index | Maths diagrams | Think! option only |
| 13 | wheresryan22/anatomy | README | Working isometric machines; an audit that no part passes through another in any frame | Wired as `anatomy-figures`. Its per-frame interpenetration audit is the same idea as our contact_audit. |
| 14 | alchaincyf/huashu-design | README | Six thumbnails, then three real drafts, then pick | Our `huashu-art-motion` covers the motion half |
| 15 | heygen-com/hyperframes | README | HTML to deterministic MP4, `reverse-any-video` remake skill | Same renderAt(t) model as ours. Nothing new to adopt. |
| 16 | google-labs-code/design.md | README | Design tokens + rationale in one linted file | Our series spec (`series/half-landing.json`) plays this role |
| 17 | pbakaus/impeccable | README | Deterministic slop detector, steer verbs (bolder, quieter, distill) | Web UI only. Available as a skill. |
| 18-24 | storytold/effectcraft, three.js, react-postprocessing, remotion, three.quarks, tldraw, tweakpane | README | Compositors, 3D, particles, UI SDKs | Not the hero format. EffectCraft (alpha, Rust) has puppet pins and an MCP, which matter only if we leave canvas. |
| 25-29 | ComfyUI, Hunyuan3D-2, blender-skills, ahujasid/blender-mcp, voyager-so/vork | README | GPU diffusion and 3D generation; Blender via MCP | Backlog (3D) and need a GPU or owner approval |
| 30 | FFmpeg/FFmpeg | README | Already our encoder | Have |
| 31 | wesbos/3d-model-anything | README | LiDAR scan to three.js | Idea only |
| 32 | Anidoodle | not reachable (HTTP 403) | n/a | Blocked: needs the owner to check the link or access |

## What we are missing (actionable, hero format first)

Built on 2026-12-03 (see SKILL.md, "Built from the 32-repo study"): 2 (film_measure stillness), 3 (breath gaps), 4 (gate tiers
and waivers), 5 (calibrated jury scale), 6 (treatment warning in ep_check), 7 (engine/rig.js: curved limbs, spring
follow-through; shoulder order and girdle lift not built), 8 (reading time for words; letters-based subtitle rule not built),
10 (phone-safe band in the contact audit), 11 (low-end measure). Not built: 9 (on-twos timing is a per-series choice) and
12 (a review-loop habit, not a tool).

1. **Audio true peak.** lemo, mg-styles and stick-explainer all require -14 LUFS with a true peak of -1 dBTP or lower.
   `qc_video.py` already checks this (fails above 0 dBTP, flags above -1 dBTP). Nothing to build. Make sure the exported file, not
   only the intermediate mix, is what QC measures.
2. **Tighter stillness and pop measurement** (cinetic `motion` / `check`). `qc_video.py` warns on still runs of 2.5 s or more.
   cinetic is stricter: more than 15 still frames in a row (except the last 1.5 s) or more than 15 % still frames overall fails,
   and one-frame jumps that are not cuts are listed. About 7 % still is typical of good films. A stricter limit for Entertainment IP
   is a choice for the owner; a static end card would fail it.
3. **Designed silences** (lemo §6, cinetic §4.4 and sound §5). At least two near-silences or breath gaps of 6-18 frames before the
   turn or the main hit, where the first sound after the gap is one of the film's most important. Also use sound as a transition
   twice (J- or L-cut). Measurable from the mix: RMS drop of 10-20 dB.
4. **Gate tiers with recorded waivers** (hallmark). Floor never waived; Reflex waived only with a written guard and reason in the
   take review; Finish reported only. This fits `quality_gates.py` without new architecture.
5. **Calibrated jury scale** (mg-styles rubric). 5 = student, 6 = template, 7 = professional, 8 = high-end agency, 9 = award
   shortlist. Score 7 dimensions: style fidelity, concept/wow, motion craft, design, finish, sound sync, technical. First renders
   usually deserve 5-7. Each fix needs a timecode, the observable fault, why it matters and the numbers for the fix.
6. **Treatment before drawing** (lemo §4, cinetic steps 3-5). Three candidate structures, the chosen one and why; a benchmark with
   "learn" and "do not take"; the story in five lines that passes the "until / then / so" test; a turn at 20-30 %; for 45 s or more,
   a second turn at 55-70 %.
7. **Stick-rig craft (lemo stick-explainer, TECHNIQUE §10).**
   - Limbs as one curve with the joint as control point (k ≈ 0.8), not a polyline. Straight segments read as broken sticks.
     Optional per series: our Half Landing bible may want straight limbs, so record it as a style choice.
   - Pose changes go through damped springs: hip fast, upper arm medium, forearm slower, head loosest. The head lag rotates
     only, so the head never floats off the neck.
   - Integrate springs at a fixed step from a pre-roll, so any frame renders identically.
   - Keep crouches shallow (about 2 % of height or less), or the legs bow.
   - Shoulder: rotate abduction then flexion (the reverse order crosses raised arms into an X); the shoulder girdle rises and
     moves forward as the arm lifts; do not outline the part of the arm that overlaps the torso.
   - Held props sit between the palms, at a depth between the two arms. A rolling object turns by distance / radius.
8. **Readable holds** (lemo §7, cinetic §4.2). Hold text letters/15 + 1.5 s (English); hold a statement words/3 + 0.5 s;
   subtitles at least max(1.8 s, speech + 0.6 s). Give gags and failures time to be understood.
9. **Cartoon timing** (rubber-hose, scifi-toon). Characters on twos and the camera on ones; a tempo where one beat is a whole even
   number of frames; anticipation, hold, snap; a chain of held glances on eighth notes reads as thinking.
10. **Vertical safe zones** (cinetic). Keep the subject and type out of the top 12 % and the bottom 20 % (platform UI).
11. **Low-end balance** (lemo §5). Keep 20-120 Hz around -3 dB relative to the rest; avoid sustained bass under 40 Hz (rumble on
    laptops); give bass 2nd/3rd harmonics so it speaks on phone speakers.
12. **Review loop details.** 0.2 s strips of every key action, enlarged; two contact-sheet passes; one full-speed viewing with sound
    (which we must record as not done when we cannot listen). Note: an `ffmpeg fps=1` contact sheet can be off by up to 0.5 s, so
    do not misread a shot boundary.

## Where the repos disagree (decide per profile, do not merge blindly)

- **Sound palette.** cinetic forbids bells, chimes and dings (product launch films). Cartoon styles (rubber-hose, stick-explainer)
  use pitched, playful sounds on purpose. For Entertainment IP, follow the series bible. Treat cinetic's dry palette as the
  product-ad rule.
- **Fix rounds.** lemo: one fix round. video-use and our rule: at most 3. We keep the owner's 3-pass limit.
- **Frame rate.** lemo defaults to 24 fps with characters on twos. cinetic uses 30 fps on ones with smooth curves. Our series spec
  decides.

## Not verified

- No repo tool was run except reanimate and WhisperX. The other numbers are what the repos state, not our measurements.
- Anidoodle could not be read.
- Licences of lemo-opuscar docs (CC BY-NC 4.0) limit reuse of their text; we keep only our own wording.
