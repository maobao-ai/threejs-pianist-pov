"""Constrained hand kinematics in centimetres for the bundled GLB."""

import itertools
import json
import struct
from pathlib import Path

import numpy as np
from scipy.spatial import ConvexHull

# R01 centres measured in the input mesh, in thousandths of a glTF unit.
joint = (
    np.array(
        [
            [[-123, 201, -13], [-205, 387, -6], [-263, 524, -33], [-293, 639, -53]],
            [[-100, 535, 39], [-126, 783, 5], [-145, 917, -41], [-153, 1024, -56]],
            [[12, 550, 44], [3, 802, 9], [-7, 950, -36], [-12, 1065, -51]],
            [[123, 526, 20], [122, 758, -9], [113, 886, -53], [103, 985, -69]],
            [[215, 483, -4], [238, 669, -33], [235, 761, -61], [234, 826, -72]],
        ],
        float,
    )
    * 0.001
)


def norm(x):
    return x / np.maximum(1.0e-7, np.linalg.norm(x, axis=-1, keepdims=True))


def basis(axis, roll):
    u = norm(axis)
    side = norm(np.cross(u, [0, 0, 1]))
    up = np.cross(side, u)
    return np.stack(
        [
            axis,
            side * np.cos(roll) + up * np.sin(roll),
            up * np.cos(roll) - side * np.sin(roll),
        ],
        -1,
    )


def affine(A, base, pt):
    return np.concatenate([A, (pt - A @ base)[:, :, None]], 2)


def black(n):
    return n % 12 in (1, 3, 6, 8, 10)


white = [n for n in range(21, 109) if not black(n)]
X = {n: (i - white.index(60)) * 2.35 for i, n in enumerate(white)}
for n in range(21, 109):
    if black(n):
        X[n] = X[n - 1] + 1.175 + {1: -0.19, 3: 0.19, 6: -0.22, 8: 0, 10: 0.22}[n % 12]
centre = np.array([0.048, 0.526, 0.029])
wrist = np.array([0.073, 0.091, 0.022])
scale = np.array([18.15, 16.35, 16.0])
roots = (joint[:, 0] - centre) * scale
lengths = np.array(
    [
        [3.48, 2.48, 2.11],
        [4.01, 2.39, 1.85],
        [4.17, 2.63, 1.92],
        [3.86, 2.33, 1.8],
        [3.22, 1.89, 1.44],
    ]
)
# The first thumb link is the metacarpal. Other digits start at the MCP.
rest = np.array(
    [
        [-0.72, 0.17, 0.21, 0.14],
        [-0.098, 0.086, 0.58, 0.31],
        [0.014, 0.084, 0.62, 0.34],
        [0.10, 0.121, 0.59, 0.30],
        [0.20, 0.19, 0.49, 0.24],
    ]
)
lower = np.r_[
    [-100, -14, 2.95, -0.68, -0.23],
    np.array(
        [
            [-1.67, -0.35, -0.16, -0.08],
            [-0.65, -0.38, 0.07, -0.06],
            [-0.53, -0.38, 0.08, -0.06],
            [-0.48, -0.37, 0.08, -0.06],
            [-0.34, -0.30, 0.11, -0.04],
        ]
    ).ravel(),
]
upper = np.r_[
    [100, 9, 7.5, 0.44, 0.23],
    np.array(
        [
            [-0.02, 0.87, 0.91, 0.83],
            [0.45, 0.99, 1.58, 1.03],
            [0.51, 0.99, 1.58, 1.03],
            [0.63, 0.99, 1.58, 1.03],
            [1.04, 1.0, 1.46, 0.97],
        ]
    ).ravel(),
]
reg = np.r_[[0.49, 0.47, 0.85, 3.0, 4.0], np.tile([3.1, 2.45, 1.86, 2.4], 5)]


def palm(q):
    a, r = q[:, 3], q[:, 4]
    c, s = np.cos(a), np.sin(a)
    u, v = np.cos(r), np.sin(r)
    return np.stack([c * u, -s, c * v, s * u, c, s * v, -v, 0 * s, u], 1).reshape(
        -1, 3, 3
    )


def chain(q, full=False):
    rot = palm(q)
    base = q[:, None, :3] + roots @ rot.transpose(0, 2, 1)
    p = q[:, 5:].reshape(-1, 5, 4)
    az = p[:, :, 0]
    angles = np.cumsum(p[:, :, 1:], 2)
    # Opposition and slight inward turning of the little finger.
    twist = np.zeros_like(az)
    twist[:, 0] = -0.055 + 0.07 * az[:, 0]
    twist[:, 4] = 0.095
    twist[:, 3] = 0.035
    side = np.stack([np.cos(az), -np.sin(az), 0 * az], 2)
    fwd = np.stack([np.sin(az), np.cos(az), 0 * az], 2)
    up = side * np.sin(twist[:, :, None])
    up[:, :, 2] = np.cos(twist)
    axis = side * np.cos(twist[:, :, None])
    axis[:, :, 2] = -np.sin(twist)
    c, s = np.cos(angles)[:, :, :, None], np.sin(angles)[:, :, :, None]
    along = fwd[:, :, None] * c - up[:, :, None] * s
    vec = (along.reshape(-1, 15, 3) @ rot.transpose(0, 2, 1)).reshape(-1, 5, 3, 3)
    pts = base[:, :, None] + np.cumsum(vec * lengths[None, :, :, None], 2)
    if not full:
        return pts
    axes = axis @ rot.transpose(0, 2, 1)
    return np.concatenate([base[:, :, None], pts], 2), axes


