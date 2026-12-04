# Inside a Snakebite: step 5, storyboard, captions, palette and sound plan (2026-12-04)

Script r1 (`script.r1.md`), facts in `sources.md`, drills in `step4-drills.md`. The owner chose "fix at render": every beat must
pass `pixel_detail` (>= 24 colours, purity >= 0.95) in step 6. **Nothing is rendered as the film yet.** Waiting for the owner's OK.

Media (ignored, downloadable from the session): `studio-output/snakebite/board/stills/storyboard.png` (all stills on one sheet),
`still-01.png` ... `still-11.png` (1080x1920 each). Built by `examples/snakebite/board/` (board.js on top of the attempt-4 drills).

## Storyboard (10 stills + the source card)

| # | Time (s) | Picture | Caption (pixel font 2x, white on a dark band, 62-80% of height) | Colours (gate 24) | Still SHA (12) |
|---|---|---|---|---|---|
| 1 | 0.0-5.0 | Night field; a pixel snake lunges from its coil and strikes a work boot; target ring locks on | WHAT HAPPENS INSIDE YOU? | **17** (fix at render: more ground/grass/sky tones) | 5a1b7a6899d5 |
| 2 | 5.0-12.0 | Skin cutaway, SLOW: two thick fangs enter, venom pools in the tissue; the vessel below stays clear | VENOM GOES INTO THE TISSUE, NOT STRAIGHT INTO BLOOD. | 31 | 29b812d7b731 |
| 3 | 12.0-16.0 | Lymph vessels carry green venom dots up, "TO HEART" | MUCH OF IT TRAVELS IN LYMPH. | 28 | 28311e7bab71 |
| 4 | 16.0-20.0 | Still leg vs moving leg; the moving leg's venom dot climbs faster with each step | MOVING PUMPS LYMPH. STAY STILL. | 27 | 7046669c03f4 |
| 5 | 20.0-26.0 | Near the bite: cells burst outward from the venom, the skin domes, a bruise spreads | VIPERS: TISSUE DAMAGE AND BLOOD THAT CAN'T CLOT. | 29 | 587a22743928 |
| 6 | 26.0-32.0 | Close on a torn vessel: the clotting mesh forms, then snaps strand by strand as venom moves along it; red cells pour out | (same caption, held) | 32 | 07d360a14675 |
| 7 | 32.0-38.0 | Nerve to muscle: signals cross the gap and the muscle twitches, until venom plugs the gap; later signals fizzle | COBRAS AND KRAITS: THE NERVES STOP TALKING TO THE MUSCLES. | 28 | e23384379f01 |
| 8 | 38.0-44.0 | An original pixel face: eyelids droop, then the face slackens, then the breath trace flattens (stage words EYELIDS / FACE / BREATHING) | (same caption, held) | **23** (fix at render: one more hue on the wall) | 12f65a31e877 |
| 9 | 44.0-52.0 | Blue Y antibodies latch onto green venom; caught venom dims; the burst cells on the left stay burst ("DAMAGE STAYS") | ANTIVENOM NEUTRALISES VENOM. IT CAN'T UNDO DAMAGE ALREADY DONE. | 28 | 61c60ffcfecb |
| 10 | 52.0-58.5 | Pull back to the boot; a clock runs through the hours (chip "HOUR 2"); a hospital sign | EFFECTS CAN BUILD OVER HOURS. GO STRAIGHT TO HOSPITAL. | 31 | 9c1fec47ce15 |
| card | 58.5-62.0 | FACTS FROM: WHO fact sheet (17 Sep 2026), WHO Q&A (2019), PLoS NTD 2014, 2016, Sci Rep 2019, Toxins 2019, TH Open 2023. "Not medical advice. If bitten, get to a hospital." | — | 3 (a text card; proposed exempt from the detail gate) | 66ea2f59c558 |

