---
name: ricksclips-style
description: Ricks Clips Style Kit (MIT, @caesarscales, vendored whole). Vertical 40–65 s story Shorts with 2D bean-head canvas characters acting inside an inked three.js (or Blender) 3D world, one continuous camera flight, word-timed captions and a home-PC render. Use when the owner asks for this character-led 3D-world look for a Short or an insert, or to measure a render against its motion targets with qa_motion.py. Read RULEBOOK.md and this page first.
---

# Ricks Clips Style Kit for Think!

The kit by **@caesarscales** (MIT, see `LICENSE`) is vendored here **byte for byte and in full**: every file of the zip the owner supplied on 2026-12-13 is listed with its SHA-256 in `KIT_MANIFEST.json`. Its own guides are `README.md`, `CLAUDE.md` (the kit's instructions for Claude) and `RULEBOOK.md` (the kit's mandatory rules and pre-delivery checklist). **This page overrides them** wherever they differ; the repo's root `CLAUDE.md` overrides all three.

The kit is a style tool. References guide craft: never copy Ricks Clips characters, props, shots or scripts, as the kit itself says ("Copy the *style*; write your own stories").

## What is where

| Kit part | Path (under `.claude/skills/ricksclips-style/`) | Use |
|---|---|---|
| Rules and guides | `RULEBOOK.md`, `CLAUDE.md`, `docs/01`–`docs/08` | Style bible, script formula, triple hook, pipeline, lessons, measured 19-video study, set-quality study |
| Characters | `characters/rick.js` (locked renderer), `characters/rick_ext.js`, `characters/sheets/roster.jpg` | Canvas-drawn bean-head cast; make a new cast for every video |
| Web engine | `engine/web/` (`main_template.js`, `motion.js`, `paint.js`, `roman.js`, `toonbase.js`, `index.html`, `lib/three.module.js`) | three.js world with ink, depth of field and grade passes |
| Blender stage | `blender/` (`build.py`, `parts/a_lib.py`–`f_drive.py`, `export.mjs`, `web/`, `RENDER_BLENDER.bat`, demo stills) | Optional Blender route for richer sets |
| Pipeline tools | `tools/` (`new_project.py`, `tts.py`, `tighten_voice.py`, `timing.py`, `captions.py`, `build_toon.py`, `sheet.py`, `render.mjs`, `render_pc.mjs`, `RENDER.bat`, `package.json`, `fonts/LilitaOne.ttf`) | Scaffold → voice → timing → captions → cast → stills → PC render |
| Study tools | `tools/study/` (`motion.py`, `pass2.py`, `stats.py`, `aud.py`, `trans.py`, `transcribe.py`, `qa_motion.py`) | Measurement tools and the `qa_motion.py` motion gate |
| Reference | `reference/kit-reports/`, `reference/ricks-study/data/` (measurements), `reference/ricks-study/` and `reference/celyxi/` study sheets | The evidence behind the rules; see `reference/LOCAL_ONLY.md` |
| Original kit | `kit/` (`engine/`, `tools/`, `example/soldier/`, `vendor/toon.ts`) | The cartoon-short-kit it grew from, with a worked example |
| Adapter (ours) | `SKILL.md`, `KIT_MANIFEST.json`, `scripts/check_kit.py`, `scripts/restore_local_reference.py`, `tests/test_ricksclips_kit.py`, `reference/LOCAL_ONLY.md` | Precedence, integrity check, local restore of study files |

## Before using it on a machine

1. Check the kit is whole: `python3 .claude/skills/ricksclips-style/scripts/check_kit.py --syntax` (parses the code, runs nothing).
2. The third-party study frames and transcripts are not in this public repo. If you have the original zip, restore them locally: `python3 .claude/skills/ricksclips-style/scripts/restore_local_reference.py --from ricksclips-style-kit.zip`. They stay git-ignored. Without them the kit still works; only the side-by-side look comparison against the study sheets is missing.
3. Dependencies the tools need, none installed by this repo: Node with Playwright and a Chromium/Edge browser (`render.mjs`, `render_pc.mjs`), ffmpeg, Python packages `numpy` and `Pillow`, `faster-whisper` (`timing.py`, falls back to silence detection), an ElevenLabs API key for `tts.py` (it uses only the standard library), and for the study tools `opencv-python`, `scipy`, `soundfile`, `pyloudnorm`. Blender for the Blender stage. **Install nothing without the owner's approval**, as the root CLAUDE.md says.
4. Work outside the repo or in git-ignored `studio-output/<slug>/`. Never commit renders, voice files, `.env` or keys (the kit's own `.gitignore` and the root `.gitignore` cover `projects/`, `frames/`, `stills/`, `out/`, audio and video).

## Where the kit and the channel rules differ (owner decides)

The kit was written for a different channel. Until the owner says otherwise for a given video, **the channel rule wins** and the kit governs only the visual style, motion and camera craft:

| Topic | Kit says | Channel rule (root CLAUDE.md) |
|---|---|---|
| Narrator | ElevenLabs voice via `tools/tts.py` | The owner-supplied narrator on Voicebox. ElevenLabs or another paid voice only with the owner's approval, and `tts.py`'s cost-first, one-take rule still applies |
| Branding | None | Think! name and logo on every frame and end card |
| Length | 40–65 s Shorts | Long-form videos run 8:00+; this kit fits the summary Short, a stand-alone Short or an insert |
| Default engine | rick.js + three.js world | `think-stick-engine` stays the default for new videos; this kit is an opt-in look |
| Genre | "Never an explainer"; money/heist stories | Think! is an explainer channel; use the kit's story craft (person, trick, twist, triple hook) inside an explainer |
| Process | RULEBOOK pre-delivery checklist, `qa_motion.py` | Add them; they never replace the viewer-first pilot, fact lock, `lint_scenes.py`, `qc_video.py`, subtitles or the delivery package |
| Rendering | Render on the owner's PC with `RENDER.bat` | Same: cloud renders are stills and previews only |

## Rules

- **No paid calls, logins or installs without the owner's approval** (ElevenLabs credits, browser downloads, pip/npm packages, Blender).
- Never commit API keys; `ELEVEN_API_KEY` lives in a local, git-ignored `.env`.
- The study material describes another creator's videos and belongs to them: the frames and transcripts stay local (`reference/LOCAL_ONLY.md`), and nothing from them goes into a video, a description or a public file.
- New cast every video, built on the locked `rick.js`; show a design sheet before building.
- Run `qa_motion.py` on a preview and check a still from the middle of every shot before a full render.
- Record verified lessons in the repo's memory loop (`record_lesson.py`) as well as the kit's `docs/05`.
- Evaluate it as `external/ricksclips-style` in the skill evaluation ledger once it has been used on a real video.
