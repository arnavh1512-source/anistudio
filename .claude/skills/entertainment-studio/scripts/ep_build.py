#!/usr/bin/env python3
"""Build an Entertainment IP episode workspace: render each shot into a cache, assemble one take per variant.

A shot's render key hashes the engine rig, scenes/_common.js, its own scene file, its definition and the
asset version files it uses. Unchanged shots are reused, so variants share identical renders and a revised
shot re-renders alone.

    python3 ep_build.py <workspace> --precheck  frames from every shot first (nothing renders until checked)
    python3 ep_build.py <workspace>             render missing shots, assemble takes, run QC
    python3 ep_build.py <workspace> --export    copy the selected take to export/
"""
import argparse, hashlib, json, re, shutil, subprocess, sys, tempfile, uuid
from pathlib import Path

REPO = Path(__file__).resolve().parents[4]
ENGINE = REPO / ".claude/skills/think-stick-engine/engine"
RENDER = REPO / ".claude/skills/motion/scripts/render.mjs"
SCRIPTS = REPO / ".claude/skills/podcast-scout-skill/scripts"
FONTS = REPO / ".claude/skills/podcast-scout-skill/assets/ink-gold-kit/fonts"
OVERLAY = Path(__file__).resolve().parents[1] / "engine/overlay.js"   # playback chip, labels, rewind effect
SHOTS_JS = Path(__file__).resolve().parents[1] / "engine/shots.js"   # real shot sizes (frameShot, ovShoulder)
TECH_JS = Path(__file__).resolve().parents[1] / "engine/techniques.js"   # camTrack, diveZoom, mocap, effects ...
PIXEL_JS = Path(__file__).resolve().parents[1] / "engine/pixel.js"      # pixelStage and the pixel-art engine
DOSSIER_JS = Path(__file__).resolve().parents[1] / "engine/dossier.js"  # the vintage scientific-dossier style kit
ENGINE_ES = Path(__file__).resolve().parents[1] / "engine"
GLOW_JS = Path(__file__).resolve().parents[1] / "engine/glow.js"        # code-drawn night scenes: light, depth, life
RIG_JS = Path(__file__).resolve().parents[1] / "engine/rig.js"          # curved limbs, spring follow-through
OVERLAY_KEYS = ("time", "ui", "labels", "fx", "hits", "light", "counter", "twos", "special", "subs")
SFX = REPO / ".claude/skills/think-stick-engine/assets/sfx"
FPS = 30
PAGE_VERSION = "1"  # bump when shot_page() changes, so cached clips re-render
RENDER_KEY_VERSION = 2


def sha(p):
    return hashlib.sha256(Path(p).read_bytes()).hexdigest()


def load(ws):
    return json.loads((Path(ws) / "workspace.json").read_text(encoding="utf-8"))


def save(ws, m):
    manifest = Path(ws) / "workspace.json"
    temp = tempfile.NamedTemporaryFile(mode="w", encoding="utf-8", dir=manifest.parent, delete=False)
    try:
        with temp:
            json.dump(m, temp, indent=1)
            temp.write("\n")
        Path(temp.name).replace(manifest)
    finally:
        Path(temp.name).unlink(missing_ok=True)


def vertical(m):
    return m.get("format") == "vertical"


def square(m):
    return m.get("format") == "square"


def asset_file(ws, m, aid, v):
    for a in m["assets"]:
        if a["id"] == aid:
            for ver in a["versions"]:
                if ver["v"] == v:
                    return Path(ws) / ver["file"]
    raise KeyError(f"{aid} v{v}")


def resolve(m, variant):
    """Shot list for one variant: the base shots with that variant's overrides applied."""
    ov = next(v for v in m["variants"] if v["id"] == variant).get("overrides", {})
    base = {"twos": True} if m.get("twos") else {}   # "twos": true on the manifest runs every shot on twos
    return [{**base, **s, **ov.get(s["id"], {})} for s in m["shots"]]


def uses_shots_js(ws, shot):
    src = (Path(ws) / "scenes/_common.js").read_text(encoding="utf-8") + (Path(ws) / f"scenes/{shot['scene']}.js").read_text(encoding="utf-8")
    return any(f in src for f in ("frameShot(", "jointsOf(", "ovShoulder(", "useFullHands("))


