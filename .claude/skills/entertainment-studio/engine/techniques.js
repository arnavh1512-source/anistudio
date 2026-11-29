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
//                         seg.push = [px, s] adds an eased drift after the segment starts (a knock-back travels away from
//                         the hitter even when the captured fall slides its feet the other way). seg.rate retimes the segment.
//                         o.ground: every frame the lowest joint is put on the floor (no floating feet or hovering hips after
//                         a splice; do not use it for jumps).
//   foldLayer(J, t0, t, o) a body-shot fold that stays: the upper body bends toward the hitter (o.dir), snaps in fast, settles to
//                         o.hold rad and recovers over o.tau s; the head drops further (overlap). o = {dir, amp, hold, tau}.
function mocapRaw(clip,ct,mirror,ppm,floor){ const fr=Math.max(0,Math.min(clip.frames.length-1.001,(ct-(clip.t0||0))*clip.fps)), i=Math.floor(fr), k=fr-i;
  const A=clip.frames[i], B=clip.frames[i+1]||A, s=mirror?-1:1, J={};
  clip.names.forEach((n,q)=>{ J[n]=[s*(A[q*3]+(B[q*3]-A[q*3])*k)*ppm, floor-(A[q*3+1]+(B[q*3+1]-A[q*3+1])*k)*ppm, s*(A[q*3+2]+(B[q*3+2]-A[q*3+2])*k)] }); return J }
function mocapSeq(segs,t,o){ const bl=o.blend??.17, pushAt=(g,tt)=>{ if(!g.push) return 0; const k=Math.max(0,Math.min(1,(tt-g.at)/g.push[1])); return g.push[0]*(1-Math.pow(1-k,2)) };
  const raw=(g,tt)=>{ const J=mocapRaw(g.clip,g.from+(tt-g.at)*(g.rate||1),g.mirror,o.ppm,o.floor), d=pushAt(g,tt); if(d) for(const n in J) J[n][0]+=d; return J };
  const off=[o.x0-raw(segs[0],segs[0].at).hip[0]];
  for(let i=1;i<segs.length;i++){ const p=raw(segs[i-1],segs[i].at).hip[0]+off[i-1]; off.push(p-raw(segs[i],segs[i].at).hip[0]) }
  let i=0; while(i<segs.length-1&&t>=segs[i+1].at) i++;
  const sh=(J,d)=>{ const o2={}; for(const n in J) o2[n]=[J[n][0]+d,J[n][1],J[n][2]]; return o2 };
  const gr=J=>{ if(!o.ground) return J; let lo=-1e9; for(const n in J) lo=Math.max(lo,J[n][1]); const dy=o.floor-lo; if(Math.abs(dy)<.5) return J; const g={}; for(const n in J) g[n]=[J[n][0],J[n][1]+dy,J[n][2]]; return g };
  const cur=sh(raw(segs[i],t),off[i]); if(i===0||t-segs[i].at>=bl) return gr(cur);
  const prev=sh(raw(segs[i-1],t),off[i-1]), k=(t-segs[i].at)/bl, e=k*k*(3-2*k), out={};
  for(const n in cur) out[n]=[prev[n][0]+(cur[n][0]-prev[n][0])*e, prev[n][1]+(cur[n][1]-prev[n][1])*e, prev[n][2]+(cur[n][2]-prev[n][2])*e]; return gr(out) }
function foldLayer(J,t0,t,o){ const u=t-t0; if(u<0) return J; const amp=o.amp||.6, hold=o.hold??.35, tau=o.tau||1.2;
  const th=(hold*Math.exp(-u/tau)+(amp-hold)*Math.exp(-u*6))*(1-Math.exp(-u*30)); const [px,py]=J.hip, d=o.dir||1;
  const R=(p,c,a)=>{ const dx=p[0]-c[0], dy=p[1]-c[1], cs=Math.cos(a), sn=Math.sin(a); return [c[0]+dx*cs-dy*sn, c[1]+dx*sn+dy*cs, p[2]] };
  const out={...J}, a=th*d; for(const n of ['chest','neck','head','shR','elR','haR','shL','elL','haL']) out[n]=R(J[n],[px,py],a);
  out.head=R(out.head,out.neck,a*.5); return out }
