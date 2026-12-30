// Frozen scanner coordinate system. These transforms define the fitting and
// reduction metrics, independent of later runtime poses or animation tuning.
// Only the macaw's proportions are relevant to these two files.
const { Vector3, MathUtils } = require('three')
const fs = require('node:fs')
const { abs, min, max } = Math
const { smoothstep, clamp } = MathUtils
const V = (x = 0, y = 0, z = 0) => new Vector3(x, y, z)
const mix = (a, b, t) => a + (b - a) * t
const ease = (a, b, v) => {
  let k = clamp((v - a) / (b - a), 0, 1)
  return k * k * (3 - 2 * k)
}
const Y = V(0, 1, 0),
  ZAxis = V(0, 0, 1)
function levelHead(v) {
  v.sub(V(-0.00917, 0.5379, -0.1545))
    .applyAxisAngle(ZAxis, -0.195)
    .applyAxisAngle(Y, -0.101)
    .add(V(0, 0.5379, -0.1545))
  return v
}
// The source was scanned in a three-quarter twist. Correct its narrow front
// silhouette at the tomia, add a soft crown, and keep the eyes on the socket.
function form(v) {
  const { x, y, z } = v
  const skull = ease(0.423, 0.539, y)
  const bill = ease(-0.153, -0.2, z) * ease(0.413, 0.444, y)
  const face = ease(-0.096, -0.181, z)
  const brow = ease(0.549, 0.587, y)
  const crown = 1 - ease(0.017, 0.112, Math.abs(z + 0.14))
  const neck = ease(0.271, 0.456, y) * ease(0.557, 0.458, y)
  const bridge = ease(-0.174, -0.213, z) * ease(0.565, 0.515, y) * ease(0.435, 0.471, y)
  const fore = ease(-0.147, -0.211, z)
  const poll = ease(0.53, 0.592, y)
  v.x = x * (1 + 0.046 * skull + 0.054 * face * neck + 0.395 * bill + 0.08 * bridge + 0.034 * brow * face)
  v.y =
    y +
    0.014 * brow * crown * (1 - 0.5 * ease(0.016, 0.058, Math.abs(x))) +
    0.01 * bill * ease(0.484, 0.431, y)
  v.z = z - 0.006 * skull * face - 0.0054 * brow - 0.006 * bill * ease(0.521, 0.464, y) + 0.004 * neck
  // The upper ridge runs into the frontal bone with a sloping forehead.
  // Keep the eye socket stable while rounding the poll and the bill hook.
  v.z += 0.013 * fore * poll + 0.0041 * fore * ease(0.537, 0.562, y)
  v.y += 0.0053 * poll * crown - 0.0029 * fore * poll + 0.0049 * bill * ease(0.476, 0.434, y)
  v.z -= 0.0058 * ease(-0.193, -0.226, z) * ease(0.551, 0.53, y) * ease(0.432, 0.48, y)
  // Scan asymmetry is concentrated below the eyes, where the relaxed
  // cheek hangs farther down one side. Bring the jawline under the cere.
  const lower = ease(0.542, 0.474, y) * ease(0.381, 0.437, y) * ease(-0.015, -0.131, z)
  const jowl = ease(-0.193, -0.151, z) * ease(-0.082, -0.128, z)
  v.x -=
    lower * (0.0041 + 0.0081 * jowl) +
    0.002 * ease(0.552, 0.523, y) * ease(0.477, 0.506, y) * ease(-0.178, -0.202, z)
  v.z -=
    0.0043 * ease(0.502, 0.478, y) * ease(0.447, 0.471, y) * ease(-0.14, -0.174, z) * ease(-0.21, -0.19, z)
  v.y +=
    0.0059 * ease(0.496, 0.482, y) * ease(0.451, 0.466, y) * ease(-0.137, -0.172, z) * ease(-0.21, -0.19, z)
  // The scan has the neck craned over one shoulder. Move only the root
  // of the neck back to the midpoint. Do not shear the eye or the beak.
  const shoulder = ease(0.31, 0.419, y) * ease(0.537, 0.456, y) * ease(-0.195, -0.129, z)
  v.x += 0.0185 * shoulder - 0.007 * ease(0.32, 0.21, y) * ease(0.06, 0.13, z)
  const nape = ease(0.513, 0.561, y) * ease(-0.19, -0.131, z)
  v.z += nape * 0.0078 * ease(-0.119, -0.037, z)
  v.x *= 1 + 0.069 * nape
  // Round the culmen and reduce the high vertical step at the forehead
  // left by untwisting the scan. Preserve the distal hook and eye socket.
  const nares = ease(-0.174, -0.207, v.z) * ease(0.519, 0.537, v.y) * ease(0.56, 0.547, v.y)
  v.x -= 0.00135 * nares
  const beak = ease(-0.193, -0.224, v.z)
  v.z +=
    beak *
    (0.0038 * ease(0.506, 0.538, v.y) * ease(0.554, 0.542, v.y) +
      0.0048 * ease(0.49, 0.464, v.y) * ease(0.449, 0.466, v.y))
  const forehead = ease(-0.139, -0.201, v.z) * ease(0.544, 0.572, v.y)
  v.z += 0.0033 * forehead * ease(0.607, 0.562, v.y)
  v.y -= 0.0061 * forehead - 0.0019 * ease(0.565, 0.601, v.y) * ease(-0.12, -0.06, v.z)
  const chin =
    ease(-0.15, -0.186, v.z) * ease(-0.207, -0.196, v.z) * ease(0.498, 0.469, v.y) * ease(0.446, 0.461, v.y)
  v.y -= 0.0063 * chin
  v.z -= 0.0023 * chin
  v.x *= 1 + 0.12 * chin
  // Fill the crop and keel, and blend the abdomen into the feathered thighs.
  const crop = ease(0.125, 0.309, y) * ease(0.459, 0.309, y) * ease(0.078, -0.052, z)
  const keel = ease(0.132, 0.231, y) * ease(0.412, 0.211, y) * ease(0.136, 0.045, Math.abs(x))
  const full = 1 - 0.769 * ease(0.033, 0.109, Math.abs(x))
  v.z -= 0.029 * crop * full + 0.008 * keel * ease(0.078, -0.044, z)
  v.y -= 0.013 * keel * ease(0.154, 0.012, z)
  const abdomen = ease(0.082, 0.17, y) * ease(0.329, 0.221, y) * ease(0.127, -0.043, z)
  v.y -= 0.014 * abdomen
  v.x *= 1 + 0.112 * abdomen
  v.z -= 0.014 * abdomen
  if (z > 0.237) {
    const t = z - 0.237,
      u = t / 0.158
    const s = t * Math.pow(1 + u * u * u, -1 / 3)
    const root = ease(0.012, 0.209, t)
    const h = 0.159 - 0.774 * t
    v.y = 0.159 - 0.774 * s + (y - h) * (1 - 0.871 * root)
    v.x *= 1 - 0.604 * root
    v.z = 0.237 + s
  }
  if (y < 0.09 && z < 0.105) {
    const feet = ease(0.09, 0.041, y)
    v.y += feet * (-(x > 0 ? 0.005 : 0.005) + (x > 0 ? 0.018 : 0.023) * ease(0.005, 0.079, -z))
    v.z += feet * (x > 0 ? 0.006 : 0.002)
  }
  return v
}

