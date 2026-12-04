// Half Landing A07 r10 "Bass Drop" (script r3). Loaded after a07.js (the approved r9C performance, unchanged) and
// drills/drills.js (the owner-reviewed drills). r9C's captured performance runs until just after the crash; from there
// the drilled moves take over. One thud schedule drives the wall, the shelf, the dust, the jar and the camera jar, so
// every thud reads with the sound off. Beat sheet: docs/m4/A07-bassdrop-step3.md (times below are take seconds).
const R10_SINGLE = [[7.8, 1.1], [T_LAND, 1.0], [12.6, 1.3], [18.0, .8], [19.2, .8], [20.4, .8]];   // [time, size]
const R10_STEADY = []; for (let n = 35; n <= 48; n++) R10_STEADY.push([+(n * BEAT).toFixed(2), .9]);  // 21.0 .. 28.8, every beat
const R10_CALL = [[39.6, .9], [40.2, .9], [40.8, .9]];                                                 // the beat returns
const T_BOOM = 34.5, T_PLOP = 35.3, T_POLITE = 38.66, T_DING2 = 39.3, R10_END = 41.4;
const R10_THUDS = [...R10_SINGLE, ...R10_STEADY, [T_BOOM, 3.2], [T_POLITE, .3], ...R10_CALL].sort((a, b) => a[0] - b[0]);
const R10_H1 = T_FLAT + .15;                                                     // the handoff from r9C's capture
const r10pulse = t => { let v = 0; for (const [th, a] of R10_THUDS) { const u = t - th; if (u >= 0 && u < .8) v = Math.max(v, a * (u < .03 ? u / .03 : Math.exp(-(u - .03) / (a > 2 ? .3 : .12)))) } return v };
// the shelf answers every thud (the r9C shelf-shake shape, scaled by the thud's size); overrides a07.js's shelfShake
function shelfShake(t) { let v = 0; for (const [th, a] of R10_THUDS) { const u = t - th; if (u > 0 && u < .9) v += a * 5 * Math.exp(-u * (a > 2 ? 3 : 7)) * Math.sin(u * 46) } return v }
// the jar: starts overhanging the shelf's left edge, creeps toward it on every thud, teeters in the silence, flies on the BOOM
const R10_JAR0 = 808, R10_CREEP = th => th < 9 ? 4 : th < 13 ? (th < 12 ? 2 : 3) : th < 21 ? 2 : th <= 28.85 ? 1.5 : 0;
function r10jarX(t) { let x0 = R10_JAR0; for (const [th] of R10_THUDS) if (th <= Math.min(t, 28.85)) { const k = Math.min(1, (t - th) / .12); x0 -= R10_CREEP(th) * k } return x0 }
function r10jar(t) { const xL = r10jarX(Math.min(t, T_BOOM)); let tilt = 0;
  for (const [th, a] of R10_THUDS) { const u = t - th; if (u > 0 && u < .4 && th < T_BOOM) tilt -= .07 * a * Math.exp(-u * 9) * Math.sin(u * 40) }
  if (t > 29.4 && t < T_BOOM) tilt -= .1 * smooth(phase(t, 29.4, 30.2)) * (.55 + .45 * Math.sin(2 * Math.PI * (t - 29.4) / .9));   // teeters
  if (t < T_BOOM) return { x: xL, y: SH_Y, tilt, pivot: -1 };
  const u = Math.min(1, (t - T_BOOM) / (T_PLOP - T_BOOM)), x1 = POT_X + 0, y1 = G - 396;     // a true ballistic arc into the pot
  if (u < 1) return { x: mixv(xL, x1, u), y: mixv(SH_Y, y1, u) - 4 * 330 * u * (1 - u), tilt: -u * Math.PI * 2.5, pivot: 0, flying: true };
  const s = t - T_PLOP; return { x: x1, y: y1 + 6 * Math.exp(-s * 8) * Math.sin(s * 30), tilt: .1, pivot: 0, inPot: true } }
// ---- Dev
const mixJ = (A, B, k) => { const o = {}; for (const n in A) o[n] = [mixv(A[n][0], B[n][0], k), mixv(A[n][1], B[n][1], k), A[n][2]]; return o };
const R10_OX = (() => { const h = pose(T_FLAT + .3).hip[0]; return h - (X0 - 70) })();   // the drilled get-up starts where r9C's crash ends
const R10_OX2 = R10_OX + 40, R10_OX3 = R10_OX2 + 30;
function r10lying(t) { const p = keyed(GU_KEYS, .2); for (const th of [18.0, 19.2, 20.4]) p.nod += .3 * win(t, th + .05, th + .2) * (1 - win(t, th + .45, th + .7));   // head tracks each twitch
  p.lockR = { x: FX + 14, w: 0 }; p.lockL = { x: FX - 14, w: 0 }; return build2(p) }