def matrices(q):
    pts, ax = chain(q, True)
    rot = palm(q)
    A = rot * scale
    out = [affine(A, centre, q[:, :3])] * 2
    for j, src in enumerate(joint):
        for k, d in enumerate(np.diff(src, axis=0)):
            a, b = pts[:, j, k], pts[:, j, k + 1]
            side = ax[:, j]
            up = np.cross(side, norm(b - a))
            B = np.stack([b - a, side * 16.45, up * 16.38], 2) @ np.linalg.inv(
                basis(d, 0)
            )
            out.append(affine(B, src[k], a))
    return np.stack(out, 1)


def fingers(q):
    return q[:, 5:].reshape(-1, 5, 4)


def targets(groups, sign):
    candidates = []
    idx = []
    for i, notes in enumerate(groups):
        for js in itertools.combinations(range(5), len(notes)):
            if any(n.get("digit", j + 1) != j + 1 for n, j in zip(notes, js)):
                continue
            candidates.append((notes, js))
            idx.append(i)
        if not idx or idx[-1] != i:
            raise ValueError(
                f"Impossible fingering at frame {max(n['start'] for n in notes)}"
            )
    shape = (len(idx), 5)
    hit = np.zeros(shape, bool)
    dark = hit.copy()
    xyz = np.zeros((*shape, 3))
    cost = np.zeros(len(idx))
    for i, (notes, js) in enumerate(candidates):
        for n, j in zip(notes, js):
            b = black(n["key"])
            hit[i, j] = True
            dark[i, j] = b
            xyz[i, j] = [
                n["x"] * sign,
                ([6.53, 8.4, 8.6, 7.73, 7.2] if b else [1.96, 3.9, 4.03, 3.9, 3.33])[j],
                (0.53 if b else -0.88) + [0.70, 0.38, 0.29, 0.33, 0.36][j],
            ]
            cost[i] += 0.33 if b and j in (0, 4) else 0
    wide = (
        np.maximum(
            0,
            np.ptp(
                np.where(
                    hit,
                    xyz[:, :, 0],
                    np.nan_to_num(np.sum(xyz[:, :, 0], 1) / hit.sum(1))[:, None],
                ),
                1,
            )
            - 9,
        )
        / 7.45
    )
    deep = dark[:, 0].astype(float)
    q = np.tile(np.r_[[0, -2.95, 4.71, -0.055, 0.0], rest.ravel()], (len(idx), 1))
    q[:, 0] = np.sum(
        hit
        * (
            xyz[:, :, 0]
            - [-5.54, -2.8, -0.4, 2.05, 4.48]
            - wide[:, None] * [-2.1, -0.51, 0, 0.87, 2.95]
        ),
        1,
    ) / hit.sum(1)
    q[:, 1] += deep * 4.25 + 1.53 * dark.any(1) + 0.7 * wide
    q[:, 2] -= wide * 0.62 + 0.16 * deep
    q[:, 3] -= 0.245 * deep + 0.085 * wide
    fingers(q)[:, :, 0] += wide[:, None] * [-0.39, -0.19, -0.095, 0.018, 0.42]
    fingers(q)[:, :, 2] -= wide[:, None] * [0.065, 0.04, 0.07, 0.10, 0.17]
    # In a mixed chord, use the narrow part of the ivory between black keys.
    for i, (notes, js) in enumerate(candidates):
        if not dark[i, 0]:
            continue
        for note, j in zip(notes, js):
            if dark[i, j]:
                continue
            k = note["key"]
            left = max(-1.03, X.get(k - 1, -100) - X[k] + 0.78)
            right = min(1.03, X.get(k + 1, 100) - X[k] - 0.78)
            xyz[i, j, 0] += sign * (left + right) / 2
            xyz[i, j, 1] = 7.45 if j < 3 else 6.72
    return candidates, np.array(idx), q, xyz, hit, dark, cost


