// techniques.js: reusable camera and look techniques proven in our drills and in the mosquito explainer (2026-11-29).
// Loaded on every shot page; a shot's render key depends on this file only when its scenes call one of these functions.
//
//   camTrack(keys, t)            motivated camera: keys = [[t, cx, cy, z], ...], smoothstep between. Give the camera a key per
//                                story beat so it travels to each event (mosquito v2: motion 2.1% -> 4.4%, 15 -> 55 moves).
//   diveZoom(t, t0, t1, size, p) the accelerating dive measured on reference-ig-06: zoom = size^(k^p). p 2.6-3 puts half the
//                                zoom at ~77-79% of the move (the reference: 71-79%). Use 1/diveZoom for a pull-out shape.
//   pullOut(t, t0, t1, from)     decelerating pull-out (half done early, as measured: 28%), returns the zoom from `from` to 1.
//   colourSwap(ctx, a, col)      fill the whole frame with the target colour at alpha a. Dive into a glow until this colour
//                                fills the frame, then start the next scene in the same colour: no visible cut.
//   pixelCanvas(w, h)            hard pixel art: draw on a small canvas, then blit() scales it to the frame with no smoothing.
//                                Draw labels on it too, so text is pixel text.
//   logClock(ticks, t)           the fast-clock label for time t from [[t, 'MIN 5'], ...] (space ticks log-like: sec, min, h, days).
function camTrack(keys,t){ let i=0; while(i<keys.length-2&&t>=keys[i+1][0]) i++; const a=keys[i], b=keys[Math.min(i+1,keys.length-1)];
  if(a===b||b[0]===a[0]) return {cx:a[1],cy:a[2],z:a[3]}; const k=Math.max(0,Math.min(1,(t-a[0])/(b[0]-a[0]))), e=k*k*(3-2*k);
  return {cx:a[1]+(b[1]-a[1])*e,cy:a[2]+(b[2]-a[2])*e,z:a[3]+(b[3]-a[3])*e} }
function diveZoom(t,t0,t1,size,p=2.8){ const k=Math.max(0,Math.min(1,(t-t0)/(t1-t0))); return Math.pow(size,Math.pow(k,p)) }
function pullOut(t,t0,t1,from){ const k=Math.max(0,Math.min(1,(t-t0)/(t1-t0))), e=1-Math.pow(1-k,3); return from+(1-from)*e }
function colourSwap(ctx,a,col){ if(a<=0) return; ctx.save(); ctx.setTransform(1,0,0,1,0,0); ctx.globalAlpha=Math.min(1,a); ctx.fillStyle=col; ctx.fillRect(0,0,ctx.canvas.width,ctx.canvas.height); ctx.restore() }
function pixelCanvas(w,h){ const c=document.createElement('canvas'); c.width=w; c.height=h; const pg=c.getContext('2d');
  return {g:pg,w,h,blit(){ x.save(); x.setTransform(1,0,0,1,0,0); x.imageSmoothingEnabled=false; x.drawImage(c,0,0,W,H); x.restore() }} }
function logClock(ticks,t){ let s=''; for(const [tt,label] of ticks) if(tt<=t) s=label; return s }
// frame-fill report for shot_scale.mjs: scenes that call frameShot record what they asked for and what the frame got
function shotReport(kind,share){ window.__shotinfo={kind,share:Math.round(share*1000)/1000} }
// ---- motion capture (owner, 2026-11-29: hand-typed pose blends read as "AI generated"; drive the sticks with real motion) ----
// mocap_to_json.py turns CMU ASF/AMC into {fps, names, frames:[[x,y,depth,...]]} (metres, y up, side view).
//   mocapAt(clip, t, o)   joints in canvas px at clip time t: o = {x0, floor, ppm, mirror, warp:[[sceneT, clipT], ...], tScene}
//                         x0 = canvas x of the hips at the clip's first warped frame; warp retimes the clip piecewise-linearly
//                         (keep slopes 0.8-1.25 or the motion reads sped up / slowed down).
//   hitLayer(J, hits, t, o) additive hit reaction on top of the capture: per hit time, the upper body rotates about the hips
//                         away from the attacker (damped spring), the head lags one beat behind (overlap). o = {dir, amp}.
//   drawMocap(J, col, o)  our stick look: far limbs first and a shade darker, round joints, head circle on the neck line.
function warpT(warp,t){ if(!warp||!warp.length) return t; let i=0; while(i<warp.length-2&&t>=warp[i+1][0]) i++;
  const a=warp[i], b=warp[i+1]||a; if(b===a) return a[1]+(t-a[0]); return a[1]+(t-a[0])*(b[1]-a[1])/(b[0]-a[0]) }
