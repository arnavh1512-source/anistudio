// Half Landing A07 "Top Shelf" (r2): one continuous world timeline; every shot is a camera window onto a slice of it
// (workspace "time": {from, to, scene_dur}), so positions, props and the shelf's shake carry across cuts.
// World seconds below. Motion capture segments (CMU): walk 23_12, stand/reach 86_01, hop 86_01, back-up 143_39,
// run-in 88_04 (r5), big jump and fall 90_16. Story beats: script/a07.r2.md.
const T = { walkIn: .6, stand: 3.2, reach: 5.4, hop: 9.0, react: 11.3, back: 13.3, runIn: 14.5, jump: 15.3 };   // r1 review: no idle standing around the hop
const SEGS = [
  { clip: CLIPS.walk, from: .1, at: T.walkIn, mirror: true },
  { clip: CLIPS.stand, from: 14.9, at: T.stand },
  { clip: CLIPS.stand, from: 16.4, at: T.reach, rate: .8 },
  { clip: CLIPS.hop, from: 4.6, at: T.hop, travel: .25, air: [T.hop + 1.12, .62, 42, .25, 0] },   // exaggeration: +42 px on the captured hop
  { clip: CLIPS.stand, from: 15.0, at: T.react },
  { clip: CLIPS.back, from: 6.1, at: T.back },
  { clip: CLIPS.run, from: 6.1, at: T.runIn, mirror: true },   // r5 (owner: 'a sped-up walk'): the captured run, upright, accelerating 1.1 -> 2.7 m/s over the same 1.0 m (3.4 s was a cartwheel)
  { clip: CLIPS.bigjump, from: 2.15, at: T.jump, mirror: true },
];
const MO = { x0: -380, floor: G, ppm: PPM, ground: false, blend: .2 };   // clips are floor-normalised by make_a07.py
const raw = t => mocapSeq(SEGS, t, MO);
// clip-time landmarks for the three tries, found in the captured data (not guessed)
const findT = (a, b, f) => { let best = a, bv = -1e9; for (let t = a; t <= b; t += 1 / 30) { const v = f(raw(t)); if (v > bv) { bv = v; best = t } } return best };
const T_HOP = findT(T.hop + .8, T.hop + 1.8, J => -J.hip[1]);          // hop apex
const T_SMACK = findT(T.jump + .4, T.jump + 1.1, J => -J.hip[1]);      // big jump apex
const T_FLAT = findT(T.jump + 1.2, T.jump + 2.4, J => J.head[1]);      // head reaches the floor
const T_REACH_PEAK = T.reach + 1.9, HOLD = [T.reach + 2.0, T.reach + 2.8];
// where Dev stands to reach: shift the whole performance so his hip is under the jar during the reach
const JAR1_X = 905, DX = JAR1_X - 40 - raw(T_REACH_PEAK).hip[0];
// contact audit: never let a foot sink below the floor (capture noise), but never pull a jump down either
const base = t => { const J = shiftJ(raw(t), DX, 0), low = Math.max(J.toL[1], J.toR[1], J.anL[1], J.anR[1]); return low > G ? shiftJ(J, 0, G - low) : J };
// overhead arm targets (hand-posed over capture): straight up toward the jar on each try
// contact audit: a hand-posed arm aims at least 95 px forward of the shoulder, so it never rises through the head
const upTarget = (J, reachX) => [Math.max(reachX, shoulderPt(J)[0] + 95), shoulderPt(J)[1] - 999];
const R1 = (() => { const J = tiptoe(base(T_REACH_PEAK), 1); return shoulderPt(J)[1] - armLen(J) })();     // fingertip height on tiptoe
const R2 = (() => { const J = base(T_HOP); return shoulderPt(J)[1] - armLen(J) })();                        // fingertip height at the hop apex
const SH_Y = R2 - 2;                                                     // top shelf: a fingertip tap at the hop apex (tiptoe falls short: see GAP)
const GAP = R1 - SH_Y;
const R3 = (() => { const J = base(T_SMACK); return shoulderPt(J)[1] - armLen(J) })();
// r5 (owner review of r3, 2026-12-03): measured hop takeoff and landing, used to time the anticipation and the absorb
const footUp = J => Math.min(G - Math.max(J.anL[1], J.toL[1]), G - Math.max(J.anR[1], J.toR[1]));
const T_TAKE = (() => { let last = T.hop; for (let t = T.hop; t < T_HOP; t += 1 / 120) { const h = footUp(base(t)); if (h <= 6) last = t; else if (h > 30) break } return last })();
const T_LAND = (() => { for (let t = T_HOP; t < T_HOP + 1; t += 1 / 120) if (footUp(base(t)) <= 6) return t; return T_HOP + .3 })();
const T_JTAKE = (() => { let last = T.jump; for (let t = T.jump; t < T_SMACK; t += 1 / 120) { const h = footUp(base(t)); if (h <= 6) last = t; else if (h > 30) break } return last })();   // the leap leaves the floor
// r8 (Alan Becker study): stretch for 2-3 frames as he leaves the floor, squash when the body hits it
function stretchLayer(J, k) { if (k <= 0) return J; const ys = Math.max(J.toL[1], J.toR[1], J.anL[1], J.anR[1]), out = {};
  for (const n in J) out[n] = /^(an|to)/.test(n) ? J[n] : [J[n][0], ys + (J[n][1] - ys) * (1 + .12 * k), J[n][2]]; return out }