def engine_names(path):
    """Top-level functions and constants an engine file defines (so new helpers count without editing a list)."""
    return set(re.findall(r"^(?:function|const)\s+([A-Za-z_]\w*)", path.read_text(encoding="utf-8"), flags=re.M))


def uses_file(ws, shot, path):
    src = (Path(ws) / "scenes/_common.js").read_text(encoding="utf-8") + (Path(ws) / f"scenes/{shot['scene']}.js").read_text(encoding="utf-8")
    return any(re.search(rf"\b{re.escape(n)}\b", src) for n in engine_names(path))


def uses_techniques(ws, shot):
    # every function techniques.js defines counts (the old fixed list missed mocapSeq, drawStickRef, speedSmear ...),
    # and frameShot reports through shotReport
    return uses_file(ws, shot, TECH_JS) or "frameShot(" in (Path(ws) / f"scenes/{shot['scene']}.js").read_text(encoding="utf-8")


def sprite_files(ws):
    """Sprites and palettes imported with ase_import.py (scenes/sprites/*.js), in a stable order."""
    return sorted((Path(ws) / "scenes/sprites").glob("*.js"))


def image_files(ws):
    """Real-image cutouts and plates (scenes/img/), loaded by name with dsLoad / dsCut."""
    return sorted(p for p in (Path(ws) / "scenes/img").glob("*") if p.suffix.lower() in (".png", ".jpg", ".jpeg", ".webp"))


def uses_pixel(ws, shot):
    return uses_file(ws, shot, PIXEL_JS)


def uses_dossier(ws, shot):
    return uses_file(ws, shot, DOSSIER_JS)


def uses_glow(ws, shot):
    return uses_file(ws, shot, GLOW_JS)


def uses_rig(ws, shot):
    return uses_file(ws, shot, RIG_JS)


def animatic_tag(m, shot):
    if not m.get("overlay_tag", True):
        return ""
    temporary = " · TEMP AUDIO" if any(c.get("temporary") for c in m["audio_cues"]) else ""
    return f"{m['series'].upper()} · {m['episode']} · {shot['id']} · ANIMATIC{temporary}"


def render_key(ws, m, shot, *, version=RENDER_KEY_VERSION):
    if version not in (1, RENDER_KEY_VERSION):
        raise ValueError(f"unsupported render key version {version}")
    h = hashlib.sha256(PAGE_VERSION.encode())
    common = Path(ws) / "scenes/_common.js"
    scene = Path(ws) / f"scenes/{shot['scene']}.js"
    for p in (ENGINE / "stick.html", ENGINE / "faces.js", common, scene):
        h.update(p.read_bytes())
    h.update(json.dumps({k: shot.get(k) for k in ("id", "scene", "dur", "args", "uses")}, sort_keys=True).encode())
    if shot.get("paper_grain") is False:
        h.update(b"paper-grain:off")
    uses_shots = uses_shots_js(ws, shot) if version == 1 else uses_file(ws, shot, SHOTS_JS)
    if uses_shots:
        h.update(SHOTS_JS.read_bytes())
    if uses_techniques(ws, shot):
        h.update(TECH_JS.read_bytes())
    if uses_pixel(ws, shot):
        h.update(PIXEL_JS.read_bytes())
    dossier = uses_dossier(ws, shot)
    if dossier:
        h.update(DOSSIER_JS.read_bytes())
        for f in sorted((ENGINE_ES / "fonts").glob("*.ttf")): h.update(f.read_bytes())
    if uses_glow(ws, shot):
        h.update(GLOW_JS.read_bytes())
    if uses_rig(ws, shot):
        h.update(RIG_JS.read_bytes())
    for sp in sprite_files(ws):  # imported Aseprite sprites and palettes are loaded on every page
        h.update(sp.name.encode()); h.update(sp.read_bytes())
    images = image_files(ws)
    src = ""
    if images:
        src = scene.read_text(encoding="utf-8")
        if version >= 2:
            src += "\n" + common.read_text(encoding="utf-8")
    for im in images:
        if im.name in src or (version >= 2 and dossier):
            h.update(im.name.encode()); h.update(im.read_bytes())
    extra = {k: shot[k] for k in OVERLAY_KEYS if k in shot}
    if extra:  # only shots that use time remaps or overlays depend on overlay.js, so older episodes keep their cached clips
        h.update(OVERLAY.read_bytes()); h.update(json.dumps(extra, sort_keys=True).encode())
    if vertical(m) or square(m) or not m.get("overlay_tag", True):
        h.update(json.dumps({"format": m.get("format"), "overlay_tag": m.get("overlay_tag", True)}, sort_keys=True).encode())
    for u in shot.get("uses", []):
        h.update(asset_file(ws, m, u["asset"], u["v"]).read_bytes())
    if version >= 2:
        tag = animatic_tag(m, shot)
        h.update(json.dumps({"render_key_version": version, "tag": tag}, sort_keys=True).encode())
        if tag or extra:
            for font in sorted(FONTS.glob("InstrumentSans-*.ttf")):
                h.update(font.name.encode())
                h.update(font.read_bytes())
    return h.hexdigest()[:12]


