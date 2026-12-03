// A07 "Bass Drop" drills (script r3): the new moves practised on their own, in the A07 look (curved limbs, dust).
// The venue's kick is 100 BPM: one beat = 0.6 s = 18 frames.
//
// Groove attempt 4 (after the full Illusion of Life study, docs/ILLUSION_OF_LIFE_STUDY.md). Attempts 1-3 layered a beat on
// top of CMU capture and read weak; the book's diagnosis: copied live action loses the illusion of life, and small nudges
// don't fix it ("never make a small change"). So this groove is hand-posed, pose to pose, with no capture underneath:
//   - every move starts at the hips (drop), whips up through the chest, the head arrives last (about 3 frames late);
//   - two speeds in one body (Donald's fighting pose): hips and knees on every beat, arms on every second beat, and the two
//     arms do different things (no twins);
//   - the hips trace an arc: down at the sides on the beat, up through the middle between beats, with the weight and the
//     pelvis shifting side to side, and the free heel popping on each drop;
//   - per beat: snap down into the extreme (accelerating), a short hold near it, a slower rise with an overshoot, then the
//     next snap (texture: sharp drop, smooth rise);
//   - stages: goalkeeper stance (asymmetric), head only, plus shoulders, then the full groove with the head tipped back.
// args.lead = frames the extreme comes before each thud (the studio's "picture ahead of sound": 0 or 4 at 30 fps).
// args.poses = true: a pose test (only the key poses, each held until the next key, no inbetweens).
const BEAT = .6, T_HEAD = 1.2, T_SH = 2.4, T_FULL = 3.6;
const F = 1, X0 = 0;                                                   // he faces +x; stage centre
const SK = { spine: 63.5, c2n: 54.8, n2h: 47.2, ua: 90.2, fa: 77.8, th: 132.9, sh: 113.3 };   // bone lengths from CMU 86_01 (same figure as r9C)
const HIP_H = 256, AN_H = 22, FOOT = 26, STANCE = 62;
const beatK = t => { if (t < 0) return 0; const u = t % BEAT; return u < .033 ? u / .033 : Math.exp(-(u - .033) / .11) };   // the thud's visible jolt
const ease = k => k * k * (3 - 2 * k);
// one beat of the hip drop, u = time since the extreme (0 .. BEAT): 1 = all the way down, negative = up past neutral
const DROP_KEYS = [[0, 1], [.1, .85], [.38, -.1], [.47, -.05], [.6, 1]];   // owner fix: a smaller overshoot, so the legs keep a bend at the top
function dropAt(u) { u = ((u % BEAT) + BEAT) % BEAT; for (let i = 0; i < DROP_KEYS.length - 1; i++) { const [a, va] = DROP_KEYS[i], [b, vb] = DROP_KEYS[i + 1];
    if (u <= b) { const k = (u - a) / (b - a), e = i === DROP_KEYS.length - 2 ? k * k * k : ease(k); return va + (vb - va) * e } } return 1 }   // the last segment accelerates: a snap into the beat
const dirUp = a => [Math.sin(a), -Math.cos(a)], dirDown = a => [F * Math.sin(a), Math.cos(a)];
const add = (p, d, l) => [p[0] + d[0] * l, p[1] + d[1] * l];
// two-bone leg from the hip to the ankle, knee forward (toward F); if the leg can't reach, the heel lifts toward the hip
function leg(H, A) { let dx = A[0] - H[0], dy = A[1] - H[1], d = Math.hypot(dx, dy); const Lm = SK.th + SK.sh - 1;
  if (d > Lm) { A = [H[0] + dx * Lm / d, H[1] + dy * Lm / d]; dx = A[0] - H[0]; dy = A[1] - H[1]; d = Lm }
  const a = Math.atan2(dy, dx), c = Math.max(-1, Math.min(1, (SK.th * SK.th + d * d - SK.sh * SK.sh) / (2 * SK.th * d))), b = Math.acos(c);
  const k1 = [H[0] + Math.cos(a + b) * SK.th, H[1] + Math.sin(a + b) * SK.th], k2 = [H[0] + Math.cos(a - b) * SK.th, H[1] + Math.sin(a - b) * SK.th];
  return { kn: (k1[0] - k2[0]) * F > 0 ? k1 : k2, an: A } }
