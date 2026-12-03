// A07 "Bass Drop" drills (script r3): the new moves practised on their own, in the A07 look (curved limbs, dust).
// Moves: groove (first). The venue's kick is 100 BPM: one beat = 0.6 s = 18 frames.
const BEAT = .6, T_BOB = 1.2, T_SH = 2.4, T_FULL = 3.6;
const DSEGS = [{ clip: CLIPS.stand, from: 14.9, at: 0 }, { clip: CLIPS.groove, from: T_FULL, at: T_FULL }];
const DMO = { x0: 0, floor: G, ppm: PPM, ground: false, blend: .5 };
const dbase = t => { const J = mocapSeq(DSEGS, t, DMO), low = Math.max(J.toL[1], J.toR[1], J.anL[1], J.anR[1]); return low > G ? shiftJ(J, 0, G - low) : J };
const dface = J => (J.toR[0] - J.anR[0]) + (J.toL[0] - J.anL[0]) >= 0 ? 1 : -1;
// the beat: a sharp dip that peaks 1 frame after each thud and decays over about 4 frames (rubber-hose: an extreme on every beat)
const beatK = t => { if (t < 0) return 0; const u = t % BEAT; return u < .033 ? u / .033 : Math.exp(-(u - .033) / .11) };
function nod(J, a) { const dx = J.head[0] - J.neck[0], dy = J.head[1] - J.neck[1], c = Math.cos(a), s = Math.sin(a);
  return { ...J, head: [J.neck[0] + dx * c - dy * s, J.neck[1] + dx * s + dy * c, J.head[2]] } }

// groove (attempt 2): the capture alone is too subtle (knees move 0.15 m), so the weight comes from a beat layer
// (rubber-hose rules: an extreme on every beat, squash on the beat, stretch off it): hips drop and the torso compresses on
// each thud and rise with a little overshoot; the heels pop off the beat, alternating feet; the shoulders roll; the head
// nods about 2 frames late. Stages: head only, then half strength, then the full groove with the head tipped back.
function grooveLayer(J, t, amp, headOnly) { if (amp <= 0) return J; const f = dface(J), n = Math.floor(t / BEAT + 1e-6), u = t - n * BEAT,
    down = u < .05 ? u / .05 : Math.exp(-(u - .05) / .13) * Math.cos((u - .05) * 9), lag = Math.max(0, u - .066), nd = lag < .05 ? lag / .05 : Math.exp(-(lag - .05) / .14);
  if (!headOnly) { J = coilLayer(J, Math.max(0, down) * amp, { dir: -f, lean: -.16, drop: 64, back: 0 });   // attempt 3: 12 % of his height (7 % was invisible)          // squash on the thud, rise with overshoot
    if (down < 0) J = stretchLayer(J, -down * amp * .5);
    const side = n % 2 ? 'L' : 'R', pop = Math.sin(Math.PI * Math.min(1, Math.max(0, (u - .2) / .35))) * amp * 1.4;    // a heel pops off the beat
    J['an' + side] = [J['an' + side][0], J['an' + side][1] - 26 * pop, J['an' + side][2]];
    const roll = (n % 2 ? 1 : -1) * .15 * amp * Math.sin(Math.PI * u / BEAT), [px, py] = J.hip;                      // the shoulders roll, beat by beat
    for (const k of ['chest', 'neck', 'head', 'shR', 'shL', 'elR', 'elL', 'haR', 'haL']) { const dx = J[k][0] - px, dy = J[k][1] - py; J[k] = [px + dx * Math.cos(roll) - dy * Math.sin(roll), py + dx * Math.sin(roll) + dy * Math.cos(roll), J[k][2]] } }
  return nod(J, .3 * nd * amp * f) }
function stretchLayer(J, k) { const ys = Math.max(J.toL[1], J.toR[1]), out = {}; for (const n in J) out[n] = /^(an|to)/.test(n) ? J[n] : [J[n][0], ys + (J[n][1] - ys) * (1 + .05 * k), J[n][2]]; return out }
function groove0(t) { let J = dbase(t); const f = dface(J), L = armLen(J);
  const gk = 1 - smooth(phase(t, T_FULL - .3, T_FULL + .5));                                                        // goalkeeper: low, wide, arms out
  if (gk > 0) { J = coilLayer(J, gk, { dir: -f, lean: -.16, drop: 70, back: 0 });
    const S2 = shoulderPt(J); J = armTo(J, 'R', [S2[0] + f * L * .9, S2[1] - L * .08], gk, -1); J = armTo(J, 'L', [S2[0] + f * L * .8, S2[1] + L * .12], gk, -1) }   // attempt 3: forward at chest height, not up by the head
  const st = t < T_SH ? smooth(phase(t, T_BOB - .1, T_BOB + .2)) * .7 : t < T_FULL ? .55 : 1;
  J = grooveLayer(J, t, t < T_BOB - .1 ? 0 : st, t < T_SH);
  const s3 = smooth(phase(t, T_FULL, T_FULL + .6)); if (s3 > 0) J = lookUp(J, .45 * s3);
  return J }
// loose arms and head: follow-through (engine/rig.js), strongest in the full groove
const groove = t => { const J = groove0(t), w = .4 + .6 * smooth(phase(t, T_FULL, T_FULL + .6)), S = springPose(groove0, t, { pre: .35, dt: 1 / 120 }), out = {};
  for (const n in J) out[n] = S[n] ? [J[n][0] + (S[n][0] - J[n][0]) * w, J[n][1] + (S[n][1] - J[n][1]) * w, J[n][2]] : J[n]; return out };

function drillSet(t, b) { const L = ASSET('HL-LOC-KITCHEN'), sx = 3 * b;   // the wall thuds: everything behind him jolts on the beat
  x.save(); x.translate(sx, 0);
  x.fillStyle = L.wall; x.fillRect(-3000, -3000, 7000, 3000 + G); x.fillStyle = L.tile; x.fillRect(-3000, G - 520, 7000, 230);
  x.fillStyle = 'rgba(40,30,20,' + (.10 * b).toFixed(3) + ')'; x.fillRect(-3000, -3000, 7000, 3000 + G);
  x.restore(); x.fillStyle = L.floor; x.fillRect(-3000, G, 7000, 2000); x.fillStyle = 'rgba(0,0,0,.12)'; x.fillRect(-3000, G, 7000, 6) }

S.drills = (u, t, d, args) => { SHAKE = 0;
  const J = groove(t), b = t > T_BOB - .6 ? beatK(t) : 0, hx = J.hip[0];
  cam(hx, G - 330, 1.85); drillSet(t, b);
  const k = Math.floor(t / BEAT + 1e-6) * BEAT; if (t >= T_BOB - .6) dust(hx - 40 + 60 * fxRand(k), G - 470, k, t, { n: 5, spread: .4, dur: .5 });   // dust shaken loose on each thud
  dev(J) };
