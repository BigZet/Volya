"""Read the source atlas and classify welded faces by a minimum cut."""

from pathlib import Path

import numpy as np
from PIL import Image
from scipy import sparse
from scipy.sparse.csgraph import breadth_first_order, connected_components, maximum_flow

P = Path.cwd()


def read(name, shape, d=np.float32):
    return np.fromfile(P / name, d).reshape(shape)


orig = read("original.f32", (-1, 8))
abc = read("original.u32", (-1, 3), np.uint32)
tri = read("faces.u32", (-1, 3), np.uint32)
pos = read("position.f32", (-1, 3))
norm = read("normal.f32", (-1, 3))
ids = read("skinIndex.u16", (-1, 4), np.uint16)
wt = read("skinWeight.f32", (-1, 4))
tex = np.array(Image.open(P / "atlas.jpg"))


def sample(uv):
    xy = (uv * np.array(tex.shape[:2])[::-1]).astype(int)
    return tex[xy[:, 1] % tex.shape[0], xy[:, 0] % tex.shape[1]].astype(float)


def bone(*names):
    return np.sum(wt * np.isin(ids, names), axis=1)


def weld(points=orig[:, :3]):
    _, idx, labels = np.unique(points, axis=0, return_index=True, return_inverse=True)
    return idx, labels.flatten()


def components(faces):
    n = faces.max() + 1
    i = faces.reshape(-1)
    j = faces[:, [1, 2, 0]].ravel()
    return connected_components(
        sparse.coo_matrix((np.ones(len(i), bool), (i, j)), shape=(n, n)), directed=False
    )[1]


def bounds(points):
    return np.round(points.min(0) * 1000).astype(int).tolist(), np.round(
        points.max(0) * 1000
    ).astype(int).tolist()


def edges(faces):
    return np.stack((faces.ravel(), faces[:, [1, 2, 0]].ravel()), axis=1)


def edgeStats(faces):
    e = edges(faces)
    _, idx, rev, cnt = np.unique(
        np.sort(e, axis=1), axis=0, return_index=True, return_inverse=True, return_counts=True
    )
    return e[idx], rev.flatten(), cnt


# Fit the back along the inclined trunk, not along the room axes.
x, y, z = pos.T
cos = 0.805
sin = np.sqrt(1 - cos**2)
s = cos * (z - 0.006) - sin * (y - 0.31)
d = sin * (z - 0.006) + cos * (y - 0.31)
p = np.stack((x, s, d), axis=1)
rgb = sample(orig[:, 6:])


def rayclasses(red, gr, bl):
    hue = np.hstack((red[:, None], gr[:, None], bl[:, None]))
    return np.select(
        [
            np.max(hue, 1) < 58,
            bl > red * 1.1,
            (red > 1.16 * bl) & (gr > 1.21 * bl) & (gr > 0.62 * red),
            (red > 1.6 * gr) & (red > 1.4 * bl),
        ],
        [1, 2, 3, 4],
        0,
    )


ray = rayclasses(*rgb.T)


def smooth(a, b, v):
    k = np.clip((v - a) / (b - a), 0, 1)
    return k * k * (3 - 2 * k)


U = abs(x)


# x,s,d in millimeters, nape and thighs at negative s and negative d respectively
def partition():
    a, s1, u = 1000 * U, 1000 * s, 1000 * d
    # preserve a central dorsal strip forward of the colourful mantle, and the breast/legs
    limb = np.minimum.reduce([111 - a, -129 - u, 105 - 1000 * z, s1 - 18])
    leg = np.minimum.reduce([118 - 1000 * y, 101 - 1000 * z, 116 - a])
    breastRadius = (
        48
        + 20 * smooth(-0.162, -0.067, s)
        + 12 * smooth(-0.081, 0.002, s)
        - 24 * smooth(0.074, 0.141, s)
    )
    chest = np.minimum(np.minimum(breastRadius - a, -59 - u), 162 - s1)
    upper = np.minimum(13.0 - 0.026 * a * a - s1, u - 32)
    forward = np.minimum.reduce(
        [60 + 8 * smooth(-0.157, -0.1, s) - a, -0.98 * (104 + s1), np.ones_like(a) * 100]
    )
    cap = -168 - s1 + 45 * smooth(0.014, 0.073, d)
    shank = np.minimum((bone(13, 14, 15, 16) - 0.052) * 260, 173 - 1000 * y)
    crop = np.maximum.reduce([limb, leg, shank, chest, upper, forward, cap])
    # Encourage separation along hollows underneath each fold
    keep = np.where((ray != 4) & (s1 > -161) & (y > 0.086), -300, crop)
    return keep


