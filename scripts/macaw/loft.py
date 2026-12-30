"""Fit a smooth torso to the exposed rim and sew the replacement into the scan."""

import numpy as np
from scan import abc, bone, boundary, cos, edges, edgeStats, labels, norm, p, pos, sin, smooth, weld
from scipy import sparse
from scipy.interpolate import PchipInterpolator
from scipy.ndimage import gaussian_filter1d
from scipy.sparse import diags, eye
from scipy.sparse.linalg import spsolve
from scipy.spatial import Delaunay, cKDTree


def contains(contour, points):
    # Even-odd rule in the flattened chart, with horizontal edges skipped.
    x, y = points.T
    inside = np.zeros(len(points), bool)
    a, b = contour[-1]
    for u, v in contour:
        if v != b:
            inside ^= ((y > b) != (y > v)) & (x < a + (u - a) * (y - b) / (v - b))
        a, b = u, v
    return inside


tau = 2 * np.pi
# The section plane is perpendicular to the long axis in the local bind pose.
# All dimensions in native macaw millimetres, multiplied by .535 at runtime.
# Along primary axis, dorsal height, ventral depth, radius X, lateral drift
profile = np.array(
    [
        [-192, 157, -63, 63, 0],
        [-162, 159, -83, 67, 0],
        [-135, 149, -105, 72, 0],
        [-110, 137, -140, 79, 0],
        [-80, 119, -159, 89, 0],
        [-53, 109, -170, 99, 0],
        [-25, 107, -173, 105, 0],
        [0, 106, -171, 108, 0],
        [25, 105, -166, 108, 0.5],
        [57, 101, -157, 104, 1],
        [90, 95, -149, 99, 1.5],
        [120, 87, -140, 92, 2],
        [153, 77, -129, 84, 2],
        [180, 67, -117, 76, 3],
        [210, 56, -105, 68, 4],
        [240, 46, -90, 60, 5],
        [262, 38, -75, 53, 6],
        [280, 32, -60, 44, 7],
        [296, 25, -44, 31, 8],
        [304, 16, -32, 21, 8.5],
        [308, 5, -21, 12, 9],
        [310, -8, -8, 0, 9],
    ],
    float,
)
fn = PchipInterpolator(profile[:, 0], profile[:, 1:])


def dimensions(s):
    hi, lo, r, x = fn(s).T
    return (hi + lo) / 2, (hi - lo) / 2, r, x


def coords(s, phi):
    m, h, r, x = dimensions(s)
    w = np.cos(phi)
    u = np.sin(phi)
    sx = x + r * u * (1 - 0.058 * w + 0.037 * w * w)
    return np.stack((sx, s, m + h * w), 1)


def xyz(q):
    x, s, d = q.T
    return np.stack((x, 310 + cos * d - sin * s, 6 + sin * d + cos * s), 1)


def lower(q):
    x, s, d = q.T
    c, h, r, cx = dimensions(s)
    return np.arctan2((x - cx) / r, (d - c) / h)


tip = 310.0


def radius(s):
    return np.exp(-s / 182) - np.exp(-tip / 182)


def project(s, phi):
    r = radius(s)
    return np.stack((np.sin(phi) * r, np.cos(phi) * r), axis=1)


def invert(uv):
    x, z = uv.T
    return -182 * np.log(np.sqrt(x * x + z * z) + np.exp(-tip / 182)), np.arctan2(x, z)


def smoothContour(curve, sigma=2):
    # A few millimetres of freedom in the parameterization prevent small
    # feathers at the original boundary from producing a tangled chart.
    smooth = gaussian_filter1d(curve, sigma, axis=0, mode="wrap")
    return smooth


def interior(loopq, spacing=3.08):
    loopPhi = lower(loopq)
    loopUV = project(loopq[:, 1], loopPhi)
    n = len(loopUV)
    edgeUV = smoothContour(loopUV, 5.25)
    parts = []
    rng = np.random.default_rng(7268)
    level = -185.0
    last = 0
    while level < 309:
        v = np.array([level])
        _, h, r, _ = dimensions(v)
        count = max(8, int(np.ceil(0.5 * tau * (h[0] + r[0]) / spacing)))
        delta = tau / count
        phi = (np.arange(count) + 0.21 * rng.normal(size=count) * 0.321 + (last % 2) * 0.5) * delta
        s = level + spacing * 0.068 * rng.normal(size=count)
        uv = project(s, phi)
        parts.append(uv)
        step = fn.derivative()(v)[0]
        factor = np.sqrt(1 + 0.39 * max(step[0] ** 2, step[1] ** 2, step[2] ** 2))
        level += spacing * 0.87 / factor
        last += 1
    uv = np.vstack(parts + [np.zeros((1, 2))])
    uv = uv[contains(edgeUV, uv)]
    # Each boundary segment must be a Delaunay edge. Exclude only the
    # corresponding narrow circumdiscs, and clip the exterior afterwards.
    L = np.roll(edgeUV, -1, axis=0)
    length = np.linalg.norm(edgeUV - L, axis=1)
    mid = (edgeUV + L) * 0.5
    valid = np.ones(len(uv), bool)
    tree = cKDTree(uv)
    pad = np.maximum(
        length * 0.54, 0.76 * spacing / 182 * (np.linalg.norm(edgeUV, axis=1) + np.exp(-tip / 182))
    )
    for ids in tree.query_ball_point(mid, pad):
        valid[ids] = False
    UV = np.vstack((edgeUV, uv[valid]))
    raw = Delaunay(UV).simplices
    centers = UV[raw].mean(1)
    faces = raw[contains(edgeUV, centers)]
    e, _, c = edgeStats(faces)
    boundary = e[c == 1]
    if len(boundary) != n or np.max(boundary) >= n:
        print(
            "Unexpected edges",
            len(boundary),
            n,
            boundary[(np.abs(boundary[:, 0] - boundary[:, 1]) != 1)][:12],
        )
    if len(boundary) != n or np.max(boundary) >= n:
        raise ValueError("Unexpected open edge around torso")
    # Orient the new surface opposite the existing body on the seam.
    if not any((boundary[:, 0] == 1) & (boundary[:, 1] == 0)):
        faces = faces[:, [1, 0, 2]]
    s, u = invert(UV)
    q = coords(s, u)
    bbox = xyz(q)
    # Extend the difference from the nominal loft into the new surface.
    # A screened Laplacian confines the correction to the seam neighbourhood.
    ds = np.sqrt(np.sum((bbox[e[:, 0]] - bbox[e[:, 1]]) ** 2, axis=1))
    speed = 0.96 / (ds.clip(1.7, None) ** 0.73)
    A = sparse.coo_matrix((speed, (e[:, 0], e[:, 1])), shape=(len(q), len(q))).tocsr()
    A = A + A.T
    L = diags(np.ravel(A.sum(1))) - A
    residual = loopq - q[:n]
    da = 0.0145
    # Poisson fairing of scanner noise at the new rim
    M = L + eye(len(q)) * da
    fix = spsolve(M[n:, n:], -M[n:, :n] @ residual)
    q[:n] = loopq
    q[n:] += fix
    return q, faces, s, u, UV