function mocapAt(clip,t,o){ const ct=warpT(o.warp,t), fr=Math.max(0,Math.min(clip.frames.length-1.001,ct*clip.fps)), i=Math.floor(fr), k=fr-i;
  const A=clip.frames[i], B=clip.frames[i+1]||A, ref=clip.frames[Math.max(0,Math.min(clip.frames.length-1,Math.round(warpT(o.warp,0)*clip.fps)))];
  const s=o.mirror?-1:1, J={}; clip.names.forEach((n,q)=>{ const xx=A[q*3]+(B[q*3]-A[q*3])*k, yy=A[q*3+1]+(B[q*3+1]-A[q*3+1])*k, dd=A[q*3+2]+(B[q*3+2]-A[q*3+2])*k;
    J[n]=[o.x0+s*(xx-ref[0])*o.ppm, o.floor-yy*o.ppm, s*dd] }); return J }
function hitLayer(J,hits,t,o){ let th=0, hd=0; for(const h of hits){ const u=t-h; if(u<0) continue;
    th+=(o.amp||.32)*Math.exp(-u*7)*Math.sin(u*14); const v=u-.05; if(v>0) hd+=(o.amp||.32)*.9*Math.exp(-v*6)*Math.sin(v*12) }
  if(!th&&!hd) return J; const [px,py]=J.hip, R=(p,a)=>{ const dx=p[0]-px, dy=p[1]-py, c=Math.cos(a), s=Math.sin(a); return [px+dx*c-dy*s, py+dx*s+dy*c, p[2]] };
  const a=-th*(o.dir||1), out={...J}; for(const n of ['chest','neck','shR','elR','haR','shL','elL','haL']) out[n]=R(J[n],a);
  const nk=out.neck, hh=J.head, dx=hh[0]-J.neck[0], dy=hh[1]-J.neck[1], b=a-hd*(o.dir||1)*.8, c=Math.cos(b), s=Math.sin(b);
  out.head=[nk[0]+dx*c-dy*s, nk[1]+dx*s+dy*c, hh[2]]; return out }
function drawMocap(J,col,o={}){ const lw=o.lw||15, dark=o.dark||'rgba(0,0,0,.28)';
  const line=(...ps)=>{ x.beginPath(); x.moveTo(ps[0][0],ps[0][1]); for(const p of ps.slice(1)) x.lineTo(p[0],p[1]); x.stroke() };
  x.save(); x.lineCap='round'; x.lineJoin='round'; x.lineWidth=lw;
  const limbs={R:[['hipR','knR','anR','toR'],['shR','elR','haR']], L:[['hipL','knL','anL','toL'],['shL','elL','haL']]};
  const dR=(J.hipR[2]+J.shR[2]), dL=(J.hipL[2]+J.shL[2]), far=dR<dL?'R':'L', near=far==='R'?'L':'R';
  const pass=(side,shade)=>{ for(const ch of limbs[side]){ const p=ch.map(n=>J[n]); const root=ch[0].startsWith('hip')?J.hip:J.neck;
      x.strokeStyle=col; line(root,...p); if(shade){ x.strokeStyle=dark; line(root,...p) } } };
  pass(far,true); x.strokeStyle=col; line(J.hip,J.chest,J.neck);
  const hx=J.neck[0]+(J.head[0]-J.neck[0])*.62, hy=J.neck[1]+(J.head[1]-J.neck[1])*.62, r=o.headR||lw*2.1;
  line(J.neck,[hx,hy]); x.fillStyle=col; x.beginPath(); x.arc(hx,hy,r,0,7); x.fill(); pass(near,false); x.restore() }
