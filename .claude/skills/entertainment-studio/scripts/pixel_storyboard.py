#!/usr/bin/env python3
"""Script in, pixel-art animatic workspace out: one shot per narration segment, timed to the voice.

Owner request (2026-11-29): use Pixelle-Video (github.com/ATH-MaaS/Pixelle-Video, Apache-2.0). Its hosted-AI parts (LLM
script, AI images and video, synthetic voices) are not used: our studio writes the scripts, the narrator is the owner's
voice, and paid services need owner approval. What we adopt is its storyboard structure: split a script into frames by
paragraph, line or sentence, time every frame to its narration, render each frame from a template. Here the template is our
pixel engine (engine/pixel.js), so the output is clean pixel art, not AI images.

  pixel_storyboard.py SCRIPT.txt WS [--split sentence|line|paragraph] [--timings narration/timings.json]
                      [--kit body|night|plain] [--format vertical|wide|square] [--wpm 179] [--title "..."]

With --timings (the narrate.py timings file) the narration segments become the shots, with their measured start and end.
Without it, the script is split and each shot is estimated at --wpm (the channel's measured 179 words per minute, at least
1.6 s per shot). Writes WS/workspace.json, WS/scenes/story.js (a starter scene per shot: the kit's background, a playback
chip with the shot number, the line typed on in the pixel font) and WS/storyboard.md (each shot's line, duration and a VISUAL
slot to fill). Build with ep_build.py; then replace each starter with the real visual for that beat.
"""
import argparse, hashlib, json, re, sys
from pathlib import Path

ASSET = {"id": "PX-STYLE-KIT", "kind": "style", "name": "pixel kit settings", "versions": [{"v": 1, "file": "assets/PX-STYLE-KIT.v1.json", "note": "pixel engine kit and palette"}]}


def split_script(text, mode="sentence"):
    """Split modes as in Pixelle-Video (paragraph, line, sentence); our own implementation."""
    if mode == "paragraph":
        parts = [p.strip() for p in re.split(r"\n\s*\n", text)]
    elif mode == "line":
        parts = [ln.strip() for ln in text.splitlines()]
    elif mode == "sentence":
        parts = [s.strip() for s in re.split(r"(?<=[.!?。！？])\s+", re.sub(r"\s+", " ", text.strip()))]
    else:
        raise ValueError(f"unknown split mode {mode!r}: use sentence, line or paragraph")
    return [p for p in parts if p]


def plan(text, mode="sentence", timings=None, wpm=179.0, min_dur=1.6):
    """Shots as [{id, text, start, dur}]: measured segments when timings are given, else estimated from word count."""
    shots = []
    if timings:
        segs = timings.get("segments") or []
        if not segs:
            raise ValueError("timings file has no segments")
        for i, s in enumerate(segs):
            start = float(s["start"]); end = float(segs[i + 1]["start"]) if i + 1 < len(segs) else float(s["end"]) + .4
            shots.append({"id": f"P{i + 1:02d}", "text": s.get("display") or s.get("text", ""), "start": round(start, 3), "dur": round(max(.5, end - start), 3)})
        return shots
    t = 0.0
    for i, line in enumerate(split_script(text, mode)):
        dur = max(min_dur, len(line.split()) / wpm * 60 + .35)
        shots.append({"id": f"P{i + 1:02d}", "text": line, "start": round(t, 3), "dur": round(dur, 3)}); t += dur
    return shots


