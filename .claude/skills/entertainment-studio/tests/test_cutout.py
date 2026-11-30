"""cutout.py: background out, subject and thin parts kept, contact shadow dropped, caption bar removed, halftone keeps alpha."""
import sys
from pathlib import Path
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import cutout as C


def photo():
    a = np.full((200, 300, 3), 252, np.uint8)
    yy, xx = np.mgrid[0:200, 0:300]
    a[((xx - 150) ** 2 / 50 ** 2 + (yy - 145) ** 2 / 12 ** 2) < 1] = (205, 200, 198)   # grey contact shadow
    a[((xx - 150) ** 2 + (yy - 100) ** 2) < 40 ** 2] = (150, 60, 20)                    # brown body
    a[60:62, 20:150] = (90, 50, 30)                                                       # thin antenna
    a[110:118, 140:160] = (215, 205, 200)                                                 # pale grey patch inside the body
    return a


def test_subject_kept_background_and_shadow_dropped():
    out = C.cutout(photo())
    assert out[100, 150, 3] == 255                 # body
    assert out[61, 60, 3] > 128                    # thin antenna survives
    assert out[5, 5, 3] == 0                       # background
    assert out[150, 150, 3] < 60                   # shadow under the subject is gone
    assert out[114, 150, 3] == 255                 # pale patch inside the body is not cut by default


def test_drop_holes_clears_enclosed_shadow():
    a = photo()
    a[95:105, 100:200] = (150, 60, 20)                                                    # legs closing a ring...
    a[140:150, 100:200] = (150, 60, 20)
    a[95:150, 100:108] = (150, 60, 20); a[95:150, 192:200] = (150, 60, 20)
    a[110:135, 112:188] = (205, 200, 198)                                                 # ...around trapped shadow
    assert C.cutout(a)[122, 150, 3] == 255 and C.cutout(a, drop_holes=True)[122, 150, 3] < 60


def test_caption_bar_removed_and_crop():
    a = np.vstack([photo(), np.full((30, 300, 3), 10, np.uint8)])
    a = C.drop_caption(a)
    assert a.shape[0] == 200
    out = C.crop(C.cutout(a), 4)
    assert out.shape[1] < 300 and out.shape[0] < 200


def test_halftone_keeps_alpha_and_adds_dots():
    out = C.cutout(photo())
    ht = C.halftone(out, 6)
    assert (ht[..., 3] == out[..., 3]).all()
    body = ht[70:130, 120:180, :3].astype(int).sum(2)
    assert body.std() > out[70:130, 120:180, :3].astype(int).sum(2).std()   # a dot screen adds variation


if __name__ == "__main__":
    for n, f in sorted(globals().items()):
        if n.startswith("test_"):
            f(); print("ok", n)
