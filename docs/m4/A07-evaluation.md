# M4 reference episode: Half Landing A07 "Top Shelf": evaluation, 2026-12-03T09:13Z

**Status: awaiting owner review. Nothing here is approved.** Evaluator: the production agent (Claude). No independent
critic reviewed this take, no person has watched it at speed, and I cannot listen: every sound judgement below is a
measurement, not a listening result.

Take: `studio-output/half-landing-a07/A07_top_shelf_take_r3.mp4` (local, not committed). 30.167 s, 1080x1920, 30 fps,
SHA-256 starts `2c0ade4ad84f31c4`. Source: `.claude/skills/entertainment-studio/examples/half-landing-a07/`
(`make_a07.py` rebuilds the workspace; motion data from the CMU Graphics Lab database is read locally, never committed).

## Process (what the M4 rules asked for)

| Step | What happened | Evidence |
|---|---|---|
| Script evaluated before rendering | r1 checked against character, want, escalation, payoff; one feasibility risk (the dive) led to r2 before any render | workspace `review/script-eval-r1.md`, `script/a07.r2.md` |
| Render and full-resolution review | 4 renders: first take plus 3 revision passes (the M4 limit) | build logs r1-r4 |
| Revision pass 1 | arm through the head, jar insert caught his head, caught jar on his chest, hidden arms on the lift, second jar on his back, stray rail end, 40% idle stillness around the hop, dead-air QC failure | commit 53b4d2e |
| Revision pass 2 | the new contact audit found 14 failures (feet sinking into the floor, arms through the head on the hop and smack); fixed to 0 | commit 7330a2b |
| Revision pass 3 | join review: S06 opened with Dev cut off at the frame edge; contact audit: held jar overlapped his head by 19 px; both fixed | commit 592afb3 |
| Ledgers | 7 attempts in each ledger (3 failed reviews of outdated takes, 4 needs_review), bound to media hashes | workspace `review/ledger/` |

Measurements: renders 6 m 50 s (first), then 6 m 10 s to 6 m 29 s per pass, each re-rendering 9 of 10 shots and reusing
the end card; audio-only rebuilds 17-18 s with all 10 picture clips reused.

## Evaluation of the final take

| Dimension | Verdict | Findings (take time) |
|---|---|---|
| Technical | PASS | QC pass; gate status needs_review with 0 blocking findings; contact audit 1,012 checks, 0 failures; 11/11 timed sounds within 50 ms; no phone-speaker flags |
| Animation | PARTIAL | Captured body motion throughout; the three tries read as a clear escalation. Weak: the run-in (15.6 s) is a sped-up walk with arms held stiffly forward; the hop (10.4 s) reads more as a scramble than a hop; still steps are high in S02-S04 (25-31%) because the reach hold and the insert are still by design |
| Acting | PARTIAL | Body-only acting in the reference stick look (no face). The look-up beats read; the reaction in S05 (12.3 s) is too subtle to land; the relief (20.5 s) and the limp after the bonk read clearly |
| Story | PASS on structure | Want (the order ticket), escalation (tiptoe, hop, leap), turn (crash and catch), payoff (the planted second jar). Whether it is funny needs a person |
| Sound | MEASURED ONLY | Synthesised foley, a kitchen ambience bed and an original score (tiptoe, build, chase, a stop before the smack, a sting on the bonk, a button). Levels and sync measured; never listened to |
| Editing | PASS with notes | 10 shots, cuts on action; the join review shows every cut reads; S02-S03 framing changes are large but motivated (insert to medium shot) |

## Still unproven

- Whether the gag is funny, and whether the sound works, both need the owner to watch and listen at speed.
- The foot-drift gate never ran: no shot declares a planted, locked-camera foot window.
- Throughput and results on the owner's Windows PC (this ran in the Linux cloud container).