SCENE = r"""// story.js: starter shots written by pixel_storyboard.py. Each shot gets the kit's background, a playback chip with its
// number and its line typed on in the pixel font. Replace each starter with the real visual for that beat (pixel-style.md).
const ST=pixelStage(__SCALE__), FLK=PIXPAL.flesh, KIT=__KIT__;
function wrapPx(P,str,maxw){ const words=String(str).toUpperCase().split(/\s+/), lines=[]; let cur='';
  for(const w of words){ const t=cur?cur+' '+w:w; if(P.textWidth(t)>maxw&&cur){ lines.push(cur); cur=w } else cur=t } if(cur) lines.push(cur); return lines }
S.story=(u,ts,d,args)=>{ const P=ST; P.begin(FLK.bg);
  if(KIT==='body'){ pxSkinSection(P,ts,{top:Math.round(P.h*.2),size:P.w>300?1.2:1.6,vesselAt:70,lymphAt:220,fatAt:Math.round(P.h*.62),vesselR:14,flow:20}); pxMotes(P,ts,30) }
  else if(KIT==='night'){ const hz=Math.round(P.h*.72); pxSky(P,0,hz,['#0d1026','#151a3a','#232552','#3a2e5e','#5a3a62']); pxStars(P,ts,80,Math.round(P.h*.5));
    pxBall(P,Math.round(P.w*.78),Math.round(P.h*.16),9,pxR('#e9e3c8',5)); pxGlow(P,Math.round(P.w*.78),Math.round(P.h*.16),26,'#3d4370',.45);
    for(let i=0;i<14;i++){ const bw=14+pxHash(i+40)*20|0, bh=30+pxHash(i*5+40)*70|0, bx=(i*P.w/12-8+ts*2)%(P.w+30)-15|0; P.rect(bx,hz-bh-18,bw,bh+18,'#1c2240'); if(pxHash(i)>.5) P.rect(bx+bw/2|0,hz-bh-24,1,6,'#1c2240') }   // far skyline, slower
    for(let i=0;i<9;i++){ const bw=18+pxHash(i)*26|0, bh=40+pxHash(i*3)*110|0, bx=i*P.w/8-6|0; pxBuilding(P,bx,hz-bh,bw,bh,'#2b3352',ts,i+1,{antenna:i%3===0}) }
    // street: kerb, road with lane dashes, wet reflections of lit windows, lamps with glow
    P.rect(0,hz,P.w,10,'#3a3f57'); for(let x=0;x<P.w;x+=12) P.rect(x,hz,1,10,'#2b2f44'); P.rect(0,hz,P.w,1,'#4c5270'); P.rect(0,hz+10,P.w,2,'#5a6078');
    P.rect(0,hz+12,P.w,P.h-hz-12,'#17171f'); for(let i=0;i<260;i++){ const sx=pxHash(i*13+3)*P.w|0, sy=hz+14+pxHash(i*17+5)*(P.h-hz-14)|0; P.px(sx,sy,i%3?'#1f1f2a':'#262633') }
    for(let x=((-ts*40)%24+24)%24-24;x<P.w;x+=24) P.rect(x,Math.round(hz+(P.h-hz)*.5),12,2,'#c9b45a');
    for(let i=0;i<40;i++){ const rx=pxHash(i*7)*P.w|0, ry=hz+8+pxHash(i*3)*((P.h-hz)*.3)|0; if(Math.sin(ts*3+i)>-.3) P.rect(rx,ry,1,2+(i%3),i%2?'#6e5a2e':'#4a4a70') }
    for(let i=0;i<4;i++){ const lx=Math.round(P.w*(.12+i*.26)); P.rect(lx,hz-34,2,38,'#2e3247'); P.rect(lx-3,hz-36,8,2,'#2e3247'); P.rect(lx-2,hz-34,6,2,'#ffe08a'); pxGlow(P,lx+1,hz-30,18,'#ffe08a',.35); pxGlow(P,lx+1,hz+10,14,'#3a3420',.5) } }
  else { P.bands(0,0,P.w,P.h,[FLK.bg2,FLK.bg],true); pxMotes(P,ts,24) }
  pxTopBand(P,26); pxChip(P,'play',(args.n||'')+'/'+(args.of||''));
  const lines=wrapPx(P,args.line||'',P.w-16), cps=26, shown=Math.floor(ts*cps); let left=shown, y=P.h-14-lines.length*10;
  for(const ln of lines){ const k=Math.max(0,Math.min(ln.length,left)); left-=ln.length+1; P.text(ln.slice(0,k),8,y,FLK.white,{outline:FLK.ink}); y+=10 }
  pxBlitZoom(P,P.w/2,P.h/2,1) };
"""


