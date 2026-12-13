# Sources and licences

Podcast Scout Studio is original work. Most external tools are integrated by reference and
installed separately. Some third-party skills and helpers are vendored in this repository with
their own licence files (for example `.claude/skills/humanizer`, `ponytail`, `motion-design`,
`huashu-art-motion`, `claude-youtube`, `marketing-growth`, `i-have-adhd`,
`stickman-video-director`, `ricksclips-style`, and `scripts/vendor/youtube-agent`). The studio adapts ideas and rules
from these projects:

| Project | Licence | How it is used |
|---|---|---|
| [msitarzewski/agency-agents](https://github.com/msitarzewski/agency-agents) | MIT | Orchestrator/NEXUS gate pattern, handoff template, and rules from the Video Optimization Specialist, Visual Storyteller, Narratologist, Research Synthesist, Statistician, Data Visualization Engineer, Inclusive Visuals, Brand Guardian, Short-Video Editing Coach, Reality Checker and Evidence Collector personas — rewritten as the studio crew |
| [LottieFiles/motion-design-skill](https://github.com/LottieFiles/motion-design-skill) | MIT | Timing, easing, stagger and choreography numbers (scaled for video) in animation-craft.md |
| [adithya-s-k/manim_skill](https://github.com/adithya-s-k/manim_skill) | MIT | Manim engine; 3b1b teaching principles |
| [ToBeWin/HandDraw-Skill](https://github.com/ToBeWin/HandDraw-Skill) | MIT | Whiteboard engine |
| [alexgreensh/anidoodle](https://github.com/alexgreensh/anidoodle) | Apache-2.0 | Hand-drawn film engine (32 styles) |
| [alchaincyf/huashu-art-motion](https://github.com/alchaincyf/huashu-art-motion) | MIT (character art excluded) | Explainer grammars / art-in-motion engine |
| [cloveric/claude-drawing-skill](https://github.com/cloveric/claude-drawing-skill) | MIT | Illustration stills (77 styles) |
| [JohnHeibel/ClaudeAnimationBase](https://github.com/JohnHeibel/ClaudeAnimationBase) | MIT | Character animation engine |
| [LunaAI519/motion-skill](https://github.com/LunaAI519/motion-skill) | MIT | Optional paid collage B-roll |
| [iart-ai/javascript-animation-skills](https://github.com/iart-ai/javascript-animation-skills) | MIT | Canvas film engine; storyboard/beat rules |
| [kaomei/stickman-video-director](https://github.com/kaomei/stickman-video-director) | MIT | Stickman engine; 2.5 s inactivity rule, sample-before-render, semantic captions |
| [Jakeschincariol/youtube-agent-skill](https://github.com/Jakeschincariol/youtube-agent-skill) | MIT | Title/thumbnail/chapter/hook rules re-implemented in package_lint.py and the scriptwriter role |
| [calesthio/OpenMontage](https://github.com/calesthio/OpenMontage) | AGPL-3.0 | Ideas only (stage gates, sample-first, budget approval, Shorts safe zone); no code or text copied |
| [jamiepine/voicebox](https://github.com/jamiepine/voicebox) | MIT | Optional local TTS server with male presets |
| [ayghri/i-have-adhd](https://github.com/ayghri/i-have-adhd) | MIT, Copyright (c) 2026 Ayoub Ghriss | Vendored optional concise-response skill under `.claude/skills/i-have-adhd/`; used only when explicitly activated; no diagnosis inferred. |
| [coreyhaines31/marketingskills](https://github.com/coreyhaines31/marketingskills) | MIT, Copyright (c) 2025 Corey Haines | Selected 5 reference guides and supporting materials copied under `.claude/skills/marketing-growth/references/` plus a FounderNotes routing skill. The complete 53-skill marketplace is not vendored or installed. |
| [wheresryan22/anatomy](https://github.com/wheresryan22/anatomy) | MIT, Copyright (c) 2026 Ryan | Separately installed optional isometric SVG/WebGL/experimental 3D figure kit; original FounderNotes adapter creates local PNG previews of owner-authored content. No upstream code or demo media vendored; no MP4 export asserted. Preserve MIT notices if copying upstream code later. |
| [shinyobjectz/raea](https://github.com/shinyobjectz/raea) | FSL-1.1-ALv2, Copyright 2026 Shane Murphy | Optional **separately installed** GPU renderer. No engine code copied; original Python CLI adapter only. Competing commercial use restricted until version-specific Apache-2.0 conversion; review license before use. |
| [blader/humanizer](https://github.com/blader/humanizer) | MIT, Copyright (c) 2025 Siqi Chen | Vendored Claude Code writing skill version 3.1.0 under `.claude/skills/humanizer/`, original license preserved. Used for editorial clarity while preserving citations and verified facts. |
| [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail) | MIT, Copyright (c) 2026 DietrichGebert | Vendored core coding skill version 5.3.3 (commit `96608e0`) under `.claude/skills/ponytail/`, unmodified, original license preserved. Its hooks, band, and review/audit commands are not included. |
| [nexu-io/open-design](https://github.com/nexu-io/open-design) | Apache-2.0 | `skills/motion-design` vendored unmodified at commit `6147958` under `.claude/skills/motion-design/`, with the Apache-2.0 license text added to the folder. It is a craft helper written for the OpenDesign host; its `od` commands and export contract are not available here. |
| [alchaincyf/huashu-art-motion](https://github.com/alchaincyf/huashu-art-motion) (via nexu-io/open-design `skills/huashu-art-motion`) | MIT, Copyright (c) 2026 alchaincyf | Vendored under `.claude/skills/huashu-art-motion/` with its license. One change: the frontmatter `description` was rewritten in English. Recipes and Canvas helper source only; no upstream renderer, sample films, characters or fonts. |
| [Panniantong/Agent-Reach](https://github.com/Panniantong/Agent-Reach) | MIT | Preferred optional research channel integration (not vendored or installed by this repository) |
| [h4ckf0r0day/obscura](https://github.com/h4ckf0r0day/obscura) | Apache-2.0 | Legacy bundled research-helper references only; no distributed browser binary |
| [HeyGen-com/hyperframes](https://github.com/HeyGen-com/hyperframes) | Apache-2.0 | Documented optional agent-first HTML animation renderer, not installed |
| [feitangyuan/onetake](https://github.com/feitangyuan/onetake) | PolyForm Noncommercial 1.0.0 | Continuity ideas only; **do not vendor/use source commercially without license** |
| [Anil-matcha/vox-ai-motion-graphics-generator](https://github.com/Anil-matcha/vox-ai-motion-graphics-generator) | MIT indicated by upstream README | Existing collage-director adaptation; verify per-component rights |
| [patch-gg/pixelfx](https://github.com/patch-gg/pixelfx) | MIT indicated by upstream README | Procedural pixel effect and action-pose ideas, not copied |
| [opentoonz/opentoonz](https://github.com/opentoonz/opentoonz) | Check upstream component notices | Optional external desktop 2D suite, not vendored |
| [synfig/synfig](https://github.com/synfig/synfig) | Check upstream component notices | Optional external vector animation app, not vendored |
| [pencil2d/pencil](https://github.com/pencil2d/pencil) | Check upstream component notices | Optional external frame-by-frame animator, not vendored |
| [acamposuribe/p5.brush](https://github.com/acamposuribe/p5.brush) | MIT | Painted background plates (standalone build vendored per film) |
| [lemomo-ai/lemo-opuscar](https://github.com/lemomo-ai/lemo-opuscar) | MIT | Directing method ideas; sampler/sfx/ASR tools used from an installed copy; instrument samples CC0 / CC BY 3.0 (Salamander) |
| [WordPress/openverse](https://github.com/WordPress/openverse) | MIT (API); media per file | `fetch_sfx.py` searches CC0 sound effects and records each file's licence |
| [Leonxlnx/earshot](https://github.com/Leonxlnx/earshot) | MIT | Code-made SFX bank, film sync/loudness listening and critique (installed separately) |
| [heygen-com/hyperframes](https://github.com/heygen-com/hyperframes) | Apache-2.0 | Seam doctrine ideas (vector law, the current, carriers, no idle wobble) re-implemented in our kit |
| [feitangyuan/onetake](https://github.com/feitangyuan/onetake) | PolyForm Noncommercial | Ideas only (carry, rhythm variance, operated camera, no particle flourishes); no code used |
| [pyang5166/gbro-collage-broll](https://github.com/pyang5166/gbro-collage-broll) | MIT | Method idea: one metaphor per narration line, gated metaphor → still → motion |
| Synfig / OpenToonz / Pencil2D | GPL-3 / BSD / GPL-2 | Optional desktop engines for owner-drawn shots |
| Ricks Clips Style Kit by @caesarscales | MIT (`.claude/skills/ricksclips-style/LICENSE`) | Vendored unmodified under `.claude/skills/ricksclips-style/` from the zip the owner supplied on 2026-12-13; every file listed with its SHA-256 in `KIT_MANIFEST.json`. Our additions are `SKILL.md`, the manifest, `scripts/` and `tests/`. Its study frames and transcripts come from Ricks Clips and Celyxi videos, which belong to their creators and are not covered by the kit's MIT licence; they are included at the owner's choice for style study only. The kit is not affiliated with the Ricks Clips channel. |
| [three.js](https://github.com/mrdoob/three.js) | MIT, Copyright 2010-2026 three.js authors | `three.module.js` bundled inside the Ricks Clips kit (`engine/web/lib/`) |
| [mromidev/claude-animated-shorts](https://github.com/mromidev/claude-animated-shorts) | MIT | `toon.ts` drawing base bundled inside the Ricks Clips kit (`kit/vendor/`) |
| Lilita One font | SIL Open Font License 1.1 | Caption font bundled inside the Ricks Clips kit (`tools/fonts/`) |
| Kokoro-82M / [kokoro-onnx](https://github.com/thewh1teagle/kokoro-onnx) | Apache-2.0 / MIT | Default male narration (am_michael) |
| [Piper](https://github.com/rhasspy/piper) voices | MIT (voice cards vary; check each) | Fallback male narration (en_US-ryan-high) |
| [kaomei/stickman-video-director](https://github.com/kaomei/stickman-video-director) | MIT, Copyright (c) 2026 Stickman Video Director contributors | Vendored `SKILL.md` and `references/` from commit `7af3957` under `.claude/skills/stickman-video-director/` with its license. Changes: frontmatter rewritten and a scope note added. Upstream scripts, sample films, character art, fonts and sponsor material are not included. |
- Open Generative AI (Anil-matcha/Open-Generative-AI), MIT. `scripts/gen_media.py` follows its MuAPI client's request pattern (submit + poll); no code is copied. Generated assets are subject to MuAPI's and each model's terms.
- vox-ai-motion-graphics-generator (Anil-matcha), MIT per its package.json/README (no LICENSE file upstream). Vendored as .claude/skills/collage-director with changes: male-voice allowlist, voice-cloning guard, proxy key support, channel rules.
- pixelfx (patch-gg/pixelfx), MIT: ideas only (acts: wind-up, snap, hit-stop, shake; poses on 12 fps; colour/light buffers; the check tool's idea). K.onTwos/K.act/K.keys in assets/ink-gold-kit/kit-loop.js and scripts/lint_scenes.py are our own code.

## Remotion

`.claude/skills/motion/remotion` uses [Remotion](https://www.remotion.dev/), which is **not** MIT. Its
licence is free for individuals and small companies and requires a paid company licence above a team-size
threshold. Check the current terms at https://www.remotion.dev/license and record the decision before
using it for the channel's production.