// a pose from parameters: hx, hy (hips: px, + = down), lean (forward, rad), roll (sideways, screen plane), bend (chest), nod (head,
// + = down), heelR/heelL (px), stanceR/stanceL (foot x offsets), arm{R,L}: { s: shoulder swing from hanging (+ = forward/up), e: elbow bend }
function build(p) { const hip = [X0 + p.hx, G - HIP_H + p.hy], aT = F * p.lean + p.roll;
  const chest = add(hip, dirUp(aT), SK.spine), neck = add(chest, dirUp(aT + F * p.bend), SK.c2n), head = add(neck, dirUp(aT + F * (p.bend + p.nod)), SK.n2h);
  const S = [chest[0] + (neck[0] - chest[0]) * .9, chest[1] + (neck[1] - chest[1]) * .9], J = { hip, chest, neck, head };
  for (const s of ['R', 'L']) { const A = p['arm' + s], el = add(S, dirDown(A.s + aT * F), SK.ua), ha = add(el, dirDown(A.s + A.e + aT * F), SK.fa);
    const z = s === 'R' ? 30 : 10; J['sh' + s] = [S[0], S[1], z]; J['el' + s] = [...el, z]; J['ha' + s] = [...ha, z] }
  for (const s of ['R', 'L']) { const fx = X0 + p['stance' + s], lift = p['heel' + s], to = [fx + F * FOOT, G - 7];
    const an0 = [fx - F * lift * .35, G - AN_H - lift], L = leg(hip, an0), z = s === 'R' ? 30 : 10;
    J['hip' + s] = [hip[0], hip[1], z]; J['kn' + s] = [...L.kn, z]; J['an' + s] = [...L.an, z]; J['to' + s] = [...to, z] }   // the toe stays planted
  for (const n of ['hip', 'chest', 'neck', 'head']) J[n] = [...J[n], 20]; return J }
const pmix = (a, b, k) => typeof a === 'number' ? a + (b - a) * k : Object.fromEntries(Object.keys(a).map(n => [n, pmix(a[n], b[n], k)]));
// the goalkeeper stance: low and wide, weight forward, eyes on the shelf; the arms differ (the near arm reaches, the far arm
// guards at the chest), one knee deeper than the other: no twins
const GOALIE = { hx: 0, hy: 46, lean: .22, roll: -.04, bend: .05, nod: -.42, heelR: 0, heelL: 0, stanceR: 68, stanceL: -58,
  armR: { s: 1.15, e: .35 }, armL: { s: .55, e: 1.25 } };
const LOOSE = { hx: 0, hy: 14, lean: .05, roll: 0, bend: .02, nod: -.18, heelR: 0, heelL: 0, stanceR: 68, stanceL: -58,
  armR: { s: .25, e: .55 }, armL: { s: .15, e: 1.05 } };
// the groove at time tt (tt = t + lead, so the extreme lands lead frames before the thud), with stage weights
function grooveParams(t, lead) { const tt = t + lead, n = Math.floor(tt / BEAT + 1e-6), u = tt - n * BEAT, ph = Math.PI * tt / BEAT;
  const sHead = ease(Math.min(1, Math.max(0, (t - T_HEAD + .15) / .3))), sSh = ease(Math.min(1, Math.max(0, (t - T_SH + .15) / .3))),
        sFull = ease(Math.min(1, Math.max(0, (t - T_FULL + .15) / .45))), base = pmix(GOALIE, LOOSE, sSh * .6 + sFull * .4);
  const p = JSON.parse(JSON.stringify(base)), d = dropAt(u), dh = dropAt(u - .1), side = Math.cos(ph);   // dh: the head's drop, 3 frames late (the whip)
  p.nod += .26 * dh * sHead - .42 * sFull;   // owner fix: tipped further back                                       // head bob from stage 1; tipped back, lost in it, in the full groove
  p.roll += -.11 * side * sSh; p.bend += .1 * dropAt(u - .05) * sSh;            // shoulders counter the hips; the chest follows the hips 1-2 frames late
  p.hy += (14 * d * sSh) + (62 * d * sFull);                                     // knees: a little with the shoulders, the full 12 % drop in the groove
  p.hx += 26 * side * sFull; p.lean += .14 * d * sFull;                           // weight side to side on the beat, through the middle on the rise (an arc)
  const free = side > 0 ? 'L' : 'R', pop = Math.sin(Math.PI * Math.min(1, Math.max(0, u / .3)));
  p['heel' + free] += 30 * pop * sFull;                                         // the free heel pops on each drop
  const a2 = Math.sin(ph - .35), arm = sSh * .45 + sFull * .55;                 // arms on half time, 2-3 frames behind the hips
  p.armR = { s: pmix(base.armR.s, .45 + .75 * a2, arm), e: pmix(base.armR.e, .55 + .35 * (1 - a2), arm) };   // near arm: a big pendulum swing
  p.armL = { s: pmix(base.armL.s, .35 - .4 * a2, arm), e: pmix(base.armL.e, 1.45 + .2 * a2, arm) };          // far arm: bent, pumping against it
  return p }
