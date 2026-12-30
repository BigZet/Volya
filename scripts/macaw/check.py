"""Protect the atlas borders between red body feathers and pale facial skin.

The simplifier sees only UV endpoints. A long replacement triangle can cross
a different chart even when all three of its corners sample red. Find those
triangles and protect nearby source vertices on the next pass.
"""

import json
import sys

import numpy as np
from scan import P, bone, edgeStats, orig, pos, read, sample, tex, tri, weld
from scipy.spatial import cKDTree

xyz = read("bound.pos", (-1, 3))
uv = read("bound.uv", (-1, 2))
base = read("bound.ix", (-1, 3), np.uint32)
retained = read("retained.u32", (-1,), np.uint32)


def detail_levels():
    blob = (P / "macaw-lod.glb").read_bytes()
    size = int.from_bytes(blob[12:16], "little")
    meta = json.loads(blob[20 : 20 + size])
    for view in meta["bufferViews"]:
        yield np.frombuffer(
            blob, "<u4", offset=28 + size + view["byteOffset"], count=view["byteLength"] // 4
        ).reshape(-1, 3)


def check_geometry(tiers):
    # The rigid head, cheek and lower feet must survive unchanged. The new
    # normals and skin weights below the nape may differ by design.
    used = np.zeros(len(pos), bool)
    used[tri.ravel()] = True
    protected = used & (
        (bone(1) > 0.99)
        | ((pos[:, 2] < -0.106) & (pos[:, 1] > 0.455))
        | ((pos[:, 1] < 0.093) & (pos[:, 2] < 0.085))
    )
    keep = np.flatnonzero(protected[retained])
    if not np.all(np.isin(np.flatnonzero(protected), retained)):
        raise ValueError("Protected head or foot points were removed")
    before = retained[keep]
    if not np.array_equal(xyz[keep], pos[before]) or not np.array_equal(uv[keep], orig[before, 6:]):
        raise ValueError("Protected head or foot coordinates changed")
    weights = read("bound.w", (-1, 4))
    ids = read("bound.id", (-1, 4), np.uint16)
    if np.any(np.abs(weights.sum(1) - 1) > 1.0e-5) or np.any(
        ((ids == 6) | (ids == 7)) & (weights > 0)
    ):
        raise ValueError("Unexpected skin weights")
    _, welded = weld(xyz)
    for level, ix in enumerate([base] + tiers):
        if ix.max() >= len(xyz):
            raise ValueError("Invalid LOD indices")
        _, _, degree = edgeStats(welded[ix])
        opened = np.count_nonzero(degree == 1)
        print("Level", level, "triangles", len(ix), "open edges", opened)
        if opened:
            raise ValueError("Open edge in welded model")


def pigments():
    h, w = tex.shape[:2]
    r, g, b = sample(uv).T
    red = (r > 105) & (r > 1.68 * g) & (r > 1.7 * b)
    r, g, b = tex.transpose((2, 0, 1))
    other = np.empty((h, w), dtype=bool)
    # Avoid a pair of full 4K floating-point temporary images.
    for y in range(0, h, 128):
        line = slice(y, y + 128)
        other[line] = (b[line] >= r[line] * 0.81 + 31) | (g[line] >= r[line] * 0.89 + 33)
    # Skip triangles entirely inside the red region. An integral table
    # over 16px tiles bounds the expensive barycentric checks below.
    tile = 16
    blocks = other.reshape(h // tile, tile, w // tile, tile).any((1, 3))
    summed = np.pad(blocks.astype(np.int32), ((1, 0), (1, 0))).cumsum(0).cumsum(1)
    scale = np.array([w, h], dtype=np.float32)

    def isolate(faces):
        near = np.any(faces < len(retained) + 28, axis=1)
        faces = faces[near & red[faces].all(axis=1)]
        coords = uv[faces] * scale
        x0, y0 = np.maximum(0, (coords.min(1) - 1) // tile).astype(int).T
        x1, y1 = np.minimum([w // tile, h // tile], (coords.max(1) + 1) // tile + 1).astype(int).T
        risky = (summed[y1, x1] - summed[y0, x1] - summed[y1, x0] + summed[y0, x0]) > 0
        faces = faces[risky]
        a, b, c = coords[risky].transpose(1, 2, 0)
        touched = np.zeros(len(faces), bool)
        steps = 24
        for k in range(steps + 1):
            for j in range(steps + 1 - k):
                x, y = ((k * a + j * b + (steps - k - j) * c) / steps).astype(int)
                touched |= other[y, x]
        return faces[touched]

    return isolate


def guard():
    tiers = list(detail_levels())
    source = P / "damaged.u32"
    lock = set(np.fromfile(source, "<u4")) if source.exists() else set()
    isolate = pigments()
    tree = cKDTree(xyz)
    damaged = 0
    for ix in tiers:
        bad = isolate(ix)
        if len(bad):
            damaged += len(bad)
            centres = xyz[bad].mean(1)
            lock.update(tree.query(centres, 14)[1].flatten())
    print("Off-chart triangles", damaged, "protected vertices", len(lock))
    np.array(sorted(lock), dtype="<u4").tofile(source)
    if not damaged:
        check_geometry(tiers)
    return damaged


if __name__ == "__main__":
    if guard() and sys.argv[1:] == ["--final"]:
        raise ValueError("Invalid UV interpolation remains after guard passes")
