// rig.js: stick-rig craft helpers. Loaded on every shot page; a shot's render key depends on this file only when its
// scenes call one of these functions, so adding helpers here never invalidates finished episodes.
// ---- stick-rig craft (studied from lemo-opuscar's stick-explainer and TECHNIQUE §10, 2026-12-03; our own code) ----
//   drawStickCurve(J, col, o)  drawStickRef with each limb as one smooth curve, not two straight bones: straight segments
//                         read as broken sticks. o.curve = k (default .8: the curve reaches 80 % of the way to the knee or
//                         elbow; .5 softer, 1 passes through the joint). A series bible may still choose straight sticks.
//   limbControl(a, j, b, k)  the quadratic control point for that curve.
//   springPose(poseAt, t, o) follow-through: the upper body trails the pose through damped springs, hip and legs exact
//                         (feet never slide). Each joint springs its direction from its parent, so bones keep their length
//                         and the head only rotates about the neck (it never floats off). Joints: chest and neck stiff,
//                         shoulders and elbows medium, hands slower, head loosest; zeta .55 overshoots slightly.
//                         Deterministic: integrated at a fixed step over a pre-roll before t, so any frame renders alone.
//                         o = {pre: .6, dt: 1/240, w: {joint: rad/s}, zeta, lock: ['haR']}. Lock a hand that holds a prop.
function limbControl(a,j,b,k=.8){ const m=[(a[0]+b[0])/2,(a[1]+b[1])/2]; return [m[0]+(j[0]-m[0])*2*k, m[1]+(j[1]-m[1])*2*k] }
const SPRING_PARENT={chest:'hip',neck:'chest',head:'neck',shR:'chest',shL:'chest',elR:'shR',elL:'shL',haR:'elR',haL:'elL'};
const SPRING_W={chest:40,neck:36,shR:30,shL:30,elR:20,elL:20,haR:14,haL:14,head:11};
function springPose(poseAt,t,o={}){ const pre=o.pre??.6, dt=o.dt||1/240, z=o.zeta??.55, W={...SPRING_W,...(o.w||{})}, lock=new Set(o.lock||[]);
  const names=Object.keys(SPRING_PARENT).filter(n=>!lock.has(n)), off=(J,n)=>{ const p=J[SPRING_PARENT[n]]; return [J[n][0]-p[0],J[n][1]-p[1]] };
  const n0=Math.ceil(pre/dt); let J0=poseAt(t-n0*dt); const s={}, v={};
  for(const n of names) if(J0[n]&&J0[SPRING_PARENT[n]]){ s[n]=off(J0,n); v[n]=[0,0] }
  for(let i=n0-1;i>=0;i--){ const J=poseAt(t-i*dt);
    for(const n in s){ if(!J[n]) continue; const g=off(J,n), w=W[n];
      for(const c of [0,1]){ v[n][c]+=(w*w*(g[c]-s[n][c])-2*z*w*v[n][c])*dt; s[n][c]+=v[n][c]*dt } } }
  const J=poseAt(t), out={...J};
  for(const n of Object.keys(SPRING_PARENT)){ if(!s[n]||!J[n]) continue; const p=out[SPRING_PARENT[n]], g=off(J,n), L=Math.hypot(g[0],g[1]), l=Math.hypot(s[n][0],s[n][1])||1;
    out[n]=[p[0]+s[n][0]/l*L, p[1]+s[n][1]/l*L, ...J[n].slice(2)] }
  return out }
function drawStickCurve(J,col,o={}){ const L=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  const H=o.h||((L(J.hip,J.knR)+L(J.knR,J.anR)+L(J.hip,J.neck))*1.18), lw=o.lw||H*.052, r=o.r||H*.105;
  const hip=J.hip, sh=[J.chest[0]+(J.neck[0]-J.chest[0])*.9, J.chest[1]+(J.neck[1]-J.chest[1])*.9];
  const ux=J.head[0]-J.neck[0], uy=J.head[1]-J.neck[1], ul=Math.hypot(ux,uy)||1, hc=[sh[0]+ux/ul*r*1.08, sh[1]+uy/ul*r*1.08];
  const foot=(an,to)=>{ const dx=to[0]-an[0], dy=to[1]-an[1], d=Math.hypot(dx,dy)||1; return [an[0]+dx/d*lw*.9, an[1]+dy/d*lw*.9] };
  const line=(...ps)=>{ x.beginPath(); x.moveTo(ps[0][0],ps[0][1]); for(const p of ps.slice(1)) x.lineTo(p[0],p[1]); x.stroke() };
  const dR=J.hipR[2]+J.shR[2], dL=J.hipL[2]+J.shL[2], far=dR<dL?'R':'L', near=far==='R'?'L':'R';
  const k=o.curve??.8, bend=(a,j,b)=>{ const c=limbControl(a,j,b,k); x.beginPath(); x.moveTo(a[0],a[1]); x.quadraticCurveTo(c[0],c[1],b[0],b[1]); x.stroke() };
  const limbs=s=>{ bend(hip,J['kn'+s],J['an'+s]); line(J['an'+s],foot(J['an'+s],J['to'+s])); bend(sh,J['el'+s],J['ha'+s]) };
  x.save(); x.lineCap='round'; x.lineJoin='round'; x.lineWidth=lw;
  x.strokeStyle=col; limbs(far); if(o.shade!==false){ x.strokeStyle='rgba(0,0,0,.22)'; limbs(far) }
  x.strokeStyle=col; line(hip,sh); limbs(near); x.fillStyle=col; x.beginPath(); x.arc(hc[0],hc[1],r,0,7); x.fill(); x.restore() }