def labels():
    score = partition()
    aa, bb = weld()
    bc = bb[abc]
    world = p[aa] * 1000
    body = components(bc)
    trunk = np.argmax(np.bincount(body[bc[:, 0]]))
    # adjacency through the welded mesh
    face_score = score[abc].mean(1)
    face_score[body[bc[:, 0]] != trunk] = -110
    f = world[bc]
    n = np.cross(f[:, 1] - f[:, 0], f[:, 2] - f[:, 0])
    area = np.sqrt((n * n).sum(1)) + 1e-8
    n /= area.reshape(-1, 1)
    base = np.clip(area / 42, 0.15, 3) * 0.65
    cost = np.where(np.abs(face_score) > 23, 1000, np.abs(face_score) * base)
    u, v, w = edgeStats(bc)
    st = np.cumsum(w) - w
    order = np.argsort(v)
    e = u[w >= 2]
    first = st[w >= 2]
    A = order[first] // 3
    B = order[first + 1] // 3
    delta = world[e[:, 1]] - world[e[:, 0]]
    L = np.sqrt((delta * delta).sum(1)).clip(min=0.2)
    bend = ((n[A] * n[B]).sum(1) * 0.5 + 0.5).clip(0, 1)
    # concave hollows are more plausible than cutting across the top of a crest
    mid = f.mean(1)
    concave = ((n[A] * (mid[B] - mid[A])).sum(1)) / L
    c = L * 12 * (0.66 + 0.34 * bend) * (1 - 0.83 * smooth(0.031, 0.28, concave))
    count = len(abc)
    source = count
    sink = count + 1
    F = np.arange(count)
    src = np.full(count, source)
    out = np.full(count, sink)
    capacity = sparse.coo_matrix(
        (
            np.round(np.r_[c, c, cost * (face_score >= 0), cost * (face_score < 0)] * 16).astype(
                np.int32
            ),
            (np.r_[A, B, src, F], np.r_[B, A, F, out]),
        ),
        shape=(count + 2, count + 2),
    ).tocsr()
    energy = maximum_flow(capacity, source, sink)
    residual = (capacity - energy.flow).tocsr()
    residual.eliminate_zeros()
    order = breadth_first_order(residual, source, return_predecessors=False)
    flag = np.zeros(count + 2, bool)
    flag[order] = 1
    flag = flag[:count]

    # keep only largest connected main skin piece
    def component(mask):
        lab = components(bc[mask])
        tags = lab[bc[mask, 0]]
        keep = np.argmax(np.bincount(tags))
        result = np.zeros_like(mask)
        result[mask] = tags == keep
        return result

    flag = component(flag)
    hole = component(~flag)
    flag = (~hole) & (body[bc[:, 0]] == trunk)
    return aa, bb, flag


def boundary(aa, bb, flag):
    # Walk only open edges. A few edges of degree three inside the scan
    # are not part of this seam. Fix the phase to a welded source vertex
    # so triangulation is independent of the order of a Python set.
    e, _, counts = edgeStats(bb[abc[flag]])
    border = e[counts == 1]
    successor = dict(border)
    if len(successor) != len(border) or set(successor) != set(successor.values()):
        raise ValueError("The body seam must be an oriented loop")
    start = 11212 if 11212 in successor else min(successor)
    current = start
    path = []
    while current in successor:
        path.append(current)
        current = successor.pop(current)
    if current != start or successor:
        raise ValueError("The body seam has more than one component")
    return aa[path]
