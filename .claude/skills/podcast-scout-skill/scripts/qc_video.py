
#!/usr/bin/env python3
"""
qc_video.py — Quality Control & Film Gate for Founder Notes Studio.

Checks:
1. Video existence, metadata, resolution, and frame rate.
2. Minimum video duration.
3. Audio stream, silence gaps, and timing consistency.
4. Film gate: motion, blank frames, and blue-purple dominance.
5. Contact sheet generation.

Fix 1: Fail closed on missing NumPy, FFmpeg decoding errors,
       incomplete frames, and insufficient decoded frames.
Fix 2: Stream decoded frames instead of loading the entire
       video into memory.
"""

import argparse
import hashlib
import json
import math
import os
import re
import subprocess
import sys

try:
    import numpy as np
    HAS_NUMPY = True
except ImportError:
    np = None
    HAS_NUMPY = False


# Motion gate calibration. Starting values, not measured on published
# episodes: recalibrate on real cuts. A pixel "changed" when any channel
# moved more than PIXEL_CHANGE of 255 at the 320x180 sample size.
PIXEL_CHANGE = 16
MOTION_AREA = 0.0005        # >= 0.05% of the picture changed: something moved
FULL_CHANGE_AREA = 0.5      # >= 50% changed: a cut or camera move, not acting
LIVE_MOTION_FAIL = 0.15
LIVE_MOTION_WARN = 0.35
STILL_WARN_SECONDS = 2.5


def mark_failure(qc_report, message):
    qc_report["status"] = "FAIL"
    qc_report["errors"].append(message)


SRT_TIMING = re.compile(
    r"(\d+):(\d\d):(\d\d)[,.](\d{3})\s*-->\s*"
    r"(\d+):(\d\d):(\d\d)[,.](\d{3})"
)


def parse_srt_strict(text):
    """Return ([(start, end, text)], [problems]) for an SRT string."""
    cues = []
    problems = []

    for number, block in enumerate(
        re.split(r"\n\s*\n", text.strip()),
        start=1,
    ):
        match = SRT_TIMING.search(block)

        if not match:
            problems.append(f"cue {number}: no valid timing line")
            continue

        h1, m1, s1, ms1, h2, m2, s2, ms2 = map(int, match.groups())
        start = h1 * 3600 + m1 * 60 + s1 + ms1 / 1000
        end = h2 * 3600 + m2 * 60 + s2 + ms2 / 1000
        body = block[match.end():].strip()

        if end <= start:
            problems.append(f"cue {number}: ends before it starts")
        elif cues and start < cues[-1][1] - 0.001:
            problems.append(f"cue {number}: overlaps the previous cue")

        if not body:
            problems.append(f"cue {number}: no text")

        cues.append((start, end, body))

    return cues, problems


def parse_srt(text):
    return parse_srt_strict(text)[0]


def run_ffprobe(file_path):
    cmd = [
        "ffprobe", "-v", "quiet",
        "-print_format", "json",
        "-show_format", "-show_streams",
        file_path,
    ]

    try:
        result = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            check=False,
        )

        if result.returncode != 0:
            return None

        return json.loads(result.stdout)

    except (OSError, ValueError):
        return None


def generate_contact_sheet(
    video_path,
    output_sheet,
    duration,
    grid="4x6",
):
    cols, rows = map(int, grid.split("x"))
    total_tiles = cols * rows
    fps_val = max(total_tiles / max(duration, 1.0), 0.02)

    cmd = [
        "ffmpeg", "-y",
        "-i", video_path,
        "-vf", f"fps={fps_val:.4f},scale=320:-1,tile={grid}",
        "-frames:v", "1",
        output_sheet,
    ]

    result = subprocess.run(
        cmd,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.PIPE,
        text=True,
        check=False,
    )

    if result.returncode != 0:
        raise RuntimeError(
            "Contact sheet generation failed: "
            + result.stderr[-500:]
        )

    if not os.path.isfile(output_sheet):
        raise RuntimeError(
            "Contact sheet output file was not created"
        )


