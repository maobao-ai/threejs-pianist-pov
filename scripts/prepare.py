"""Create an isolated render job without modifying the skill or the input."""

import argparse
import json
from pathlib import Path

import numpy as np
import rig
from inputs import load, normalize
from plan import bake
from scipy.ndimage import gaussian_filter1d


def write(path, data):
    path.write_text(
        json.dumps(data, ensure_ascii=False, allow_nan=False, indent=2),
        encoding="utf-8",
    )


def prepare(path, dest, fps=30, split=60, tree=False, extract=False):
    if dest.exists():
        raise FileExistsError(f"Choose a new job directory: {dest}")
    data = load(path)
    dest.mkdir(parents=True)
    write(dest / "input.json", data)
    if extract:
        return
    notes, count = normalize(data, fps, split)
    motion = [[] for _ in range(count)]
    for n in notes:
        n["x"] = rig.X[n["key"]]
    hull = rig.support_mesh()
    wrists = []
    reports = []
    for h, hand in enumerate("LR"):
        wr, report = bake(
            [n for n in notes if n["hand"] == hand], h, count, fps, hull, dest, motion
        )
        wrists.append(wr)
        reports.append(report)
    left, right = [w[:, 0] for w in wrists]
    focus = gaussian_filter1d((left + right) / 2, sigma=fps * 0.23)
    span = float(max(abs(left - focus).max(), abs(right - focus).max()))
    scene = {
        "keys": [[n, rig.X[n], rig.black(n)] for n in range(21, 109)],
        "motion": motion,
        "fps": fps,
        "tree": tree,
        "stop": notes[-1]["start"],
        "focus": focus.round(3).tolist(),
        "span": span,
    }
    write(dest / "contacts.json", notes)
    qa = {
        "frames": count,
        "fps": fps,
        "notes": len(notes),
        "estimated": bool(data.get("estimated")),
        "hands": reports,
        "close_wrists": np.flatnonzero(right - left < 7.5).tolist(),
    }
    write(dest / "qa.json", qa)
    (dest / "scene.json").write_text(
        json.dumps(scene, allow_nan=False), encoding="utf-8"
    )
    print(
        f"{dest}: {len(notes)} notes, {count} frames at {fps} fps; check qa.json ({sum(len(r['suspect_frames']) for r in reports)} suspect hand frames, {len(qa['close_wrists'])} close wrist frames)"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("path", type=Path)
    parser.add_argument("dest", type=Path)
    parser.add_argument("--fps", type=int, choices=[24, 25, 30, 50, 60], default=30)
    parser.add_argument(
        "--split", type=int, default=60, help="First right-hand MIDI key"
    )
    parser.add_argument("--tree", action="store_true")
    parser.add_argument(
        "--extract",
        action="store_true",
        help="Only normalize source to editable input.json",
    )
    prepare(**vars(parser.parse_args()))
