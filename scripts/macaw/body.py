"""Add feather relief, restore normals and UVs, then check for self-intersections."""

import json

import numpy as np
from loft import normals, polish, scanData, tau
from scan import P, abc, orig, pos, sample, smooth, weld
from scipy.spatial import cKDTree


def vr(a, b):
    return np.sum(a * b, 1)


def inside(A, B, eps=1e-4):
    oa = B[:, 0]
    AB = B[:, 1] - oa
    AC = B[:, 2] - oa
    Ng = np.cross(AB, AC)
    d = A - oa[:, None]
    dist = np.sum(d * Ng[:, None], axis=2)
    mask = (dist.min(1) < -1e-5) & (dist.max(1) > 1e-5)
    result = np.zeros(len(A), bool)
    if not np.any(mask):
        return result
    rows = np.where(mask)[0]
    n = Ng[mask]
    Bv = AB[mask]
    Cv = AC[mask]
    d = d[mask]
    dist = dist[mask]
    for i in [0, 1, 2]:
        j = (i + 1) % 3
        num = dist[:, i]
        den = num - dist[:, j]
        t = num / np.where(abs(den) < 1e-8, 1, den)
        h = d[:, i] + (d[:, j] - d[:, i]) * t[:, None]
        s = vr(n, np.cross(h, Cv)) / vr(n, n)
        u = vr(n, np.cross(Bv, h)) / vr(n, n)
        result[rows] |= (t > eps) & (t < 1 - eps) & (s > eps) & (u > eps) & (s + u < 1 - eps)
    return result


def intersections(vertices, faces, first):
    X = vertices[faces].astype("f8")
    cent = X.mean(1)
    lo = X.min(1)
    hi = X.max(1)
    radii = np.sqrt(np.max(np.sum((cent[:, None] - X) ** 2, axis=2), axis=1))
    # Guard against old data collapsed at the legs
    near = cKDTree(cent)
    count = []
    sample = np.arange(first, len(faces))
    for ix0 in range(0, len(sample), 1400):
        pick = sample[ix0 : ix0 + 1400]
        pairs = near.query_ball_point(cent[pick], radii[pick] + max(radii))
        i = np.repeat(pick, list(map(len, pairs)))
        j = np.hstack(pairs)
        m = (i > j) & np.all((lo[i] < hi[j]) & (hi[i] > lo[j]), 1)
        i = i[m]
        j = j[m]
        if not len(i):
            continue
        # all pairs except a common edge or corner
        m = np.all((faces[i, :, None] != faces[j, None, :]), axis=(1, 2))
        i = i[m]
        j = j[m]
        if not len(i):
            continue
        A = X[i]
        B = X[j]
        m = inside(A, B) | inside(B, A)
        if any(m):
            count.extend(zip(i[m].tolist(), j[m].tolist()))
    return np.array(count, dtype=int).reshape((-1, 2))


def tracery(patch, f, n, level, phi, size):
    # Low-amplitude folded edges on the actual skin. These remain when
    # the tiny articulated feathers are culled for a far-away player.
    rng = np.random.default_rng(59571)
    s = level
    raised = np.zeros(len(level))
    S = -174.0
    while S < 261:
        ids = np.flatnonzero((s > S - 18) & (s < S + 86))
        count = int(
            24 + 7 * smooth(-0.15, -0.052, S * 0.001) - 11 * smooth(0.018, 0.302, S * 0.001)
        )
        off = rng.random() * tau
        for i in range(count):
            ang = ((i + 0.58 * rng.random()) / count * tau + off + np.pi) % tau - np.pi
            sel = ids[np.abs(np.angle(np.exp(1j * (phi[ids] - ang)))) < 0.61]
            if len(sel) == 0:
                continue
            reach = 31.0 + 16 * rng.random() + 7 * smooth(50, 152, S)
            variation = 0.83 + 0.27 * rng.random()
            start = S + 9.4 * np.sin(ang * 1.72) - 6 * rng.random()
            t = (s[sel] - start) / reach
            side = np.angle(np.exp(1j * (phi[sel] - ang)))
            x = (
                (side - (0.093 * np.sin(ang) + 0.071 * (rng.random() - 0.5)) * t)
                * count
                / tau
                * 1.51
            )
            mask = (abs(x) < 1.224) & (t > -0.23) & (t < 1.46)
            sel = sel[mask]
            x = x[mask]
            t = t[mask]
            dome = 0.965 - 0.324 * x * x + 0.063 * x
            edge = t - dome
            shade = np.exp(-1.91 * x**4)
            bend = 1.53 * np.exp(-56 * (edge + 0.116) ** 2) - 1.04 * np.exp(
                -77 * (edge - 0.079) ** 2
            )
            shaft = 0.371 * np.exp(-27 * x * x) * np.exp(-5.41 * (t - 0.58) ** 2)
            raised[sel] += variation * shade * (bend + shaft)
        S += 16.3 + 3.1 * rng.random() + 2.1 * smooth(50, 213, S)
    distance = cKDTree(patch[:size]).query(patch)[0] * 1000
    gate = smooth(2, 26, distance) * smooth(-183, -78, s) * smooth(306, 249, s)
    grit = 0.126 * np.sin(0.453 * s + 8.415 * phi) * np.cos(21.33 * phi - 0.034 * s)
    amount = (grit + 0.416 * np.clip(raised, -1.621, 2.1)) * gate
    patch = patch + (n * amount[:, None]) * 0.001
    m = normals(patch, f)
    blend = (0.882 * gate)[:, None]
    nr = n + (m - n) * blend
    nr /= np.linalg.norm(nr, axis=1)[:, None].clip(min=1e-8)
    return patch, nr