const groovePose = (t, lead) => build(grooveParams(t, lead));
const KEY_OFFS = [0, .1, .38, .47];                                              // the key poses inside each beat (see DROP_KEYS)
function poseTestT(t, lead) { const tt = t + lead, n = Math.floor(tt / BEAT + 1e-6), u = tt - n * BEAT; let k = 0;
  for (let i = 0; i < KEY_OFFS.length; i++) if (u + 1e-6 >= KEY_OFFS[i]) k = i; return n * BEAT + KEY_OFFS[k] - lead }
function groove(t, args) { const lead = (args.lead || 0) / 30;
  if (args.poses) return groovePose(poseTestT(t, lead), lead);                   // pose test: keys only, held
  const J = groovePose(t, lead), S = springPose(tt => groovePose(tt, lead), t, { pre: .35, dt: 1 / 120 }), w = .45, out = {};   // loose hands and head: follow-through
  for (const n in J) out[n] = S[n] && /^(el|ha|head)/.test(n) ? [J[n][0] + (S[n][0] - J[n][0]) * w, J[n][1] + (S[n][1] - J[n][1]) * w, J[n][2]] : J[n]; return out }

function drillSet(t, b) { const L = ASSET('HL-LOC-KITCHEN'), sx = 3 * b;   // the wall thuds: everything behind him jolts on the beat
  x.save(); x.translate(sx, 0);
  x.fillStyle = L.wall; x.fillRect(-3000, -3000, 7000, 3000 + G); x.fillStyle = L.tile; x.fillRect(-3000, G - 520, 7000, 230);
  x.fillStyle = 'rgba(40,30,20,' + (.10 * b).toFixed(3) + ')'; x.fillRect(-3000, -3000, 7000, 3000 + G);
  x.restore(); x.fillStyle = L.floor; x.fillRect(-3000, G, 7000, 2000); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(-3000, G, 7000, 6) }


// ---- Get up from the floor (attempt 1). Keys in angle space, so every limb moves on an arc (ch. 3: arcs); the hips lead
// (ch. 4: actions start with the hips), the head comes last; the idea lands first, as a quick head pop with the body still
// (ch. 3/16: change the expression before or after a move, never during); the feet lock to the floor once planted.
function build2(p) { const hip = [p.hx, G - p.hh], aT = p.aT;
  const chest = add(hip, dirUp(aT), SK.spine), neck = add(chest, dirUp(aT + p.bend), SK.c2n), head = add(neck, dirUp(aT + p.bend + p.nod), SK.n2h);
  const S = [chest[0] + (neck[0] - chest[0]) * .9, chest[1] + (neck[1] - chest[1]) * .9]; let J = { hip: [...hip, 20], chest: [...chest, 20], neck: [...neck, 20], head: [...head, 20] };
  for (const s of ['R', 'L']) { const A = p['arm' + s], hang = a => [-Math.sin(aT - a), Math.cos(aT - a)], el = add(S, hang(A.s), SK.ua), ha = add(el, hang(A.s + A.e), SK.fa), z = s === 'R' ? 30 : 10;   // arm angles relative to the torso (hanging along it = 0), right when he lies down too
    J['sh' + s] = [S[0], S[1], z]; J['el' + s] = [...el, z]; J['ha' + s] = [...ha, z] }
  for (const s of ['R', 'L']) { const g = p['leg' + s], z = s === 'R' ? 30 : 10, kn = add(hip, dirDown(g.t), SK.th); let an = add(kn, dirDown(g.t + g.k), SK.sh), knee = kn;
    const lock = p['lock' + s]; if (lock && lock.w > 0) { const tgt = [mixv(an[0], lock.x, lock.w), mixv(an[1], G - AN_H, lock.w)], L = leg2(hip, tgt); knee = L.kn; an = L.an }
    const a = Math.atan2(an[0] - knee[0], an[1] - knee[1]), toFk = [an[0] + Math.cos(a) * FOOT, an[1] - Math.sin(a) * FOOT], to = lock && lock.w > 0 ? [mixv(toFk[0], an[0] + FOOT, lock.w), mixv(toFk[1], G - 7, lock.w)] : toFk;
    J['hip' + s] = [hip[0], hip[1], z]; J['kn' + s] = [...knee, z]; J['an' + s] = [...an, z]; J['to' + s] = [...to, z] }
  for (const s of ['R', 'L']) { const h = p['hand' + s]; if (h && h.w > 0) J = armTo(J, s, [h.x, G - 8], h.w, -1) } return J }
