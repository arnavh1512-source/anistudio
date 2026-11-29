#!/usr/bin/env python3
"""Turn CMU motion capture (ASF skeleton + AMC motion) into 2D stick joints for our canvas figures.

Why: the owner rejected hand-typed pose blends as "not natural, AI generated" (2026-11-29). Recorded human motion carries the
weight shifts, staggered limbs and follow-through that a few interpolated joint angles cannot. The CMU Graphics Lab Motion
Capture Database (mocap.cs.cmu.edu) is free to use, including commercially; credit it.

  python3 mocap_to_json.py SUBJECT.asf TRIAL.amc out.json [--fps 30] [--start S] [--end S] [--yaw DEG | --face auto]

Output: {"fps", "src", "frames": [{"j": {name: [x, y, depth]}}]} in metres, y up, x = the side-view axis (auto: the
clip's mean facing direction, so punches cross the frame). Forward kinematics follow the published ASF/AMC
convention: M_bone = M_parent . C . R(dofs) . C^-1, joint end = parent end + length . M_bone . direction.
"""
import argparse, json, math, sys
import numpy as np

INCH = 0.0254


def rot(axis, a):
    c, s = math.cos(a), math.sin(a)
    if axis == "x": return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])
    if axis == "y": return np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
    return np.array([[c, -s, 0], [s, c, 0], [0, 0, 1]])


def euler(vals, order):
    """Rotation for angles (deg) applied in `order` (e.g. 'XYZ' = X first): R = R_last ... R_first."""
    m = np.eye(3)
    for ax, v in zip(order.lower(), vals):
        m = rot(ax, math.radians(v)) @ m
    return m


def parse_asf(text):
    bones, hier, scale, root_order, root_axis = {}, {}, 1.0, ["TX", "TY", "TZ", "RX", "RY", "RZ"], "XYZ"
    sec, cur = None, None
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("#"): continue
        if line.startswith(":"):
            sec = line.split()[0]
            continue
        p = line.split()
        if sec == ":units" and p[0] == "length": scale = float(p[1])
        elif sec == ":root" and p[0] == "order": root_order = p[1:]
        elif sec == ":root" and p[0] == "axis": root_axis = p[1]
        elif sec == ":bonedata":
            if p[0] == "begin": cur = {"dof": []}
            elif p[0] == "end": bones[cur["name"]] = cur; cur = None
            elif p[0] == "name": cur["name"] = p[1]
            elif p[0] == "direction": cur["dir"] = np.array([float(v) for v in p[1:4]])
            elif p[0] == "length": cur["len"] = float(p[1])
            elif p[0] == "axis": cur["axis"] = ([float(v) for v in p[1:4]], p[4])
            elif p[0] == "dof": cur["dof"] = [d.lower() for d in p[1:]]
        elif sec == ":hierarchy" and p[0] not in ("begin", "end"):
            for ch in p[1:]: hier[ch] = p[0]
    for b in bones.values():
        C = euler(*b["axis"]); b["C"], b["Ci"] = C, C.T
        b["len"] *= (1.0 / scale) * INCH
    return {"unit": (1.0 / scale) * INCH, "bones": bones, "parent": hier, "root_order": root_order, "root_axis": root_axis}


def parse_amc(text):
    frames, cur = [], None
    for raw in text.splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or line.startswith(":"): continue
        p = line.split()
        if len(p) == 1 and p[0].isdigit():
            cur = {}; frames.append(cur); continue
        if cur is not None: cur[p[0]] = [float(v) for v in p[1:]]
    return frames


def order_bones(sk):
    out, seen = [], {"root"}
    while len(out) < len(sk["bones"]):
        moved = False
        for name, par in sk["parent"].items():
            if name not in seen and par in seen and name in sk["bones"]:
                out.append(name); seen.add(name); moved = True
        if not moved: break
    return out


