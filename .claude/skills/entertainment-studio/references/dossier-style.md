# Dossier style: vintage scientific field notes (reference-ig-11, studied 2026-11-30)

Owner request: learn this style. The reference is a 139 s vertical explainer about a parasitic wasp and a cockroach.
The art in it guides craft only: our scenes, subjects and wording stay original, and every fact needs a source.

Engine: `engine/dossier.js` (loaded on every shot page), fonts in `engine/fonts/` (Anton: SIL OFL 1.1; Special Elite:
Apache-2.0; licence files sit next to them). Style study: `studio-output/dossier-study/ws/scenes/dossier.js` (the female
mosquito, facts E1-E4 from the mosquito research).

## What the reference does (measured)

| Property | Measurement | Kit |
|---|---|---|
| Cut rhythm | about 18 shots in 139 s, median 5.6 s, up to 29 s | hold one paper page; let graphics change, not the shot |
| Picture motion | local motion 1.8%; the page itself never moves (header rule at y 175/1280 in every shot checked); the measured "camera moves" are elements sliding | no camera push on the page; move the elements (`dsEnter`) |
| Page | aged tan paper, vertical fold lines, ruler ticks with REF / FIG labels along the top, punch dots, vignette | `dsPaper` |
| Headlines | heavy condensed, dark brown, key word in red, top left, changing word by word with the narration | `dsHeadline` (Anton) |
| Red marks | hand-drawn strike-through, X, tick, loop around the answer, arrows | `dsStrike`, `dsChecklist`, `dsCircle`, `dsArrow` |
| Paper pieces | torn tags that drop in and type their text, with a small pointer circle | `dsTag` (Special Elite) |
| Terminal | "> LABEL_" typed with a cursor, then a segmented bar fills to 100% and turns red | `dsTerminal` |
| Stamp | red distressed rubber stamp slammed in at an angle, small overshoot | `dsStamp` |
| Subjects | vintage natural-history illustrations with halftone shading, soft contact shadow, entering from off-frame | `dsHalftone` (+ `outline`), `dsShadow` |
| Anatomy | black panels with grey x-ray diagrams of the body | (to build: `dsXray`) |
| Props | ruler, stopwatch, microscope, magnifying glass, flip-card day counter | (to build as needed) |

## Rules

1. One page per idea. The page stays locked (corrected 2026-11-30: no push); cut only when the idea changes (5-6 s typical).
2. The headline is the narration's key phrase, two to four words, with one red word. It changes on the spoken word.
3. Every claim gets a physical object on the page: a tag, a checklist, a terminal, a stamp, a measured ruler.
4. Red is the only accent colour, and it always means a mark made by hand: an answer, a correction, a warning.
5. Subjects look like illustrations, not icons: halftone shading, ink outline, soft shadow.
6. Scale: see the exact-match table below (Anton renders cap height = 0.86 x font size).
7. Subjects are real images (owner rule, 2026-11-30), cut out with `scripts/cutout.py`; draw only diagrams in code.

## Exact match (measured 2026-11-30 at 720x1280, given here x1.5 for 1080x1920)

Study frames, crops and timing sheets: `studio-output/reference-ig-11/study/`. Side-by-side rebuilds:
`studio-output/dossier-match/stills/cmp_*.png` (reference top, ours below).

