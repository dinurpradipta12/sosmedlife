// assets-src/glb/*.glb -> assets-src/penuh/*.glb (then run scripts/kemas.mjs) : dedupe, resample clips, quantize; validate; write docs/asset-manifest.json
import { NodeIO, PropertyType } from '@gltf-transform/core'
import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, quantize, resample } from '@gltf-transform/functions'
import validator from 'gltf-validator'
import fs from 'node:fs'
import path from 'node:path'
const root = path.resolve(import.meta.dirname, '..'), io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS)
fs.mkdirSync(root + '/assets-src/penuh', { recursive: true })
const manifest = { generated: 'npm run assets:optimize', license: 'Original work made for Sosmed Life!. No third-party 3D assets.', files: [] }
let failed = 0
for (const f of fs.readdirSync(root + '/assets-src/glb').filter(f => f.endsWith('.glb')).sort()) {
  const doc = await io.read(`${root}/assets-src/glb/${f}`), isAnim = f.startsWith('anims')
  if (isAnim) { // scale never animates; keep pelvis translation only
    for (const a of doc.getRoot().listAnimations()) for (const c of a.listChannels()) {
      const p = c.getTargetPath(), n = c.getTargetNode()?.getName()
      if (p === 'scale' || (p === 'translation' && n !== 'pelvis')) c.dispose()
    }
  }
  await doc.transform(dedup({ propertyTypes: [PropertyType.ACCESSOR] }), ...(isAnim ? [resample({ tolerance: 6e-4 })] : []),
    prune({ keepLeaves: true, keepAttributes: true }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8, quantizeTexcoord: 12, quantizeWeight: 8, quantizationVolume: f.startsWith('char') ? 'scene' : 'mesh' }))
  const bin = await io.writeBinary(doc), out = `${root}/assets-src/penuh/${f}`; fs.writeFileSync(out, bin)
  const rep = await validator.validateBytes(new Uint8Array(bin), { maxIssues: 20 }); failed += rep.issues.numErrors
  if (rep.issues.numErrors) console.log(f, rep.issues.messages.slice(0, 5))
  const meshes = doc.getRoot().listNodes().filter(n => n.getMesh()).map(n => ({ name: n.getName(), triangles: n.getMesh().listPrimitives().reduce((s, p) => s + p.getIndices().getCount() / 3, 0), skinned: !!n.getSkin(), morphTargets: n.getMesh().listPrimitives()[0].listTargets().length }))
  manifest.files.push({ path: `public/models/${f}`, source: isAnim ? 'assets-src/blender/anim.py' : f === 'props.glb' ? 'assets-src/blender/furniture.py' : f === 'town.glb' ? 'src/render/town/{kit,town}.ts, modelled after the project asset sheets' : 'assets-src/blender/{body,wardrobe,build_characters}.py', origin: 'original', version: 1, bytes: bin.length, validatorErrors: rep.issues.numErrors, validatorWarnings: rep.issues.numWarnings, textures: 'none (vertex colour)', triangles: meshes.reduce((s, m) => s + m.triangles, 0), meshes, clips: doc.getRoot().listAnimations().map(a => a.getName()) })
  console.log(f, (bin.length / 1024 | 0) + ' KB', 'errors', rep.issues.numErrors, 'warnings', rep.issues.numWarnings)
}
// prop footprints for the renderer-independent navigation grid
const meta = {}
for (const file of ['props', 'town']) for (const n of (await io.read(`${root}/assets-src/glb/${file}.glb`)).getRoot().listNodes()) { const m = n.getMesh(); if (!m) continue; const lo = [9, 9, 9], hi = [-9, -9, -9]
  for (const p of m.listPrimitives()) { const a = p.getAttribute('POSITION').getMin([]), b = p.getAttribute('POSITION').getMax([]); for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], a[i]); hi[i] = Math.max(hi[i], b[i]) } }
  meta[n.getName()] = [...lo, ...hi].map(v => +v.toFixed(3)) }
fs.writeFileSync(root + '/src/content/props-meta.json', JSON.stringify(meta))
fs.mkdirSync(root + '/docs', { recursive: true }); fs.writeFileSync(root + '/docs/asset-manifest.json', JSON.stringify(manifest, null, 1))
process.exit(failed ? 1 : 0)
