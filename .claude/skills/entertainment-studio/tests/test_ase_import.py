import struct, sys, tempfile, unittest, zlib
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import ase_import


def chunk(t, body): return struct.pack("<IH", 6 + len(body), t) + body
def string(s): b = s.encode(); return struct.pack("<H", len(b)) + b
def layer(name, visible=True, level=0, kind=0, opacity=255):
    return chunk(0x2004, struct.pack("<HHHHHHB3x", 1 | 2 if visible else 2, kind, level, 0, 0, 0, opacity) + string(name))
def cel(li, x, y, w, h, rgba, op=255):
    return chunk(0x2005, struct.pack("<HhhBHh5x", li, x, y, op, 2, 0) + struct.pack("<HH", w, h) + zlib.compress(bytes(rgba)))
def linked(li, frame): return chunk(0x2005, struct.pack("<HhhBHh5x", li, 0, 0, 255, 1, 0) + struct.pack("<H", frame))
def frame(chunks, ms):
    body = b"".join(chunks); return struct.pack("<IHHHxxI", 16 + len(body), 0xF1FA, len(chunks), ms, len(chunks)) + body


def build():
    """A 4x2 RGBA sprite written from the published spec: a red background layer, a hidden blue layer, a group that is
    hidden with a green child, 2 frames (frame 2 links frame 1's cel and moves nothing), one ping-pong tag."""
    red = [255, 0, 0, 255] * 8; blue = [0, 0, 255, 255] * 8; green = [0, 255, 0, 255] * 8
    tags = chunk(0x2018, struct.pack("<H8x", 1) + struct.pack("<HHBH6x3sx", 0, 1, 2, 0, b"\0\0\0") + string("idle"))
    f1 = frame([layer("bg"), layer("hidden", visible=False), layer("grp", visible=False, kind=1), layer("child", level=1), tags,
                cel(0, 0, 0, 4, 2, red), cel(1, 0, 0, 4, 2, blue), cel(3, 0, 0, 4, 2, green)], 120)
    f2 = frame([linked(0, 0), cel(1, 0, 0, 4, 2, blue)], 80)
    body = f1 + f2; hdr = struct.pack("<IHHHHHIH", 128 + len(body), 0xA5E0, 2, 4, 2, 32, 1, 100); hdr += b"\0" * (128 - len(hdr))
    return hdr + body


class AseImport(unittest.TestCase):
    def test_composite_respects_visibility_groups_and_links(self):
        spr = ase_import.parse(build())
        self.assertEqual((spr["w"], spr["h"], len(spr["frames"])), (4, 2, 2))
        self.assertEqual([f["ms"] for f in spr["frames"]], [120, 80])
        self.assertEqual(spr["tags"][0]["name"], "idle"); self.assertEqual(spr["tags"][0]["dir"], "pingpong")
        for fi in (0, 1):  # hidden layer and the hidden group's child never show; the linked cel keeps the red
            self.assertEqual(ase_import.composite(spr, fi)[1][3], (255, 0, 0, 255))

    def test_writes_a_sheet_js_and_gpl_palette(self):
        with tempfile.TemporaryDirectory() as d:
            src = Path(d) / "t.aseprite"; src.write_bytes(build())
            js, data, warn = ase_import.sprite_js(src, "T")
            self.assertIn("PXASE", js); self.assertTrue(data["sheet"].startswith("data:image/png;base64,")); self.assertEqual(warn, [])
            gpl = Path(d) / "p.gpl"; gpl.write_text("GIMP Palette\nChannels: RGBA\n#\n  0   0   0   0 Transparent\n254  91  89 255 Red\n")
            js2, cols = ase_import.gpl_js(gpl, "P"); self.assertEqual(cols, ["#000000", "#fe5b59"])


if __name__ == "__main__":
    unittest.main()