//   mocapSeq(segs, t, o)  splice several captured clips into one performance: segs = [{clip, from, at, mirror}] (from = clip
//                         time in the clip's own seconds, at = scene time it starts). Each new segment is root-aligned to where
//                         the previous one is at that moment and cross-faded over o.blend s (default .17 = 5 frames), so a
//                         jab can flow into a recorded fall. o = {x0, floor, ppm, blend}. Clips may carry t0 (trim start).
//                         seg.push = [px, s, 'back'?] adds an eased drift after the segment starts (a knock-back travels away from
//                         the hitter even when the captured fall slides its feet the other way). seg.rate retimes the segment.
//                         Motion style from reference-ig-03 (stick_motion.py: 3-frame action bursts, short holds, bodies that
//                         travel and tip far): seg.accent = {fast: 1.5, slow: .6, hold: 2} retimes the clip so its fast parts
//                         play faster and its slow parts slower, with a hold of `hold` frames on each settled pose; seg.travel
//                         multiplies how far the hips travel; seg.lean multiplies the body's lean from vertical.
//                         seg.air = [t0, dur, height, tuck, tilt] adds a jump arc (scene times) after the ground lock, with an
//                         optional tuck (0-1) and tilt (rad, toward the leap) that peak at the top.
//                         o.ground: every frame the lowest joint is put on the floor (no floating feet or hovering hips after
//                         a splice; do not use it for jumps).
//                         o.plants: [{ joint: 'toL', from: .2, to: .4, release: .1 }] holds an authored support point in X,
//                         then eases back to the captured path. Times are scene seconds; one supporting foot at a time.
//   foldLayer(J, t0, t, o) a body-shot fold that stays: the upper body bends toward the hitter (o.dir), snaps in fast, settles to
//                         o.hold rad and recovers over o.tau s; the head drops further (overlap). o = {dir, amp, hold, tau}.
function mocapRaw(clip,ct,mirror,ppm,floor){ const fr=Math.max(0,Math.min(clip.frames.length-1.001,(ct-(clip.t0||0))*clip.fps)), i=Math.floor(fr), k=fr-i;
  const A=clip.frames[i], B=clip.frames[i+1]||A, s=mirror?-1:1, J={};
  clip.names.forEach((n,q)=>{ J[n]=[s*(A[q*3]+(B[q*3]-A[q*3])*k)*ppm, floor-(A[q*3+1]+(B[q*3+1]-A[q*3+1])*k)*ppm, s*(A[q*3+2]+(B[q*3+2]-A[q*3+2])*k)] }); return J }
