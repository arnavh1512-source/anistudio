// Half Landing A07 "Top Shelf": shared helpers. Looks come from window.ASSETS (only the asset versions a shot declares).
// Body motion is CMU Graphics Lab motion capture (CLIPS, embedded by make_a07.py), drawn in the reference stick look.
// Hand-posed only where capture cannot supply the action: the overhead arm on each reach and the jar lift.
const ASSET = id => { const a = window.ASSETS[id]; if (!a) throw new Error('shot does not declare asset ' + id); return a };
const PPM = 300, HF = 520;                               // pixels per metre; drawn figure height for line weight and head
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mixv = (a, b, k) => a + (b - a) * k;
const smooth = k => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k) };
const phase = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

// the shoulder point drawStickRef draws the arms from
function shoulderPt(J) { return [J.chest[0] + (J.neck[0] - J.chest[0]) * .9, J.chest[1] + (J.neck[1] - J.chest[1]) * .9] }
// two-bone arm IK toward a target; k blends from the captured arm (0) to the solved arm (1); bend: +1 elbow out to the back
function armTo(J, side, target, k, bend = 1) { if (k <= 0) return J; const S = shoulderPt(J), E = J['el' + side], Hd = J['ha' + side];
  const lu = Math.hypot(E[0] - S[0], E[1] - S[1]), lf = Math.hypot(Hd[0] - E[0], Hd[1] - E[1]), dx = target[0] - S[0], dy = target[1] - S[1];
  const d = clamp(Math.hypot(dx, dy), Math.abs(lu - lf) + 1, lu + lf - .5), a = Math.atan2(dy, dx), c = clamp((lu * lu + d * d - lf * lf) / (2 * lu * d), -1, 1), b = Math.acos(c) * bend;
  const e2 = [S[0] + Math.cos(a - b) * lu, S[1] + Math.sin(a - b) * lu], h2 = [S[0] + Math.cos(a) * d, S[1] + Math.sin(a) * d], out = { ...J };
  out['el' + side] = [mixv(E[0], e2[0], k), mixv(E[1], e2[1], k), E[2]]; out['ha' + side] = [mixv(Hd[0], h2[0], k), mixv(Hd[1], h2[1], k), Hd[2]]; return out }
const armLen = J => { const S = shoulderPt(J); return Math.hypot(J.elR[0] - S[0], J.elR[1] - S[1]) + Math.hypot(J.haR[0] - J.elR[0], J.haR[1] - J.elR[1]) };
// tiptoe: lift the body by k*lift px with the toes kept on the floor (heels come up)
function tiptoe(J, k, lift = 22) { if (k <= 0) return J; const o = {}; for (const n in J) o[n] = [J[n][0], J[n][1] - lift * k, J[n][2]];
  for (const s of ['L', 'R']) o['to' + s] = [J['to' + s][0], J['to' + s][1], J['to' + s][2]]; return o }
// a small strain tremble on the reaching arms (deterministic)
function tremble(J, k, t) { if (k <= 0) return J; const o = { ...J }; for (const n of ['haL', 'haR', 'elL', 'elR']) o[n] = [J[n][0] + Math.sin(t * 61 + n.length) * 2.2 * k, J[n][1] + Math.sin(t * 47) * 1.6 * k, J[n][2]]; return o }
// look up: turn the head back about the neck by k (0..1) of ~0.6 rad, toward the facing side's upper back
function lookUp(J, k) { if (k <= 0) return J; const face = (J.toR[0] - J.anR[0]) + (J.toL[0] - J.anL[0]) >= 0 ? 1 : -1, a = -face * .6 * k, dx = J.head[0] - J.neck[0], dy = J.head[1] - J.neck[1];
  return { ...J, head: [J.neck[0] + dx * Math.cos(a) - dy * Math.sin(a), J.neck[1] + dx * Math.sin(a) + dy * Math.cos(a), J.head[2]] } }