def fk(sk, fr, order):
    """World end-point of every bone (and 'root') for one AMC frame, metres, y up."""
    vals = fr.get("root", [0] * 6)
    t, r = {}, {}
    for k, v in zip(sk["root_order"], vals):
        (t if k.startswith("T") else r)[k[1].lower()] = v
    pos = {"root": np.array([t.get("x", 0), t.get("y", 0), t.get("z", 0)]) * sk["unit"]}
    rord = "".join(k[1] for k in sk["root_order"] if k.startswith("R"))
    mat = {"root": euler([r.get(a.lower(), 0) for a in rord], rord)}
    for name in order:
        b, par = sk["bones"][name], sk["parent"][name]
        d = dict(zip(b["dof"], fr.get(name, [])))
        R = euler([d.get("r" + a, 0) for a in "xyz"], "XYZ")
        M = mat[par] @ b["C"] @ R @ b["Ci"]
        mat[name] = M
        pos[name] = pos[par] + b["len"] * (M @ b["dir"])
    return pos


# stick joints we draw, as the bone whose END is that point
JOINTS = {"hip": "root", "chest": "upperback", "neck": "lowerneck", "head": "head",
          "shR": "rclavicle", "elR": "rhumerus", "haR": "rwrist", "shL": "lclavicle", "elL": "lhumerus", "haL": "lwrist",
          "hipR": "rhipjoint", "knR": "rfemur", "anR": "rtibia", "toR": "rfoot", "hipL": "lhipjoint", "knL": "lfemur",
          "anL": "ltibia", "toL": "lfoot"}


def side_axis(seq):
    """Side view: the mean facing direction (perpendicular to the hip line, horizontal) goes left-right, so punches and
    steps cross the frame instead of coming at the camera."""
    f = np.zeros(3)
    for p in seq:
        h = p["lhipjoint"] - p["rhipjoint"]; fw = np.cross([0, 1, 0], h); fw[1] = 0
        n = np.linalg.norm(fw)
        if n > 1e-9: f += fw / n
    return f / (np.linalg.norm(f) or 1)


def convert(asf, amc, fps=30, start=None, end=None, yaw=None, src_fps=120):
    sk = parse_asf(open(asf).read()); frames = parse_amc(open(amc).read()); order = order_bones(sk)
    step = max(1, round(src_fps / fps)); i0 = int((start or 0) * src_fps); i1 = int(end * src_fps) if end else len(frames)
    seq = [fk(sk, f, order) for f in frames[i0:i1:step]]
    if yaw is None: ax = side_axis(seq)
    else: ax = np.array([math.cos(math.radians(yaw)), 0, math.sin(math.radians(yaw))])
    dp = np.cross(ax, [0, 1, 0])
    out = []
    for p in seq:
        j = {}
        for k, b in JOINTS.items():
            q = p[b]; j[k] = [round(float(q @ ax), 4), round(float(q[1]), 4), round(float(q @ dp), 4)]
        out.append({"j": j})
    floor = min(min(f["j"]["toR"][1], f["j"]["toL"][1], f["j"]["anR"][1], f["j"]["anL"][1]) for f in out)
    for f in out:
        for v in f["j"].values(): v[1] = round(v[1] - floor, 4)
    return {"fps": fps, "src": f"CMU Graphics Lab Motion Capture Database, {amc.split('/')[-1]}", "frames": out}


def main(argv=None):
    a = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    a.add_argument("asf"); a.add_argument("amc"); a.add_argument("out")
    a.add_argument("--fps", type=int, default=30); a.add_argument("--src-fps", type=int, default=120)
    a.add_argument("--start", type=float); a.add_argument("--end", type=float); a.add_argument("--yaw", type=float)
    o = a.parse_args(argv)
    d = convert(o.asf, o.amc, o.fps, o.start, o.end, o.yaw, o.src_fps)
    json.dump(d, open(o.out, "w"), separators=(",", ":"))
    print(f"{len(d['frames'])} frames at {o.fps} fps -> {o.out}")


if __name__ == "__main__":
    sys.exit(main())