function squashLayer(J, k) { if (k <= 0) return J; const out = {}; for (const n in J) out[n] = [J[n][0], G + (J[n][1] - G) * (1 - .35 * k), J[n][2]]; return out }
const pulse = (t, t0, up, down) => t < t0 ? 0 : t < t0 + up ? (t - t0) / up : Math.max(0, 1 - (t - t0 - up) / down);
// r9 (Becker study 2, effort acting): reaching for all he is worth: the body stretches up and shakes; feet stay planted.
// One shake phase for the whole body (r9 audit: per-joint phases jittered the arm into the head).
function strain(J, k, t) { if (k <= 0) return J; const ys = Math.max(J.toL[1], J.toR[1]), out = {}, sx = Math.sin(t * 53) * 1.6 * k, sy = Math.sin(t * 41) * 1.2 * k;
  const lift = (J.neck[1] - ys) * .05 * k;   // the legs and torso stretch; everything from the neck up rides up rigidly (r9 audit: stretching it moved the arm into the head)
  for (const n in J) { const p = J[n];
    if (/^(an|to)/.test(n)) out[n] = p;
    else if (/^(neck|head|sh|el|ha)/.test(n)) out[n] = [p[0] + sx, p[1] + lift + sy, p[2]];
    else { const f = /^(kn|hip)/.test(n) ? .4 : 1; out[n] = [p[0] + sx * f, ys + (p[1] - ys) * (1 + .05 * k) + sy * f, p[2]] } }
  return out }
