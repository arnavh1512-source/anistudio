// Half Landing A07 "Top Shelf" (r2): one continuous world timeline; every shot is a camera window onto a slice of it
// (workspace "time": {from, to, scene_dur}), so positions, props and the shelf's shake carry across cuts.
// World seconds below. Motion capture segments (CMU): walk 23_12, stand/reach 86_01, hop 86_01, back-up 143_39,
// run-in 23_12, big jump and fall 90_16. Story beats: script/a07.r2.md.
const T = { walkIn: .6, stand: 3.2, reach: 5.4, hop: 9.0, react: 11.3, back: 13.3, runIn: 14.5, jump: 15.3 };   // r1 review: no idle standing around the hop
const SEGS = [
  { clip: CLIPS.walk, from: .1, at: T.walkIn, mirror: true },
  { clip: CLIPS.stand, from: 14.9, at: T.stand },
  { clip: CLIPS.stand, from: 16.4, at: T.reach, rate: .8 },
  { clip: CLIPS.hop, from: 4.6, at: T.hop, travel: .25, air: [T.hop + 1.12, .62, 42, .25, 0] },   // exaggeration: +42 px on the captured hop
  { clip: CLIPS.stand, from: 15.0, at: T.react },
  { clip: CLIPS.back, from: 6.1, at: T.back },
  { clip: CLIPS.walk, from: .2, at: T.runIn, mirror: true, rate: 1.45 },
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
// the pose with the hand-posed layers on top of capture
function pose(t) { let J = base(t);
  const lk = smooth(phase(t, T.stand + .5, T.stand + 1.1)) * (1 - smooth(phase(t, T.reach + .3, T.reach + .8))) + smooth(phase(t, T.react + .3, T.react + .8)) * (1 - smooth(phase(t, T.back - .2, T.back + .2)));
  const lr = smooth(phase(t, T.reach + .2, T.reach + .8)) * (1 - smooth(phase(t, HOLD[1] + .3, HOLD[1] + .8)));   // the head tilts back before the arm rises   // r1 review: on the reach he looks hard up at the jar, so the arm clears his head
  const lh = smooth(phase(t, T_HOP - .6, T_HOP - .3)) * (1 - smooth(phase(t, T_HOP + .2, T_HOP + .6))), ls = smooth(phase(t, T_SMACK - .5, T_SMACK - .25)) * (1 - smooth(phase(t, T_SMACK + .1, T_SMACK + .4)));
  J = lookUp(J, Math.max(lk, 1.8 * lr, 1.8 * lh, 1.8 * ls));   // he looks hard up at the jar every time he goes for it
  const r = smooth(phase(t, T.reach + .5, T.reach + 1.4)) * (1 - smooth(phase(t, HOLD[1] + .15, HOLD[1] + .7)));   // try 1: tiptoe + overhead reach
  if (r > 0) { J = tiptoe(J, r); J = armTo(J, 'R', upTarget(J, JAR1_X + 6), r, -1); J = armTo(J, 'L', upTarget(J, JAR1_X - 30), r * .9, -1); J = tremble(J, phase(t, HOLD[0] - .3, HOLD[0]) * (1 - phase(t, HOLD[1], HOLD[1] + .2)), t) }
  const h = smooth(phase(t, T_HOP - .45, T_HOP - .1)) * (1 - smooth(phase(t, T_HOP + .15, T_HOP + .55)));          // try 2: arm shoots up on the hop
  if (h > 0) J = armTo(J, 'R', upTarget(J, JAR1_X - 10), h, -1);
  const s = smooth(phase(t, T_SMACK - .4, T_SMACK - .08)) * (1 - smooth(phase(t, T_SMACK + .1, T_SMACK + .4)));    // try 3: both arms up for the smack
  if (s > 0) { J = armTo(J, 'R', upTarget(J, JAR1_X + 10), s, -1); J = armTo(J, 'L', upTarget(J, JAR1_X - 40), s, -1) }
  if (t > T_FLAT) { const hands = handsAt(t); const k = smooth(phase(t, T_FLAT, T_FLAT + .3));               // flat on the floor: arms out in front for the catch
    J = armTo(J, 'R', hands, k, 1); J = armTo(J, 'L', [hands[0] - 30, hands[1] + 4], k, 1) }
  if (t > T_BONK) J = hitLayer(J, [T_BONK], t, { dir: 1, amp: .5 });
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
  speedSmear(live, (J, al) => { x.globalAlpha = al; drawStickRef(J, ASSET('HL-CHAR-DEV').ink, { h: HF, shade: false }) }, t, { thr: 130 });
  const Jl = live(t), hd = dev(Jl);
  if (t > T_FLAT) { const S = shoulderPt(Jl), lw = HF * .052; x.save(); x.strokeStyle = ASSET('HL-CHAR-DEV').ink; x.lineWidth = lw; x.lineCap = 'round'; x.lineJoin = 'round';   // face down, the near arm is in front of his head
    x.beginPath(); x.moveTo(...S); x.lineTo(Jl.elR[0], Jl.elR[1]); x.lineTo(Jl.haR[0], Jl.haR[1]); x.stroke(); x.restore() }
  if (t >= T_SMACK + .05) jar(j1.x, j1.y, j1.tilt); if (t >= T_TIP) jar(j2.x, j2.y, j2.tilt);
  burst(JAR1_X, SH_Y - 50, T_SMACK, t, { a0: -3.4 }); burst(hd.head[0], hd.head[1] - 30, T_BONK, t, { a0: -3.6 });
  if (args.title) { x.setTransform(1, 0, 0, 1, 0, 0); }
};
const hipX = t => base(t).hip[0];
window.A07 = { T, T_HOP, T_SMACK, T_FLAT, T_CATCH, T_TIP, T_BONK, SH_Y, R1, R2, R3, GAP, HOLD,
  X: { start: hipX(0), walkEnd: hipX(T.stand + .5), reach: hipX(T_REACH_PEAK), hop: hipX(T_HOP), back: hipX(T.runIn), jump: hipX(T_SMACK), head: base(T_FLAT + 1).head, hands: handsAt(T_CATCH) } };

// contact audit (scripts/contact_audit.py): the geometric promises this episode makes, in scene coordinates
function headCircle(J) { const S = shoulderPt(J), hx = J.head[0] - J.neck[0], hy = J.head[1] - J.neck[1], l = Math.hypot(hx, hy) || 1, r = HF * .105; return [S[0] + hx / l * r * 1.08, S[1] + hy / l * r * 1.08, r] }
window.AUDIT = t => { const J = pose(t), S = shoulderPt(J), hc = headCircle(J), out = [], torso = [S, J.hip];
  // the promise holds once a reach is in place (sweeping up past the face on the way is normal anatomy)
  const posed = (t > T.reach + 1.4 && t < HOLD[1] + .1) || (t > T_HOP - .08 && t < T_HOP + .08) || (t > T_SMACK - .06 && t < T_SMACK + .04);
  if (posed) for (const s of ['R', 'L']) { out.push({ kind: 'clear', what: `${s === 'R' ? 'right' : 'left'} upper arm clear of the head on a hand-posed reach`, seg: [S, J['el' + s]], circle: [hc[0], hc[1], hc[2] * .8] });
    out.push({ kind: 'clear', what: `${s === 'R' ? 'right' : 'left'} forearm clear of the head on a hand-posed reach`, seg: [J['el' + s], J['ha' + s]], circle: [hc[0], hc[1], hc[2] * .8] }) }
  if (t > T_CATCH + .05) { const j = jar1(t); out.push({ kind: 'attach', what: 'caught jar stays in his hand (its grip point)', a: j.grip || [j.x, j.y], b: J.haR, max: 40 });
    out.push({ kind: 'clear', what: 'held jar off his torso', seg: torso, circle: [j.x, j.y - 48, 26] });
    out.push({ kind: 'clear', what: 'held jar off his head', seg: [hc, hc], circle: [j.x, j.y - 48, 26 + hc[2] * .8] }) }
  if (t > T_BONK + .5) { const j = jar2(t); out.push({ kind: 'clear', what: 'second jar lands off his body', seg: torso, circle: [j.x, j.y - 48, 26] }); out.push({ kind: 'clear', what: 'second jar lands off his head', seg: [hc, hc], circle: [j.x, j.y - 48, 26 + hc[2]] }) }
  out.push({ kind: 'floor', what: 'feet never sink into the floor', y: Math.max(J.toL[1], J.toR[1], J.anL[1], J.anR[1]), floor: G, max: 4 });
  return out };