function shiftJ(J, dx, dy) { const o = {}; for (const n in J) o[n] = [J[n][0] + dx, J[n][1] + dy, J[n][2]]; return o }

// Dev: reference stick look + identity (apron on the torso, red clogs, hair tuft); drawn from captured joints
function dev(J, o = {}) { const C = ASSET('HL-CHAR-DEV'), A = ASSET('HL-WARD-DEV-APRON'), SH = ASSET('HL-WARD-DEV-SHOES');
  drawStickCurve(J, C.ink, { h: HF, lw: HF * .042 });   // r7: curved limbs (engine/rig.js); r8: thinner line (Alan Becker study: 5.2 % -> 4.2 % of height)
  const S = shoulderPt(J), Hp = J.hip, ux = Hp[0] - S[0], uy = Hp[1] - S[1], L = Math.hypot(ux, uy) || 1, nx = uy / L, ny = -ux / L;   // torso axis and its normal
  const face = (J.toR[0] - J.anR[0]) + (J.toL[0] - J.anL[0]) >= 0 ? 1 : -1, fn = [nx * face, ny * face], at = (fu, fw) => [S[0] + ux * fu + fn[0] * fw * L, S[1] + uy * fu + fn[1] * fw * L];
  x.save(); x.fillStyle = A.color; x.strokeStyle = A.trim; x.lineWidth = 6; x.lineJoin = 'round'; x.beginPath();   // apron: bib on the chest, skirt below the hip
  const P = [at(.22, .1), at(.22, .26), at(1.0, .34), at(1.5, .3), at(1.5, .04), at(1.0, .02)]; P.forEach((p, i) => i ? x.lineTo(...p) : x.moveTo(...p)); x.closePath(); x.fill(); x.stroke();
  x.strokeStyle = A.trim; x.lineWidth = 5; x.beginPath(); x.moveTo(...at(1.0, .03)); x.lineTo(...at(1.06, -.2)); x.stroke(); x.restore();
  for (const s of ['L', 'R']) { const an = J['an' + s], to = J['to' + s], a = Math.atan2(to[1] - an[1], to[0] - an[0]);   // clogs (unique red: foot-contact gate)
    x.save(); x.translate(an[0] + Math.cos(a) * 14, an[1] + Math.sin(a) * 14); x.rotate(a); x.fillStyle = SH.color; x.beginPath(); x.ellipse(4, -2, 26, 13, 0, 0, 7); x.fill();
    x.fillStyle = SH.sole; x.fillRect(-20, 8, 50, 6); x.restore() }
  const hx = J.head[0] - J.neck[0], hy = J.head[1] - J.neck[1], hl = Math.hypot(hx, hy) || 1, r = HF * .105, hc = [S[0] + hx / hl * r * 1.08, S[1] + hy / hl * r * 1.08];
  x.save(); x.strokeStyle = C.hair; x.lineCap = 'round'; x.lineWidth = 7; const ha = Math.atan2(hy, hx);   // hair tuft on the crown, turned with the head
  for (let i = 0; i < 4; i++) { const a = ha - .7 + i * .35 - face * .15; x.beginPath(); x.moveTo(hc[0] + Math.cos(a) * r * .8, hc[1] + Math.sin(a) * r * .8); x.lineTo(hc[0] + Math.cos(a - face * .3) * r * 1.35, hc[1] + Math.sin(a - face * .3) * r * 1.35); x.stroke() }
  x.restore(); return { head: hc, r } }