// two-bone leg, knee up-and-forward (works sitting and standing)
function leg2(H, A) { let dx = A[0] - H[0], dy = A[1] - H[1], d = Math.hypot(dx, dy); const Lm = SK.th + SK.sh - 1; if (d > Lm) { A = [H[0] + dx * Lm / d, H[1] + dy * Lm / d]; dx = A[0] - H[0]; dy = A[1] - H[1]; d = Lm }
  const a = Math.atan2(dy, dx), c = Math.max(-1, Math.min(1, (SK.th * SK.th + d * d - SK.sh * SK.sh) / (2 * SK.th * d))), b = Math.acos(c);
  const k1 = [H[0] + Math.cos(a + b) * SK.th, H[1] + Math.sin(a + b) * SK.th], k2 = [H[0] + Math.cos(a - b) * SK.th, H[1] + Math.sin(a - b) * SK.th], sc = k => F * k[0] - k[1];
  return { kn: sc(k1) > sc(k2) ? k1 : k2, an: A } }
const FX = X0 + 40;                                                     // where the feet plant
const GU_KEYS = [   // [time, pose] ; arms s/e relative to the torso; legs t (thigh from hanging, + forward), k (knee)
  [0, { hx: X0 - 70, hh: 16, aT: -1.52, bend: 0, nod: .05, armR: { s: .35, e: .1 }, armL: { s: .2, e: .2 }, legR: { t: 1.5, k: 0 }, legL: { t: 1.45, k: -.15 } }],
  [.45, { hx: X0 - 70, hh: 16, aT: -1.52, bend: 0, nod: .05, armR: { s: .35, e: .1 }, armL: { s: .2, e: .2 }, legR: { t: 1.5, k: 0 }, legL: { t: 1.45, k: -.15 } }],
  [.55, { hx: X0 - 70, hh: 16, aT: -1.5, bend: .5, nod: .45, armR: { s: .35, e: .1 }, armL: { s: .2, e: .2 }, legR: { t: 1.5, k: 0 }, legL: { t: 1.45, k: -.15 } }],   // the idea: head pops up, body still
  [1.0, { hx: X0 - 70, hh: 16, aT: -1.5, bend: .46, nod: .42, armR: { s: .35, e: .1 }, armL: { s: .2, e: .2 }, legR: { t: 1.5, k: 0 }, legL: { t: 1.45, k: -.15 } }],     // hold on the idea
  [1.3, { hx: X0 - 60, hh: 18, aT: -1.35, bend: .15, nod: .4, armR: { s: -.6, e: .3 }, armL: { s: -.5, e: .2 }, legR: { t: 2.3, k: -2.2 }, legL: { t: 2.2, k: -2.1 } }],  // hips first: knees pull in
  [1.65, { hx: X0 - 30, hh: 30, aT: -.45, bend: .2, nod: .15, armR: { s: -.9, e: .1 }, armL: { s: -.8, e: .2 }, legR: { t: 2.2, k: -2.4 }, legL: { t: 2.1, k: -2.3 } }], // sit up on the hands
  [2.0, { hx: X0 + 10, hh: 120, aT: .75, bend: .25, nod: .25, armR: { s: 1.0, e: .3 }, armL: { s: .7, e: .6 }, legR: { t: 1.9, k: -2.5 }, legL: { t: 1.8, k: -2.4 } }],   // rock forward over the feet (a deep crouch)
  [2.35, { hx: X0 + 34, hh: 262, aT: -.06, bend: -.04, nod: -.12, armR: { s: .35, e: .25 }, armL: { s: .15, e: .5 }, legR: { t: 0, k: 0 }, legL: { t: 0, k: 0 } }],     // up, a little past (stretch)
  [2.6, { hx: X0 + 38, hh: 250, aT: .04, bend: .03, nod: .05, armR: { s: .12, e: .35 }, armL: { s: .08, e: .5 }, legR: { t: 0, k: 0 }, legL: { t: 0, k: 0 } }],       // settle
  [3.0, { hx: X0 + 38, hh: 251, aT: .05, bend: .04, nod: .02, armR: { s: .12, e: .38 }, armL: { s: .1, e: .52 }, legR: { t: 0, k: 0 }, legL: { t: 0, k: 0 } }]];      // moving hold
