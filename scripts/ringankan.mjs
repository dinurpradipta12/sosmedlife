// Fewer triangles for the big outdoor models: assets-src/glb/town.glb -> assets-src/penuh/town.glb, then run scripts/kemas.mjs. Shapes, colours and sizes stay, tiny facets go.
import { NodeIO, PropertyType } from '@gltf-transform/core'
import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, quantize, weld } from '@gltf-transform/functions'
import { MeshoptSimplifier as S } from 'meshoptimizer'
import path from 'node:path'
import fs from 'node:fs'
const root = path.resolve(import.meta.dirname, '..'), io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS), doc = await io.read(`${root}/assets-src/glb/town.glb`); await S.ready; S.useExperimentalFeatures = true
await doc.transform(weld())
let a0 = 0, a1 = 0
for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue
  for (const p of m.listPrimitives()) {
    const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), K = p.getAttribute('COLOR_0'), c = P.getCount(), idx = Uint32Array.from(p.getIndices().getArray()), pos = new Float32Array(c * 3), at = new Float32Array(c * 6), v = []
    for (let i = 0; i < c; i++) { P.getElement(i, v); pos.set(v.slice(0, 3), i * 3); N.getElement(i, v); at.set(v.slice(0, 3), i * 6); K.getElement(i, v); at.set(v.slice(0, 3), i * 6 + 3) }
    const T = idx.length / 3; a0 += T; if (T < 1500) { a1 += T; continue }
    const daun = /^(tree|bush)_/.test(n.getName()), w = daun ? 0.06 : 0.25, size = S.getScale(pos, 3), target = Math.round(Math.max(1200, T * +(process.env.RASIO ?? 0.4))) * 3, [out, err] = S.simplifyWithAttributes(idx, pos, 3, at, 6, [w, w, w, daun ? 0.5 : 0.9, daun ? 0.5 : 0.9, daun ? 0.5 : 0.9], null, target, (daun ? 0.04 : 0.018) / size, ['Permissive'])
    a1 += out.length / 3; p.getIndices().setArray(out); console.log(n.getName(), T, '->', out.length / 3, (err * size).toFixed(4))
  } }
await doc.transform(weld({ overwrite: true }), prune({ keepLeaves: true, keepAttributes: true }), dedup({ propertyTypes: [PropertyType.ACCESSOR] }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8, quantizationVolume: 'mesh' }))
const out = process.env.OUT ?? `${root}/assets-src/penuh/town.glb`, bin = await io.writeBinary(doc); fs.writeFileSync(out, bin); console.log('segitiga', a0, '->', a1, 'ukuran', bin.length / 1024 | 0, 'KB')