def picture_problems(ws, m, take, *, verify_clips=False):
    if not any(v["id"] == take["variant"] for v in m["variants"]):
        return ["variant no longer exists; rebuild the take"]
    plan = resolve(m, take["variant"])
    if [row["id"] for row in take["shots"]] != [shot["id"] for shot in plan]:
        return ["shot order differs from the plan; rebuild the take"]
    problems = []
    for row, shot in zip(take["shots"], plan):
        try:
            key = render_key(ws, m, shot, version=take.get("render_key_version", 1))
        except (OSError, KeyError, ValueError) as exc:
            problems.append(f"{shot['id']}: cannot verify picture inputs ({exc}); rebuild")
            continue
        if row["render_key"] != key:
            problems.append(f"{shot['id']}: built from an outdated render (scene, assets or timing changed): rebuild")
        if verify_clips:
            clip = ws / row["clip"]
            if not clip.is_file() or sha(clip) != row["clip_sha256"]:
                problems.append(f"{shot['id']}: clip missing or changed")
    return problems


def shot_page(ws, m, shot, key):
    """Engine rig with the timeline replaced by one shot (local time), its scene and its asset versions."""
    film = Path(ws) / "film"
    (film / "fonts").mkdir(parents=True, exist_ok=True)
    fonts = [*FONTS.glob("InstrumentSans-*.ttf"), *(ENGINE_ES / "fonts").glob("*.ttf")]
    for font in fonts:
        dest = film / "fonts" / font.name
        # Chromium can still have a font open when the next shot page is prepared on Windows.
        if not dest.is_file() or dest.read_bytes() != font.read_bytes():
            shutil.copy(font, dest)
    shutil.copy(ENGINE / "faces.js", film / "faces.js")
    shutil.copy(OVERLAY, film / "overlay.js")
    shutil.copy(SHOTS_JS, film / "shots.js")
    shutil.copy(TECH_JS, film / "techniques.js")
    shutil.copy(PIXEL_JS, film / "pixel.js")
    shutil.copy(DOSSIER_JS, film / "dossier.js")
    shutil.copy(GLOW_JS, film / "glow.js")
    shutil.copy(RIG_JS, film / "rig.js")
    assets = {u["asset"]: json.loads(asset_file(ws, m, u["asset"], u["v"]).read_text(encoding="utf-8")) for u in shot.get("uses", [])}
    tag = animatic_tag(m, shot)
    (film / f"shot_{key}.js").write_text(f"window.SHOT={json.dumps({**shot, 'tag': tag})};window.ASSETS={json.dumps(assets)};")
    html = (ENGINE / "stick.html").read_text(encoding="utf-8")
    head = '<script src="timing.js"></script><script src="turns.js"></script><script src="shots.js"></script>'
    t01 = "const T0=+(Q.get('from')||0), T1=+(Q.get('to')||window.DUR);"
    assert head in html and t01 in html and "const SEGS=window.SEG" in html, "engine stick.html changed: update shot_page()"
    logo = "LOGO.src='logo.png';"
    assert logo in html, "engine stick.html changed: update shot_page()"
    # Entertainment IP carries its own series brand: never load the Think! logo
    if vertical(m):  # Reels/Shorts: same rig, a 1080x1920 canvas
        dims, canvas = "const W=1920,H=1080", 'width="1920" height="1080"'
        assert dims in html and canvas in html, "engine stick.html changed: update shot_page()"
        html = html.replace(dims, "const W=1080,H=1920").replace(canvas, 'width="1080" height="1920"')
    elif square(m):  # 1:1 feed posts and structure studies of square references
        dims, canvas = "const W=1920,H=1080", 'width="1920" height="1080"'
        assert dims in html and canvas in html, "engine stick.html changed: update shot_page()"
        html = html.replace(dims, "const W=1080,H=1080").replace(canvas, 'width="1080" height="1080"')
    html = html.replace(head, f'<script src="shot_{key}.js"></script>').replace(t01, "const T0=0, T1=window.SHOT.dur;").replace(logo, "")
    scripts = ["faces.js", "overlay.js", "techniques.js", "pixel.js", "dossier.js", "glow.js", "rig.js", "shots.js"]
    scripts.extend(f"../scenes/sprites/{sprite.name}" for sprite in sprite_files(ws))
    scripts.extend(("../scenes/_common.js", f"../scenes/{shot['scene']}.js"))
    tags = "".join(f'<script src="{src}"></script>' for src in scripts)
    html = re.sub(r'<script src="scenes\.js"></script>.*?<script src="env\.js"></script>',
                  lambda _: tags, html, flags=re.S)
    i = html.index("const SEGS=window.SEG")
    html = html[:i] + """window.seek=async(tt)=>{ const SH=window.SHOT, d=SH.dur, tm=SH.time; if(window.PIX_WAIT) await Promise.all(window.PIX_WAIT);
  // ON TWOS: hold each drawing for two frames (the overlays still move on ones)
  const t=Math.min(d-1e-3,SH.twos?Math.floor(+tt*15+1e-6)/15:+tt), tOv=Math.min(d-1e-3,+tt);
  // time remap: "time": {"from": a, "to": b, "scene_dur": D} plays the scene from a to b over the shot (b < a rewinds, a stretch is slow motion)
  // or "keys": [[shot_t, scene_t], ...] for a speed ramp (e.g. a near-freeze on the key moment of a slow replay)
  const ramp=k=>{ let i=1; while(i<k.length-1&&t>k[i][0]) i++; const [a,b]=[k[i-1],k[i]]; return a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,(t-a[0])/((b[0]-a[0])||1))) };
  const sd=tm&&tm.scene_dur||d, ts=tm?Math.max(0,Math.min(sd-1e-3,tm.keys?ramp(tm.keys):tm.from+(tm.to-tm.from)*t/d)):t; NOW=ts; CAMZ=1; CAMX=0;
  const draw=()=>{ x.setTransform(1,0,0,1,0,0); x.globalAlpha=1; x.fillStyle=PAPER; x.fillRect(0,0,W,H); S[SH.scene](ts/sd,ts,sd,SH.args||{}) };
  SHAKE=0; draw(); if(SHAKE>0){ const sk=SHAKE; SHAKE=sk; draw() }
  // Pixel art and explicitly clean shots skip the paper grain.
  x.setTransform(1,0,0,1,0,0); x.globalAlpha=1; if(!window.PIXEL_ART && SH.paper_grain!==false) x.drawImage(grain(),0,0,W,H); ovDraw(SH,tOv);
  if(!window.SHOT.tag) return; x.font='700 24px Inst'; const tw=x.measureText(window.SHOT.tag).width; x.fillStyle='rgba(20,20,24,.62)'; x.fillRect(28,26,tw+28,40); x.fillStyle='#f6f2e9'; x.textBaseline='middle'; x.fillText(window.SHOT.tag,42,47) };
document.fonts.ready.then(()=>seek(0));
</script></body></html>
"""
    page = film / f"shot_{key}.html"
    page.write_text(html, encoding="utf-8")
    return page