function palate(v) {
  const { x, y, z } = v
  if (z > -0.126 || z < -0.214 || y < 0.428 || y > 0.52) return
  const away = smoothstep(-z, 0.129, 0.151) * (1 - smoothstep(-z, 0.199, 0.208))
  const dark = (1 - smoothstep(abs(x), 0.019, 0.034)) * smoothstep(y, 0.452, 0.467)
  const line = 0.478 + 0.018 * smoothstep(-z, 0.14, 0.174) - 0.006 * smoothstep(-z, 0.178, 0.207)
  const mask = away * dark * (1 - smoothstep(y, line - 0.012, line + 0.009))
  v.y += mask * (line - y) * 0.928
  v.x *= 1 - 0.253 * mask
}
function legSkin(ids, weights, x, y, z, w, tail, wing) {
  const right = x >= 0,
    foot = right ? 3 : 4,
    side = right ? 0 : 1
  const inner =
    smoothstep(0.126 - abs(x), 0.008, 0.042) *
    smoothstep(0.124 - z, 0.011, 0.058) *
    smoothstep(abs(x), 0.008, 0.043)
  const amount = w * (1 - (1 - inner) * smoothstep(y, 0.062, 0.105))
  const pad = 1 - smoothstep(y, 0.021, 0.047)
  const calf = smoothstep(y, 0.038, 0.077)
  const shin = 1 - pad - calf * (1 - pad)
  const back = max(0, min(1 - amount, tail + wing))
  // No folds or tail lie on the exposed ankle. Above the ankle the bone
  // for the toes is free to carry a back feather during a deep crouch.
  if (y > 0.047) {
    ids.push(0, 15 + side, 13 + side, tail > wing ? 5 : right ? 6 : 7)
    weights.push(max(0, 1 - amount - back), amount * shin, amount * calf, back)
  } else {
    ids.push(0, foot, 15 + side, 13 + side)
    weights.push(1 - amount, amount * pad, amount * shin, amount * calf * (1 - pad))
  }
}
const segments = 6
function neckWeights(ids, weights, offset, amount, root = 1, extra = 0, extraId = 0) {
  const x = Math.min(segments, Math.max(0, amount * segments)),
    i = Math.floor(x),
    t = x - i
  const frame = (n) => (n <= 0 ? 0 : n >= segments ? 1 : n + offset - 1)
  ids.push(frame(i), frame(i + 1), extraId, 0)
  weights.push((1 - t) * root, t * root, extra, 0)
}
// Meshoptimizer needs the scapular weights in its error metric. The
// shoulder assignments depend on which free slots remain after binding.
function breastWeights(pos, w, ids) {
  const base = 17,
    h = 0.614,
    total = pos.length / 3
  const inBand = (x, a, b, c, d) => smoothstep(x, a, b) * (1 - smoothstep(x, c, d))
  for (let first = 0; first < total; first++) {
    const x = pos[first * 3] / h,
      y = pos[first * 3 + 1] / h,
      z = pos[first * 3 + 2] / h
    if (y < 0.134 || y > 0.692 || z > 0.204 || abs(x) > 0.31) continue
    const side = x > 0 ? 1 : 0,
      mid = abs(x) < 0.053
    const shoulder =
      inBand(y, 0.257, 0.41, 0.536, 0.692) *
      smoothstep(abs(x), 0.054, 0.165) *
      inBand(z, -0.221, -0.084, 0.093, 0.204)
    const chest = inBand(y, 0.137, 0.327, 0.479, 0.655) * (1 - smoothstep(z, -0.109, 0.054))
    const squeeze = 0.924 * chest * (1 - 0.951 * shoulder)
    const left = mid ? 1 - smoothstep(x, -0.053, 0.053) : 1
    const firstWeight = squeeze * left
    const secondWeight = mid ? squeeze * (1 - left) : 0.951 * shoulder
    if (firstWeight + secondWeight < 0.0003) continue
    {
      const j = first
      let trunk = -1,
        a = -1,
        b = -1
      for (let i = 4 * j; i < 4 * j + 4; i++) {
        if (ids[i] === 0 && w[i] > 0.0001) trunk = i
        if (w[i] === 0) {
          if (a < 0) a = i
          else if (b < 0) b = i
        }
      }
      if (trunk < 0 || a < 0) continue
      const original = w[trunk]
      if (b < 0 && secondWeight > firstWeight) {
        b = a
        a = -1
      }
      if (a >= 0) {
        ids[a] = mid ? base : base + side
        w[a] = original * firstWeight
        w[trunk] -= w[a]
      }
      if (b >= 0) {
        ids[b] = mid ? base + 1 : base + 2 + side
        w[b] = original * secondWeight
        w[trunk] -= w[b]
      }
    }
  }
}
const v = V(),
  pivot = V()