def normals(P, faces):
    V = P[faces]
    nr = np.cross(V[:, 1] - V[:, 0], V[:, 2] - V[:, 0])
    n = np.zeros_like(P)
    for j in range(3):
        np.add.at(n, faces[:, j], nr)
    return n / np.linalg.norm(n, axis=1, keepdims=True).clip(min=1e-10)


def scanData():
    aa, bb, flag = labels()
    rim = boundary(aa, bb, flag)
    print("Retained", flag.sum(), "of", len(flag), "scan triangles")
    ctrl = p[rim] * 1000
    q, f, s, phi, UV = interior(ctrl)
    patch = xyz(q) / 1000.0
    size = len(rim)
    v = normals(patch, f)
    n = v[:size]
    dots = (n * norm[rim]).sum(1)
    print(
        "new mesh",
        len(patch),
        len(f),
        "seam",
        size,
        "dot match",
        np.round(np.percentile(dots, [0, 20, 50, 80, 100]), 3),
    )
    return flag, rim, patch, f, s, phi, UV


def polish(flag, rim, patch, faces, steps=3, alpha=0.67):
    aa, bb = weld()
    base = bb[abc[flag]]
    # Work on welded positions. A seam between UV islands must not
    # become a geometric crack after binding or vertex reduction.
    border = bb[rim]
    size = len(rim)
    count = len(aa)
    lut = np.r_[border, count + np.arange(len(patch) - size)]
    skin = np.vstack((base, lut[faces]))
    pts = np.vstack((pos[aa], patch[size:])).astype("f8") * 1000
    original = pts.copy()
    high = bone(1)[aa] > 0.0001
    wleg = bone(13, 14, 15, 16)[aa]
    # Keep the entire cranium, bill and lower legs untouched.
    shield = high | (pts[:count, 1] < 115) | (pts[:count, 1] > 448) | (wleg > 0.414)
    shield = np.r_[shield, np.zeros(len(pts) - count, bool)]
    edge = np.sort(edges(skin), axis=1)
    edge = np.unique(edge, axis=0)
    A = sparse.coo_matrix(
        (np.ones(len(edge), float), (edge[:, 0], edge[:, 1])), shape=(len(pts), len(pts))
    ).tocsr()
    A = A + A.T
    A = diags(1 / np.asarray(A.sum(1)).reshape(-1).clip(min=1)) @ A
    reach = np.zeros(len(pts))
    reach[border] = 1
    for k in [0.882, 0.566, 0.185, 0.045]:
        reach = np.maximum(reach, (A @ reach > 0) * k)
    reach[shield] = 0
    for i in range(steps):
        pts += (A @ pts - pts) * (alpha * reach[:, None])
    raw = np.linalg.norm(pts - original, axis=1)
    update = raw[:count] > 0.0001
    print(
        "polished",
        sum(update),
        "protected",
        sum(shield),
        "peak",
        f"{raw[:count].max():.2f}",
        "pct",
        np.round(np.percentile(raw[:count][update], [0, 50, 90, 100]), 3),
    )
    if np.any(raw[shield] > 0.0001):
        raise ValueError("Protected head or leg vertex moved")
    # Welded seam normals average the pieces of the photogrammetry skin
    # and the new patch. Outside this transition retain the original normals.
    normals2 = normals(pts, skin)
    masked = normals2[lut]
    out = norm.copy().astype("f8")
    bleed = smooth(0.024, 0.68, reach[bb])
    out += bleed[:, None] * (normals2[bb] - out)
    out /= np.linalg.norm(out, axis=1)[:, None].clip(min=1e-8)
    masked[:size] = out[rim]
    return pts[bb] * 0.001, out, pts[lut] * 0.001, masked, update[bb], skin, pts