| Element | Measurement (1080 x 1920) | Kit |
|---|---|---|
| Page kinds | aged paper, lab grey, black x-ray film, burrow cross-section | `dsPage(kind)` |
| Paper | top #b29d74, middle #c8af83, bottom #a38d69; fine stipple grain; faint ruled lines every 86 px | `DSX`, `dsNoise` |
| Lab paper | #b2a48a, greyer | `dsPage('lab')` |
| Folds | crease at 0.625 W (dark then light), faint one at 0.31 W | `DSL.fold`, `dsFold` |
| Punch holes | x 48, first y 298, every 220 px (black page: dark half-dots) | `dsHoles` |
| Header row | mono label (TEXT / XRAY / CUT / GRID) at x 98, baseline 246, 26 px, #7f6a46; "FIG. N" right-aligned to x 984; 2 px rule at y 262 from x 98 to 984 | `dsHeader` (JetBrains Mono) |
| Headline | left 98, first cap top about 232; two lines, the second often red or bigger; caps 100-130 px; 30 px between lines; the headline sits over the header label on dark pages | `dsHead` |
| Ink | #291809 (paper), #242417 (lab); cream on black #e2d7c4 | `DSX` |
| Red | #b7371e on paper, #d45335 on black | `DSX.red`, `DSX.redBlack` |
| Black x-ray page | #1d1d18, faint film grid every 86 px, light vertical line at 0.632 W (#61584f), film-strip sprockets 27 x 33 every 64 px at x 1010, vertical micro text "GENUS SPECIES · DORSAL" | `dsPage('xray')` |
| X-ray subject | translucent grey body (#8e8982), white nerve cord with ganglia ovals, thin white cross-lines, spiny legs, very long antennae; red X, circles and glowing targets on it | `dsXrayRoach`, `dsTarget`, `dsCross` |
| Burrow | paper above a ground line (about y 810) with grass ticks; soil #af9267 over #8a704a; cracks; speckles; dark chambers #4e3b24 | `dsPage('burrow')`, `dsChamber` |
| Torn strip headline | cream strip #d6c49b with ragged edges, dark Anton #2e1b19, a second card beside it (day counter) | `dsStrip`, `dsFlip` |
| Labels | mono caps with letter spacing, leader line ending in a dot ("STINGER"), measure brackets ("2 MM", "ON ITS LEG") | `dsLabel`, `dsMeasure` |
| Macro | coarse halftone dots visible on the subject, slow drift | `cutout.py --halftone`, `dsPrint` |
| Spotlight | page dims around a lit ellipse ("THE EGG IS SAFE") | `dsSpot` |

Timing (frame-by-frame sheets `study/tm/`):
- a new headline line fades in over about 0.2 s with a slight blur; lines swap with hard cuts on the spoken word
- a subject slides in from off-frame in about 0.5 s with a ghost trail, then holds
- a tag appears blank about 0.6 s after the subject lands, then types at about 25 characters per second
- the red strike draws in 0.3-0.4 s; the stopwatch's red sweep grows with the hand
- tweezers slide in from the side; labels type out after their leader line

## Real subjects: the owner's rule (2026-11-30)

The owner rejected our code-drawn insects: "see how realistic the insects are, I want that level ... not our own
animated". The reference's subjects are realistic illustrations; ours come from real photos and plates instead:
public domain or CC0 only (owner's choice, 2026-11-30), e.g. Alex Wild's Insects Unlocked photos (UT Austin) on
Wikimedia Commons, and old natural-history plates. `scripts/cutout.py` removes the plain background (and a caption
bar), keeps thin legs and antennae, and can bake the print dot screen. The engine adds the motion. Code-drawn bodies
remain only for diagrams such as the x-ray panel. Check every licence before use and keep the credit next to the cutout.
Limits: a species may have no public-domain photo (no public-domain jewel wasp was found on 2026-11-30; the Commons
photos are CC BY-SA, which this rule does not allow), and a photo has one pose: motion comes from sliding, turning,
swaying and rigid parts (`dsPart`).

## Second reference: reference-ig-12 (snakebite explainer, same studio, 128 s)

Full-colour version of the same system ("more like paper type animations", owner): photoreal cutouts (legs, hands,
props: globe, wall clock, vial, eye model, marigold garland) on saturated painted walls (yellow, teal curtain, maroon,
night blue) with a strong spotlight vignette, and a paper overlay on every frame: the same crease at 0.625 W (measured
-7 / +12 brightness levels across it) and dark punch dots down the left. 27 cuts in 128 s; local motion 4.6% (more
than ig-11); 118 camera moves including whip pans of about 1500 px between scenes and slow pushes; diagonal golden
light-sweep transitions; cut-out puppet motion (a leg steps as one rigid piece, a hand swings a bunch of leaves).
Headline: cream first line #fff8ee and golden second line #fab325 (or red), Anton, soft glow, left 98, around y 280.
Kit: `dsWall`, `dsPaperOver`, `dsHeadGlow`, `dsWhip`, `dsSweep`, `dsCut`, `dsPart`.

## Open gaps (2026-11-30 study)

- Solved 2026-11-30: real subjects via cutout.py; x-ray panel, stopwatch, day counter, magnifier, microscope, vial built.
- Still open: legs that walk (a photo has one pose; needs part splits per image or several photos), an anatomy
  cutaway window on a real limb (ig-12 "WHEN VENOM GETS IN"), and narration-timed full episodes in both looks.