def rebuild():
    flag, rim, patch, f, level, phi, uv2 = scanData()
    allp, alln, patch, n, update, skin, q = polish(flag, rim, patch, f)
    patch, n = tracery(patch, f, n, level, phi, len(rim))
    q[len(q) - (len(patch) - len(rim)) :] = patch[len(rim) :] * 1000
    hit = intersections(q, skin, int(flag.sum()))
    if len(hit):
        raise ValueError(f"{len(hit)} self-intersections detected")
    print("self-intersections", len(hit))

    shell = abc[flag]
    # Tiny wing-coloured borders on the original UV atlas reach a few
    # ventral triangles above the legs. Move only those UVs to the crop.
    bad = np.zeros(len(shell), bool)
    mid = pos[shell].mean(1)
    band = (mid[:, 1] > 0.109) & (mid[:, 1] < 0.207) & (mid[:, 2] > -0.046)
    q = np.arange(0, 1.001, 0.13)
    bary = np.array([[a, b, 1 - a - b] for a in q for b in q if a + b <= 1])
    pixels = sample(np.einsum("txy,sx->tsy", orig[shell[band], 6:], bary).reshape((-1, 2))).reshape(
        (sum(band), -1, 3)
    )
    bad[band] = np.max(np.max(pixels[:, :, 1:], axis=-1) - pixels[:, :, 0] * 0.37, axis=1) > 15.0
    old = np.unique(shell[~bad])
    ink = np.unique(shell[bad])
    anchor = np.r_[old, ink]
    ids = np.full(len(orig), -1, dtype="i4")
    ids[old] = np.arange(len(old))
    outer = ids[shell]
    ids[ink] = np.arange(len(ink)) + len(old)
    outer[bad] = ids[shell[bad]]
    x0, y0, z0 = pos[ink].T
    hue = np.stack(
        (0.448 + 0.143 * (abs(x0) - 0.071) + 0.082 * z0, 0.525 + 0.261 * (y0 - 0.133) + 0.057 * z0),
        1,
    )
    hue.astype("<f4").tofile(P / "retouch.f32")
    print("old pigment triangles re-UV", sum(bad), len(ink))
    count = len(rim)
    # A rounded contour on the newly exposed side uses an unbroken red island
    # of the original atlas. Crest lengths are separate physical feathers.
    uv = np.array([0.4482, 0.5254]) + uv2 * 0.0146
    uv = uv - np.array([0.0, 0.0036])
    active = np.where(update[anchor])[0]
    changed = anchor[active]
    relax = np.c_[allp[changed], alln[changed], orig[changed, 6:], orig[changed, :3]]
    active.astype("<u4").tofile(P / "relaxed.u32")
    relax.astype("<f8").tofile(P / "relaxed.f64")
    # Map the boundary onto original vertices that survive the cut.
    aa, bb = weld()
    lookup = np.full(len(aa), -1, dtype="i4")
    lookup[bb[anchor]] = np.arange(len(anchor))
    owner = lookup[bb[rim]]
    if owner.min() < 0:
        raise ValueError("Unowned boundary vertex")
    owner.astype("<u4").tofile(P / "loop.u32")
    # Recompute the raw scanner-space coordinates only for new points.
    # At a UV seam both sides must reuse exactly the original XYZ.
    seed_ids = cKDTree(pos * 1000).query(patch * 1000)[1]
    src = np.c_[patch, n, uv, orig[seed_ids, :3]]
    src[:count, 8:] = orig[rim, :3]
    allfaces = np.vstack((outer, f + len(anchor)))
    if allfaces.min() < 0 or allfaces.max() != len(anchor) + len(patch) - 1:
        raise ValueError("Invalid indices")
    info = {
        "relaxed": len(active),
        "rim": count,
        "kept": len(anchor),
        "new": len(patch),
        "outer": len(shell),
        "inner": len(f),
    }
    anchor.astype("<u4").tofile(P / "retained.u32")

    allfaces.astype("<u4").tofile(P / "body.ix")
    src.astype("<f8").tofile(P / "body.patch")
    (P / "body.json").write_text(json.dumps(info))
    print("mesh", info)
    print(
        "texture",
        uv.min(0).round(4),
        uv.max(0).round(4),
        "swatch avg/std",
        sample(uv).mean(0).round(2),
        sample(uv).std(0).round(2),
    )


if __name__ == "__main__":
    rebuild()
