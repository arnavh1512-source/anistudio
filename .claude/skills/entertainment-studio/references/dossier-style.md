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
| Picture motion | local motion 1.8%, 46 slow camera pushes | slow push on the page (about 0.6% per second) |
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

1. One page per idea. The camera rests and pushes slowly; cut only when the idea changes (5-6 s typical).
2. The headline is the narration's key phrase, two to four words, with one red word. It changes on the spoken word.
3. Every claim gets a physical object on the page: a tag, a checklist, a terminal, a stamp, a measured ruler.
4. Red is the only accent colour, and it always means a mark made by hand: an answer, a correction, a warning.
5. Subjects look like illustrations, not icons: halftone shading, ink outline, soft shadow.
6. Scale: headlines about 150-190 px on 1080 x 1920; tags 40 px type; checklist items 66 px.

## Open gaps (2026-11-30 study)

- Our subjects are drawn in code and read as simplified engravings. The reference's insects are far more detailed and
  realistic. Closing this needs detailed hand-drawn layers, or images we are allowed to use.
- Not built yet: the black x-ray anatomy panel, the stopwatch, the day counter, and the magnifying-glass reveal.
