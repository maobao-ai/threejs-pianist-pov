"""Plan attacks across both hands, then bake contact-corrected bone transforms."""

from itertools import groupby

import numpy as np
import rig as r
from scipy.ndimage import gaussian_filter1d


def choose(notes, sign, fps):
    active = []
    groups = []
    frames = []
    for frame, attacks in groupby(notes, key=lambda n: n["start"]):
        active = [n for n in active if n["stop"] > frame] + list(attacks)
        active.sort(key=lambda n: sign * n["x"])
        if len(active) > 5 or abs(active[-1]["x"] - active[0]["x"]) > 17:
            raise ValueError(
                f"Hand {active[0]['hand']} cannot reach {[n['key'] for n in active]} at frame {frame}. Adjust hand assignments or releases."
            )
        frames.append(frame)
        groups.append(active)
    cand, idx, q0, xyz, hit, dark, cost = r.targets(groups, sign)
    poses = []
    for i in range(0, len(idx), 96):
        s = slice(i, i + 96)
        q, loss = r.optimize(q0[s], xyz[s], hit[s], dark[s])
        poses.append(q)
        cost[s] += loss
    poses = np.concatenate(poses)
    # A sustained note keeps its finger while the other digits change position.
    parent = np.full(len(idx), -1, int)
    edges = idx.searchsorted(np.arange(len(frames) + 1))
    weights = np.r_[[0.62, 0.82, 0.52, 3.0, 2.0], np.tile([1.5, 1.2, 0.75, 0.45], 5)]
    for k in range(1, len(frames)):
        a = np.arange(edges[k - 1], edges[k])
        b = np.arange(edges[k], edges[k + 1])
        dt = frames[k] - frames[k - 1]
        d = (poses[a, None] - poses[b]) * weights
        penalty = cost[a, None] + (d * d).sum(2) * min(1, fps / 6 / dt)
        for j, n in enumerate(groups[k]):
            if n["start"] == frames[k]:
                continue
            old = groups[k - 1].index(n)
            prev = np.array([cand[i][1][old] for i in a])
            nxt = np.array([cand[i][1][j] for i in b])
            penalty[prev[:, None] != nxt] = np.inf
        parent[b] = a[penalty.argmin(0)]
        cost[b] += penalty.min(0)
        if not np.isfinite(cost[b]).any():
            raise ValueError(f"Held finger conflict at frame {frames[k]}")
    i = edges[-2] + np.argmin(cost[edges[-2] :])
    pick = []
    for _ in frames:
        pick.append(i)
        ns, js = cand[i]
        for n, j in zip(ns, js):
            n["digit"] = j + 1
        i = parent[i]
    return frames, poses[pick[::-1]]


def animate(notes, sign, count, fps):
    q = np.tile(np.r_[[13, -4, 5.1, -0.055, 0.0], r.rest.ravel()], (count, 1))
    if not notes:
        return q
    frames, poses = choose(notes, sign, fps)
    q[:] = poses[0]

    def smooth(u):
        return u * u * (3 - 2 * u)

    q[: frames[0], 2] += 1.7 * smooth(
        np.minimum(1, (frames[0] - np.arange(frames[0])) / (fps * 0.26))
    )
    for i, (f, pose) in enumerate(zip(frames, poses)):
        end = frames[i + 1] if i + 1 < len(frames) else count
        q[f:end] = pose
        if i + 1 == len(frames):
            break
        delta = poses[i + 1] - pose
        dist = np.linalg.norm(delta[:2])
        width = min(end - f, max(2, round(fps * min(0.3, 0.108 + 0.012 * dist))))
        s = slice(end - width, end)
        u = np.arange(width) / width
        arc = np.sin(np.pi * u)
        w = np.tile(smooth(u)[:, None], (1, 25))
        w[:, :5] = smooth(u + 0.055 * arc)[:, None]
        q[s] = pose + w * delta
        q[s, 2] += arc * (0.22 + min(1.3, dist * 0.065))
        q[s, 4] += 0.025 * arc * np.sign(delta[0])
        r.fingers(q[s])[:, :, 1] -= 0.034 * arc[:, None]
    last = max(n["stop"] for n in notes)
    q[last:, 2] += 1.45 * smooth(np.minimum(1, np.arange(count - last) / (fps * 0.27)))
    relax = smooth(
        np.clip(
            (
                np.arange(count - last)[:, None] / fps
                - np.array([0.05, 0.02, 0, 0.035, 0.06])
            )
            / 0.24,
            0,
            1,
        )
    )
    digits = r.fingers(q[last:])
    digits += relax[:, :, None] * 0.78 * (r.rest - digits)
    return np.clip(q, r.lower, r.upper)