Reading time: every caption is on screen for at least words / 3 + 0.5 s (longest: 10 words, 3.8 s; shortest hold is still 3's 4 s).
The hospital sign is a blue square with a white "H" (the red cross emblem is protected and isn't used). The face is our own round
pixel head, not a real person; nothing is gory. No first-aid step beyond "stay still" and "go to hospital" is shown.

Purity is 0.998-1.0 on every still (whole pixels, no blur).

## Colour palette (fixed roles; the gate checks venom and antibody pixels in step 6)

| Role | Colours (dark to light) | Rule |
|---|---|---|
| Venom (always) | `#163f1f` `#1f5e2a` `#2f8f3a` `#46b548` `#5fd35a` `#a8f08e` | only venom is green; caught venom is the same ramp darkened |
| Antibody (always) | `#123a66` `#1d4f8a` `#2f74c4` `#4aa3ff` `#7fc0ff` `#b5dcff` | only antibodies are bright blue; kept small (QC blue-purple rule) |
| Tissue | `#ecb4ba` `#dc9aa2` `#cf8590` `#bd6f7d` `#a35a69` `#84434f` + fibres `#f3bcc4` | no outline on tissue |
| Blood / red cells | `#560a19` core, wall `#b3203a`, cells ramp of `#c8102e` | |
| Lymph | `#6f6447` `#a89a72` `#d9cfae` `#f3ecd4` `#fffaf0` | pale cream so green reads on it |
| Fat | ramp of `#c9b25a` | |
| Nerve | myelin ramp of `#e9d3a1`, nodes teal `#2a8a8f`, sheath blue-grey `#6f8aa3` | signals yellow `#f7cf47` |
| Bruise | `#7a4470` `#5a2f5c` `#432447` | |
| Interface | background `#0b0b0e`, text `#f4f1ea`, verbs `#f7cf47`, ink outline `#121216` | |

## Sound plan (recorded CC0 only; no synthesis)

Each file is the Freesound HQ preview of a CC0 original; the license was read from each sound's own page when it was downloaded
(2026-12-04). Files kept outside Git: `studio-output/snakebite/sfx/src/` with `meta.json`.

| Sound | Visible event it belongs to | Film time (s) | Freesound id, title (author) | License | File SHA-256 |
|---|---|---|---|---|---|
| Heartbeat bed | under the whole body section (story: the venom heads for the heart); stops when the source card appears | 0.0-58.5 | 369017 "Heartbeats 61.wav" (patobottos) | CC0 1.0 | 8515ecde666eb766db798dad03d998dba2e4db50925d8943816c2414f793f36d |
| Strike whoosh | the snake's head lunges | 0.75; 5.35 (fangs come down into the cutaway) | 877976 "Swish Swipe Short" (Qvantor) | CC0 1.0 | 5418599c6bb129bb6029a063c7b1ff84abd365b3829555d7db8fc9269785753b |
| Fang strike thump | the head hits the boot; the fangs break the skin | 1.15; 5.85 | 203086 "Two thumps" (Mafon2), first thump only | CC0 1.0 | 913bcae7e6f8a2c46612f67a472aee46be7b0ddfe25883ca701fb1a7eada0ee6 |
| Venom pulse | each push of venom from the fang tips; each step of the moving leg | 6.4, 6.9, 7.4; 16.2, 17.2, 18.2, 19.2 (quieter) | 524219 "Drip3 (dry)" (magnuswaker) | CC0 1.0 | fe457703858dce91c735e5113e5f013da3bb33096cc7327f8c56d5e2403a47cb |
| Cell pop | each cell bursting near the bite | at each burst, about 20.3-23.0 (times taken from the render) | 878245 "UI Bubble Pop" (Qvantor) | CC0 1.0 | 4d4f0b9192c5fd0b750f98d0f2ce4d77c2430a8250f0e30ff5fe71ade696c1e3 |
| Clotting snap | the clotting strands snapping | about 27.0-29.0, on the 6 most visible snaps | 251464 "twig snap classic.wav" (martian) | CC0 1.0 | efbb2461226562aa413c8879255cf1a9b5df8345e1f71ce889025fb6f73f7906 |
| Blocked-nerve fizzle | each signal that fizzles at the venom-plugged gap | 33.65, 34.25, 34.85, 35.45 | 643861 "spark2.ogg" (Kneeling) | CC0 1.0 | 960093c7562cac484e003a7c05ae8bc9ed00141d31fd27f9b0c38320d8774e0b |
| Muscle twitch | the two signals that get through before the block | 32.45, 33.05 (soft) | 203086 "Two thumps" (Mafon2), second thump, low | CC0 1.0 | (as above) |
| Antivenom chime | each venom protein caught by its antibodies | 44.8, 45.4, 46.0 | 878601 "Success Chime" (Qvantor); alternate 846674 "Little bell" (NikoletB) | CC0 1.0 | 3d269ba7c066d3fa360eb9f2e25f323a8f424efe116322ac418567cee5d635c6 / 687c6f1228af7bdc97605d4c21c1ccc84628557e12092d188c56e974890ed7f8 |
| Clock tick | the clock hand stepping | every 0.5 s, 52.0-58.5 | 534094 "clock-tick-01.flac" (pbimal) | CC0 1.0 | 8a46a0b0568dc5218ce8e4cfbb199c292573fbd6ca85f7cd0773ecbbbe7658db |

Placement: each sound starts at its audible onset (as in A07), measured against the frame the event happens on in the render, within
50 ms. Loudness: the studio band (-14 LUFS +-1.5, true peak <= -1 dBTP measured on the MP4) using the A07 mastering (no more than
4 dB of limiting, takes and mixes hashed before any overwrite).

**Declared intentional silence:** 58.5-62.0 s, the source card (QC's new `--intentional-silence 58.5-62.0:source card`). No room
tone is added anywhere to pass QC.

## Unproven (owner decides)

- Whether it looks good, sounds right and teaches clearly: the owner's call. I can only report sync and loudness.
- Stills 1 and 8 are under the 24-colour gate (17, 23); the fix happens at render and is not yet proven.
- Whether a heartbeat bed reaches -14 LUFS without sounding too loud is unmeasured. If it can't, the fallback is to say so rather than add a bed that isn't in this plan.
- The chime is a game-like UI sound; "Little bell" is the quieter alternate.
- The medical wording needs the owner's check before any release.