const R10_STARTLE = [[0, P2({ aT: .12, bend: .1, nod: .2, hh: 246 })], [.08, P2({ hh: 276, aT: -.18, nod: -.3, armR: { s: 1.9, e: .5 }, armL: { s: 1.6, e: .8 } })],
  [.4, P2({ hh: 250, aT: .02, armR: { s: .6, e: .6 }, armL: { s: .5, e: .7 } })], [.8, P2({ aT: .12, bend: .1, nod: .15, hh: 247 })]];
// [pose, mirror]: mirror = facing left
function r10dev(t) {
  if (t < R10_H1) { let J = pose(t); const f = win(t, 12.62, 12.7) * (1 - win(t, 12.85, 13.1)); if (f > 0) J = shiftJ(J, -12 * f, -8 * f); return [J, false] }   // r9C; a flinch when the wall answers
  if (t < 20.55) { const L = shiftJ(r10lying(t), R10_OX, 0); return [t < R10_H1 + .4 ? mixJ(pose(R10_H1), L, smooth((t - R10_H1) / .4)) : L, false] }
  if (t < 22.65) return [shiftJ(getupPose(.45 + (t - 20.55)), R10_OX, 0), false];
  if (t < 24.6) return [shiftJ(goaliePose(Math.max(0, t - 23.05)), R10_OX, 0), false];
  if (t < 28.8) { const Gr = shiftJ(groovePose(t - 23.4, 0), R10_OX2, 0); return [t < 25.0 ? mixJ(shiftJ(goaliePose(t - 23.05), R10_OX, 0), Gr, smooth((t - 24.6) / .4)) : Gr, false] }
  if (t < T_BOOM) { const dr = Math.max(0, t - 33.0); return [shiftJ(build(freezeParams(t - 27.6)), R10_OX2 + 20 * dr, -3 * Math.abs(Math.sin(dr * 6)) * Math.min(1, dr)), false] }
  if (t < T_PLOP) { const S = shiftJ(build2((() => { const p = keyed(R10_STARTLE, t - T_BOOM); p.lockR = { x: X0 + 14, w: 1 }; p.lockL = { x: X0 - 14, w: 1 }; return p })()), R10_OX3, 0);
    return [t < T_BOOM + .06 ? mixJ(shiftJ(build(freezeParams(T_BOOM - 27.6)), R10_OX3, 0), S, (t - T_BOOM) / .06) : S, false] }
  if (t < 37.22) { const tl = .32 + (t - T_PLOP) * 1.5; return [shiftJ(keyPose(LW_KEYS, tl), R10_OX3, 0), tl >= .56 && tl < 2.06] }   // turns to the pot and shelf, back to the wall
  if (t < 39.45) return [shiftJ(keyPose(BW_KEYS, (t - 36.9) * 1.25), R10_OX3, 0), false];
  const Gr = shiftJ(groovePose(3.0 + (t - 39.6), 0), R10_OX3, 0);
  return [t < 39.75 ? mixJ(shiftJ(keyPose(BW_KEYS, 3.0), R10_OX3, 0), Gr, smooth((t - 39.45) / .3)) : Gr, false] }
// springs on the hands and head for the drilled part (follow-through); r9C's part keeps its own
function r10devLive(t) { const [P, m] = r10dev(t); if (t < R10_H1) return [P, m]; const S = springPose(tt => r10dev(tt)[0], t, { pre: .25, dt: 1 / 120 }), o = {};
  for (const n in P) o[n] = /^(el|ha)/.test(n) && S[n] ? [mixv(P[n][0], S[n][0], .4), mixv(P[n][1], S[n][1], .4), P[n][2]] : P[n]; return [o, m] }
function r10drawDev(J, mirror) { if (!mirror) return dev(J); const h = J.hip[0]; x.save(); x.translate(2 * h, 0); x.scale(-1, 1); const r = dev(J); x.restore(); return r }
// ---- the set
function r10wall(t) { const p = r10pulse(t); x.save(); x.fillStyle = 'rgba(60,40,30,' + (.12 + .1 * Math.min(1, p)).toFixed(3) + ')'; x.fillRect(1110, -3000, 3000, 3000 + G);
  if (p > .02) { x.strokeStyle = 'rgba(60,40,30,' + Math.min(.55, .5 * p).toFixed(3) + ')'; x.lineWidth = 6; for (let i = 1; i <= 3; i++) { x.beginPath(); x.arc(1110, G - 560, 55 * i * (.6 + .5 * Math.min(p, 2.5)), Math.PI / 2, 3 * Math.PI / 2); x.stroke() } }
  x.restore() }
function r10ticket2(t) { const k = smooth(phase(t, T_DING2, T_DING2 + .6)); if (k <= 0) return; x.save(); x.translate(160, G - 752); x.rotate(-.02); x.fillStyle = '#fbf6ea'; x.fillRect(-70, 0, 140, 150 + 380 * k);
  x.fillStyle = 'rgba(30,30,30,.55)'; for (let i = 0; i < Math.floor(9 * k); i++) x.fillRect(-50, 40 + i * 50, 100, 8); x.restore() }
