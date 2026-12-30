// All three LODs reference the same vertex buffer as the full scan. Lock
// vulnerable UV neighbourhoods and penalise loss of joints, not just shape.
const { bind } = require('./reference.cjs')
const fs = require('node:fs')
const { pathToFileURL } = require('node:url')
const { p, n, u, ids, mass, ix } = bind('scarlet.glb', true)
const count = p.length / 3,
  index = new Uint32Array(ix),
  pos = new Float32Array(p)
async function run() {
  const { MeshoptSimplifier: s } = await import(
    pathToFileURL(require.resolve('meshoptimizer/simplifier')).href
  )
  await s.ready
  const weights = [0.115, 0.115, 0.115, 0.932, 0.932, 0.431, 0.327, 0.352, 0.269, 0.481, 0.343]
  const attr = new Float32Array(count * weights.length),
    lock = new Uint8Array(count)
  for (let i = 0; i < count; i++) {
    const p = i * weights.length
    attr.set(n.slice(3 * i, 3 * i + 3), p)
    attr.set(u.slice(i * 2, 2 * i + 2), p + 3)
    for (let j = 0; j < 4; j++) {
      const bone = ids[4 * i + j],
        w = mass[4 * i + j]
      if (bone >= 1 && bone <= 2) attr[p + 5] += w
      if (bone === 2) attr[p + 6] += w
      if (bone === 5) attr[p + 7] += w
      if (bone === 19 || bone === 20) attr[p + 8] += w
      if (bone >= 13 && bone <= 16) attr[p + 9] += w
      if (bone >= 8 && bone < 13) attr[p + 10] += w * (bone - 7) * 0.2
    }
    if (pos[3 * i + 1] > 0.413 && pos[3 * i + 2] < -0.116) lock[i] = 2
  }
  const guard = 'damaged.u32'
  if (fs.existsSync(guard)) {
    const f = fs.readFileSync(guard)
    for (let i = 0; i < f.length; i += 4) lock[f.readUInt32LE(i)] = 1
  }
  const sets = []
  const flags = ['RegularizeLight']
  for (let tri of [31500, 13200, 5400]) {
    const [q, error] = s.simplifyWithAttributes(
      index,
      pos,
      3,
      attr,
      weights.length,
      weights,
      lock,
      tri * 3,
      0.184,
      flags
    )
    console.log(tri, q.length / 3, error, new Set(q).size)
    sets.push(q)
  }
  const offsets = sets.map((a, i) => sets.slice(0, i).reduce((s, q) => s + q.byteLength, 0))
  const total = sets.reduce((s, q) => s + q.byteLength, 0)
  const body = {
    asset: {
      version: '2.0',
      generator: 'Volya Birds: joint-aware index levels',
      copyright: 'Parrot by Grab3D, CC0 1.0'
    },
    buffers: [{ byteLength: total }],
    bufferViews: sets.map((q, i) => ({
      buffer: 0,
      byteOffset: offsets[i],
      byteLength: q.byteLength,
      target: 34963
    })),
    accessors: sets.map((q, i) => ({
      bufferView: i,
      componentType: 5125,
      count: q.length,
      type: 'SCALAR',
      name: 'detail-' + (i + 1)
    })),
    extras: { source: 'scarlet.glb', count, faces: index.length / 3, levels: [0, 1, 2] }
  }
  let t = JSON.stringify(body)
  while (t.length % 4) t += ' '
  const json = Buffer.from(t)
  const len = 12 + 8 + json.length + 8 + total
  const header = Buffer.alloc(20)
  header.write('glTF')
  header.writeUInt32LE(2, 4)
  header.writeUInt32LE(len, 8)
  header.writeUInt32LE(json.length, 12)
  header.write('JSON', 16)
  const bin = Buffer.alloc(8)
  bin.writeUInt32LE(total)
  bin.write('BIN', 4)
  const dst = 'macaw-lod.glb'
  fs.writeFileSync(
    dst,
    Buffer.concat([header, json, bin, ...sets.map((q) => Buffer.from(q.buffer, q.byteOffset, q.byteLength))])
  )
  console.log('GLB', len, fs.statSync(dst).size)
}
run().catch((e) => {
  console.error(e)
  process.exitCode = 1
})