// a caramel jar: centre-bottom at (bx, by), tilt in rad around its bottom corner pivot (k = 0 centre, -1 left, +1 right)
function jar(bx, by, tilt = 0, o = {}) { const S = ASSET('HL-PROP-SHELF'), w = S.jarW, h = S.jarH; x.save(); x.translate(bx + (o.pivot || 0) * w / 2, by); x.rotate(tilt); x.translate(-(o.pivot || 0) * w / 2, 0);
  x.fillStyle = S.caramel; x.beginPath(); x.roundRect(-w / 2 + 6, -h * .72, w - 12, h * .72 - 4, 10); x.fill();
  x.fillStyle = S.glass; x.strokeStyle = S.glassEdge; x.lineWidth = 4; x.beginPath(); x.roundRect(-w / 2, -h, w, h, 14); x.fill(); x.stroke();
  x.fillStyle = S.label; x.fillRect(-w / 2 + 8, -h * .58, w - 16, h * .28); x.fillStyle = S.caramel; x.font = '700 15px Inst, sans-serif'; x.textAlign = 'center'; x.fillText('CARAMEL', 0, -h * .4);
  x.fillStyle = S.lid; x.beginPath(); x.roundRect(-w / 2 - 3, -h - 16, w + 6, 20, 6); x.fill(); x.fillStyle = 'rgba(255,255,255,.45)'; x.fillRect(-w / 2 + 8, -h + 10, 7, h * .5); x.restore() }
// impact lines (stick-reference hit accent), speed lines
function burst(px, py, t0, t, o = {}) { const k = (t - t0) / (o.dur || .2); if (k <= 0 || k >= 1) return; x.save(); x.strokeStyle = o.col || '#1c1c1f'; x.lineCap = 'round'; x.lineWidth = 7 * (1 - k) + 2; x.globalAlpha = 1 - k;
  for (let i = 0; i < 7; i++) { const a = (o.a0 ?? -3) + i * .5, r0 = 40 + k * 30, r1 = 70 + k * 50; x.beginPath(); x.moveTo(px + Math.cos(a) * r0, py + Math.sin(a) * r0); x.lineTo(px + Math.cos(a) * r1, py + Math.sin(a) * r1); x.stroke() } x.restore() }

// r8 (Alan Becker study): every contact answers with debris. Seeded flecks burst from a floor contact and settle.
function dust(px, py, t0, t, o = {}) { const u = t - t0, D = o.dur || .45; if (u < 0 || u > D) return; const k = u / D, n = o.n || 12, sp = o.spread || 1;
  x.save(); x.fillStyle = o.col || '#efe5cf'; x.strokeStyle = 'rgba(60,50,40,.35)'; x.lineWidth = 2;
  for (let i = 0; i < n; i++) { const r1 = fxRand(i * 3.1 + t0), r2 = fxRand(i * 7.7 + t0 * 3), a = -Math.PI * (.08 + .84 * r1), v = (90 + 170 * r2) * sp;
    const d = v * (1 - Math.pow(1 - k, 2.2)) * 1.3, qx = px + Math.cos(a) * d * 1.4, qy = py + Math.sin(a) * d * .7 + 60 * k * k, sz = (18 + 22 * r2) * (1 - k * .6);   // r8 still check: a third this size was invisible
    x.globalAlpha = (1 - k) * .95; x.beginPath(); x.rect(qx - sz / 2, qy - sz / 2, sz, sz); x.fill(); x.stroke() } x.restore() }
// r8: a fast hand leaves a tapered arc trail along its real path (not a ghost of the body)
function trail(pathAt, t, t0, t1, o = {}) { if (t < t0 || t > t1 + (o.fade || .1)) return; const fade = t > t1 ? 1 - (t - t1) / (o.fade || .1) : 1, n = 9, span = o.span || .14, P = [];
  for (let i = 0; i <= n; i++) P.push(pathAt(Math.max(t0, t - span * (1 - i / n))));
  x.save(); x.strokeStyle = o.col || '#1c1c1f'; x.lineCap = 'round';
  for (let i = 1; i < P.length; i++) { x.globalAlpha = .55 * fade * i / n; x.lineWidth = (o.w || 10) * i / n; x.beginPath(); x.moveTo(P[i - 1][0], P[i - 1][1]); x.lineTo(P[i][0], P[i][1]); x.stroke() } x.restore() }
