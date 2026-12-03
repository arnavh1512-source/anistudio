# FounderNotes production rules

Use this table to select the production profile. For detailed instructions by topic, use the [standing production rules](.claude/skills/studio-motion/references/standing-production-rules.md).

| Work | Entry point |
|---|---|
| FounderNotes animation or motion | [Studio Motion](.claude/skills/studio-motion/SKILL.md) |
| Think! educational long video or Short | [Think! studio](.claude/skills/podcast-scout-skill/SKILL.md) and [Think! stick engine](.claude/skills/think-stick-engine/SKILL.md) |
| Original scripted entertainment | [Entertainment Studio](.claude/skills/entertainment-studio/SKILL.md) with `entertainment-ip` |
| Standalone product ad | [Product ads](.claude/skills/entertainment-studio/SKILL.md#product-ads) with `product-ad` |
| Standalone craft practice | [Learning engine](.claude/skills/animation-learning-engine/SKILL.md) |
| Web design or UI motion | [Design Me](.claude/skills/design-me/SKILL.md) |

## Rules for every profile

- Follow the owner's current scope and [proof-first progress ledger](docs/PROOF_FIRST_PROGRESS.md). Report and wait for the owner's go after each milestone. The hero format is original 30–60 second 2D stick-character Entertainment IP using the shared engine. Keep work in ignored `studio-output/`; protect private assets and credentials. Publishing, paid services, heavy installs and merges to main require the owner's direction.
- Read the [craft playbook](.claude/skills/entertainment-studio/references/animation-craft-playbook.md), [pitfalls](.claude/memory/mistakes_and_pitfalls.md), [recipes](.claude/memory/positive_recipes.md) and production ledger before planning or reviewing. Name the visible result of each shot before selecting a treatment. Keep characters and assets original.
- Use the owner's reference set. Record what you could actually inspect and compare the relevant full-size timing, framing and sound to the current rendered cut. A transcript supports story analysis. For motion or sound comparisons, missing playback leaves the criterion pending. Use [reference review](docs/REFERENCE_REVIEW.md) and its per-cut record. Write timestamped fixes and rerender and recheck affected shots.
- Run the profile's preflight, technical QC and actual frame review before handoff. Keep clips, review evidence and exports tied to the current media. Record verified learning with `record_lesson.py` and use `evaluate_skills.py` against actual QC evidence. Owner approval is a separate event. Check actual runtimes before relying on an optional catalog entry.
- **Learn before producing** (owner rule, 2026-12-03: "learning and studying will get us the results we want; we can't jump to an exam directly"): before changing an episode, study the owner's reference frame by frame, write the measured lessons (what to take, what not to take), and practise the move in a drill when it is new to us. Only then apply it to the episode and compare on the same frames. A render is the exam, not the study.
- **Ponytail is always on** (owner rule, 2026-12-03; [DietrichGebert/ponytail](https://github.com/DietrichGebert/ponytail), MIT, vendored at [.claude/skills/ponytail/SKILL.md](.claude/skills/ponytail/SKILL.md)): every coding task takes the smallest complete change, and every reply is one a busy person understands in one read, ending with what was skipped or left unchecked. It never cuts validation, error handling, security, research depth, narration, the 8-minute rule or anything the owner asked for.
- For Think! team assignments use [model-routing.md](.claude/skills/podcast-scout-skill/references/model-routing.md).

## Think! educational

- Start with the [viewer-first plan](.claude/skills/podcast-scout-skill/references/viewer-first-production-rule.md). Identify who needs the video, what they will understand and what they can do afterward. Use `viewer_first_gate.py --stage pre-script` before scripting and `--stage full-production` after the actual approved 60–90-second pilot. A failed gate stops that stage. Competitor work requires an explicit request.
- Use the Think! identity, production stick engine and approved owner-supplied Voicebox narrator. Keep the recording outside Git. The documented local fallback requires owner approval for release. Cast other original synthetic voices only as the approved workflow allows. Use the [explanation-first-visual-direction.md](.claude/skills/podcast-scout-skill/references/explanation-first-visual-direction.md) and compare 2–3 cuts using the same measured 20–40-second narration excerpt before the separate pilot.
- Full-length episodes require 480 seconds or more at natural narration speed. Explicit short films use `short-film` for >90 and <480 seconds and retain the approved pilot and evidence gates. Extend scope through verified substance. Use actual measured narration and burn in captions. Run `lint_scenes.py`, `qc_video.py`, frame and sound review, and the approved offline reference breakdown route.
- Use [creator packaging](.claude/skills/claude-youtube/SKILL.md), including the hook and retention pass, and `package_lint.py`. Deliver the master, summary Short, thumbnail, title alternatives and description with chapters and sources. See the detailed rules for branding, narrator setup, evidence, editorial passes and provider limits.

## Entertainment IP

Use the series' own identity, versioned assets, authored cues, shared stick engine and shot/take cache. Run the studio pre-render checklist, `ep_review.py` and `ep_check.py`; record [take review](.claude/skills/entertainment-studio/references/take-review.template.md) findings against the exact render before selection. Review performance, physical contact and story payoff. The current proof-first work uses this profile.

## Product ads

Pin the brand and product versions. Show a clear audience need, product reveal, benefit in action, payoff, and brand. Inspect the actual cut at phone size and review audio timing. Export requires the current take review and nonblocking QC.

## Practice

Use `learn.py` to select a drill, measure it and record critique bound to the evidence. Run at most three attempts before escalation. Preserve failed attempts and distinguish a study, implementation, verified result and production approval. Mastery or production approval requires the owner's explicit approval under the proof-first brief.
