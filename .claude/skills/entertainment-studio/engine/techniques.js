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