def render_shot(ws, m, shot):
    key = render_key(ws, m, shot)
    clip = Path(ws) / f"takes/clips/{shot['id']}-{key}.mp4"
    if clip.exists() and playable(clip):
        return key, clip, False
    clip.unlink(missing_ok=True)  # a render cut off mid-write leaves a broken clip; never reuse it
    clip.parent.mkdir(parents=True, exist_ok=True)
    page = shot_page(ws, m, shot, key)
    tmp = clip.with_name(clip.stem + ".part.mp4")
    subprocess.run(["node", str(RENDER), str(page), "--out", str(tmp)], cwd=REPO, check=True, stdout=subprocess.DEVNULL)
    tmp.replace(clip)  # only a finished render takes the cache name
    return key, clip, True


def playable(p):
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)], capture_output=True, text=True)
    try:
        return r.returncode == 0 and float(r.stdout.strip()) > 0
    except ValueError:
        return False


def duration(p):
    return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(p)]).decode())


def cue_file(ws, cue):
    """A cue's sound: the episode's own sound/ folder first (its foley), then the shared CC0 bank."""
    files = sorted((Path(ws) / "sound").glob(f"{cue['kind']}*.wav")) or sorted(SFX.glob(f"{cue['kind']}*.wav"))
    if not files:
        raise SystemExit(f"cue {cue.get('id')}: no sound named {cue['kind']}* in sound/ or the shared bank")
    return files[cue.get("pick", 0) % len(files)]