def write_workspace(ws, shots, kit="plain", fmt="vertical", title="Pixel storyboard", script_text=""):
    ws = Path(ws); (ws / "scenes").mkdir(parents=True, exist_ok=True); (ws / "assets").mkdir(exist_ok=True); (ws / "script").mkdir(exist_ok=True)
    kitfile = ws / ASSET["versions"][0]["file"]; kitfile.write_text(json.dumps({"kit": kit, "palette": "PIXPAL.flesh", "engine": "engine/pixel.js"}, indent=1))
    scr = ws / "script/script.r1.md"; scr.write_text(script_text or "\n".join(s["text"] for s in shots), encoding="utf-8")
    sha = lambda p: hashlib.sha256(p.read_bytes()).hexdigest()
    asset = json.loads(json.dumps(ASSET)); asset["versions"][0]["sha256"] = sha(kitfile)
    scale = 4 if fmt == "vertical" else 6 if fmt == "wide" else 4
    (ws / "scenes/_common.js").write_text("// shared helpers for this pixel storyboard (pixel_storyboard.py)\n")
    (ws / "scenes/story.js").write_text(SCENE.replace("__SCALE__", str(scale)).replace("__KIT__", json.dumps(kit)), encoding="utf-8")
    n = len(shots)
    m = {"profile": "entertainment-ip", "series": "Pixel storyboard", "series_slug": "pxsb", "episode": "SB", "title": title, "overlay_tag": False, "loop": False,
         "script": {"path": "script/script.r1.md", "revision": "r1", "sha256": sha(scr)}, "assets": [asset],
         "shots": [{"id": s["id"], "scene": "story", "dur": s["dur"], "framing": "starter (replace with the beat's visual)", "lines": [s["id"]],
                    "args": {"line": s["text"], "n": i + 1, "of": n}, "uses": [{"asset": asset["id"], "v": 1}]} for i, s in enumerate(shots)],
         "audio_cues": [], "variants": [{"id": "take", "overrides": {}}], "takes": []}
    if fmt == "vertical": m["format"] = "vertical"
    elif fmt == "square": m["format"] = "square"
    (ws / "workspace.json").write_text(json.dumps(m, indent=1))
    md = [f"# {title}: pixel storyboard", "", f"{n} shots, {sum(s['dur'] for s in shots):.1f} s. Kit: {kit}. Fill in VISUAL for each shot, then replace its starter scene.", ""]
    for i, s in enumerate(shots):
        md += [f"## {s['id']} · {s['start']:.2f}-{s['start'] + s['dur']:.2f} s ({s['dur']:.2f} s)", "", f"LINE: {s['text']}", "", "VISUAL: (what the viewer sees: actors, action, label, camera)", ""]
    (ws / "storyboard.md").write_text("\n".join(md), encoding="utf-8")
    return m


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("script"); ap.add_argument("ws"); ap.add_argument("--split", default="sentence", choices=["sentence", "line", "paragraph"])
    ap.add_argument("--timings"); ap.add_argument("--kit", default="plain", choices=["body", "night", "plain"]); ap.add_argument("--format", default="vertical", choices=["vertical", "wide", "square"])
    ap.add_argument("--wpm", type=float, default=179.0); ap.add_argument("--title", default="Pixel storyboard")
    a = ap.parse_args(argv)
    text = Path(a.script).read_text(encoding="utf-8")
    shots = plan(text, a.split, json.loads(Path(a.timings).read_text(encoding="utf-8")) if a.timings else None, a.wpm)
    write_workspace(a.ws, shots, a.kit, a.format, a.title, text)
    print(f"{len(shots)} shots, {sum(s['dur'] for s in shots):.1f} s -> {a.ws} (storyboard.md lists each shot's line)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
