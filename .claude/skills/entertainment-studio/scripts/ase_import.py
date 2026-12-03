#!/usr/bin/env python3
"""Import Aseprite sprites (.aseprite / .ase) and palettes (.gpl) into the pixel engine.

Owner request (2026-11-29): use Aseprite (github.com/aseprite/aseprite). Aseprite's source is under its own EULA (no
redistribution), so nothing from it is copied here: this is our own reader, written from the published file-format
specification (docs/ase-file-specs.md in that repo). Draw sprites in Aseprite, save the .aseprite file in the episode
workspace, and import it:

  ase_import.py sprite.aseprite WS/scenes/sprites/hero.js [--name HERO]
  ase_import.py palette.gpl     WS/scenes/sprites/pal_night.js [--name NIGHT]

A sprite becomes `PXASE.HERO = {w, h, frames: [{ms}], tags: [{name, from, to, dir, repeat}], sheet: <PNG data URL>,
palette}`: every frame composited (visible layers, layer and cel opacity, groups, linked cels, z-index) side by side in one
PNG strip. A palette becomes `PIXPAL.NIGHT = ['#rrggbb', ...]`. ep_build.py loads every scenes/sprites/*.js on every shot
page and hashes them into the render key; draw with pxAse(P, PXASE.HERO, x, y, t, {tag, flip}) from engine/pixel.js.
Supported: RGBA, grayscale and indexed sprites; normal blending (other blend modes are composited as normal, with a
warning). Tilemap layers are not supported yet (an error names the layer).
"""
import argparse, base64, json, re, struct, sys, zlib
from pathlib import Path


class Reader:
    def __init__(self, data, pos=0): self.d, self.p = data, pos
    def take(self, n): b = self.d[self.p:self.p + n]; self.p += n; return b
    def u8(self): return self.take(1)[0]
    def u16(self): return struct.unpack("<H", self.take(2))[0]
    def i16(self): return struct.unpack("<h", self.take(2))[0]
    def u32(self): return struct.unpack("<I", self.take(4))[0]
    def i32(self): return struct.unpack("<i", self.take(4))[0]
    def string(self): n = self.u16(); return self.take(n).decode("utf-8", "replace")