function mocapPlantOffset(segs, sample, pose, t, plants) {
  if (!Array.isArray(plants)) throw new Error("mocapSeq plants must be an array");
  let end = 0;
  for (const plant of plants) {
    const { joint, from, to, release = .1 } = plant || {};
    if (!["anL", "anR", "toL", "toR"].includes(joint) ||
        ![from, to, release].every(Number.isFinite) || from < 0 || to <= from || release <= 0) {
      throw new Error("mocapSeq plant needs a foot joint, 0 <= from < to, and a positive release");
    }
    if (from < end) throw new Error("mocapSeq plants must be ordered and cannot overlap");
    end = to;
    if (segs.some((seg, i) => {
      if (!seg.air || !seg.air[2]) return false;
      const [start, duration] = seg.air;
      return Math.max(from, start, seg.at) < Math.min(to, start + duration, segs[i + 1]?.at ?? Infinity);
    })) throw new Error("mocapSeq cannot plant a foot during an authored jump");
  }

  function footX(joints, joint) {
    const x = joints[joint]?.[0];
    if (!Number.isFinite(x)) throw new Error(`mocapSeq plant joint is missing from the capture: ${joint}`);
    return x;
  }
  let releaseAt = 0, releaseDuration = 1, releasedOffset = 0;
  function carry(time) {
    const u = Math.min(1, Math.max(0, (time - releaseAt) / releaseDuration));
    return releasedOffset * (1 - u * u * (3 - 2 * u));
  }
  for (const { joint, from, to, release = .1 } of plants) {
    if (t < from) break;
    // Inherit an unfinished release so switching support cannot jump sideways.
    const anchor = footX(sample(from), joint) + carry(from);
    if (t < to) return anchor - footX(pose, joint);
    releasedOffset = anchor - footX(sample(to), joint);
    releaseAt = to;
    releaseDuration = release;
  }
  return carry(t);
}
function mocapSeq(segs,t,o){ const bl=o.blend??.17, pushAt=(g,tt)=>{ if(!g.push) return 0; const k=Math.max(0,Math.min(1,(tt-g.at)/g.push[1]));
    // push[2]==='back' overshoots about 12% and settles (a knock-back that lands and rocks back), else eases out
    if(g.push[2]==='back'){ const c=1.7, u=k-1; return g.push[0]*(1+(c+1)*u*u*u+c*u*u) } return g.push[0]*(1-Math.pow(1-k,2)) };
  const raw=(g,tt)=>{ const ct=g.accent?accentClipT(g,tt-g.at,o):g.from+(tt-g.at)*(g.rate||1); let J=mocapRaw(g.clip,ct,g.mirror,o.ppm,o.floor);
    if(g.travel&&g.travel!==1){ const h0=mocapRaw(g.clip,g.from,g.mirror,o.ppm,o.floor).hip[0], dx=(J.hip[0]-h0)*(g.travel-1); for(const n in J) J[n][0]+=dx }
    if(g.lean&&g.lean!==1) J=leanMore(J,g.lean);
    const d=pushAt(g,tt); if(d) for(const n in J) J[n][0]+=d; return J };
  const off=[o.x0-raw(segs[0],segs[0].at).hip[0]];
  for(let i=1;i<segs.length;i++){ const p=raw(segs[i-1],segs[i].at).hip[0]+off[i-1]; off.push(p-raw(segs[i],segs[i].at).hip[0]) }
  const sh=(J,d)=>{ const o2={}; for(const n in J) o2[n]=[J[n][0]+d,J[n][1],J[n][2]]; return o2 };
  const gr=J=>{ if(!o.ground) return J; let lo=-1e9; for(const n in J) lo=Math.max(lo,J[n][1]); const dy=o.floor-lo; if(Math.abs(dy)<.5) return J; const g={}; for(const n in J) g[n]=[J[n][0],J[n][1]+dy,J[n][2]]; return g };
  // seg.air = [t0, dur, height]: an authored jump arc added after the ground lock (the lock alone would flatten any leap)
  // air[3] = tuck 0-1 (knees and feet pull up toward the hips at the top), air[4] = tilt in rad (the body leans into the leap)
  const air=(J,g,tt)=>{ const a=g.air; if(!a) return J; const u=(tt-a[0])/a[1]; if(u<=0||u>=1) return J; const arc=4*u*(1-u), dy=a[2]*arc, q={};
    const leg=Math.hypot(J.hip[0]-J.anR[0],J.hip[1]-J.anR[1])||1, tk=(a[3]||0)*arc*leg, tilt=(a[4]||0)*arc, [hx,hy]=J.hip, c=Math.cos(tilt), sn=Math.sin(tilt);
    for(const n in J){ let [px,py,pz]=J[n]; if(/^kn/.test(n)) py-=tk*.45; if(/^(an|to)/.test(n)) py-=tk*.75;
      const dx=px-hx, dy2=py-hy; q[n]=[hx+dx*c-dy2*sn, hy+dx*sn+dy2*c-dy, pz] } return q };
  const sample=tt=>{ let i=0; while(i<segs.length-1&&tt>=segs[i+1].at) i++;
    const g=segs[i], cur=sh(raw(g,tt),off[i]); if(i===0||tt-g.at>=bl) return air(gr(cur),g,tt);
    const prev=sh(raw(segs[i-1],tt),off[i-1]), k=(tt-g.at)/bl, e=k*k*(3-2*k), out={};
    for(const n in cur) out[n]=[prev[n][0]+(cur[n][0]-prev[n][0])*e, prev[n][1]+(cur[n][1]-prev[n][1])*e, prev[n][2]+(cur[n][2]-prev[n][2])*e]; return air(gr(out),g,tt) };
  const pose=sample(t);
  if(o.plants===undefined) return pose;
  const dx=mocapPlantOffset(segs,sample,pose,t,o.plants);
  return dx ? sh(pose,dx) : pose }