function getupPose(t) { let i = 0; while (i < GU_KEYS.length - 2 && t > GU_KEYS[i + 1][0]) i++; const [ta, A] = GU_KEYS[i], [tb, B] = GU_KEYS[i + 1];
  let k = Math.max(0, Math.min(1, (t - ta) / (tb - ta))); k = i === 1 ? k * k * (3 - 2 * k) * (1 + .15 * Math.sin(Math.PI * k)) : ease(k);   // the idea pops with a small overshoot
  const p = pmix(A, B, k), wl = ease(Math.max(0, Math.min(1, (t - 1.15) / .3)));
  p.lockR = { x: FX + 14, w: wl }; p.lockL = { x: FX - 14, w: wl };                        // feet plant as the knees come in, then stay put
  const wh = Math.max(0, Math.min(1, (t - 1.25) / .2)) * (1 - Math.max(0, Math.min(1, (t - 1.8) / .2)));
  p.handR = { x: p.hx - 70, w: wh }; p.handL = { x: p.hx - 50, w: wh };                    // hands push on the floor behind him to sit up
  return build2(p) }


// ---- Goalkeeper stance (attempt 3: hands up overhead for a high ball, the near arm nearly straight, the far arm bent by the head; low and leaning). Profile staging, so the silhouette has to say "keeper": low, wide split stance,
// seat back, chest forward, eyes up on the jar; the arms clearly different (no twins): the near arm high and open toward
// the shelf, the far arm low and forward. He thinks first (looks up), dips, hops and lands wide with a squash, the arms
// arrive a beat after the hips (overlap), then a "ready" moving hold with small bounces (never a dead stop).
const GK_KEYS = [
  [0, { hx: FX, hh: 251, aT: .05, bend: .04, nod: .02, armR: { s: .12, e: .38 }, armL: { s: .1, e: .52 }, legR: { t: 0, k: 0 }, legL: { t: 0, k: 0 }, lxR: FX + 14, lxL: FX - 14, lw: 1 }],
  [.35, { hx: FX, hh: 251, aT: .04, bend: -.02, nod: -.5, armR: { s: .12, e: .38 }, armL: { s: .1, e: .52 }, legR: { t: 0, k: 0 }, legL: { t: 0, k: 0 }, lxR: FX + 14, lxL: FX - 14, lw: 1 }],   // looks up at the jar first
  [.62, { hx: FX, hh: 212, aT: .22, bend: .06, nod: -.32, armR: { s: -.55, e: .4 }, armL: { s: -.45, e: .5 }, legR: { t: 0, k: 0 }, legL: { t: 0, k: 0 }, lxR: FX + 14, lxL: FX - 14, lw: 1 }],  // dip, arms back (anticipation)
  [.76, { hx: FX + 2, hh: 268, aT: .1, bend: 0, nod: -.35, armR: { s: .6, e: .3 }, armL: { s: .4, e: .4 }, legR: { t: .05, k: -.1 }, legL: { t: -.05, k: -.1 }, lxR: FX + 14, lxL: FX - 14, lw: .7 }],
  [.84, { hx: FX + 4, hh: 285, aT: .14, bend: 0, nod: -.4, armR: { s: 1.4, e: .3 }, armL: { s: .6, e: .5 }, legR: { t: .45, k: -.8 }, legL: { t: -.25, k: -.9 }, lxR: FX + 40, lxL: FX - 30, lw: 0 }],      // in the air, legs opening
  [.95, { hx: FX + 5, hh: 180, aT: .38, bend: .06, nod: -.48, armR: { s: 2.3, e: .25 }, armL: { s: 1.8, e: .8 }, legR: { t: .4, k: -.6 }, legL: { t: -.3, k: -.6 }, lxR: FX + 72, lxL: FX - 62, lw: 1 }],   // lands wide
  [1.06, { hx: FX + 5, hh: 140, aT: .55, bend: .1, nod: -.58, armR: { s: 2.85, e: .15 }, armL: { s: 2.3, e: 1.0 }, legR: { t: .4, k: -.6 }, legL: { t: -.3, k: -.6 }, lxR: FX + 72, lxL: FX - 62, lw: 1 }], // squash; arms arrive
  [1.3, { hx: FX + 5, hh: 160, aT: .46, bend: .07, nod: -.5, armR: { s: 3.0, e: .1 }, armL: { s: 2.45, e: .9 }, legR: { t: .4, k: -.6 }, legL: { t: -.3, k: -.6 }, lxR: FX + 72, lxL: FX - 62, lw: 1 }], // rebound
  [1.55, { hx: FX + 5, hh: 153, aT: .5, bend: .08, nod: -.52, armR: { s: 2.95, e: .12 }, armL: { s: 2.4, e: .95 }, legR: { t: .4, k: -.6 }, legL: { t: -.3, k: -.6 }, lxR: FX + 72, lxL: FX - 62, lw: 1 }],
  [3.0, { hx: FX + 3, hh: 150, aT: .52, bend: .09, nod: -.5, armR: { s: 2.93, e: .13 }, armL: { s: 2.38, e: .97 }, legR: { t: .4, k: -.6 }, legL: { t: -.3, k: -.6 }, lxR: FX + 72, lxL: FX - 62, lw: 1 }]];