def parse(data):
    r = Reader(data)
    size, magic, nframes, w, h, depth, flags = r.u32(), r.u16(), r.u16(), r.u16(), r.u16(), r.u16(), r.u32()
    if magic != 0xA5E0: raise ValueError("not an Aseprite file (bad magic number)")
    r.u16(); r.u32(); r.u32(); transparent = r.u8(); r.take(3); ncolors = r.u16(); r.p = 128
    spr = {"w": w, "h": h, "depth": depth, "flags": flags, "transparent": transparent, "layers": [], "frames": [], "tags": [],
           "palette": [(0, 0, 0, 255)] * (ncolors or 256), "warnings": []}
    has_new_palette = False
    for fi in range(nframes):
        start = r.p; fbytes, fmagic, old_n, dur = r.u32(), r.u16(), r.u16(), r.u16(); r.take(2); new_n = r.u32()
        if fmagic != 0xF1FA: raise ValueError(f"frame {fi}: bad frame magic")
        frame = {"ms": dur, "cels": []}; spr["frames"].append(frame)
        for _ in range(new_n or old_n):
            cstart = r.p; csize, ctype = r.u32(), r.u16(); c = Reader(data, r.p); r.p = cstart + csize
            if ctype == 0x2004:  # layer
                lf, lt, level = c.u16(), c.u16(), c.u16(); c.u16(); c.u16(); blend, opacity = c.u16(), c.u8(); c.take(3); name = c.string()
                if lt == 2: raise ValueError(f"layer '{name}' is a tilemap layer: not supported yet (flatten it in Aseprite)")
                spr["layers"].append({"name": name, "visible": bool(lf & 1), "background": bool(lf & 8), "reference": bool(lf & 64), "type": lt,
                                      "level": level, "blend": blend, "opacity": opacity if flags & 1 else 255})
            elif ctype == 0x2005:  # cel
                li, x, y, op, kind, z = c.u16(), c.i16(), c.i16(), c.u8(), c.u16(), c.i16(); c.take(5)
                cel = {"layer": li, "x": x, "y": y, "opacity": op, "z": z}
                if kind == 1: cel["link"] = c.u16()
                elif kind in (0, 2):
                    cw, ch = c.u16(), c.u16(); raw = c.take(cstart + csize - c.p)
                    cel.update(w=cw, h=ch, px=zlib.decompress(raw) if kind == 2 else raw)
                elif kind == 3: raise ValueError("compressed tilemap cel: not supported yet (flatten tilemaps in Aseprite)")
                frame["cels"].append(cel)
            elif ctype == 0x2018:  # tags
                n = c.u16(); c.take(8)
                for _ in range(n):
                    frm, to, direction, rep = c.u16(), c.u16(), c.u8(), c.u16(); c.take(6); c.take(3); c.take(1); name = c.string()
                    spr["tags"].append({"name": name, "from": frm, "to": to, "dir": ["forward", "reverse", "pingpong", "pingpong_reverse"][min(direction, 3)], "repeat": rep})
            elif ctype == 0x2019:  # new palette
                has_new_palette = True; total, first, last = c.u32(), c.u32(), c.u32(); c.take(8)
                pal = list(spr["palette"]) + [(0, 0, 0, 255)] * max(0, total - len(spr["palette"]))
                for i in range(first, last + 1):
                    ef = c.u16(); pal[i] = (c.u8(), c.u8(), c.u8(), c.u8())
                    if ef & 1: c.string()
                spr["palette"] = pal[:total]
            elif ctype in (0x0004, 0x0011) and not has_new_palette:  # old palettes
                pal, idx = list(spr["palette"]), 0
                for _ in range(c.u16()):
                    idx += c.u8(); n = c.u8() or 256
                    for _ in range(n):
                        rgb = [c.u8(), c.u8(), c.u8()]
                        if ctype == 0x0011: rgb = [v * 255 // 63 for v in rgb]
                        while len(pal) <= idx: pal.append((0, 0, 0, 255))
                        pal[idx] = (*rgb, 255); idx += 1
                spr["palette"] = pal
        r.p = start + fbytes
    return spr


def to_rgba(spr, cel):
    """Cel pixels as a list of (r, g, b, a) rows."""
    d, w, h, px = spr["depth"], cel["w"], cel["h"], cel["px"]; out = []
    for j in range(h):
        row = []
        for i in range(w):
            k = j * w + i
            if d == 32: row.append(tuple(px[k * 4:k * 4 + 4]))
            elif d == 16: v, a = px[k * 2], px[k * 2 + 1]; row.append((v, v, v, a))
            else:
                idx = px[k]; layer = spr["layers"][cel["layer"]]
                row.append((0, 0, 0, 0) if idx == spr["transparent"] and not layer["background"] else spr["palette"][idx] if idx < len(spr["palette"]) else (0, 0, 0, 0))
        out.append(row)
    return out


def hidden_by_group(layers, i):
    """A layer is hidden when any parent group is hidden. Groups come before their children in the file (NOTE.1), so walk
    back to each earlier layer with a lower child level: those are the parents."""
    lvl = layers[i]["level"]
    for j in range(i - 1, -1, -1):
        if layers[j]["level"] < lvl:
            if layers[j]["type"] == 1 and not layers[j]["visible"]: return True
            lvl = layers[j]["level"]
            if lvl == 0: break
    return False


def composite(spr, fi):
    W, H = spr["w"], spr["h"]; canvas = [[(0, 0, 0, 0)] * W for _ in range(H)]
    cels = []
    for cel in spr["frames"][fi]["cels"]:
        if "link" in cel:
            src = next((c for c in spr["frames"][cel["link"]]["cels"] if c["layer"] == cel["layer"] and "px" in c), None)
            if not src: continue
            cel = {**src, "x": cel["x"], "y": cel["y"], "opacity": cel["opacity"], "z": cel["z"]}
        cels.append(cel)
    cels.sort(key=lambda c: (c["layer"] + c["z"], c["z"]))  # NOTE.5 ordering
    for cel in cels:
        L = spr["layers"][cel["layer"]]
        if L["type"] != 0 or not L["visible"] or L["reference"] or hidden_by_group(spr["layers"], cel["layer"]): continue
        if L["blend"] != 0 and f"blend:{L['name']}" not in spr["warnings"]: spr["warnings"].append(f"blend:{L['name']}")
        op = cel["opacity"] / 255 * L["opacity"] / 255
        for j, row in enumerate(to_rgba(spr, cel)):
            y = cel["y"] + j
            if not 0 <= y < H: continue
            for i, (r_, g_, b_, a_) in enumerate(row):
                x = cel["x"] + i
                if not 0 <= x < W or a_ == 0: continue
                sa = a_ / 255 * op; dr, dg, db, da = canvas[y][x]; da /= 255; oa = sa + da * (1 - sa)
                if oa <= 0: continue
                mix = lambda s, d_: round((s * sa + d_ * da * (1 - sa)) / oa)
                canvas[y][x] = (mix(r_, dr), mix(g_, dg), mix(b_, db), round(oa * 255))
    return canvas


def png(rows):
    """Minimal RGBA PNG encoder (no image library needed)."""
    h, w = len(rows), len(rows[0])
    raw = b"".join(b"\x00" + bytes(v for px in row for v in px) for row in rows)
    chunk = lambda t, d: struct.pack(">I", len(d)) + t + d + struct.pack(">I", zlib.crc32(t + d) & 0xffffffff)
    return b"\x89PNG\r\n\x1a\n" + chunk(b"IHDR", struct.pack(">IIBBBBB", w, h, 8, 6, 0, 0, 0)) + chunk(b"IDAT", zlib.compress(raw, 9)) + chunk(b"IEND", b"")


def sprite_js(path, name):
    spr = parse(Path(path).read_bytes()); frames = [composite(spr, i) for i in range(len(spr["frames"]))]
    strip = [sum((f[j] for f in frames), []) for j in range(spr["h"])]
    data = {"w": spr["w"], "h": spr["h"], "frames": [{"ms": f["ms"] or 100} for f in spr["frames"]], "tags": spr["tags"],
            "palette": ["#%02x%02x%02x" % p[:3] for p in spr["palette"][:256]] if spr["depth"] == 8 else [],
            "sheet": "data:image/png;base64," + base64.b64encode(png(strip)).decode(), "src": Path(path).name}
    warn = [w.split(":", 1)[1] for w in spr["warnings"]]
    return f"// imported from {Path(path).name} by ase_import.py; edit the .aseprite file, not this\n(window.PXASE=window.PXASE||{{}})[{json.dumps(name)}]={json.dumps(data, separators=(',', ':'))};\nif(window.pxAseImg) pxAseImg(PXASE[{json.dumps(name)}]);  // start decoding now so the shot page can wait for it\n", data, warn


def gpl_js(path, name):
    cols = []
    for line in Path(path).read_text(errors="replace").splitlines():
        m = re.match(r"\s*(\d+)\s+(\d+)\s+(\d+)(?:\s+(\d+))?", line)
        if m and not line.lstrip().startswith("#"): cols.append("#%02x%02x%02x" % tuple(int(m.group(i)) for i in (1, 2, 3)))
    if not cols: raise ValueError("no colours found in the .gpl file")
    return f"// imported from {Path(path).name} by ase_import.py\nPIXPAL[{json.dumps(name)}]={json.dumps(cols)};\n", cols


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0]); ap.add_argument("src"); ap.add_argument("out"); ap.add_argument("--name")
    a = ap.parse_args(argv); src, out = Path(a.src), Path(a.out); name = a.name or re.sub(r"\W", "_", src.stem).upper()
    out.parent.mkdir(parents=True, exist_ok=True)
    if src.suffix.lower() == ".gpl":
        js, cols = gpl_js(src, name); out.write_text(js); print(f"palette {name}: {len(cols)} colours -> {out}"); return 0
    js, data, warn = sprite_js(src, name); out.write_text(js)
    print(f"sprite {name}: {data['w']}x{data['h']}, {len(data['frames'])} frames, tags {[t['name'] for t in data['tags']] or '-'} -> {out}")
    for w in warn: print(f"warning: layer '{w}' uses a blend mode other than normal; composited as normal")
    return 0


if __name__ == "__main__":
    sys.exit(main())
