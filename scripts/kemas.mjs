// assets-src/penuh/*.glb -> public/models/*.glb : characters and pets get fewer triangles, everything gets meshopt compression and gzip.
// RASIO = share of triangles to keep, LEBIH = allowed error in metres. The full models stay in assets-src/penuh.
import { NodeIO, PropertyType } from '@gltf-transform/core'
import { EXTMeshoptCompression, KHRONOS_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, reorder, weld } from '@gltf-transform/functions'
import { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier as S } from 'meshoptimizer'
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'
await Promise.all([S.ready, MeshoptEncoder.ready, MeshoptDecoder.ready]); S.useExperimentalFeatures = true
const root = path.resolve(import.meta.dirname, '..'), R = +(process.env.RASIO ?? 0.35), ERR = +(process.env.LEBIH ?? 0.006), io = new NodeIO().registerExtensions([...KHRONOS_EXTENSIONS, EXTMeshoptCompression]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder }), out = process.env.OUT ?? root + '/public/models'
let sum = 0; fs.mkdirSync(out, { recursive: true })
for (const f of fs.readdirSync(root + '/assets-src/penuh').sort()) {
  const doc = await io.read(`${root}/assets-src/penuh/${f}`), anim = f.startsWith('anims'), orang = f.startsWith('char'), kota = f.startsWith('town'), slim = orang || kota || f.startsWith('pets'); let a0 = 0, a1 = 0
  if (slim) {
    for (const n of doc.getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue
      for (const p of m.listPrimitives()) {
        const P = p.getAttribute('POSITION'), N = p.getAttribute('NORMAL'), K = p.getAttribute('COLOR_0'), c = P.getCount(), T = p.getIndices().getCount() / 3, v = []; a0 += T
        const pos = new Float32Array(c * 3), at = new Float32Array(c * 8), U = p.getAttribute('TEXCOORD_0'); for (let i = 0; i < c; i++) { P.getElement(i, v); pos.set(v.slice(0, 3), i * 3); N.getElement(i, v); at.set(v.slice(0, 3), i * 8); if (K) { K.getElement(i, v); at.set(v.slice(0, 3), i * 8 + 3) } if (U) { U.getElement(i, v); at.set(v.slice(0, 2), i * 8 + 6) } }
        // quantized positions carry their own scale: measure the error in metres
        const k = n.getWorldScale()[0] || 1, skala = orang ? SKALA(doc, P) : k, size = S.getScale(pos, 3)
        if (T < (kota ? 1500 : 120)) { a1 += T; continue }
        const [ix] = S.simplifyWithAttributes(Uint32Array.from(p.getIndices().getArray()), pos, 3, at, 8, [0.35, 0.35, 0.35, 1, 1, 1, U ? 2 : 0, U ? 2 : 0], null, Math.round(Math.max(100, T * (kota ? 0.5 : R))) * 3, (kota ? 0.03 : ERR) / skala / size, [kota ? 'Permissive' : 'LockBorder'])
        p.getIndices().setArray(c > 65535 ? ix : Uint16Array.from(ix)); a1 += ix.length / 3
      } }
    if (kota) console.log('  town', a0, '->', a1)
    await doc.transform(weld({ overwrite: true }), prune({ keepLeaves: true, keepAttributes: true }), dedup({ propertyTypes: [PropertyType.ACCESSOR] }))
  }
  if (!anim) await doc.transform(reorder({ encoder: MeshoptEncoder, target: 'size' }))
  doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: anim ? EXTMeshoptCompression.EncoderMethod.FILTER : EXTMeshoptCompression.EncoderMethod.QUANTIZE })
  const bin = zlib.gzipSync(await io.writeBinary(doc), { level: 9 }); fs.writeFileSync(`${out}/${f}`, bin); sum += bin.length; console.log(f, fs.statSync(`${root}/assets-src/penuh/${f}`).size / 1024 | 0, '->', bin.length / 1024 | 0, 'KB', slim ? `segitiga ${a0} -> ${a1}` : '')
}
console.log('jumlah', sum / 1024 | 0, 'KB')
/** Metres per stored unit of a skinned mesh: kept in the inverse bind matrices. */
function SKALA(doc, P) { const e = doc.getRoot().listSkins()[0]?.getInverseBindMatrices()?.getElement(0, []); return e ? Math.hypot(e[0], e[1], e[2]) : 1 }