def audio_inputs(ws, cues):
    try:
        return [(cue, cue_file(ws, cue)) for cue in cues]
    except SystemExit as exc:
        raise ValueError(str(exc)) from exc


def audio_provenance(inputs):
    """Record mix inputs without depending on absolute workspace paths or editorial notes."""
    hashes = {}
    plan, sources = [], []
    for cue, path in inputs:
        plan.append({k: cue.get(k) for k in ("id", "shot", "t", "kind", "pick", "gain", "dur", "temporary")})
        if path not in hashes:
            hashes[path] = sha(path)
        source = "shared" if path.parent == SFX else "sound"
        sources.append({"cue": cue["id"], "source": f"{source}/{path.name}", "sha256": hashes[path]})
    encoded = json.dumps(plan, sort_keys=True, separators=(",", ":")).encode("utf-8")
    return {"cue_sheet_sha256": hashlib.sha256(encoded).hexdigest(), "sources": sources}


def require_current_audio(take, inputs):
    saved = take.get("audio_provenance")
    if saved is None:
        return
    current = audio_provenance(inputs)
    if saved.get("cue_sheet_sha256") != current["cue_sheet_sha256"]:
        raise ValueError("audio cues changed since the build; rebuild the take")
    if saved.get("sources") != current["sources"]:
        raise ValueError("foley source changed since the build; rebuild the take")


def cue_filter(i, cue, ms):
    """One cue's chain: optional cut to cue['dur'] (with a 30 ms fade, so a sound can stop on an action), delay, gain."""
    cut = f"atrim=0:{cue['dur']},afade=t=out:st={max(0, cue['dur'] - 0.03):.3f}:d=0.03," if cue.get("dur") else ""
    return f"[{i}]{cut}adelay={ms}|{ms},volume={cue.get('gain', 1.0)}[a{i}]"


def build_audio(inputs, shots, clips, out):
    """Cues at shot start + local time; a quiet room tone keeps holds from being dead air."""
    starts, t = {}, 0.0
    for s, c in zip(shots, clips):
        starts[s["id"]] = t
        t += duration(c)
    total, ins, flt = t, [], []
    for i, (c, f) in enumerate(inputs):
        ins += ["-i", str(f)]
        ms = int(round((starts[c["shot"]] + c["t"]) * 1000))
        flt.append(cue_filter(i, c, ms))
    n = len(inputs)
    # the cues are normalised on their own and the room tone is added afterwards at a fixed low level: normalising them
    # together lifted the room tone to about -10 dBFS when cues were sparse and buried the hits (learn/timing-spacing-01).
    flt.append("anullsrc=r=48000:cl=stereo,atrim=0:%.3f[sil]" % total)
    flt.append("".join(f"[a{i}]" for i in range(n)) + f"[sil]amix=inputs={n + 1}:normalize=0,atrim=0:{total:.3f},"
               "acompressor=threshold=0.1:ratio=4:attack=3:release=150:makeup=2,alimiter=limit=0.7[o]")  # tame transients so assembly can reach -14 LUFS
    raw = out.with_name(out.stem + "-raw.wav")
    subprocess.run(["ffmpeg", "-v", "error", "-y", *ins, "-filter_complex", ";".join(flt), "-map", "[o]", "-ar", "48000", "-ac", "2", str(raw)], check=True)
    cues = out.with_name(out.stem + "-cues.wav")
    normalize(raw, cues)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(cues), "-filter_complex",
                    f"anoisesrc=d={total:.3f}:c=brown:a=0.03:seed=7,lowpass=f=700,highpass=f=60,aformat=channel_layouts=stereo:sample_rates=48000[rt];"
                    "[0:a][rt]amix=inputs=2:normalize=0,alimiter=limit=0.84:level=false[o]",
                    "-map", "[o]", "-ar", "48000", str(out)], check=True)
    cues.unlink(missing_ok=True)
    return starts, total