function foldLayer(J,t0,t,o){ const u=t-t0; if(u<0) return J; const amp=o.amp||.6, hold=o.hold??.35, tau=o.tau||1.2;
  const th=(hold*Math.exp(-u/tau)+(amp-hold)*Math.exp(-u*6))*(1-Math.exp(-u*30)); const [px,py]=J.hip, d=o.dir||1;
  const R=(p,c,a)=>{ const dx=p[0]-c[0], dy=p[1]-c[1], cs=Math.cos(a), sn=Math.sin(a); return [c[0]+dx*cs-dy*sn, c[1]+dx*sn+dy*cs, p[2]] };
  const out={...J}, a=th*d; for(const n of ['chest','neck','head','shR','elR','haR','shL','elL','haL']) out[n]=R(J[n],[px,py],a);
  out.head=R(out.head,out.neck,a*.5); return out }
//   drawStickRef(J, col, o) the reference stick look (owner, 2026-11-29: "you changed the way the stick figure should look"):
//                         one hip point and one shoulder point (no doubled hip/clavicle lines), thick limbs about 5% of body
//                         height, a big round head about 21% of body height sitting on the shoulders with no neck, round
//                         ends for hands and feet. Measured on reference-ig-03. o = {h (body height px, default from J), shade}.
function drawStickRef(J,col,o={}){ const L=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const H=o.h||((L(J.hip,J.knR)+L(J.knR,J.anR)+L(J.hip,J.neck))*1.18), lw=o.lw||H*.052, r=o.r||H*.105;
  const hip=J.hip, sh=[J.chest[0]+(J.neck[0]-J.chest[0])*.9, J.chest[1]+(J.neck[1]-J.chest[1])*.9];
  const ux=J.head[0]-J.neck[0], uy=J.head[1]-J.neck[1], ul=Math.hypot(ux,uy)||1, hc=[sh[0]+ux/ul*r*1.08, sh[1]+uy/ul*r*1.08];
  const foot=(an,to)=>{ const dx=to[0]-an[0], dy=to[1]-an[1], d=Math.hypot(dx,dy)||1; return [an[0]+dx/d*lw*.9, an[1]+dy/d*lw*.9] };
  const line=(...ps)=>{ x.beginPath(); x.moveTo(ps[0][0],ps[0][1]); for(const p of ps.slice(1)) x.lineTo(p[0],p[1]); x.stroke() };
  const dR=J.hipR[2]+J.shR[2], dL=J.hipL[2]+J.shL[2], far=dR<dL?'R':'L', near=far==='R'?'L':'R';
  const limbs=s=>{ line(hip,J['kn'+s],J['an'+s],foot(J['an'+s],J['to'+s])); line(sh,J['el'+s],J['ha'+s]) };
  x.save(); x.lineCap='round'; x.lineJoin='round'; x.lineWidth=lw;
  x.strokeStyle=col; limbs(far); if(o.shade!==false){ x.strokeStyle='rgba(0,0,0,.22)'; limbs(far) }
  x.strokeStyle=col; line(hip,sh); limbs(near); x.fillStyle=col; x.beginPath(); x.arc(hc[0],hc[1],r,0,7); x.fill(); x.restore() }