const faceOf = J => (J.toR[0] - J.anR[0]) + (J.toL[0] - J.anL[0]) >= 0 ? 1 : -1;
const R0 = T.react + .15, POINT = [R0 + .3, T.back - .45];   // S05: the dip, then the held point
// body layers under the arm layers (owner: the hop read as a scramble; anticipation, a clear apex, a landing absorb)
function bodyLayers(J, t) { const f = faceOf(J);
  const up = smooth(phase(t, T_TAKE - .75, T_TAKE - .5)) * (1 - smooth(phase(t, T_TAKE - .05, T_TAKE + .1)));
  if (up > 0) J = leanMore(J, 1 - .55 * up);                                   // stand taller first: the capture is hunched forward
  const ck = coilK(t, T_TAKE - .3, T_TAKE - .1, T_TAKE - .02);                  // crouch, a beat of hold, then explode up
  if (ck > 0) J = coilLayer(J, ck, { dir: -f, lean: -.12, drop: 44, back: 30 });   // r8: a deeper crouch (Becker: tight crouch, then a full stretch)
  const u = t - T_LAND, ab = u < 0 ? 0 : u < .12 ? smooth(u / .12) : Math.exp(-(u - .12) / .18);   // knees take the weight fast, recover slowly (r5 still check: .07 s tripped the speed smear)
  if (ab > .01) J = coilLayer(J, ab, { dir: -f, lean: -.12, drop: 30, back: 0 });
  const dip = coilK(t, R0, R0 + .1, R0 + .12);                                  // S05: a small dip before the snap
  if (dip > 0) J = coilLayer(J, dip, { dir: -f, lean: -.06, drop: 12, back: 0 });
  const pk = smooth(phase(t, R0 + .12, R0 + .3)) * (1 - smooth(phase(t, T.back - .45, T.back - .05)));
  J = stretchLayer(J, Math.max(pulse(t, T_TAKE - .02, .04, .08), pulse(t, T_JTAKE - .02, .04, .08)));
  J = squashLayer(J, pulse(t, T_FLAT - .01, .03, .12));
  if (pk > 0) { const A = coilLayer(J, pk, { dir: 1, lean: .26, drop: -8, back: 0 }), B = coilLayer(J, pk, { dir: -1, lean: .26, drop: -8, back: 0 });   // r6: bigger (owner: too subtle)   // ...into a lean back:
    J = Math.abs(A.neck[0] - JAR1_X) > Math.abs(B.neck[0] - JAR1_X) ? A : B }   // whichever way moves his chest away from the jar (r5 still check: a guessed sign hunched him forward)
  return J }
function headToward(J, target, k) { const dx = J.head[0] - J.neck[0], dy = J.head[1] - J.neck[1], L = Math.hypot(dx, dy) || 1;
  const want = Math.atan2(target[1] - J.neck[1], target[0] - J.neck[0]), now = Math.atan2(dy, dx); let d = want - now;
  d = Math.atan2(Math.sin(d), Math.cos(d)); d = Math.max(-.9, Math.min(.9, d)) * k;   // never more than ~50 degrees off the neck line
  return { ...J, head: [J.neck[0] + L * Math.cos(now + d), J.neck[1] + L * Math.sin(now + d), J.head[2]] } }
const pointK = t => smooth(phase(t, R0 + .12, R0 + .2)) * (1 - smooth(phase(t, T.back - .45, T.back - .05)));
// the pose with the hand-posed layers on top of capture (pose0); pose adds follow-through in three windows
function pose(t) { const J = pose0(t), w = springW(t); if (w <= 0) return J;
  const S = springPose(pose0, t, { pre: .35, dt: 1 / 120 }), out = {};
  for (const n in J) out[n] = S[n] ? [J[n][0] + (S[n][0] - J[n][0]) * w, J[n][1] + (S[n][1] - J[n][1]) * w, J[n][2]] : J[n];
  return out }