def bake(notes, h, count, fps, hull, dest, motion):
    sign = 2 * h - 1
    q = animate(notes, sign, count, fps)
    keys = np.zeros((count, 5), int)
    centres = np.zeros((count, 5))
    target = np.zeros((count, 5))
    for n in notes:
        start = n["start"]
        end = n["stop"]
        s = slice(start, end)
        j = n["digit"] - 1
        keys[s, j] = n["key"]
        centres[s, j] = sign * n["x"]
        # The attack frame is the first visible depression, not a pre-roll.
        black = r.black(n["key"])
        depth = 0.74 if black else 0.88
        attack = max(1, round(fps * (0.08 - 0.0004 * n["velocity"])))
        release = max(1, round(fps * 0.055))
        frames = np.arange(start, end)
        travel = np.minimum(
            1, np.minimum((frames - start + 1) / attack, (end - frames) / release)
        )
        travel = depth * travel / travel.max()
        target[s, j] = (1.27 if black else 0) - travel
        for f, d in zip(frames, travel):
            motion[f].append([n["key"], float(d)])
    used = keys != 0
    dark = np.isin(keys % 12, [1, 3, 6, 8, 10])
    # Pull idle neighbours slightly back from a single black-key strike.
    near = np.zeros_like(used)
    near[:, 1:] |= dark[:, :-1]
    near[:, :-1] |= dark[:, 1:]
    curl = gaussian_filter1d((near & ~used).astype(float), fps * 0.046, axis=0)
    curl *= (~used) * np.array([0.22, 0.9, 1.0, 1.0, 0.7])
    r.fingers(q)[:, :, 1:] += curl[:, :, None] * [-0.17, 0.22, 0.11]
    np.clip(q, r.lower, r.upper, out=q)
    pads = np.empty((count, 5, 3))
    for start in range(0, count, 256):
        s = slice(start, start + 256)
        a = q[s]
        p = r.fingers(a)
        base = r.chain(a, True)[0][:, :, 0]
        for step in range(8):
            pad = r.support(a, hull)
            arm = pad - base
            lever = np.maximum(2.55, np.linalg.norm(arm[:, :, :2], axis=2))
            dz = pad[:, :, 2] - target[s]
            clear = (
                pad[:, :, 2]
                - np.where(pad[:, :, 1] > 5.21, 1.45, 0.15)
                - 0.52 * curl[s]
            )
            p[:, :, 1] += np.where(used[s], dz, np.minimum(0, clear)) / lever
            if step < 5:
                dx = centres[s] - pad[:, :, 0]
                band = np.where(dark[s], 0.26, 0.54)
                p[:, :, 0] += (
                    np.where(used[s], dx - np.clip(dx, -band, band), 0)
                    / np.maximum(2.8, arm[:, :, 1])
                    * 0.85
                )
            np.clip(a, r.lower, r.upper, out=a)
        pads[s] = r.support(a, hull)
    mat = r.matrices(q)
    wr = (mat[:, 0] @ np.r_[r.wrist, 1]) * [sign, 1, 1]
    if not np.isfinite(mat).all():
        raise ValueError("Nonfinite hand transform")
    for name, arr in [("pose", mat), ("pad", pads * [sign, 1, 1]), ("wrist", wr)]:
        arr.astype("<f4").tofile(dest / f"{name}{h}.bin")
    x, y, z = pads.transpose(2, 0, 1)
    dz = abs(z - target)
    dx = abs(x - centres)
    bad = used & (
        (dz > 0.12)
        | (dx > np.where(dark, 0.56, 0.99))
        | (y < np.where(dark, 5.76, 0.08))
        | (y > 14.9)
    )
    return wr, {
        "hand": "LR"[h],
        "contact_frames": int(used.sum()),
        "max_height_error_mm": round(float(dz[used].max(initial=0)) * 10, 3),
        "suspect_frames": np.flatnonzero(bad.any(axis=1)).tolist(),
    }