// ---- screen effects (owner shared VisualizeMy's effect list, 2026-11-29; these are our own implementations) ----
//   effectLevel(t, cue)  sample an authored effect level from scene time, independent of frame order.
//   glitchFX(amt, seed)   digital glitch on the finished frame: horizontal slices shoved sideways + a red/blue channel split.
//                         amt 0-1. Use for 2-4 frames on a hit, never as a constant look.
//   crtFX(o)              old-TV look: scanlines, a soft vignette and a faint colour fringe. o = {lines, dark}.
//   dragTrail(draw, t, o) datamosh-style drag: redraws the subject at earlier times, fading and pulled along its motion, so
//                         fast moves melt across 2-4 frames. draw(tt, alpha) must draw the subject at time tt.
//   textPop(str, px, py, t0, t, o) animated text: letters pop in one by one with overshoot, then a small settle and fade.
function effectLevel(t, cue) {
  if (cue === undefined) return 0;
  if (!cue || typeof cue !== 'object' || Array.isArray(cue)) throw new TypeError('effect cue must be an object');
  const {at, attack = 0, hold = 0, release = .1, intensity = 1} = cue;
  if (!Number.isFinite(at) || at < 0 || ![attack, hold, release].every(v => Number.isFinite(v) && v >= 0)
      || !Number.isFinite(intensity) || intensity < 0 || intensity > 1) {
    throw new RangeError('effect cue needs finite non-negative times and intensity between 0 and 1');
  }
  const peak = at + attack, fade = peak + hold, end = fade + release;
  if (!Number.isFinite(end) || end <= at) throw new RangeError('effect cue needs a finite positive duration');
  if (t < at || t >= end) return 0;
  const smooth = k => k * k * (3 - 2 * k);
  if (t < peak) return intensity * smooth((t - at) / attack);
  if (t < fade) return intensity;
  return intensity * (1 - smooth((t - fade) / release));
}
function fxRand(n){ const s=Math.sin(n*127.1+311.7)*43758.5453; return s-Math.floor(s) }
function glitchFX(amt,seed=1){ if(amt<=0) return; const c=x.canvas, w=c.width, h=c.height; x.save(); x.setTransform(1,0,0,1,0,0);
  const n=Math.round(6+10*amt); for(let i=0;i<n;i++){ const y=fxRand(seed*31+i)*h, hh=8+fxRand(seed*17+i)*70*amt, dx=(fxRand(seed*7+i)-.5)*180*amt;
    x.drawImage(c,0,y,w,hh,dx,y,w,hh) }
  const k=Math.round(4+14*amt), im=x.getImageData(0,0,w,h), d=im.data, src=new Uint8ClampedArray(d);
  for(let p=0;p<d.length;p+=4){ const q=p+k*4, r=p-k*4; if(q<d.length) d[p]=src[q]; if(r>=0) d[p+2]=src[r+2] }
  x.putImageData(im,0,0); x.restore() }
function crtFX(o={}){ const c=x.canvas, w=c.width, h=c.height; x.save(); x.setTransform(1,0,0,1,0,0);
  x.fillStyle=`rgba(0,0,0,${o.dark??.16})`; const step=o.lines||4; for(let y=0;y<h;y+=step) x.fillRect(0,y,w,step/2);
  const g=x.createRadialGradient(w/2,h/2,h*.35,w/2,h/2,h*.95); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(0,0,0,.55)'); x.fillStyle=g; x.fillRect(0,0,w,h);
  x.globalCompositeOperation='screen'; x.globalAlpha=.06; x.drawImage(c,3,0); x.restore() }
function dragTrail(draw, t, o = {}) {
  const level = o.level ?? 1;
  if (level <= 0) return;
  const n = o.n || 3, dt = o.dt || 1/30, alpha = (o.alpha || .35) * level;
  for (let k = n; k >= 1; k--) draw(t - k * dt, alpha * (1 - (k - 1) / n));
}
function textPop(str,px,py,t0,t,o={}){ const u=t-t0, dur=o.dur||.9; if(u<0||u>dur) return; const sz=o.size||90, gap=o.gap||.04;
  x.save(); x.font=`800 ${sz}px ${o.font||'Inst, sans-serif'}`; x.textAlign='center'; x.textBaseline='middle';
  const ws=[...str].map(ch=>x.measureText(ch).width), tw=ws.reduce((a,b)=>a+b,0); let cx=px-tw/2;
  [...str].forEach((ch,i)=>{ const v=u-i*gap; const k=Math.max(0,Math.min(1,v/.14)); const s=k<1?(1-Math.pow(1-k,3))*1.25:1.25-.25*Math.min(1,(v-.14)/.12);
    const fade=u>dur-.2?(dur-u)/.2:1; x.globalAlpha=Math.max(0,fade)*(k>0?1:0); x.save(); x.translate(cx+ws[i]/2,py); x.scale(s,s); x.rotate((fxRand(i+3)-.5)*.25);
    x.lineWidth=sz*.14; x.strokeStyle=o.stroke||'#1c1c1f'; x.lineJoin='round'; x.strokeText(ch,0,0); x.fillStyle=o.fill||'#ffd34d'; x.fillText(ch,0,0); x.restore(); cx+=ws[i] });
  x.restore() }
