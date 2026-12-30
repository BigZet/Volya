// Return only the new and softened vertices to the scanner's GLB frame.
// Old vertices and the texture payload are copied from the original buffer.
const { readFileSync: read } = require('node:fs')
const { Matrix3, Vector3 } = require('three')
const { forward, view, write, glb } = require('./reference.cjs')
const V = () => new Vector3()
const q = V(),
  err = V(),
  df = [V(), V(), V()],
  J = new Matrix3(),
  probe = V(),
  candidate = V(),
  step = V()
// Estimate the local Jacobian and backtrack until the residual decreases.
const eps = 0.000001
function reverse(raw, target, best, limit = 1) {
  let score = forward(raw.x, raw.y, raw.z, q).distanceToSquared(target)
  for (let iter = 0; iter < 21; iter++) {
    if (score < limit) {
      best.copy(raw)
      limit = score
      if (score < 1e-18) break
    }
    err.subVectors(target, q)
    forward(raw.x + eps, raw.y, raw.z, df[0])
      .sub(q)
      .multiplyScalar(1 / eps)
    forward(raw.x, raw.y + eps, raw.z, df[1])
      .sub(q)
      .multiplyScalar(1 / eps)
    forward(raw.x, raw.y, raw.z + eps, df[2])
      .sub(q)
      .multiplyScalar(1 / eps)
    J.set(df[0].x, df[1].x, df[2].x, df[0].y, df[1].y, df[2].y, df[0].z, df[1].z, df[2].z)
    step.copy(err).applyMatrix3(J.invert()).clampLength(0, 0.064)
    let found = false
    for (let scale = 1; scale > 0.025; scale *= 0.5) {
      candidate.copy(raw).addScaledVector(step, scale)
      forward(candidate.x, candidate.y, candidate.z, probe)
      let res = probe.distanceToSquared(target)
      if (res < score) {
        score = res
        raw.copy(candidate)
        q.copy(probe)
        found = true
        break
      }
    }
    if (!found) break
  }
  return limit
}
const { base, j, start, part } = glb('original.glb')
const src = part(3),
  inVertices = new Float32Array(src.buffer, src.byteOffset, src.byteLength / 4)
const { kept, rim, new: count, outer, inner } = JSON.parse(read('body.json'))
const retained = view('retained.u32', Uint32Array),
  loop = view('loop.u32', Uint32Array),
  data = view('body.patch', Float64Array)
const dst = new Float32Array((kept + count) * 8),
  indices = read('body.ix')
for (let i = 0; i < kept; i++) {
  const idx = retained[i]
  dst.set(inVertices.subarray(idx * 8, idx * 8 + 8), i * 8)
}
const target = V(),
  normal = V(),
  first = V(),
  v = V(),
  ns = V(),
  aux = V()
let errors = [],
  peak = 0,
  total = 0
const order = view('relaxed.u32', Uint32Array),
  source = view('relaxed.f64', Float64Array)
for (let qid = -order.length; qid < count; qid++) {
  const relaxing = qid < 0
  const i = relaxing ? qid + order.length : qid
  const k = i * 11,
    o = (relaxing ? order[i] : kept + i) * 8
  const input = relaxing ? source : data
  target.fromArray(input, k)
  normal.fromArray(input, k + 3)
  first.fromArray(input, k + 8)
  if (!relaxing && i < rim) v.fromArray(dst, 8 * loop[i])
  else {
    const approx = aux.set(-target.x - 0.015, 0.223 + target.y, 0.265 - target.z)
    let quality = reverse(relaxing ? first : approx, target, v)
    if (quality > 1e-16) quality = reverse(relaxing ? approx : first, target, v, quality)
    if (quality > 1e-11) {
      for (let tx of [0, 0.072, -0.072])
        for (let tz of [-0.046, 0.046]) {
          aux.set(tx, 0.223 + target.y, 0.265 - target.z + tz)
          quality = reverse(aux, target, v, quality)
        }
    }
  }
  v.toArray(dst, o)
  v.fromArray(dst, o)
  forward(v.x, v.y, v.z, probe, normal, ns)
  ns.toArray(dst, o + 3)
  dst[o + 6] = input[k + 6]
  dst[o + 7] = input[k + 7]
  const error = probe.distanceTo(target) * 1000
  total += error
  peak = Math.max(peak, error)
  if (error > 0.01) errors.push([i, error, ...target.toArray(), ...v.toArray()])
}
console.log(
  'unbinding mean/peak, millimetres:',
  total / (count + order.length),
  peak,
  'above .01',
  errors.length
)
if (errors.length) throw Error('Reverse transform exceeded 0.01 mm for ' + errors.length + ' vertices')
const fresh = view('retouch.f32', Float32Array)
for (let i = 0; i < fresh.length / 2; i++) {
  const k = 8 * (kept - fresh.length / 2 + i)
  dst[k + 6] = fresh[i * 2]
  dst[k + 7] = fresh[i * 2 + 1]
}
const lo = V().setScalar(1e9),
  hi = V().setScalar(-1e9)
for (let i = 0; i < dst.length; i += 8) {
  const a = aux.fromArray(dst, i)
  lo.min(a)
  hi.max(a)
}
const blob = Buffer.from(dst.buffer),
  blobSize = j.bufferViews[3].byteOffset + blob.byteLength + indices.length
j.accessors[0].min = lo.toArray()
j.accessors[0].max = hi.toArray()
for (let i = 0; i < 3; i++) j.accessors[i].count = kept + count
j.accessors[3].count = indices.byteLength / 4
j.bufferViews[3].byteLength = blob.byteLength
j.bufferViews[4].byteOffset = j.bufferViews[3].byteOffset + j.bufferViews[3].byteLength
j.bufferViews[4].byteLength = indices.byteLength
j.buffers[0].byteLength = blobSize
const extras = j.nodes[0].extras
extras.originalTriangleCount = extras.triangles
extras.originalDimensions = extras.dimensions_m
extras.triangles = outer + inner
extras.dimensions_m = hi
  .clone()
  .sub(lo)
  .toArray()
  .map((n) => n.toFixed(3))
  .join(' x ')
extras.variant = 'flight-body'
extras.modification =
  'Removed the fused folded wings and tail, rebuilt the shoulder girdle, flanks and rump. Retained original scan and texture attribution.'
j.asset.generator = 'Volya Birds, reconstructed macaw flight body'
j.asset.copyright = 'Parrot by Grab3D (CC0-1.0)'
let t = JSON.stringify(j)
while (t.length % 4) t += ' '
const out = Buffer.from(t)
const len = 28 + out.length + blobSize
const header = Buffer.alloc(20)
header.write('glTF')
header.writeUInt32LE(2, 4)
header.writeUInt32LE(len, 8)
header.writeUInt32LE(out.length, 12)
header.write('JSON', 16)
const bin = Buffer.alloc(8)
bin.writeUInt32LE(blobSize)
bin.write('BIN', 4)
const targetGLB = Buffer.concat([
  header,
  out,
  bin,
  base.subarray(start, start + j.bufferViews[3].byteOffset),
  blob,
  indices
])
if (len !== targetGLB.length) throw Error('Incorrect GLB size')
write('scarlet.glb', targetGLB)
console.log('GLB', kept + count, j.accessors[3].count / 3, targetGLB.length)