function keyed(keys, t) { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const [ta, A] = keys[i], [tb, B] = keys[i + 1];
  return pmix(A, B, ease(Math.max(0, Math.min(1, (t - ta) / (tb - ta))))) }
function goaliePose(t) { const p = keyed(GK_KEYS, t), r = Math.max(0, t - 1.6);
  if (r > 0) { const b = Math.sin(2 * Math.PI * r / .55); p.hh += 6 * b; p.hx += 4 * Math.sin(2 * Math.PI * r / 1.1); p.nod += .04 * Math.sin(2 * Math.PI * r / .9 + 1) }   // ready: small bounces, a weight shift, eyes tracking
  p.lockR = { x: p.lxR, w: p.lw }; p.lockL = { x: p.lxL, w: p.lw }; return build2(p) }


// ---- Freeze (attempt 2: a caught-mid-dance shape; bigger look up; hands over the head on the brace; bigger turn away). Two beats of groove; the bass cuts after the thud at 1.2 s; at 1.8 s he drops onto the beat that
// never comes and freezes there (the comic freeze). Moving hold (ch. 3): head and chest stop dead, the arms overshoot and
// settle 3-6 frames later (follow-through 2), the pose drifts a little further over ~20 frames; then single small changes,
// each held under 1.7 s: a wary look up (slow, ~11 frames), a brace with a tension stagger (never the same position two
// frames running), nothing happens, a shrug that starts, half-stops and finishes (the nervous half gesture), the start of a turn away.
const FZ_CUT = 1.2, FZ_T = 1.8, FZ_G = 4.8;                               // FZ_G: a time inside the full groove, on a beat
const win = (t, a, b) => ease(Math.max(0, Math.min(1, (t - a) / (b - a))));
function freezeParams(t) { const FZ = (q, tt) => {                         // the frozen shape: caught mid-dance (near arm swung high, far arm back, a heel up, head back)
    const k = win(tt, FZ_T - .3, FZ_T); q.armR = { s: pmix(q.armR.s, 1.75, k), e: pmix(q.armR.e, .3, k) }; q.armL = { s: pmix(q.armL.s, -.45, k), e: pmix(q.armL.e, 1.5, k) };
    q.heelL += 28 * k; q.nod = pmix(q.nod, -.45, k); return q };
  if (t < FZ_T) return FZ(grooveParams(FZ_G + t, 0), t);
  const u = t - FZ_T, p = FZ(grooveParams(FZ_G + FZ_T, 0), FZ_T), ov = (1 - Math.exp(-u / .04)) * Math.exp(-u / .18);
  p.armR.s += .35 * ov; p.armL.s -= .25 * ov;                               // the arms carry on a few frames past the stop, then settle back
  const drift = win(t, FZ_T + .1, FZ_T + .75); p.hy += 6 * drift; p.lean += .04 * drift;
  const lk = win(t, 2.35, 2.72); p.nod -= .35 * lk; p.lean -= .2 * lk;       // eyes up at the jar: the whole upper body tips back, slow and wary
  const br = win(t, 2.95, 3.08) * (1 - win(t, 4.15, 4.35));                 // the brace: sink, hands over the head
  p.hy += 28 * br; p.lean += .25 * br; p.heelL *= 1 - br;
  p.armR = { s: pmix(p.armR.s, 2.6, br), e: pmix(p.armR.e, 1.3, br) }; p.armL = { s: pmix(p.armL.s, 2.4, br), e: pmix(p.armL.e, 1.5, br) };
  if (br > .5 && t < 3.95) { const f = Math.round(t * 30); p.hx += (f % 2 ? 2 : -2) * br; p.hy += (f % 3 - 1) * 1.5 * br }   // tension stagger
  const sh = .55 * win(t, 4.3, 4.42) + .45 * win(t, 4.6, 4.75);             // the shrug: start, half-stop, finish
  p.hy -= 26 * sh; p.armR = { s: pmix(p.armR.s, .55, sh), e: pmix(p.armR.e, 1.65, sh) }; p.armL = { s: pmix(p.armL.s, .45, sh), e: pmix(p.armL.e, 1.75, sh) };
  p.nod += .3 * sh; p.bend -= .08 * sh * (1 - win(t, 4.85, 5.0));
  const tw = win(t, 4.95, 5.4); p.hx -= 80 * tw; p.lean -= .25 * tw; p.nod += .2 * tw;   // the start of a turn away, head down
  return p }