def is_finite_loudness(v):
    try:
        x = float(v)
    except (TypeError, ValueError):
        return False
    return x == x and x > -70.0


def normalize(src, dst, lufs=-14.0, tp=-1.5):
    """Measured two-pass loudnorm. assemble.py's single pass undershoots on short clips with sparse cues."""
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(src), "-af", f"loudnorm=I={lufs}:TP={tp}:LRA=11:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True, check=True)
    j = json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])
    if not is_finite_loudness(j.get("input_i")):  # a silent track (no cues yet) cannot be normalised: pass it through
        shutil.copy(src, dst); return
    af = (f"loudnorm=I={lufs}:TP={tp}:LRA=11:linear=true:measured_I={j['input_i']}:measured_TP={j['input_tp']}"
          f":measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", af, "-ar", "48000", str(dst)], check=True)
    # sparse, sharp foley: linear gain is capped by the true-peak limit and lands short (A12, A13 measured -16.2 LUFS).
    # When it lands more than 1 LU short, raise it through a limiter and normalise once more.
    got = integrated(dst)
    if got is not None and got < lufs - 1.0:
        lifted = Path(str(dst) + ".lift.wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(dst), "-af", f"volume={lufs - got + 1.0:.2f}dB,alimiter=limit=0.8:level=false",
                        "-ar", "48000", str(lifted)], check=True)
        normalize_once(lifted, dst, lufs, tp); lifted.unlink(missing_ok=True)


def integrated(path):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True)
    m = re.findall(r"I:\s+(-?[0-9.]+) LUFS", r.stderr)
    return float(m[-1]) if m else None


def normalize_once(src, dst, lufs, tp):
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(src), "-af", f"loudnorm=I={lufs}:TP={tp}:LRA=11:print_format=json", "-f", "null", "-"],
                       capture_output=True, text=True, check=True)
    j = json.loads(r.stderr[r.stderr.rindex("{"):r.stderr.rindex("}") + 1])
    af = (f"loudnorm=I={lufs}:TP={tp}:LRA=11:linear=true:measured_I={j['input_i']}:measured_TP={j['input_tp']}"
          f":measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", af, "-ar", "48000", str(dst)], check=True)