// follow-through (engine/rig.js springPose): the landing, the S05 snap, the run-in and backswing; never in the posed reach
// or smack windows the contact audit checks hardest
const SPRING_WIN = [[T_LAND - .1, T.react + .2], [T.react + .1, T.back + .3], [T.runIn, T_SMACK - .45]];
const springW = t => Math.max(0, ...SPRING_WIN.map(([a, b]) => smooth(phase(t, a, a + .15)) * (1 - smooth(phase(t, b - .15, b)))));
function pose0(t) { let J = bodyLayers(base(t), t);
  const lk = smooth(phase(t, T.stand + .5, T.stand + 1.1)) * (1 - smooth(phase(t, T.reach + .3, T.reach + .8))) + smooth(phase(t, T.react + .3, T.react + .8)) * (1 - smooth(phase(t, T.back - .2, T.back + .2)));
  const lr = smooth(phase(t, T.reach + .2, T.reach + .8)) * (1 - smooth(phase(t, HOLD[1] + .3, HOLD[1] + .8)));   // the head tilts back before the arm rises   // r1 review: on the reach he looks hard up at the jar, so the arm clears his head
  const lh = smooth(phase(t, T_HOP - .6, T_HOP - .3)) * (1 - smooth(phase(t, T_HOP + .2, T_HOP + .6))), ls = smooth(phase(t, T_SMACK - .5, T_SMACK - .25)) * (1 - smooth(phase(t, T_SMACK + .1, T_SMACK + .4)));
  J = lookUp(J, Math.max(lk, 1.8 * lr, 1.8 * lh, 1.8 * ls));   // he looks hard up at the jar every time he goes for it
  const r = smooth(phase(t, T.reach + .5, T.reach + 1.4)) * (1 - smooth(phase(t, HOLD[1] + .15, HOLD[1] + .7)));   // try 1: tiptoe + overhead reach
  if (r > 0) { J = tiptoe(J, r); J = armTo(J, 'R', upTarget(J, JAR1_X + 6), r, -1); J = armTo(J, 'L', upTarget(J, JAR1_X - 30), r * .9, -1); J = tremble(J, phase(t, HOLD[0] - .3, HOLD[0]) * (1 - phase(t, HOLD[1], HOLD[1] + .2)), t);
    J = strain(J, r * phase(t, T.reach + 1.0, HOLD[0]) * (1 - phase(t, HOLD[1], HOLD[1] + .25)), t) }   // r9 audit: stretch the posed body, arms included (stretching under the arms closed the head gap)
  const h = smooth(phase(t, T_HOP - .45, T_HOP - .1)) * (1 - smooth(phase(t, T_HOP + .15, T_HOP + .55)));          // try 2: arm shoots up on the hop
  if (h > 0) J = armTo(J, 'R', upTarget(J, JAR1_X - 10), h, -1);
  const s = smooth(phase(t, T_SMACK - .4, T_SMACK - .08)) * (1 - smooth(phase(t, T_SMACK + .1, T_SMACK + .4)));    // try 3: both arms up for the smack
  if (s > 0) { J = armTo(J, 'R', upTarget(J, JAR1_X + 10), s, -1); J = armTo(J, 'L', upTarget(J, JAR1_X - 40), s, -1) }
  const pk = pointK(t);                                                          // S05: hands on hips, staring the jar down, held
  if (pk > 0) { const f = faceOf(J), S = shoulderPt(J), L = armLen(J);
    J = headToward(J, [JAR1_X, SH_Y - 40], pk);                         // he stares up at the jar (r5 still check: lookUp's side guess dropped his head)
    J = armTo(J, 'R', [J.hip[0] + f * 10, J.hip[1] - L * .28], pk, f > 0 ? -1 : 1);   // both hands on his hips, elbows out:
    J = armTo(J, 'L', [J.hip[0] - f * 10, J.hip[1] - L * .28], pk, f > 0 ? 1 : -1);   // a silhouette that reads in profile
    const br = 2.2 * Math.sin((t - R0) * 2 * Math.PI / 1.3) * pk; for (const n of ['chest', 'neck', 'head', 'shR', 'shL']) J[n] = [J[n][0], J[n][1] - br, J[n][2]] }
  const bs = smooth(phase(t, T.jump + .02, T.jump + .22)) * (1 - smooth(phase(t, T_SMACK - .62, T_SMACK - .42)));   // run-in: arms swing back before the leap
  if (bs > 0) { const f = faceOf(J), S = shoulderPt(J), L = armLen(J); J = armTo(J, 'R', [S[0] - f * L * .6, S[1] + L * .75], bs, 1); J = armTo(J, 'L', [S[0] - f * L * .5, S[1] + L * .8], bs, 1) }
  if (t > T_FLAT) { const hands = handsAt(t); const k = smooth(phase(t, T_FLAT, T_FLAT + .3));               // flat on the floor: arms out in front for the catch
    J = armTo(J, 'R', hands, k, 1); J = armTo(J, 'L', [hands[0] - 30, hands[1] + 4], k, 1) }
  if (t > T_BONK) { const Jh = hitLayer(J, [T_BONK], t, { dir: 1, amp: .8 }); J = hitLayer(J, [T_BONK], t, { dir: 1, amp: .5 }); J.head = Jh.head }   // r9: a bigger jolt on the head only (r9 audit: the arms dropped the held jar)
  if (t > T_BONK && t < T_BONK + .6) { const u = t - T_BONK, k = u < .08 ? u / .08 : Math.max(0, 1 - (u - .08) / .22) * (1 + .25 * Math.sin((u - .08) * 30) * Math.exp(-(u - .08) * 9));   // legs kick up, flop, bounce once
    for (const n of ['anL', 'toL', 'anR', 'toR']) J[n] = [J[n][0], J[n][1] - 70 * k, J[n][2]]; for (const n of ['knL', 'knR']) J[n] = [J[n][0], J[n][1] - 30 * k, J[n][2]] }
  if (t > T_BONK + .8) { const b = 3 * Math.sin((t - T_BONK) * 2 * Math.PI / 1.7) * smooth(phase(t, T_BONK + .8, T_BONK + 1.5));   // r5: he breathes while he lies there (owner: the final still)
    for (const n of ['chest', 'neck', 'head', 'shR', 'shL']) J[n] = [J[n][0], J[n][1] - b, J[n][2]] }
  return J }