// ---- Look at the wall, and the bow (attempt 2: wider framing; the stove moved clear of the bow). Staging (kept for r10): the venue wall is screen right; the shelf and the
// stove with the pot are on that side; he starts turned away (facing left). The plain head can't show where he looks, so each
// look is a whole-upper-body attitude (down = lean in, up = lean back), reached in a quick hop and held (ch. 16 and the
// Pluto notes: clear moves with a definite pause at each end). The turn is a mirror through a squashed front-ish frame.
const ST = { hx: X0, hh: 251, aT: .05, bend: .04, nod: .02, armR: { s: .12, e: .38 }, armL: { s: .1, e: .52 }, legR: { t: 0, k: 0 }, legL: { t: 0, k: 0 } };
const P2 = o => Object.assign(JSON.parse(JSON.stringify(ST)), o);
const LW_KEYS = [[0, P2({ aT: .12, bend: .1, nod: .15, hh: 247 })], [.32, P2({ aT: .12, bend: .1, nod: .15, hh: 247 })],   // turned away, a little slumped
  [.42, P2({ hh: 258, aT: -.08, nod: -.1, armR: { s: .5, e: .5 }, armL: { s: .4, e: .6 } })],                             // the plop: a small take
  [.5, P2({ hh: 238, aT: .1 })], [.62, P2({ hh: 244, aT: .2, nod: .35 })],                                                 // turn (mirror at .56)
  [.72, P2({ aT: .42, bend: .12, nod: .5, hh: 240 })], [1.3, P2({ aT: .44, bend: .13, nod: .52, hh: 240 })],                // the pot (down, behind where he stood)
  [1.42, P2({ aT: -.28, bend: -.12, nod: -.45, hh: 254 })], [2.0, P2({ aT: -.3, bend: -.13, nod: -.47, hh: 254 })],         // the shelf (up)
  [2.12, P2({ aT: .04, bend: .0, nod: .02, hh: 251 })], [2.55, P2({ aT: .03, bend: .0, nod: .0, hh: 251 })],               // the wall (level), held
  [2.68, P2({ aT: .14, bend: .06, nod: .25, hh: 248 })], [3.2, P2({ aT: .12, bend: .05, nod: .2, hh: 248 })]];             // the penny drops: a small nod in toward the wall
const BW_KEYS = [[0, P2({})], [.4, P2({})],
  [.6, P2({ hh: 256, aT: -.06, armR: { s: .9, e: 1.9 }, armL: { s: -.7, e: 1.3 } })],                                       // up a little; hand to the chest, the other behind the back
  [1.0, P2({ hh: 248, aT: .95, bend: .1, nod: .35, armR: { s: .9, e: 1.9 }, armL: { s: -.9, e: 1.3 } })],                   // the bow, from the hips
  [1.6, P2({ hh: 247, aT: 1.0, bend: .12, nod: .38, armR: { s: .9, e: 1.95 }, armL: { s: -.92, e: 1.3 } })],                // held (drifts a touch deeper)
  [1.95, P2({ hh: 252, aT: .02, armR: { s: .5, e: 1.2 }, armL: { s: -.3, e: .9 } })], [2.15, P2({})],                       // rise
  [2.25, P2({ hh: 257, aT: -.06, nod: -.08 })], [2.45, P2({})],                                                              // the wall's polite thud (2.2): a small surprised lift
  [2.6, P2({ nod: .3, aT: .08 })], [2.75, P2({ nod: .02 })], [3.0, P2({ nod: .02 })]];                                       // a satisfied nod
function keyPose(keys, t, mirrorAt) { const p = keyed(keys, t); p.lockR = { x: X0 + 14, w: 1 }; p.lockL = { x: X0 - 14, w: 1 }; return build2(p) }
function props(t, plopAt) { x.save(); x.fillStyle = '#5d4a3a'; x.fillRect(X0 + 340, G - 300, 260, 300); x.fillStyle = '#2e2a28'; x.fillRect(X0 + 370, G - 340, 140, 44);   // stove + pot
  x.fillStyle = '#8a6a4a'; x.fillRect(X0 + 300, G - 760, 340, 18); x.restore();                                              // the shelf
  if (plopAt != null) burst(X0 + 440, G - 345, plopAt, t, { dur: .25, col: '#c58a3a' }) }