S.r10 = (u, t, d, args) => { SHAKE = 0;
  for (const [th, a] of R10_THUDS) { const v = t - th; if (v > 0 && v < .25) SHAKE = Math.max(SHAKE, (a > 2 ? 16 : a < .5 ? 0 : 2.2 * a) * (1 - v / .25)) }   // a camera jar scaled to each thud (none on the polite one)
  if (t > T_FLAT && t < T_FLAT + .25) SHAKE = Math.max(SHAKE, 22 * (1 - (t - T_FLAT) / .25));
  const [cx, cy, z] = camAt(args.cam, t); cam(cx, cy, z);
  setBack(t); r10wall(t); r10ticket2(t);
  const j = r10jar(t), sk = shelfShake(t); if (!j.inPot && !j.flying) jar(j.x + sk, j.y, j.tilt, { pivot: j.pivot });
  setTop(t);
  for (const [th, a] of R10_THUDS) if (th < T_BOOM + .1 && a > .5) dust(r10jarX(th) + 20 * fxRand(th), SH_Y + 14, th, t, { n: Math.round(4 + 3 * a), spread: .5, dur: .55 });   // dust shaken loose
  dust(900, SH_Y + 14, T_BOOM, t, { n: 22, spread: 1.6, dur: .8 }); dust(1110, G - 560, T_BOOM, t, { n: 14, spread: 1.2, dur: .8 });
  dust(1100, G - 520, T_POLITE, t, { n: 2, spread: .2, dur: .4 });
  if (t < R10_H1) {   // r9C's performance, drawn exactly as r9C drew it
    const poseAt = tt => r10dev(tt)[0], live = tt => mixedTwos(poseAt, tt, 150);
    speedSmear(live, (J, al) => { x.globalAlpha = al; drawStickCurve(J, ASSET('HL-CHAR-DEV').ink, { h: HF, lw: HF * .042, shade: false }) }, t, { thr: 220 });
    trail(tt => poseAt(tt).haR, t, T_HOP - .32, T_HOP + .02); trail(tt => poseAt(tt).haR, t, T_SMACK - .3, T_SMACK + .03); trail(tt => poseAt(tt).haL, t, T_SMACK - .3, T_SMACK + .03);
    dev(live(t));
    const feetAt = tt => { const J = base(tt); return [(J.toL[0] + J.toR[0]) / 2, G] };
    dust(...feetAt(T_TAKE), T_TAKE, t, { n: 8, spread: .7 }); dust(...feetAt(T_LAND), T_LAND, t, { n: 10 }); dust(...feetAt(T_JTAKE), T_JTAKE, t, { n: 10 });
  } else { const [J, m] = r10devLive(t); r10drawDev(J, m) }
  { const J = base(T_FLAT + .05); dust((J.hip[0] + J.head[0]) / 2, G, T_FLAT, t, { n: 16, spread: 1.4, dur: .6 }) }
  if (j.flying) { jar(j.x, j.y, j.tilt, { pivot: 0 }); trail(tt => { const q = r10jar(tt); return [q.x, q.y - 48] }, t, T_BOOM + .05, T_PLOP - .02, { span: .18 }) }
  if (j.inPot) { const L = ASSET('HL-LOC-KITCHEN'); jar(j.x, j.y, j.tilt, { pivot: 0 }); x.fillStyle = L.pot; x.beginPath(); x.roundRect(-110, G - 420, 190, 114, 14); x.fill(); x.fillStyle = L.potRim; x.fillRect(-122, G - 430, 214, 16) }   // inside the pot
  burst(POT_X, G - 440, T_PLOP, t, { a0: -3.3 }) };
// contact audit (r10): r9C's arm-clear promises before the handoff; feet on the floor throughout; the jar lands in the pot
// and never passes through his head on its flight
const AUDIT_R9 = window.AUDIT;
window.AUDIT = t => { const [J] = r10dev(t), out = [];
  if (t < R10_H1) for (const o of AUDIT_R9(t)) if (!/jar/.test(o.what)) out.push(o);
  if (t >= R10_H1) out.push({ kind: 'floor', what: 'feet never sink into the floor', y: Math.max(J.toL[1], J.toR[1], J.anL[1], J.anR[1]), floor: G, max: 4 });
  const q = r10jar(t), hc = headCircle(J);
  if (q.flying) out.push({ kind: 'clear', what: 'the flying jar clears his head', seg: [hc, hc], circle: [q.x, q.y - 48, 26 + hc[2] * .8] });
  if (t > T_PLOP + .2) out.push({ kind: 'attach', what: 'the jar lands in the pot', a: [q.x, q.y], b: [POT_X, G - 396], max: 30 });
  return out };
window.R10 = { T_FLAT, R10_H1, OX: R10_OX, THUDS: R10_THUDS, T_BOOM, T_PLOP, T_POLITE, T_DING2, END: R10_END };