// jar 1: on the shelf (wobbles after the tap), flies off at the smack, drops into his hands, is lifted in relief
const T_CATCH = T_FLAT + .55, LIFT = [T_CATCH + .7, T_CATCH + 1.5], DROP = T_BONK_DEF();
function T_BONK_DEF() { return T_CATCH + 5.6 }
const T_BONK = DROP, T_TIP = T_BONK - .62;
const fwdDir = J => { const dx = J.head[0] - J.hip[0], dy = J.head[1] - J.hip[1], l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l] };   // r1 review: face down, his front is past his head
// r1 review: the target must lie within his arm's reach, or the arm stops short and the jar floats: shoulder + 0.93 of the arm
function handsAt(t) { const J = base(Math.max(t, T_FLAT)), S = shoulderPt(J), [fx, fy] = fwdDir(J), L = armLen(J) * .95;
  // the lift swings the straight arm up from the floor (up to ~80 degrees: same ink as the head, so it must rise beside the head, not across it) and the jar rides on it
  const k = smooth(phase(t, LIFT[0], LIFT[1])) * (1 - smooth(phase(t, T_BONK + .1, T_BONK + .35))), a = -Math.sign(fx || 1) * 1.4 * k, c = Math.cos(a), sn = Math.sin(a);
  const dx = fx * c - fy * sn, dy = fx * sn + fy * c; return [S[0] + dx * L, Math.min(G - 26, S[1] + dy * L)] }
const G2 = 2940;   // gravity in px/s^2 at 300 px per metre
function jar1(t) { if (t < T_SMACK) { const tap = t - T_HOP, w = tap > 0 ? .16 * Math.exp(-tap * 5) * Math.sin(tap * 26) : 0; return { x: JAR1_X, y: SH_Y, tilt: w, pivot: Math.sign(w) || 0 } }
  const p0 = [JAR1_X, SH_Y], p1 = handsAt(T_CATCH), T1 = T_CATCH - T_SMACK, vx = (p1[0] - p0[0]) / T1, vy = (p1[1] - p0[1] - .5 * G2 * T1 * T1) / T1;
  if (t < T_CATCH) { const u = t - T_SMACK; return { x: p0[0] + vx * u, y: p0[1] + vy * u + .5 * G2 * u * u, tilt: u * 9.5, pivot: 0 } }
  // held by its near side: the jar sits half a jar beyond the hand, along the arm (contact audit: off his head)
  const hp = handsAt(t), JS = shoulderPt(base(Math.max(t, T_FLAT))), al = Math.hypot(hp[0] - JS[0], hp[1] - JS[1]) || 1, ux = (hp[0] - JS[0]) / al, uy = (hp[1] - JS[1]) / al;
  return { grip: [hp[0], hp[1]], x: hp[0] + ux * 40, y: hp[1] + uy * 40 + 30, tilt: (Math.round(T1 * 9.5 / (Math.PI * 2)) * Math.PI * 2 - T1 * 9.5) * (1 - smooth(phase(t, T_CATCH, T_CATCH + .25))), pivot: 0 } }
