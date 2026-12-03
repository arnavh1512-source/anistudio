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
function groovePose(t, lead) { const tt = t + lead, n = Math.floor(tt / BEAT + 1e-6), u = tt - n * BEAT, ph = Math.PI * tt / BEAT;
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
  return build(p) }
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

S.drills = (u, t, d, args) => { SHAKE = 0;
  const J = groove(t, args), b = t > T_HEAD - .6 ? beatK(t) : 0;
  cam(X0, G - 330, 1.85); drillSet(t, b);                                          // a fixed camera, so the hips' sway reads
  x.fillStyle = 'rgba(0,0,0,.16)'; x.beginPath(); x.ellipse(X0 + 5, G + 3, 150, 12, 0, 0, 7); x.fill();   // contact shadow (ch. 10: anchors him to the floor)
  const k = Math.floor(t / BEAT + 1e-6) * BEAT; if (t >= T_HEAD - .6) dust(X0 - 60 + 120 * fxRand(k), G - 470, k, t, { n: 5, spread: .4, dur: .5 });   // dust shaken loose on each thud
  dev(J) };