def audit_audio_gaps_and_lufs(
    video_path,
    qc_report,
    max_silence_gap=1.2,
    target_lufs=-14.0,
    intentional_silences=None,
):
    # intentional_silences: [(start_s, end_s, reason)] declared by the production
    # (e.g. a comic freeze). A long gap that lies inside one declared window
    # (0.1 s tolerance) is reported, not failed. Undeclared gaps still fail.
    intentional_silences = list(intentional_silences or [])
    cmd = [
        "ffmpeg",
        "-i", video_path,
        "-vn",
        "-af",
        f"silencedetect=noise=-35dB:d={max_silence_gap},"
        "ebur128=framelog=verbose:peak=true",
        "-f", "null", "-",
    ]

    try:
        res = subprocess.run(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.PIPE,
            text=True,
            check=False,
        )
    except OSError as exc:
        mark_failure(
            qc_report,
            f"Audio inspection could not start: {exc}",
        )
        return

    if res.returncode != 0:
        mark_failure(
            qc_report,
            "Audio silence inspection failed during "
            "FFmpeg processing.",
        )
        return

    loudness = re.findall(
        r"\bI:\s*(-?[0-9.]+) LUFS",
        res.stderr or "",
    )

    if loudness:
        lufs = float(loudness[-1])

        if abs(lufs - target_lufs) <= 1.5:
            qc_report["checks"].append(
                f"Loudness {lufs:.1f} LUFS "
                f"(target {target_lufs:.0f})"
            )
        else:
            mark_failure(
                qc_report,
                f"Loudness {lufs:.1f} LUFS is more than 1.5 LU "
                f"from the {target_lufs:.0f} LUFS target.",
            )
    else:
        mark_failure(
            qc_report,
            "Loudness could not be measured (no integrated "
            "LUFS reading from FFmpeg).",
        )

    peaks = re.findall(r"Peak:\s*(-?[0-9.]+|-inf)\s*dBFS", res.stderr or "")

    if peaks and peaks[-1] != "-inf":
        true_peak = float(peaks[-1])

        if true_peak > 0.0:
            mark_failure(
                qc_report,
                f"True peak {true_peak:.1f} dBTP clips (> 0 dBTP).",
            )
        elif true_peak > -1.0:
            qc_report["warnings"].append(
                f"True peak {true_peak:.1f} dBTP is above the "
                "-1 dBTP mastering ceiling."
            )
        else:
            qc_report["checks"].append(f"True peak {true_peak:.1f} dBTP")

    gaps = []
    pending_start = None

    for line in (res.stderr or "").splitlines():
        m_start = re.search(
            r"silence_start:\s*([0-9.]+)",
            line,
        )

        if m_start:
            pending_start = float(m_start.group(1))

        m_end = re.search(
            r"silence_end:\s*([0-9.]+)",
            line,
        )
        m_dur = re.search(
            r"silence_duration:\s*([0-9.]+)",
            line,
        )

        if m_end and m_dur:
            end_t = float(m_end.group(1))
            dur_t = float(m_dur.group(1))
            start_t = max(0.0, end_t - dur_t)
            gaps.append((start_t, end_t, dur_t))
            pending_start = None

    if pending_start is not None:
        info = run_ffprobe(video_path)

        try:
            duration = float(
                info["format"]["duration"]
            )
        except (TypeError, KeyError, ValueError):
            mark_failure(
                qc_report,
                "Cannot determine duration of "
                "unfinished audio silence.",
            )
            return

        if not (
            0 <= pending_start <= duration
            and duration < float("inf")
        ):
            mark_failure(
                qc_report,
                "Invalid trailing audio silence timing.",
            )
            return

        gap_duration = duration - pending_start

        if gap_duration >= max_silence_gap:
            gaps.append(
                (
                    pending_start,
                    duration,
                    gap_duration,
                )
            )

    if gaps:
        gap_str = ", ".join(
            f"{s:.2f}s-{e:.2f}s ({d:.2f}s)"
            for s, e, d in gaps[:8]
        )

        qc_report["warnings"].append(
            f"Audio silence gaps > {max_silence_gap}s "
            f"detected at: {gap_str}"
        )

        def declared(s, e):
            return next(
                (w for w in intentional_silences
                 if w[0] - 0.1 <= s and e <= w[1] + 0.1),
                None,
            )

        long_gaps = [(s, e, d) for s, e, d in gaps if d > 2.5]
        undeclared = [g for g in long_gaps if declared(g[0], g[1]) is None]

        for s, e, d in long_gaps:
            w = declared(s, e)
            if w is not None:
                qc_report["checks"].append(
                    f"Declared intentional silence {s:.2f}s-{e:.2f}s "
                    f"({d:.2f}s) inside {w[0]:.2f}-{w[1]:.2f}s: {w[2]}"
                )

        if undeclared:
            mark_failure(
                qc_report,
                "Dead audio air > 2.5s detected: "
                + ", ".join(f"{s:.2f}s-{e:.2f}s ({d:.2f}s)" for s, e, d in undeclared),
            )
    else:
        qc_report["checks"].append(
            f"Zero audio dead-air gaps > {max_silence_gap}s"
        )