def build_take(ws, m, variant, inputs, output):
    rows, log = [], []
    output.mkdir()
    shots = resolve(m, variant)
    for shot in shots:
        key, clip, fresh = render_shot(ws, m, shot)
        log.append(f"{variant:>12} {shot['id']}: {'RENDERED' if fresh else 'reused  '} {clip.name}")
        rows.append({"id": shot["id"], "dur": shot["dur"], "render_key": key,
                     "clip": str(clip.relative_to(ws)), "clip_sha256": sha(clip),
                     "uses": [{**u, "sha256": sha(asset_file(ws, m, u["asset"], u["v"]))} for u in shot.get("uses", [])]})
    clips = [ws / row["clip"] for row in rows]
    audio = output / "mix.wav"
    starts, total = build_audio(inputs, shots, clips, audio)
    take = output / "take.mp4"
    fmt = "vertical" if vertical(m) else "square" if square(m) else "horizontal"
    subprocess.run([sys.executable, str(SCRIPTS / "assemble.py"), "--scenes", *map(str, clips), "--narration", str(audio),
                    "--out", str(take), "--format", "landscape" if fmt == "horizontal" else fmt],
                   check=True, stdout=subprocess.DEVNULL)
    # Keep the measured mix (A13 lost 2.2 LU when assembly normalized it again).
    mux = output / "mux.mp4"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(take), "-i", str(audio), "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                    "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-t", f"{total:.3f}", str(mux)], check=True)
    mux.replace(take)
    qc = output / "qc.json"
    subprocess.run([sys.executable, str(SCRIPTS / "qc_video.py"), str(take), "--min-duration", "5",
                    "--format", fmt, "--json", str(qc), "--sheet", str(output / "sheet.jpg")],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    for row in rows:
        row["start"] = round(starts[row["id"]], 3)
    if not qc.is_file():
        raise SystemExit(f"T-{variant}: QC did not produce a report. The previous build is still available.")
    report = json.loads(qc.read_text(encoding="utf-8"))
    digest = sha(take)
    if report.get("video_sha256") != digest:
        raise SystemExit(f"T-{variant}: QC report does not match the assembled take.")
    return ({"id": f"T-{variant}", "variant": variant, "sha256": digest, "mix_sha256": sha(audio), "duration": round(duration(take), 3),
             "qc": report["status"], "shots": rows, "render_key_version": RENDER_KEY_VERSION}, log)


def require_ad_plan(ws, m):
    if m.get("profile") == "product-ad":
        from ep_check import check
        if problems := check(ws, plan_only=True):
            raise SystemExit("Product ad plan failed:\n- " + "\n- ".join(problems))


def build(ws):
    ws = Path(ws).resolve()
    manifest = ws / "workspace.json"
    original = manifest.read_bytes()
    m = json.loads(original)
    require_ad_plan(ws, m)
    try:
        inputs = audio_inputs(ws, m["audio_cues"])
        provenance = audio_provenance(inputs)
    except (ValueError, OSError) as exc:
        raise SystemExit(str(exc)) from exc
    previous_takes = {take["id"]: take["sha256"] for take in m.get("takes", [])}
    if not m["variants"]:
        raise SystemExit("No variants to build. Add a variant to workspace.json.")
    m["takes"], log = [], []
    builds = ws / "takes" / "builds"
    builds.mkdir(parents=True, exist_ok=True)
    published = builds / uuid.uuid4().hex
    with tempfile.TemporaryDirectory(prefix=".stage-", dir=builds.parent) as scratch:
        stage = Path(scratch) / "build"
        stage.mkdir()
        for i, var in enumerate(m["variants"], 1):
            slot = f"{i:02d}"
            take, messages = build_take(ws, m, var["id"], inputs, stage / slot)
            take["file"] = (published / slot / "take.mp4").relative_to(ws).as_posix()
            take["audio_provenance"] = provenance
            m["takes"].append(take)
            log.extend(messages)
        try:
            require_current_audio({"audio_provenance": provenance}, audio_inputs(ws, m["audio_cues"]))
        except (ValueError, OSError) as exc:
            raise SystemExit(f"Audio changed during build: {exc}") from exc
        selected = (m.get("selected") or {}).get("take")
        if selected:
            current = next((t["sha256"] for t in m["takes"] if t["id"] == selected), None)
            if current is None or current != previous_takes.get(selected):
                m.pop("selected", None)
                m.pop("export", None)
                log.append(f"{selected} changed: review and select the rebuilt take before exporting")
        if manifest.read_bytes() != original:
            raise SystemExit("Workspace changed during build. Run the build again with the current manifest.")
        stage.replace(published)
        save(ws, m)
    print("\n".join(log))
    for t in m["takes"]:
        print(f"{t['id']}: {t['duration']}s  QC {t['qc']}  {t['file']}")


def precheck(ws, step=0.25):
    """Frames from every shot of every variant, without rendering video: review/precheck/<variant>.jpg."""
    ws = Path(ws).resolve()
    m = load(ws)
    require_ad_plan(ws, m)
    for var in m["variants"]:
        frames = []
        # clear the last run first: after a page error, old frames left on disk look like a fresh precheck
        shutil.rmtree(ws / f"review/precheck/{var['id']}", ignore_errors=True)
        (ws / f"review/precheck/{var['id']}.jpg").unlink(missing_ok=True)
        for s in resolve(m, var["id"]):
            key = render_key(ws, m, s)
            out = ws / f"review/precheck/{var['id']}/{s['id']}"
            out.mkdir(parents=True, exist_ok=True)
            ts = [round(min(s["dur"] - 1 / FPS, i * step), 3) for i in range(int(s["dur"] / step) + 1)]
            r = subprocess.run(["node", str(RENDER), str(shot_page(ws, m, s, key)), "--out", str(out),
                                "--stills", ",".join(map(str, ts))], capture_output=True, text=True)
            if r.returncode:
                sys.exit(f"{s['id']}: precheck failed\n{r.stdout}{r.stderr}")
            frames += [(s["id"], t, out / f"still-{i:02d}.png") for i, t in enumerate(ts)]
        sheet = ws / f"review/precheck/{var['id']}.jpg"
        tile = ",".join(f"{sid} {t:.2f}" for sid, t, _ in frames)
        lst = ws / f"review/precheck/{var['id']}.txt"
        paths = [p.as_posix().replace("'", "'\\''") for _, _, p in frames]
        lst.write_text("".join(f"file '{p}'\nduration 1\n" for p in paths), encoding="utf-8")
        cols = 6
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(lst),
                        "-vf", f"scale=400:-2,tile={cols}x{-(-len(frames) // cols)}", "-frames:v", "1", str(sheet)], check=True)
        print(f"{var['id']}: {len(frames)} frames -> {sheet}  ({tile})")