def optimize(q0, xyz, hit, dark):
    q = q0.copy()
    n = len(q)
    eye = np.eye(25)

    def loss(a, rep):
        def tr(z):
            return np.repeat(z, rep, axis=0) if rep != 1 else z

        p = chain(a)
        tips = p[:, :, 2]
        joint2 = p[:, :, 0]
        j = fingers(a)
        delta = tips - tr(xyz)
        used = tr(hit)
        b = tr(dark)
        # A finger can land anywhere inside the usable crown, not only at its centre.
        inside = tr(xyz)[:, :, 1] > 5.5
        err = delta * np.array([1.55, 0.60, 6.5])
        band = np.where(b, 0.23, np.where(inside, 0.075, 0.50))
        err[:, :, 0] += 10 * (delta[:, :, 0] - np.clip(delta[:, :, 0], -band, band))
        err[:, :, 1] += 7 * (
            tips[:, :, 1]
            - np.clip(
                tips[:, :, 1], np.where(b, 6.47, 1.26), np.where(inside, 11.85, 4.49)
            )
        )
        free = tips[:, :, 2] - np.where(tips[:, :, 1] > 5.15, 2.32, 1.60)
        err[~used] = 0
        err[:, :, 2] += np.where(used, 0, free * 0.61 + 5 * np.minimum(free + 0.32, 0))
        spread = np.diff(tips, axis=1)
        gaps = spread[:, :, 0] + 0.12 * np.abs(spread[:, :, 1])
        ang = j[:, :, 1:].sum(2)
        return np.concatenate(
            [
                (a - tr(q0)) * reg,
                err.reshape(-1, 15),
                4 * np.minimum(0, gaps - [1.55, 1.54, 1.48, 1.37]),
                5
                * np.minimum(
                    0, np.diff(joint2[:, :, 0], axis=1) - [0.7, 1.39, 1.34, 1.24]
                ),
                4.1 * (j[:, :, 3] - j[:, :, 2] * [0.6, 0.51, 0.52, 0.51, 0.48]),
                4 * np.maximum(0, ang - [1.16, 1.56, 1.56, 1.56, 1.55]),
                3 * np.minimum(0, ang - [0.08, 0.41, 0.41, 0.41, 0.35]),
                1.5 * np.diff(j[:, 1:, 1], axis=1),
                1.4 * np.diff(j[:, 1:, 2], axis=1),
                3.1 * np.diff(j[:, 1:, 0], axis=1),
                1.18 * np.maximum(0, tips[:, :, 1] - 11.52),
                1.5 * np.maximum(0, np.diff(tips[:, :2, 0], axis=1) - 5.0),
                1.65 * np.maximum(0, np.diff(tips[:, 1:, 0], axis=1) - 3.05),
                7.2 * np.maximum(0, ang - np.where(used, 1.16, 0.92)),
                4.8 * np.minimum(0, j[:, :, 2] - [0.14, 0.33, 0.34, 0.31, 0.265]),
                2.0 * np.maximum(0, abs(a[:, 3:4]) - 0.18),
                4
                * np.minimum(
                    0, p[:, :, 1, 2] - np.where(p[:, :, 1, 1] > 5.6, 1.98, 0.83)
                ),
            ],
            1,
        )

    damp = np.full(n, 0.85)
    for k in range(24):
        v = loss(q, 1)
        J = (
            loss((q[:, None, :] + eye * 0.0001).reshape(-1, 25), 25).reshape(n, 25, -1)
            - v[:, None, :]
        ) * 10000
        A = J @ J.transpose(0, 2, 1) + eye * damp[:, None, None]
        g = J @ v[:, :, None]
        dq = np.linalg.solve(A, g)[:, :, 0]
        test = np.clip(q - dq, lower, upper)
        good = (loss(test, 1) ** 2).sum(1) < (v * v).sum(1)
        q[good] = test[good]
        damp = np.clip(damp * np.where(good, 0.54, 3.0), 0.09, 3000)
    return q, (loss(q, 1) ** 2).sum(1)


def support_mesh():
    assets = Path(__file__).resolve().parents[1] / "assets"
    data = (assets / "Pianist_Soft.glb").read_bytes()
    n = struct.unpack_from("<I", data, 12)[0]
    doc = json.loads(data[20 : 20 + n])
    a = doc["accessors"][doc["meshes"][0]["primitives"][0]["attributes"]["POSITION"]]
    offset = (
        28
        + n
        + doc["bufferViews"][a["bufferView"]].get("byteOffset", 0)
        + a.get("byteOffset", 0)
    )
    v = np.frombuffer(data, "<f4", a["count"] * 3, offset).reshape(-1, 3)
    raw = (assets / "weights.bin").read_bytes()
    ix = np.frombuffer(raw, "u1", count=len(v) * 4).reshape(-1, 4)
    points = []
    for j in range(5):
        a = v[ix[:, 0] == 4 + j * 3].astype(float)
        hull = a[ConvexHull(a).vertices]
        points.append(np.c_[hull, np.ones(len(hull))])
    return points


def support(q, hull):
    m = matrices(q)
    pads = []
    for j, a in enumerate(hull):
        t = m[:, 4 + j * 3]
        k = np.argmin(t[:, 2] @ a.T, 1)
        pads.append((t @ a[k, :, None])[:, :, 0])
    return np.stack(pads, 1)