//   speedSmear(poseAt, draw, t, o) ghosts only where the motion is fast, measured on reference-ig-03 10.40-10.53 s: when any
//                         joint moves more than o.thr px since the last frame (default 110 = about a body width at body
//                         height 500), copies 1, 2 and 3 frames back trail behind: alpha .75/.6/.35, blur 4/14/28 px
//                         (o.alphas, o.blurs). After the move slows, the trail stays 2 more frames at x.5 then x.2 instead of
//                         popping off, still drawn 1-3 frames behind the figure so it overlaps it (critic, smears-ghosts-01). poseAt(tt) -> joints, draw(J, alpha). Returns this frame's top joint speed (px/frame).
function speedSmear(poseAt,draw,t,o={}){ const dt=1/30, thr=o.thr||110, sp=tt=>{ const a=poseAt(tt), b=poseAt(tt-dt); let v=0;
    for(const n in a) v=Math.max(v,Math.hypot(a[n][0]-b[n][0],a[n][1]-b[n][1])); return v };
  const v0=sp(t); let lag=-1; for(let L=0;L<3;L++) if(sp(t-L*dt)>=thr){ lag=L; break } if(lag<0) return v0;
  const fade=[1,.5,.2][lag], al=o.alphas||[.75,.6,.35], bl=o.blurs||[4,14,28];
  for(let i=al.length;i>=1;i--){ x.save(); if(bl[i-1]) x.filter=`blur(${bl[i-1]}px)`; draw(poseAt(t-i*dt),al[i-1]*fade); x.restore() }
  return v0 }
//   cartoonFilter(poseAt, t, o) anticipation and follow-through on any motion: J~ = J - A.sigma^2.(J conv G''), the
//                         "cartoon animation filter" (Wang, Drucker, Agrawala, Cohen, SIGGRAPH 2006). Subtracting smoothed
//                         acceleration pulls each move back before it starts and overshoots it after it stops.
//                         o = {sigma (frames, default 3), amount A (default .8), fps 30}. Costs 6.sigma+1 pose samples.
//                         Warning (critic, anticipation-follow-01): filtering each joint's position separately stretches limbs
//                         (+19% arm on a cross) and pushes fists through targets. Use it on the root or slow body motion, not
//                         on a striking arm, and author real wind-ups (coil, hold, strike) on top of the capture.
function cartoonFilter(poseAt,t,o={}){ const sg=o.sigma||3, A=o.amount??.8, dt=1/(o.fps||30), R=Math.ceil(3*sg); const base=poseAt(t);
  let gs=0; const ws=[]; for(let k=-R;k<=R;k++){ const g=Math.exp(-k*k/(2*sg*sg)); ws.push([k,g]); gs+=g }
  const acc={}; for(const n in base) acc[n]=[0,0];
  // the truncated kernel does not sum to zero; filtering x(t+k)-x(t) keeps a still pose exactly still (critic, anticipation-follow-01:
  // the raw weights scaled every coordinate 1.3% about the world origin and sank the feet 11 px below the floor)
  for(const [k,g] of ws){ const w=(g/gs)*(k*k/(sg*sg*sg*sg)-1/(sg*sg)); if(!w||!k) continue; const J=poseAt(t+k*dt); for(const n in J){ acc[n][0]+=w*(J[n][0]-base[n][0]); acc[n][1]+=w*(J[n][1]-base[n][1]) } }
  const out={}; for(const n in base) out[n]=[base[n][0]-A*sg*sg*acc[n][0], base[n][1]-A*sg*sg*acc[n][1], base[n][2]]; return out }