// This same map is inverted numerically when writing the new GLB.
function forward(x, y, z, out, n0 = null, n1 = null, parts = null) {
  let head = ease(0.558, 0.707, y),
    neckTurn = ease(0.582, 0.704, y)
  if (x > 0.078 && y > 0.64) neckTurn = Math.max(neckTurn, ease(0.076, 0.118, x))
  let leg = ease(0.425, 0.28, y) * ease(0.13, 0.196, z),
    tail = ease(0.142, -0.115, z)
  const mouth = head * ease(0.055, 0.108, x)
  const shift = -0.016 + 0.022 * ease(0.46, 0.685, y) - 0.023 * ease(0.16, -0.2, z)
  const ax = x - shift,
    az = z - 0.343
  const rot = -1.58 * neckTurn
  // Bring the head, feet and spine back to a neutral pose before binding the skeleton.
  let X = -(ax * Math.cos(rot) + az * Math.sin(rot))
  let H = y - 0.223 + leg * (x < 0 ? -0.009 : 0.007)
  let Z = 0.265 - (az * Math.cos(rot) - ax * Math.sin(rot) + 0.343)
  if (head > 0) {
    v.set(X, H, Z)
    v.lerp(levelHead(pivot.copy(v)), head)
    X = v.x
    H = v.y
    Z = v.z
  }
  form(v.set(X, H, Z))
  palate(v)
  X = v.x
  H = v.y
  Z = v.z

  if (parts) Object.assign(parts, { head, leg, mouth, tail, rot })
  if (n0) {
    n1.copy(n0)
      .applyAxisAngle(Y, 0.101 * head)
      .applyAxisAngle(ZAxis, 0.195 * head)
    n1.x *= -1
    n1.z *= -1
    n1.applyAxisAngle(Y, -rot)
  }
  return out.set(X, H, Z)
}