def run_film_gate(
    video_path,
    duration,
    qc_report,
    allow_blue_purple=False,
):
    """
    Stream and analyze sampled frames.

    Memory usage remains approximately constant with
    video duration because frames are not accumulated.
    """

    if not HAS_NUMPY:
        mark_failure(
            qc_report,
            "CRITICAL: NumPy is missing. "
            "Mandatory visual inspection cannot run.",
        )
        return

    sample_fps = 10
    width = 320
    height = 180
    frame_bytes = width * height * 3

    cmd = [
        "ffmpeg",
        "-v", "error",
        "-i", video_path,
        "-vf",
        f"fps={sample_fps},scale={width}:{height}",
        "-f", "rawvideo",
        "-pix_fmt", "rgb24",
        "-",
    ]

    try:
        proc = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.DEVNULL,
        )
    except OSError as exc:
        mark_failure(
            qc_report,
            f"Unable to start FFmpeg visual inspection: {exc}",
        )
        return

    n_frames = 0
    motion_count = 0
    motion_total = 0
    full_change_count = 0
    still_start = None
    still_runs = []
    blue_purple_count = 0

    previous_frame = None
    blank_start = None
    blank_runs = []

    incomplete_frame = False
    inspection_error = None

    try:
        while True:
            chunks = []
            remaining = frame_bytes

            # A pipe read can return fewer bytes than requested.
            # Continue until one complete frame is available.
            while remaining > 0:
                chunk = proc.stdout.read(remaining)

                if not chunk:
                    break

                chunks.append(chunk)
                remaining -= len(chunk)

            if not chunks:
                break

            if remaining != 0:
                incomplete_frame = True
                break

            raw_frame = b"".join(chunks)

            frame = np.frombuffer(
                raw_frame,
                dtype=np.uint8,
            ).reshape(
                height,
                width,
                3,
            )

            # Motion analysis: share of pixels that visibly changed.
            # A whole-frame mean rewarded hard cuts and camera moves and
            # missed a figure acting on a still background. Frames where
            # most of the picture changes (cuts, pans, zooms) are counted
            # apart; only partial change counts as on-screen motion.
            if previous_frame is not None:
                diff = np.abs(
                    frame.astype(np.int16)
                    - previous_frame.astype(np.int16)
                )
                changed = float(np.mean(diff.max(axis=2) > PIXEL_CHANGE))

                motion_total += 1

                if changed >= FULL_CHANGE_AREA:
                    full_change_count += 1
                elif changed >= MOTION_AREA:
                    motion_count += 1

                if changed < MOTION_AREA:
                    if still_start is None:
                        still_start = n_frames
                elif still_start is not None:
                    still_runs.append((still_start, n_frames))
                    still_start = None

            previous_frame = frame

            # Blank / solid-color frame detection
            # Per-channel spread: np.std over RGB together reads a solid
            # colour as detail. The bottom sixth is the burned caption band.
            picture_area = frame[: max(1, height * 5 // 6)]
            spatial_std = float(picture_area.std(axis=(0, 1)).max())

            if spatial_std < 3.5:
                if blank_start is None:
                    blank_start = n_frames
            else:
                if blank_start is not None:
                    blank_runs.append(
                        (blank_start, n_frames)
                    )
                    blank_start = None

            # Blue-purple dominance detection
            pixels = frame.astype(np.float32)

            red = pixels[:, :, 0]
            green = pixels[:, :, 1]
            blue = pixels[:, :, 2]

            bp_pixels = (
                (blue > 70)
                & (blue > green * 1.25)
                & (red > green * 1.05)
                & ((red + blue) > 160)
            )

            if float(np.mean(bp_pixels)) > 0.45:
                blue_purple_count += 1

            n_frames += 1

    except (OSError, ValueError, MemoryError) as exc:
        inspection_error = str(exc)
        proc.kill()

    finally:
        if proc.stdout is not None:
            proc.stdout.close()

        return_code = proc.wait()

    if inspection_error is not None:
        mark_failure(
            qc_report,
            f"Video frame inspection failed: {inspection_error}",
        )
        return

    if return_code != 0:
        mark_failure(
            qc_report,
            "FFmpeg decoding failed with exit code "
            f"{return_code}",
        )
        return

    if incomplete_frame:
        mark_failure(
            qc_report,
            "Incomplete video frame detected during QC.",
        )
        return

    if n_frames < 5:
        mark_failure(
            qc_report,
            "Insufficient decoded frames for visual inspection.",
        )
        return

    if blank_start is not None:
        blank_runs.append(
            (blank_start, n_frames)
        )

    if still_start is not None:
        still_runs.append((still_start, n_frames))

    qc_report["checks"].append(
        f"Streamed {n_frames} sampled frames "
        f"at {sample_fps} fps"
    )

    # Motion quality gate (anti-slideshow)
    live_motion_ratio = (
        motion_count / motion_total
        if motion_total > 0
        else 0.0
    )
    full_change_ratio = (
        full_change_count / motion_total
        if motion_total > 0
        else 0.0
    )

    qc_report["checks"].append(
        "Live-motion ratio: "
        f"{live_motion_ratio:.3f} of sampled frame pairs show partial "
        f"on-screen movement (fail < {LIVE_MOTION_FAIL}, "
        f"warn < {LIVE_MOTION_WARN}); cuts/camera moves "
        f"{full_change_ratio:.3f}"
    )

    if live_motion_ratio < LIVE_MOTION_FAIL:
        mark_failure(
            qc_report,
            "FILM GATE RED LIGHT (Anti-PPT): "
            f"Live-motion ratio is {live_motion_ratio:.3f} "
            f"(< {LIVE_MOTION_FAIL}). Pictures mostly hold still "
            "between cuts or camera moves; the video may resemble "
            "a slideshow.",
        )

    elif live_motion_ratio < LIVE_MOTION_WARN:
        qc_report["warnings"].append(
            "FILM GATE YELLOW: "
            f"Live-motion ratio is {live_motion_ratio:.3f} "
            f"(< {LIVE_MOTION_WARN}). Watch the still stretches."
        )

    # Long still stretches: a warning to review, because intentional
    # holds are allowed. Blank frames are reported by the blank gate.
    long_stills = [
        (start / sample_fps, end / sample_fps)
        for start, end in still_runs
        if (end - start) / sample_fps >= STILL_WARN_SECONDS
        and start >= 5
        and end <= n_frames - 10
    ]

    if long_stills:
        timecodes = ", ".join(
            f"{start:.1f}s-{end:.1f}s" for start, end in long_stills[:6]
        )
        qc_report["warnings"].append(
            f"Picture holds still for >= {STILL_WARN_SECONDS}s at "
            f"{timecodes}; confirm each hold is intentional."
        )

    # Blank frame quality gate
    # Exclude first 0.5s and last 1.0s.
    start_index = min(5, n_frames)
    end_index = max(
        start_index,
        n_frames - 10,
    )

    valid_blank_runs = []

    for start, end in blank_runs:
        clipped_start = max(
            start,
            start_index,
        )

        clipped_end = min(
            end,
            end_index,
        )

        if clipped_end - clipped_start >= 3:
            valid_blank_runs.append(
                (
                    clipped_start / sample_fps,
                    clipped_end / sample_fps,
                )
            )

    if valid_blank_runs:
        timecodes = ", ".join(
            f"{start:.2f}s-{end:.2f}s"
            for start, end in valid_blank_runs[:6]
        )

        mark_failure(
            qc_report,
            "FILM GATE RED LIGHT "
            "(Blank/Dead Frame Gap >= 0.3s): "
            f"Empty or solid frames detected at {timecodes}",
        )
    else:
        qc_report["checks"].append(
            "Zero mid-video blank/dead frame gaps >= 0.3s"
        )

    # Blue-purple palette quality gate
    bp_frame_ratio = blue_purple_count / n_frames

    qc_report["checks"].append(
        "Blue-purple frame ratio: "
        f"{bp_frame_ratio:.2%}"
    )

    if (
        bp_frame_ratio >= 0.30
        and not allow_blue_purple
    ):
        mark_failure(
            qc_report,
            "FILM GATE RED LIGHT (AI-Slop Palette): "
            f"{bp_frame_ratio:.1%} of frames have "
            "blue-purple dominance (>= 30% limit).",
        )


def parse_silence(value):
    """'29.4-34.4:comic freeze' -> (29.4, 34.4, 'comic freeze')."""
    span, sep, reason = value.partition(":")
    a, dash, b = span.partition("-")
    try:
        start, end = float(a), float(b)
    except ValueError:
        raise ValueError(f"intentional silence {value!r}: want START-END:REASON") from None
    if not (sep and dash and reason.strip()):
        raise ValueError(f"intentional silence {value!r}: a reason is required (START-END:REASON)")
    if not 0 <= start < end:
        raise ValueError(f"intentional silence {value!r}: need 0 <= START < END")
    return (start, end, reason.strip())


def main(argv=None):
    parser = argparse.ArgumentParser(
        description=(
            "Quality Control Video for Founder Notes Studio"
        )
    )

    parser.add_argument(
        "video",
        help="Path to final video MP4",
    )

    parser.add_argument(
        "--timings",
        default=None,
        help="Path to timings.json",
    )

    parser.add_argument(
        "--captions",
        default=None,
        help="Path to captions.srt",
    )

    parser.add_argument(
        "--sheet",
        default="final/sheet.jpg",
        help="Output contact sheet path",
    )

    parser.add_argument(
        "--json",
        default="final/qc.json",
        help="Output QC JSON path",
    )

    parser.add_argument(
        "--format",
        choices=["horizontal", "vertical", "square"],
        default="horizontal",
    )

    parser.add_argument(
        "--min-duration",
        type=float,
        default=None,
        help="Minimum duration in seconds "
        "(default 480 horizontal, 30 vertical)",
    )

    parser.add_argument(
        "--allow-blue-purple",
        action="store_true",
        help="Allow blue-purple palette when intentionally required",
    )

    parser.add_argument(
        "--intentional-silence",
        action="append",
        default=[],
        metavar="START-END:REASON",
        help="Declare an intentional silence window in seconds, "
        "e.g. 29.4-34.4:comic freeze. A reason is required. Repeatable.",
    )

    args = parser.parse_args(argv)

    try:
        silences = [parse_silence(v) for v in args.intentional_silence]
    except ValueError as exc:
        parser.error(str(exc))

    qc_report = {
        "status": "PASS",
        "checks": [],
        "warnings": [],
        "errors": [],
    }

    # File existence
    if not os.path.isfile(args.video):
        mark_failure(
            qc_report,
            f"Video file not found: {args.video}",
        )
        write_report(args.json, qc_report)
        print(f"QC Status: {qc_report['status']}")
        sys.exit(1)

    # Bind the report to this exact file (skill evaluations check it).
    digest = hashlib.sha256()
    try:
        with open(args.video, "rb") as file:
            for block in iter(lambda: file.read(1 << 20), b""):
                digest.update(block)
        qc_report["video_sha256"] = digest.hexdigest()
    except OSError:
        qc_report["video_sha256"] = None    # ffprobe below reports the unreadable file

    # Metadata inspection
    info = run_ffprobe(args.video)

    if not info:
        mark_failure(
            qc_report,
            "ffprobe failed to read video metadata",
        )
        write_report(args.json, qc_report)
        print(f"QC Status: {qc_report['status']}")
        sys.exit(1)

    format_info = info.get("format", {})
    streams = info.get("streams", [])

    video_stream = next(
        (
            stream
            for stream in streams
            if stream.get("codec_type") == "video"
        ),
        None,
    )

    audio_stream = next(
        (
            stream
            for stream in streams
            if stream.get("codec_type") == "audio"
        ),
        None,
    )

    # Video stream validation
    if video_stream is None:
        mark_failure(
            qc_report,
            "No video stream found",
        )
    else:
      
        try:
            width = int(video_stream.get("width", 0))
            height = int(video_stream.get("height", 0))
        except (TypeError, ValueError, OverflowError):
            width = 0
            height = 0

        if width <= 0 or height <= 0:
            mark_failure(
                qc_report,
                "Invalid video resolution metadata.",
            )


        if args.format == "horizontal":
            target_width = 1920
            target_height = 1080
        elif args.format == "square":
            target_width = 1080
            target_height = 1080
        else:
            target_width = 1080
            target_height = 1920

        if (width, height) == (
            target_width,
            target_height,
        ):
            qc_report["checks"].append(
                f"Resolution matches target: {width}x{height}"
            )
        else:
            mark_failure(
                qc_report,
                "Resolution mismatch: "
                f"got {width}x{height}, "
                f"expected {target_width}x{target_height}",
            )

        frame_rate = video_stream.get(
            "r_frame_rate",
            "30/1",
        )

        try:
            numerator, denominator = map(
                int,
                frame_rate.split("/"),
            )

            fps = (
                numerator / denominator
                if denominator != 0
                else 0.0
            )

            if abs(fps - 30.0) < 1.0:
                qc_report["checks"].append(
                    f"Frame rate nominal: {fps:.2f} fps"
                )
            else:
                qc_report["warnings"].append(
                    f"Non-standard frame rate: {fps:.2f} fps"
                )

        except (ValueError, ZeroDivisionError):
            qc_report["warnings"].append(
                f"Could not parse frame rate: {frame_rate}"
            )

    # Audio stream validation
    if audio_stream is None:
        mark_failure(
            qc_report,
            "No audio stream found",
        )
    else:
        codec = audio_stream.get(
            "codec_name",
            "",
        )

        qc_report["checks"].append(
            f"Audio codec: {codec}"
        )

    # Duration validation
    try:
        duration = float(
            format_info.get("duration", 0.0)
        )
    except (TypeError, ValueError):
        duration = 0.0

    if not math.isfinite(duration) or duration <= 0:
        mark_failure(
            qc_report,
            "Invalid video duration metadata.",
        )
        duration = 0.0

    qc_report["checks"].append(
        f"Video duration: {duration:.2f}s "
        f"({duration / 60:.2f} min)"
    )

    if args.min_duration is not None:
        min_required = args.min_duration
    else:
        min_required = 480.0 if args.format == "horizontal" else 30.0

    # Owner rule: the summary Short runs under 60 seconds.
    if args.format == "vertical" and duration >= 60.0:
        mark_failure(
            qc_report,
            f"SHORT DURATION FAIL: vertical video runs {duration:.2f}s; "
            "the summary Short must be under 60s.",
        )

    if duration < min_required:
        mark_failure(
            qc_report,
            "DURATION GATE FAIL: "
            f"Video duration is {duration:.2f}s, "
            f"below the required {min_required:.0f}s.",
        )

    # Optional timing metadata
    if args.timings and os.path.isfile(args.timings):
        try:
            with open(
                args.timings,
                "r",
                encoding="utf-8",
            ) as file:
                timing_data = json.load(file)

            timing_duration = float(
                timing_data.get(
                    "duration",
                    timing_data.get("total_duration", 0.0),
                )
            )

            # The picture can be padded by a held frame or a music
            # tail, so the narration itself must reach the minimum.
            if 0 < timing_duration < min_required:
                mark_failure(
                    qc_report,
                    "DURATION GATE FAIL: narration in timings.json "
                    f"runs {timing_duration:.2f}s, below the required "
                    f"{min_required:.0f}s.",
                )

            if abs(duration - timing_duration) > 1.0:
                qc_report["warnings"].append(
                    f"Video duration ({duration:.2f}s) "
                    "differs from timings.json "
                    f"({timing_duration:.2f}s)"
                )

        except (OSError, ValueError, TypeError) as exc:
            qc_report["warnings"].append(
                f"Failed to parse timings.json: {exc}"
            )

    # Container A/V sync: streams must start within one frame of each
    # other. Narration-to-picture timing inside the streams is not measured.
    if audio_stream is not None and video_stream is not None:
        try:
            offset = abs(
                float(audio_stream.get("start_time", 0.0))
                - float(video_stream.get("start_time", 0.0))
            )
        except (TypeError, ValueError):
            offset = 0.0

        if offset > 1.0 / 30.0:
            mark_failure(
                qc_report,
                f"A/V SYNC FAIL: audio and video streams start "
                f"{offset * 1000:.0f} ms apart (limit one frame).",
            )
        else:
            qc_report["checks"].append(
                f"A/V stream start offset: {offset * 1000:.0f} ms"
            )

    # Audio must cover the picture (a truncated track is not silence)
    if audio_stream is not None and duration > 0:
        try:
            audio_duration = float(
                audio_stream.get("duration", duration)
            )
        except (TypeError, ValueError):
            audio_duration = duration

        if audio_duration < duration - 1.0:
            mark_failure(
                qc_report,
                f"audio stream covers {audio_duration:.2f}s "
                f"of {duration:.2f}s of video",
            )

    # Optional captions
    if args.captions:
        try:
            with open(args.captions, encoding="utf-8-sig") as file:
                cues, problems = parse_srt_strict(file.read())
        except (OSError, ValueError) as exc:
            cues, problems = [], [f"cannot read: {exc}"]

        if cues and cues[-1][1] > duration + 0.5:
            problems.append(
                f"last cue ends at {cues[-1][1]:.2f}s, "
                f"after the video ({duration:.2f}s)"
            )

        if problems:
            mark_failure(
                qc_report,
                "Captions invalid: " + "; ".join(problems[:5]),
            )
        else:
            qc_report["checks"].append(
                f"Captions: {len(cues)} valid cues"
            )

    # Audio inspection
    if audio_stream is not None:
        audit_audio_gaps_and_lufs(
            args.video,
            qc_report,
            intentional_silences=silences,
        )

    # Streaming visual inspection
    if video_stream is not None:
        run_film_gate(
            args.video,
            duration,
            qc_report,
            allow_blue_purple=args.allow_blue_purple,
        )

    # Contact sheet generation
    if video_stream is not None:
        try:
            os.makedirs(
                os.path.dirname(args.sheet) or ".",
                exist_ok=True,
            )

            generate_contact_sheet(
                args.video,
                args.sheet,
                duration,
            )

            qc_report["checks"].append(
                f"Contact sheet generated: {args.sheet}"
            )

        except (OSError, ValueError, RuntimeError) as exc:
            mark_failure(
                qc_report,
                f"Contact sheet generation failed: {exc}",
            )

    # Final status
    if (
        qc_report["status"] == "PASS"
        and qc_report["warnings"]
    ):
        qc_report["status"] = "WARN"

    write_report(args.json, qc_report)

    print(
        f"QC Status: {qc_report['status']}"
    )

    if qc_report["errors"]:
        print(
            "ERRORS:",
            qc_report["errors"],
        )
        sys.exit(1)

    if qc_report["warnings"]:
        print(
            "WARNINGS:",
            qc_report["warnings"],
        )

    return 0


def write_report(output_path, qc_report):
    os.makedirs(
        os.path.dirname(output_path) or ".",
        exist_ok=True,
    )

    with open(
        output_path,
        "w",
        encoding="utf-8",
    ) as file:
        json.dump(
            qc_report,
            file,
            indent=2,
        )


if __name__ == "__main__":
    sys.exit(main())