//   coilLayer(J, k, o)    an authored wind-up on top of a capture (critic, anticipation-follow-01: captured punches have
//                         almost no visible coil). k 0-1 is how far into the coil: the upper body rotates about the hips away
//                         from the target (o.lean rad), the hips drop o.drop px, the striking hand o.hand ('R'|'L') pulls back
//                         o.back px. o.dir = +1 when the figure faces -x (back is +x). Drive k with coilK(t, t0, tWind, tStrike).
//   coilK(t, t0, t1, t2)  0 before t0, eases in to 1 at t1, holds to t2, then releases to 0 over the next 2 frames.
function coilK(t,t0,t1,t2){ if(t<t0) return 0; if(t<t1){ const u=(t-t0)/(t1-t0); return u*u*(3-2*u) } if(t<t2) return 1; const r=(t-t2)*15; return Math.max(0,1-r) }
function coilLayer(J,k,o={}){ if(k<=0) return J; const d=o.dir??1, a=(o.lean??.22)*k*d, drop=(o.drop??16)*k, back=(o.back??34)*k*d, [px,py]=J.hip;
  const R=p=>{ const dx=p[0]-px, dy=p[1]-py, c=Math.cos(a), s=Math.sin(a); return [px+dx*c-dy*s, py+dx*s+dy*c, p[2]] }, out={};
  for(const n in J) out[n]=['chest','neck','head','shR','elR','haR','shL','elL','haL'].includes(n)?R(J[n]):[J[n][0],J[n][1],J[n][2]];
  for(const n in out) if(!/^(an|to)/.test(n)) out[n][1]+=drop*(/^kn/.test(n)?.5:1);   // knees bend, feet stay planted
  const h=o.hand||'R'; out['ha'+h][0]+=back; out['el'+h][0]+=back*.6; out['ha'+h][1]-=back*.15*Math.abs(d); return out }
// accent timing for a mocapSeq segment: a table of clip times per output frame, built once from the clip's own speed
function accentClipT(g,u,o){ if(!g._acc){ const a=g.accent, fps=g.clip.fps, n0=(g.clip.t0||0), frames=g.clip.frames, sp=[];
    for(let i=1;i<frames.length;i++){ let v=0; for(let q=0;q<frames[i].length;q+=3){ const dx=frames[i][q]-frames[i-1][q], dy=frames[i][q+1]-frames[i-1][q+1]; v=Math.max(v,Math.hypot(dx,dy)) } sp.push(v) }
    const sorted=[...sp].sort((x,y)=>x-y), lo=sorted[Math.floor(sorted.length*.3)], hi=sorted[Math.floor(sorted.length*.85)]||lo+1e-6, tab=[];
    let ct=g.from, hold=0, wasFast=false; const end=n0+(frames.length-2)/fps;
    for(let k=0;k<4000&&ct<end;k++){ tab.push(ct); if(hold>0){ hold--; continue }
      const i=Math.max(0,Math.min(sp.length-1,Math.round((ct-n0)*fps))), e=Math.max(0,Math.min(1,(sp[i]-lo)/(hi-lo))), fast=e>.5;
      if(wasFast&&!fast&&(a.hold||0)>0) hold=a.hold;   // a burst just ended: hold the pose so it reads
      wasFast=fast; ct+=((a.slow??.6)+((a.fast??1.5)-(a.slow??.6))*e*e*(3-2*e))/fps }
    g._acc=tab }
  const f=u*g.clip.fps, i=Math.max(0,Math.min(g._acc.length-1,Math.floor(f))); return g._acc[i] }
// lean the whole figure further from vertical about the hips: the torso's angle from upright times k
function leanMore(J,k){ const ax=J.neck[0]-J.hip[0], ay=J.neck[1]-J.hip[1], ang=Math.atan2(ax,-ay), a=ang*(k-1), [px,py]=J.hip, c=Math.cos(a), s=Math.sin(a), out={};
  for(const n in J){ const p=J[n]; if(/^(an|to|kn)/.test(n)){ out[n]=[p[0],p[1],p[2]]; continue } const dx=p[0]-px, dy=p[1]-py; out[n]=[px+dx*c-dy*s, py+dx*s+dy*c, p[2]] } return out }
// on twos when slow, on ones when fast (reference-ig-03: about 24% of its drawing changes come on twos)
function mixedTwos(poseAt,t,thr=40){ const a=poseAt(t), b=poseAt(t-1/30); let v=0; for(const n in a) v=Math.max(v,Math.hypot(a[n][0]-b[n][0],a[n][1]-b[n][1])); return v<thr?poseAt(Math.floor(t*15+1e-6)/15):a }