// jar 2: shakes after the smack, creeps to the edge, tips, falls on his head, bounces and lands upright beside him
const JAR2_X0 = JAR1_X + 105;
function shelfShake(t) { const u = t - T_SMACK; return u > 0 ? 7 * Math.exp(-u * .55) * Math.sin(u * 23) : 0 }
function jar2(t) { const JF = base(T_FLAT + 1), headX = JF.head[0], edgeX = headX - 6, fx = fwdDir(JF)[0];
  if (t < T_SMACK) return { x: JAR2_X0, y: SH_Y, tilt: 0 };
  if (t < T_TIP) { const k = smooth(phase(t, T_SMACK + .3, T_TIP)); return { x: mixv(JAR2_X0, edgeX, k), y: SH_Y, tilt: .05 * Math.sin((t - T_SMACK) * 23) * Math.exp(-(t - T_SMACK) * .4) } }
  const headY = G - 70, u = t - T_TIP, fallT = T_BONK - T_TIP;
  if (t < T_BONK) return { x: edgeX, y: SH_Y + (headY - 40 - SH_Y) * (u / fallT) ** 2, tilt: u * 3.2 * fx };
  const b = t - T_BONK, land = edgeX + fx * 300; if (b < .45) return { x: edgeX + (land - edgeX) * (b / .45), y: headY - 40 - 300 * b + .5 * G2 * b * b + (G - headY + 40 - (-300 * .45 + .5 * G2 * .2025)) * (b / .45), tilt: (fallT * 3.2 + b * 8) * fx * (1 - b / .45) };
  return { x: land, y: G, tilt: 0 } }

// the set: wall, counter with the empty pot, ticket rail, the tall pantry shelf
function setBack(t) { const L = ASSET('HL-LOC-KITCHEN'), S = ASSET('HL-PROP-SHELF');
  x.fillStyle = L.wall; x.fillRect(-3000, -3000, 7000, 3000 + G); x.fillStyle = L.tile; x.fillRect(-3000, G - 520, 7000, 230);
  x.save(); x.strokeStyle = 'rgba(120,100,70,.22)'; x.lineWidth = 2; for (let i = -40; i < 80; i++) { x.beginPath(); x.moveTo(i * 60, G - 520); x.lineTo(i * 60, G - 290); x.stroke() } x.restore();
  x.fillStyle = L.floor; x.fillRect(-3000, G, 7000, 2000); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(-3000, G, 7000, 6);
  x.fillStyle = L.counter; x.fillRect(-420, G - 290, 700, 290); x.fillStyle = L.counterTop; x.fillRect(-436, G - 306, 732, 22);   // counter + empty pot
  x.fillStyle = L.pot; x.beginPath(); x.roundRect(-110, G - 420, 190, 114, 14); x.fill(); x.fillStyle = L.potRim; x.fillRect(-122, G - 430, 214, 16);
  x.fillStyle = '#3a3733'; x.fillRect(-40, G - 760, 330, 10); x.fillRect(-46, G - 770, 8, 26); x.fillRect(284, G - 770, 8, 26);   // ticket rail
  const tk = Math.min(1, (t - .15) / .2); if (tk > 0) { x.save(); x.translate(120, G - 752 - (1 - tk) * 60); x.rotate(.03); x.fillStyle = '#fbf6ea'; x.fillRect(-90, 0, 180, 150);
    x.fillStyle = '#1c1c1f'; x.font = '700 22px Inst, sans-serif'; x.textAlign = 'center'; x.fillText('ORDER 14', 0, 36); x.font = '700 26px Inst, sans-serif'; x.fillText('CARAMEL', 0, 80); x.fillText('PUDDING', 0, 112); x.restore() }
  const sx = S.shelfX, sw = S.shelfW, sk = shelfShake(t);   // shelf unit: posts, three boards, the top board at SH_Y
  x.save(); x.translate(sk, 0); x.fillStyle = S.woodDark; x.fillRect(sx - 8, SH_Y - 14, 18, G - SH_Y + 14); x.fillRect(sx + sw - 10, SH_Y - 14, 18, G - SH_Y + 14);
  for (const by of [G - 250, G - 470]) { x.fillStyle = S.wood; x.fillRect(sx - 12, by, sw + 24, 18); }
  x.fillStyle = '#b7a88c'; x.fillRect(sx + 20, G - 330, 70, 80); x.fillRect(sx + 120, G - 340, 50, 90); x.fillStyle = '#8f7a5e'; x.fillRect(sx + 30, G - 560, 90, 90);   // lower shelf stock
  x.restore() }