const view = (name, type) => {
  const b = fs.readFileSync(name)
  return new type(b.buffer, b.byteOffset, b.byteLength / type.BYTES_PER_ELEMENT)
}
const write = (k, arr) =>
  fs.writeFileSync(k, ArrayBuffer.isView(arr) ? Buffer.from(arr.buffer, arr.byteOffset, arr.byteLength) : arr)
function glb(name) {
  const base = fs.readFileSync(name)
  const n = base.readUInt32LE(12),
    j = JSON.parse(base.subarray(20, n + 20)),
    start = 28 + n
  const part = (i) => {
    const a = j.bufferViews[i]
    return base.subarray(start + a.byteOffset, start + a.byteOffset + a.byteLength)
  }
  return { base, j, start, part }
}
// The input still contains the original welded wings. In flight mode
// the repaired sides carry no contribution from those bones.
function bind(name, flight) {
  const { part } = glb(name)
  const data = part(3),
    faces = part(4)
  const inter = new Float32Array(data.buffer, data.byteOffset, data.byteLength / 4)
  const source = new Uint32Array(faces.buffer, faces.byteOffset, faces.byteLength / 4)
  const count = inter.length / 8
  const pos = [],
    ns = [],
    ids = [],
    weights = [],
    uv = new Float32Array(count * 2),
    state = {},
    q = V(),
    norm = V()
  const obsolete = new Uint8Array(count)
  for (let j = 0; j < count; j++) {
    const i = j * 8,
      x = inter[i],
      y = inter[i + 1],
      z = inter[i + 2]
    uv[j * 2] = inter[i + 6]
    uv[j * 2 + 1] = inter[i + 7]
    forward(x, y, z, q, null, null, state)
    let { x: X, y: H, z: Z } = q
    const { leg, tail, mouth, head, rot } = state
    let throatLine = 0
    // Measure along the inclined keel and out through the back. A horizontal
    // cut through the old scan crumples the nape as the skull moves forward.
    const length = 0.805 * (Z - 0.006) - 0.593 * (H - 0.31)
    const ridge = 0.593 * (Z - 0.006) + 0.805 * (H - 0.31)

    if (flight) {
      const streamline = ease(-0.162, -0.081, length) * ease(0.114, -0.017, length) * ease(0.132, 0.157, H)
      const sternum = 0.02 * streamline * ease(-0.082, -0.155, ridge) * ease(0.105, 0.026, Math.abs(X))
      const saddle = ease(-0.107, -0.069, length) * ease(0.013, -0.064, length)
      const collar = 0.013 * saddle * ease(0.029, 0.103, ridge) * ease(0.102, 0.029, Math.abs(X))
      H += 0.805 * (sternum + collar)
      Z += 0.593 * (sternum + collar)
      throatLine = ease(0.322, 0.393, H) * ease(0.435, 0.414, H) * ease(-0.094, -0.152, Z)
      Z += 0.012 * throatLine * ease(0.086, 0.024, Math.abs(X))
    }
    // The scanned feet are fused at the rear. End each feathered leg in
    // a closed cuff on the hock, so all four new digits can flex freely.
    if (H < 0.067 && Z < 0.096 && Math.abs(X) < 0.123) {
      obsolete[j] = Number(H < 0.045)
      const cuff = ease(0.046, 0.065, H)
      X = mix(Math.sign(X) * 0.068, X, cuff)
      H = mix(0.051, H, cuff)
      Z = mix(0.022, Z, cuff)
    }
    pos.push(X, H, Z)

    norm.fromArray(inter, i + 3).applyAxisAngle(Y, rot)
    norm
      .set(-norm.x, norm.y, -norm.z)
      .applyAxisAngle(ZAxis, -0.195 * head)
      .applyAxisAngle(Y, -0.101 * head)

    if (flight) {
      // The compressed grooves under the raised collar still retain the shadow
      // of the old folded shoulder. Point the plumage along the neck envelope.
      const grooves =
        ease(0.374, 0.414, H) * ease(0.569, 0.508, H) * ease(-0.103, -0.041, Z) * ease(0.043, 0.008, Z)
      if (grooves > 0) {
        const poll = ease(0.425, 0.547, H)
        norm
          .lerp(pivot.set(X, 0.012 + 0.019 * poll, Z + 0.071 + 0.024 * poll).normalize(), 0.756 * grooves)
          .normalize()
      }
      if (throatLine > 0) {
        norm.lerp(pivot.set(X, -0.016, Z + 0.083).normalize(), 0.498 * throatLine).normalize()
      }
    }
    ns.push(norm.x, norm.y, norm.z)
    // Bone 1 owns the entire cranium, including the low recurved hook.
    // Source height is a poor proxy: the tip hangs below the jaw and
    // used to inherit mostly cervical weights when the head turned.
    const nape = ease(-0.131, -0.039, Z)
    const cheek = ease(-0.047, -0.103, Z)
    const cranium = ease(0.374, 0.451, H) * cheek
    const hard = Math.max(cranium, ease(0.389, 0.429, H) * ease(-0.123, -0.163, Z))

    const rigid = Math.max(mix(head, ease(0.628, 0.766, y), nape), mouth, hard)
    let whead = rigid
    if (flight) {
      const dorsal =
        ease(0.004, 0.117, ridge) *
        ease(-0.207, -0.164, length) *
        ease(0.004, -0.027, length) *
        ease(-0.106, -0.025, Z)
      const sta = clamp((0.013 - length) / 0.205, 0, 1)
      const arc = sta * ease(-0.006, -0.119, length)
      const start = 0.302 + 0.052 * ease(-0.166, 0.025, Z)
      const end = 0.43 + 0.024 * clamp((Z + 0.164) / 0.058, 0, 1) + 0.978 * clamp(Z + 0.106, 0, 0.113)
      let station = Math.pow(clamp((H - start) / (end - start), 0, 1), 1.27)
      station = mix(station, ease(0, 1, station), 0.14)
      const throat = ease(0.287, 0.344, H) * ease(0.024, -0.057, length) * ease(0.054, -0.007, Z)

      whead = mix(rigid, mix(station, arc, dorsal), throat)
    }
    const wleg = leg * (1 - whead)
    const wtail = (flight ? ease(0.113, 0.265, length) * ease(0.061, 0.154, Z) : tail) * (1 - whead - wleg)
    const fold = flight
      ? 0
      : ease(0.038, 0.108, Math.abs(X)) * ease(0.335, 0.18, z) * (1 - whead - wleg - wtail)
    if (whead > 0.00001 && whead < 0.99999) {
      if (flight) {
        const free = (0.498 - 0.397 * ease(0.008, 0.132, ridge)) * ease(0.217, 0.46, whead)
        neckWeights(ids, weights, 8, whead, 1 - free, free * (1 - whead))
        if (free > 0) {
          weights[weights.length - 1] = free * whead
          ids[ids.length - 1] = 1
        }
      } else neckWeights(ids, weights, 8, whead / (1 - fold), 1 - fold, fold, X >= 0 ? 6 : 7)
    } else if (whead > 0.00001) {
      ids.push(1, 0, 0, 0)
      weights.push(1, 0, 0, 0)
    } else if (wleg > 0.00001 && Z < 0.146) legSkin(ids, weights, X, H, Z, wleg, wtail, fold)
    else {
      ids.push(0, X >= 0 ? 3 : 4, 5, flight ? 0 : X >= 0 ? 6 : 7)
      weights.push(Math.max(0, 1 - wleg - wtail - fold), wleg, wtail, fold)
    }
  }
  const index = []
  for (let i = 0; i < source.length; i += 3) {
    const a = source[i],
      b = source[i + 1],
      c = source[i + 2]
    if (!obsolete[a] || !obsolete[b] || !obsolete[c]) index.push(a, b, c)
  }

  const p = new Float32Array(pos),
    n = new Float32Array(ns),
    id = new Uint16Array(ids),
    w = new Float32Array(weights),
    ix = new Uint32Array(index)
  breastWeights(p, w, id)
  if (!flight) {
    write('original.f32', data)
    write('original.u32', faces)
    write('faces.u32', ix)
    write('position.f32', p)
    write('normal.f32', n)
    write('skinIndex.u16', id)
    write('skinWeight.f32', w)
    write('atlas.jpg', part(1))
  } else
    for (const [name, array] of Object.entries({ pos: p, nor: n, uv, ix, id, w }))
      write('bound.' + name, array)
  return { p, n, u: uv, ids: id, mass: w, ix }
}

if (require.main === module) bind('original.glb', false)
module.exports = { bind, forward, view, write, glb }
