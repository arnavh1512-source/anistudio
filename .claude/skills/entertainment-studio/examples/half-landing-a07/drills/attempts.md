# Bass Drop drill attempts (groove)

Owner rule: at most three rendered attempts per move, then escalate. Media is in the ignored
`studio-output/learn/bassdrop-drills/ws/`.

| Attempt | What changed | Media (SHA-256) | Result |
|---|---|---|---|
| 1 | CMU 15_04 beat-locked + a beat layer | earlier session (log in PR #24 history) | Too subtle: knees move 0.15 m |
| 2 | Bigger beat layer; goalkeeper stance | earlier session | Goalkeeper read as "zombie" / "head scratch" |
| 3 | Numbers nudged (drop 7 % to 12 %, pop ×1.4) | not rendered (owner paused drills) | — |
| 4 | Hand-posed, no capture (Illusion of Life study): hips first, head 3 frames late, two speeds (hips every beat, arms every 2nd), asymmetric arms, hip arc, heel pop, snap into each beat; pose test + on-thud + 4-frame lead | D01 pose test `46addbf3…`, D02 on the thud `16fb872f…`, D03 4 frames early `39b5d855…` | See below |

## Attempt 4: measured, and my review (not a verdict; the owner judges)

- **Sync (measured on the rendered clips, head-top lowest point, 4.2-6.6 s):** D02 lowest on the thud frames
  (18, 36, 54); D03 lowest 4 frames before each thud (14, 32, 50, 68). Both as designed. Which reads in sync is the
  owner's call; I can't watch or listen.
- **What improved:** the drop is now clearly visible (head travels ~25 % of the frame height between rise and drop);
  sharp drop and slower rise read as different speeds in the frame strip.
- **What still fails (my frame review, with the book's reasons):**
  1. **Staging.** He is in profile, so the side-to-side hip sway becomes a forward-and-back motion and the split feet
     read as a walking stride. A groove's main idea (hips swinging to the beat) isn't visible in this silhouette
     (ch. 3 staging: silhouette; ch. 9: one quick look). Fix: stage the groove facing the camera (3/4 front), knees
     bending outward, sway in the screen plane.
  2. **The goalkeeper still reads as a zombie walk:** both arms forward at chest height in profile. The arms differ in
     bend, but the silhouette is still "two arms reaching forward" (twins in silhouette). Fix: facing camera, arms out
     to the sides, low and wide.
  3. **Locked straight legs at the top of the rise** look stiff (ch. 3 intro: straights against curves, not both
     straight); the overshoot pulls the legs to full length. Fix: smaller overshoot, keep a knee bend.
  4. **The head tipped back ("lost in it") barely shows** at this size.

Three rendered attempts reached: stopped for the owner's direction before attempt 5.

**Owner feedback (2026-12-03), on the take `4a68d985…` (with the guide thuds):** "I like the way he dancing."
Recorded as owner feedback on the drill, not mastery or production approval. The groove's motion design (attempt 4)
is kept as the basis for r10. Still open: which sync reads right (on the thud or 4 frames early), and my own notes
above (profile staging, the goalkeeper silhouette, locked legs at the top of the rise), which the owner has not ruled on.

**Owner choice (2026-12-03):** "I liked the mid part more than the other two", i.e. D02, **the extreme on the thud
(lead 0)**, over the pose test and the 4-frame lead. r10 uses lead 0. Owner asked for the two small fixes (a knee bend
kept at the top of the rise; head tipped further back): code edited, not yet rendered.

**Attempt 4b (owner's small fixes, on-thud only):** clip `bca1d0b1…`, with guide thuds `ef242905…`. Measured: lowest
point on the thud frames (18, 36, 54 from 4.2 s). Frame review: the knees now keep a bend at the top of the rise (fixed).
The head is tipped further back in the code, but it barely shows: the head is a plain circle, so only the hair tuft
turns. Making "eyes shut, lost in it" read would need a face cue (for example closed-eye lines) or a bigger body lean
back; not done, owner to decide.

# Get up from the floor

Posed in angle space (hips, thighs, shins, torso as angles, so limbs travel on arcs); feet lock to the floor once
planted; hips lead (knees pull in first), the head comes last; the idea first, as a head-and-shoulders pop with the
body still (an expression change before a move, not during it).

| Attempt | Change | Clip (SHA-256) | My frame review |
|---|---|---|---|
| 1 | first pass | `D01-13ba97e53840` `33a44f07…` | head runs off the left edge while lying; the idea pop barely shows |
| 2 | moved right; head and shoulders lift on the idea | `D01-433f5b347f93` `a951b909…` | idea now reads; arms point past the head while lying (arm angle bug when the torso is horizontal) |
| 3 | arm angles relative to the torso (get-up only; the groove is unchanged) | `D01-8aa5d0aff507` `bb62f145…` | arms lie along the body; sequence reads: lying, idea pop, hold, knees in, sit up on the hands, crouch, rise with a small stretch, settle. Weak spots: in the crouch the arms hang down rather than reaching forward for balance, and the settle is quite still (a moving hold, but small) |

Three attempts reached: stopped for the owner.

**Owner feedback (2026-12-03) on get-up attempt 3 (`bb62f145…`):** "Nice." Kept as the basis for r10 (not mastery or
production approval).

# Goalkeeper stance

He looks up at the jar first (thought before action), dips with the arms back, hops, lands wide with a squash, the
arms arrive after the hips, then a "ready" moving hold (small bounces, a weight shift). The bass keeps thudding.

| Attempt | Change | Clip (SHA-256) | My frame review |
|---|---|---|---|
| 1 | near arm high, far arm low | `D01-26d5127b995b` `acf37f23…` | stance reads; one arm up and one low could read as a wave |
| 2 | both hands up-forward at different heights; deeper; more lean | `D01-e9b45a9a2bc4` `5c28c9f4…` | reads "ready", but two arms reaching forward risks the zombie silhouette again |
| 3 | hands overhead for a high ball: near arm nearly straight up, far arm bent by the head | `D01-1b39facd2715` `6091690b…` | distinct silhouette: low, seat back, hands up, waiting for something from above. Risks: could read as "hands up" (surrender) out of context; the eyes-up look doesn't show on the plain head. For r10: the groove's own goalkeeper stage still uses the older pose and must be switched to this one |

Three attempts reached: stopped for the owner.

**Owner feedback (2026-12-03) on goalkeeper attempt 3:** "Nice." Kept as the basis for r10.

# Freeze

Two beats of groove, the bass cuts after the thud at 1.2 s, he drops onto the beat that never comes (1.8 s) and freezes
there. Moving hold: head and chest stop dead, the arms carry on a few frames and settle; a small drift; then one change at a
time, each under 1.7 s: look up, brace (with a tension stagger), nothing, a shrug that starts, half-stops and finishes,
the start of a turn away.

| Attempt | Change | Clip (SHA-256) | My frame review |
|---|---|---|---|
| 1 | first pass | `D01-87095b7a5b9a` `fb26455e…` | the frozen pose is just the groove's crouch (doesn't read as "caught"); look up, brace and turn too small |
| 2 | caught-mid-dance shape (near arm high, far arm back, a heel up, head back); look up with the upper body; hands over the head on the brace; bigger turn | `D01-42dbdb5c0b3f` `0abe9049…` | freeze, brace (hands over the head) and shrug read clearly. Weak: the turn away reads more as leaning back than turning; the half-stop in the shrug is short. One attempt left |

**Owner feedback (2026-12-03) on freeze attempt 2:** "Greattt." Kept as the basis for r10.

# Look at the wall, and the bow

Staging for r10: the venue wall is screen right, with the stove (pot) and the shelf on that side. The plain head can't show
a look, so each look is a whole-upper-body attitude reached in a quick move and held (down = lean in, up = lean back,
level = upright). Look: turned away, the plop makes him start, a turn (mirrored through a squashed frame), then pot, shelf,
wall, and a small nod in toward the wall. Bow: up a little with one hand to the chest and the other behind the back,
bow from the hips, held, rise; the wall's polite thud (a tiny jolt and a puff of dust); a small surprised lift; a satisfied nod.

| Attempt | Change | Clips (SHA-256) | My frame review |
|---|---|---|---|
| 1 | first pass | look `D01-a060c2410c43` `b3041922…`, bow `D02-7257a8a2b1e4` `68b67bc7…` | framed too tight: the bow's head goes into the stove; the shelf is cut off |
| 2 | wider framing; the stove moved clear | look `D01-c2c0a5fad83c` `a34f1375…`, bow `D02-a044b73bf740` `66cfab9d…` | both read: three distinct looks with holds; a courtly bow. Weak: in this wide shot he is small; "the wall" as a target only reads once the wall has thudded at him earlier in the film; the reaction to the polite thud is small |