function setTop(t) { const S = ASSET('HL-PROP-SHELF'), sk = shelfShake(t); x.save(); x.translate(sk, 0); x.fillStyle = S.wood; x.fillRect(S.shelfX - 12, SH_Y, S.shelfW + 24, 18); x.fillStyle = S.woodDark; x.fillRect(S.shelfX - 12, SH_Y + 16, S.shelfW + 24, 5); x.restore() }

// camera keys per shot: [[world t, cx, cy, z], ...], eased between keys
function camAt(keys, t) { let i = 0; while (i < keys.length - 2 && t > keys[i + 1][0]) i++; const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)], k = a === b ? 0 : smooth(phase(t, a[0], b[0]));
  return [mixv(a[1], b[1], k), mixv(a[2], b[2], k), mixv(a[3], b[3], k)] }

S.a07 = (u, t, d, args) => { SHAKE = 0;
  if (t > T_FLAT && t < T_FLAT + .25) SHAKE = Math.max(SHAKE, 22 * (1 - (t - T_FLAT) / .25));
  if (t > T_BONK && t < T_BONK + .2) SHAKE = Math.max(SHAKE, 16 * (1 - (t - T_BONK) / .2));
  const [cx, cy, z] = camAt(args.cam, t); cam(cx, cy, z);
  setBack(t); const j2 = jar2(t), j1 = jar1(t), sk = shelfShake(t);
  if (t < T_SMACK + .05) jar(j1.x + sk, j1.y, j1.tilt, { pivot: j1.pivot }); if (t < T_TIP) jar(j2.x + sk, j2.y, j2.tilt, { pivot: 1 });
  setTop(t);
  const poseAt = tt => pose(tt), live = tt => mixedTwos(poseAt, tt, 150);
  speedSmear(live, (J, al) => { x.globalAlpha = al; drawStickCurve(J, ASSET('HL-CHAR-DEV').ink, { h: HF, lw: HF * .042, shade: false }) }, t, { thr: 220 });   // r8: ghosting only on the very fastest frames
  trail(tt => poseAt(tt).haR, t, T_HOP - .32, T_HOP + .02); trail(tt => poseAt(tt).haR, t, T_SMACK - .3, T_SMACK + .03); trail(tt => poseAt(tt).haL, t, T_SMACK - .3, T_SMACK + .03);   // r8: arc trails
  const Jl = live(t), hd = dev(Jl);
  const feetAt = tt => { const J = base(tt); return [(J.toL[0] + J.toR[0]) / 2, G] };
  dust(...feetAt(T_TAKE), T_TAKE, t, { n: 8, spread: .7 }); dust(...feetAt(T_LAND), T_LAND, t, { n: 10 }); dust(...feetAt(T_JTAKE), T_JTAKE, t, { n: 10 });   // r8: every contact answers
  { const J = base(T_FLAT + .05); dust((J.hip[0] + J.head[0]) / 2, G, T_FLAT, t, { n: 16, spread: 1.4, dur: .6 }) }
  { const j = jar2(T_BONK + .5); dust(j.x, G, T_BONK + .45, t, { n: 8, spread: .6 }) }
  if (t > T_FLAT) { const S = shoulderPt(Jl), lw = HF * .042; x.save(); x.strokeStyle = ASSET('HL-CHAR-DEV').ink; x.lineWidth = lw; x.lineCap = 'round'; x.lineJoin = 'round';   // face down, the near arm is in front of his head
    const c = limbControl(S, Jl.elR, Jl.haR); x.beginPath(); x.moveTo(...S); x.quadraticCurveTo(c[0], c[1], Jl.haR[0], Jl.haR[1]); x.stroke(); x.restore() }   // r7: the redrawn near arm is curved too
  if (t >= T_SMACK + .05) jar(j1.x, j1.y, j1.tilt); if (t >= T_TIP) jar(j2.x, j2.y, j2.tilt);
  burst(JAR1_X, SH_Y - 50, T_SMACK, t, { a0: -3.4 }); burst(hd.head[0], hd.head[1] - 30, T_BONK, t, { a0: -3.6 });
  if (args.title) { x.setTransform(1, 0, 0, 1, 0, 0); }
};
const hipX = t => base(t).hip[0];
window.A07 = { T, T_TAKE, T_LAND, T_JTAKE, T_HOP, T_SMACK, T_FLAT, T_CATCH, T_TIP, T_BONK, SH_Y, R1, R2, R3, GAP, HOLD,
  X: { start: hipX(0), walkEnd: hipX(T.stand + .5), reach: hipX(T_REACH_PEAK), hop: hipX(T_HOP), back: hipX(T.runIn), jump: hipX(T_SMACK), head: base(T_FLAT + 1).head, hands: handsAt(T_CATCH) } };

