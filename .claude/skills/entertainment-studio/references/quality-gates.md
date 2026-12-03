# Entertainment IP quality gates

Add a `quality_gates` section to the episode manifest for the original 2D Entertainment IP workflow. Use a local reference clip, record its SHA-256, and calibrate the tolerances from the reference and the authored shot. Declare a reference for every shot. The shot can override any threshold when its timing, scale or acting calls for a different tolerance. These example values are from a controlled fixture and should be replaced with the measurements for the production reference.

```json
{
  "quality_gates": {
    "references": {
      "ref-plant": {
        "file": "references/plant.mp4",
        "sha256": "<SHA-256 of the reference clip>",
        "thresholds": {
          "audio_ms": 55, "freeze_s": 0.2, "frame_delta": 0.06,
          "foot_drift_px": 2, "color_delta": 35
        }
      }
    },
    "shots": {
      "S01": {
        "reference": "ref-plant",
        "thresholds": {"audio_ms": 30},
        "holds": [{"from": 0.8, "to": 1.2, "reason": "Deliberate comedy pause"}],
        "foot_contacts": [{"from": 0.1, "to": 0.7, "rgb": [223, 39, 43]}],
        "identity_features": [{"from": 0.1, "to": 0.8, "rgb": [32, 218, 74]}]
      }
    },
    "identity": [
      {"asset": "hero", "v": 1, "sha256": "<SHA-256 of the asset>", "shots": ["S01"]}
    ]
  }
}
```

- For **audio offset**, put transient audio cues on the authored picture contact. Measured matches can block when outside the shot's tolerance. Ambiguous or unmatched onsets go to human review. The search window is ±150 ms. This checks transient timing, including combined events, and does not measure lip sync.
- **Frozen or broken picture** checks the decoded frame count and consecutive low-motion frame steps. `frame_delta` is the mean change per RGB channel on a 0–255 scale. Declare intentional holds with shot-relative start, end and reason. Their interior frame steps go to human review. Check the approach into and the exit from the hold.
- For **foot drift**, use a unique visible support-foot color during a declared planted interval in a locked camera shot. Drift is from the first planted frame in pixels on the 180×180 measurement image. A feature that cannot be tracked throughout the plant goes to human review.
- For **identity and continuity**, pin the source asset and identify the shots that use it. Visible identity features are optional. Declare them only for windows where the color stays unique and visible. A missing pinned asset, incorrect use or missing required visible feature blocks the take.
- Run `ep_review.py` after the build. With a gate plan, export requires a review tied to the current media and plan. A blocked take cannot export. A review-only note, including a declared hold, permits an animatic export for human review. Legacy workspaces without a gate plan continue to use the existing review.
- Attempts go to both JSON ledgers in `<workspace>/review/ledger` unless `ep_review.py --ledger-root` specifies a directory. To log a correction in those same files, use `record_lesson.py <lesson.json> --root <workspace>/review/ledger` and include `media_file`, `shot` and `time_s`. Include `media_sha256` to require an exact match. An unavailable file leaves the hash unset. `improved` stays unknown until supported by the comparison or explicitly reported with verified media. Evidence attempts confer no production or mastery approval.

Run the encoded fixtures with `python -m unittest discover -s .claude/skills/entertainment-studio/tests -p test_quality_gate_proof.py`. They cover five different blocks, a good take, a declared hold, missing review input, and incorrect lesson evidence. The test compares the complete histories across both ledgers.
