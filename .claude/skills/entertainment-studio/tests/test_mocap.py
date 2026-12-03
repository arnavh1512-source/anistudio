import sys, unittest, math
from pathlib import Path
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
import mocap_to_json as m

ASF = """:units
  length 1.0
:root
   order TX TY TZ RX RY RZ
   axis XYZ
:bonedata
  begin
     name arm
     direction 1 0 0
     length 39.37007874
     axis 0 0 0 XYZ
    dof rx ry rz
  end
:hierarchy
  begin
    root arm
  end
"""


class FK(unittest.TestCase):
    def test_bone_rotation_is_applied(self):
        # regression: dof names are rx/ry/rz; looking them up as x/y/z left every limb in the calibration T-pose
        sk = m.parse_asf(ASF); order = m.order_bones(sk)
        flat = m.fk(sk, {"root": [0] * 6, "arm": [0, 0, 0]}, order)["arm"]
        down = m.fk(sk, {"root": [0] * 6, "arm": [0, 0, -90]}, order)["arm"]
        self.assertAlmostEqual(flat[0], 1.0, 3)       # 39.37 in = 1 m along +x
        self.assertAlmostEqual(down[1], -1.0, 3)      # rz -90 swings it to point down

    def test_euler_order(self):
        r = m.euler([90, 0, 0], "XYZ")
        self.assertAlmostEqual(float((r @ [0, 1, 0])[2]), 1.0, 6)


if __name__ == "__main__":
    unittest.main()