// contact audit (scripts/contact_audit.py): the geometric promises this episode makes, in scene coordinates
function armCurve(S, E, Hd, n = 6) { const c = limbControl(S, E, Hd), out = []; for (let i = 0; i <= n; i++) { const u = i / n, v = 1 - u; out.push([v * v * S[0] + 2 * v * u * c[0] + u * u * Hd[0], v * v * S[1] + 2 * v * u * c[1] + u * u * Hd[1]]) } return out }
function headCircle(J) { const S = shoulderPt(J), hx = J.head[0] - J.neck[0], hy = J.head[1] - J.neck[1], l = Math.hypot(hx, hy) || 1, r = HF * .105; return [S[0] + hx / l * r * 1.08, S[1] + hy / l * r * 1.08, r] }
window.AUDIT = t => { const J = pose(t), S = shoulderPt(J), hc = headCircle(J), out = [], torso = [S, J.hip];
  // the promise holds once a reach is in place (sweeping up past the face on the way is normal anatomy)
  const posed = (t > POINT[0] && t < POINT[1]) || (t > T.reach + 1.4 && t < HOLD[1] + .1) || (t > T_HOP - .08 && t < T_HOP + .08) || (t > T_SMACK - .06 && t < T_SMACK + .04);
  if (posed) for (const s of ['R', 'L']) { const P = armCurve(S, J['el' + s], J['ha' + s]);   // r7: the drawn (curved) arm, in 6 pieces
    for (let i = 0; i < P.length - 1; i++) out.push({ kind: 'clear', what: `${s === 'R' ? 'right' : 'left'} arm (as drawn, curved) clear of the head on a hand-posed reach`, seg: [P[i], P[i + 1]], circle: [hc[0], hc[1], hc[2] * .8] }) }
  if (t > T_CATCH + .05) { const j = jar1(t); out.push({ kind: 'attach', what: 'caught jar stays in his hand (its grip point)', a: j.grip || [j.x, j.y], b: J.haR, max: 40 });
    out.push({ kind: 'clear', what: 'held jar off his torso', seg: torso, circle: [j.x, j.y - 48, 26] });
    out.push({ kind: 'clear', what: 'held jar off his head', seg: [hc, hc], circle: [j.x, j.y - 48, 26 + hc[2] * .8] }) }
  if (t > T_BONK + .5) { const j = jar2(t); out.push({ kind: 'clear', what: 'second jar lands off his body', seg: torso, circle: [j.x, j.y - 48, 26] }); out.push({ kind: 'clear', what: 'second jar lands off his head', seg: [hc, hc], circle: [j.x, j.y - 48, 26 + hc[2]] }) }
  out.push({ kind: 'floor', what: 'feet never sink into the floor', y: Math.max(J.toL[1], J.toR[1], J.anL[1], J.anR[1]), floor: G, max: 4 });
  return out };