def export(ws):
    ws = Path(ws).resolve()
    m = load(ws)
    require_ad_plan(ws, m)
    sel = m.get("selected") or sys.exit("no selected take: review the takes and record selected.take and selected.reason first")
    take = next((t for t in m["takes"] if t["id"] == sel.get("take")), None)
    if take is None:
        raise SystemExit(f"Selected take {sel.get('take')} does not exist. Select a built take before exporting.")
    if m.get("profile") == "product-ad":
        review = ws / "review" / "takes" / take["id"] / "auto-review.json"
        try:
            report = json.loads(review.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            report = {}
        if not isinstance(report, dict) or report.get("take_sha256") != take["sha256"] or report.get("take") != take["id"]:
            raise SystemExit("Review the current product ad take with ep_review.py before exporting.")
        if take.get("qc") not in ("PASS", "WARN"):
            raise SystemExit("Resolve the product ad's blocking QC findings before exporting.")
    if m.get("profile") == "entertainment-ip" and "quality_gates" in m:
        sys.path.insert(0, str(SCRIPTS))
        from quality_gates import gate_key, thresholds
        review = ws / "review" / "takes" / take["id"] / "auto-review.json"
        try:
            thresholds(ws, m, take)
            report = json.loads(review.read_text(encoding="utf-8"))
            gate = report["quality_gates"]
            if report["take"] != take["id"] or report["take_sha256"] != take["sha256"] or gate["key"] != gate_key(m):
                raise ValueError("review evidence is stale")
        except (OSError, ValueError, KeyError, TypeError) as exc:
            raise SystemExit(f"Review the current Entertainment IP take before exporting: {exc}") from exc
        if gate["status"] not in ("pass", "needs_review"):
            raise SystemExit("Resolve the objective quality blocks before exporting.")
    if take.get("audio_provenance") is not None:
        try:
            require_current_audio(take, audio_inputs(ws, m["audio_cues"]))
        except (ValueError, OSError) as exc:
            raise SystemExit(f"{take['id']}: {exc}") from exc
    if take.get("render_key_version") is not None and (problems := picture_problems(ws, m, take)):
        raise SystemExit(f"{take['id']}: {problems[0]}")
    source = ws / take["file"]
    if not source.is_file() or sha(source) != take["sha256"]:
        raise SystemExit(f"{take['id']}: media is missing or has changed. Rebuild before exporting.")
    label = "_TEMP-AUDIO" if any(c.get("temporary") for c in m["audio_cues"]) else ""
    out = ws / "export" / f"{m['series_slug']}-{m['episode'].lower()}-animatic{label}.mp4"
    out.parent.mkdir(exist_ok=True)
    from hash_guard import record_before_overwrite
    record_before_overwrite(out, note="export before overwrite")
    shutil.copy(source, out)
    m["export"] = {"file": str(out.relative_to(ws)), "from_take": take["id"], "sha256": sha(out)}
    save(ws, m)
    print("exported", out)


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("workspace")
    ap.add_argument("--export", action="store_true", help="copy the selected take to export/")
    ap.add_argument("--precheck", action="store_true", help="frames from every shot before rendering (owner rule)")
    a = ap.parse_args()
    precheck(a.workspace) if a.precheck else export(a.workspace) if a.export else build(a.workspace)