S.drills = (u, t, d, args) => { SHAKE = 0;
  if (args.move === 'lookwall' || args.move === 'bow') { const lw = args.move === 'lookwall', keys = lw ? LW_KEYS : BW_KEYS, pf = tt => keyPose(keys, tt);
    const P = pf(t), J = springPose(pf, t, { pre: .3, dt: 1 / 120 }), out = {}; for (const n in P) out[n] = /^(el|ha)/.test(n) && J[n] ? [mixv(P[n][0], J[n][0], .45), mixv(P[n][1], J[n][1], .45), P[n][2]] : P[n];
    const pol = !lw && t > 2.2 ? .35 * beatK(t - 2.2) : 0;                                          // the polite thud: a tiny jolt
    cam(X0 + 200, G - 440, 1.05); drillSet(t, pol); props(t, lw ? .32 : null); if (!lw && t > 2.2) dust(X0 + 470, G - 780, 2.2, t, { n: 2, spread: .2, dur: .4 });
    x.fillStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.ellipse(X0 + 5, G + 3, 120, 12, 0, 0, 7); x.fill();
    if (lw && t < .56) { x.save(); x.translate(2 * X0, 0); x.scale(-1, 1); dev(out); x.restore() } else dev(out); return }
  if (args.move === 'freeze') { const P = build(freezeParams(t)), J = springPose(tt => build(freezeParams(tt)), t, { pre: .3, dt: 1 / 120 }), out = {}, live = t < FZ_CUT + .3, b = live ? beatK(t) : 0;
    for (const n in P) out[n] = /^(el|ha)/.test(n) && J[n] ? [mixv(P[n][0], J[n][0], .45), mixv(P[n][1], J[n][1], .45), P[n][2]] : P[n];
    cam(X0, G - 330, 1.85); drillSet(t, b); const k = Math.floor(t / BEAT + 1e-6) * BEAT; if (k <= FZ_CUT) dust(X0 - 60 + 120 * fxRand(k), G - 470, k, t, { n: 5, spread: .4, dur: .5 });
    x.fillStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.ellipse(X0 + 5, G + 3, 150, 12, 0, 0, 7); x.fill(); dev(out); return }
  if (args.move === 'goalie') { const P = goaliePose(t), J = springPose(goaliePose, t, { pre: .3, dt: 1 / 120 }), out = {}, b = beatK(t);
    for (const n in P) out[n] = /^(el|ha|head)/.test(n) && J[n] ? [mixv(P[n][0], J[n][0], .45), mixv(P[n][1], J[n][1], .45), P[n][2]] : P[n];
    cam(FX, G - 300, 1.7); drillSet(t, b); const k = Math.floor(t / BEAT + 1e-6) * BEAT; dust(FX - 60 + 120 * fxRand(k), G - 470, k, t, { n: 5, spread: .4, dur: .5 });
    x.fillStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.ellipse(out.hip[0], G + 3, 160, 12, 0, 0, 7); x.fill(); dev(out); return }
  if (args.move === 'getup') { const J = springPose(getupPose, t, { pre: .3, dt: 1 / 120 }), P = getupPose(t), out = {};
    for (const n in P) out[n] = /^(el|ha|head)/.test(n) && J[n] ? [mixv(P[n][0], J[n][0], .4), mixv(P[n][1], J[n][1], .4), P[n][2]] : P[n];
    cam(X0 - 40, G - 300, 1.45); drillSet(t, 0); x.fillStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.ellipse(out.hip[0], G + 3, 190, 12, 0, 0, 7); x.fill(); dev(out); return }
  const J = groove(t, args), b = t > T_HEAD - .6 ? beatK(t) : 0;
  cam(X0, G - 330, 1.85); drillSet(t, b);                                          // a fixed camera, so the hips' sway reads
  x.fillStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.ellipse(X0 + 5, G + 3, 150, 12, 0, 0, 7); x.fill();   // contact shadow (ch. 10: anchors him to the floor)
  const k = Math.floor(t / BEAT + 1e-6) * BEAT; if (t >= T_HEAD - .6) dust(X0 - 60 + 120 * fxRand(k), G - 470, k, t, { n: 5, spread: .4, dur: .5 });   // dust shaken loose on each thud
  dev(J) };
