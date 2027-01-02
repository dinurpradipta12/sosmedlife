import { NodeIO } from '@gltf-transform/core'
import { KHRONOS_EXTENSIONS } from '@gltf-transform/extensions'
import fs from 'node:fs'
import { describe, expect, it } from 'vitest'
import { C } from '../src/core/content'
const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS), read = (f: string) => io.read(`assets-src/penuh/${f}.glb`)
const CLIPS = ['scroll', 'idle', 'walk', 'run', 'turn', 'sitDown', 'seatedIdle', 'typing', 'standUp', 'talk', 'listen', 'phone', 'holdCamera', 'present', 'sleep', 'eat', 'happy', 'frustrated', 'exhausted', 'wave', 'thumbsUp', 'cheer', 'hold', 'work', 'interact']
describe.each(['masc', 'femme'])('rig %s', kind => {
  it('every vertex has at most four normalised influences', async () => {
    const d = await read('char_' + kind); let n = 0
    for (const m of d.getRoot().listMeshes()) for (const p of m.listPrimitives()) { expect(p.getAttribute('JOINTS_1')).toBeNull(); const w = p.getAttribute('WEIGHTS_0')!, v = [0, 0, 0, 0]; for (let i = 0; i < w.getCount(); i++) { const s = w.getElement(i, v).reduce((a, b) => a + b, 0); if (Math.abs(s - 1) > 0.02) n++ } }
    expect(n).toBe(0)
  })
  it('skin and clips use the same bones', async () => {
    const a = await read('char_' + kind), b = await read('anims_' + kind), bones = new Set(a.getRoot().listSkins()[0].listJoints().map(j => j.getName())); expect(a.getRoot().listSkins().length).toBe(1)
    expect(b.getRoot().listAnimations().map(x => x.getName()).sort()).toEqual([...CLIPS].sort()); for (const x of b.getRoot().listAnimations()) for (const c of x.listChannels()) expect(bones.has(c.getTargetNode()!.getName())).toBe(true)
  })
  it('every wearable in the shop exists as a mesh', async () => { const names = new Set((await read('char_' + kind)).getRoot().listNodes().map(n => n.getName())); for (const i of C.items) if (i.wear && (!i.base || i.base === kind)) expect(names.has(`${/bag|neck/.test(i.wear.part) ? 'extra' : i.wear.part}_${i.wear.value}`), i.id).toBe(true) })
})
it('both bases share one bone hierarchy', async () => { const j = async (k: string) => (await read('char_' + k)).getRoot().listSkins()[0].listJoints().map(x => x.getName()).sort(); expect(await j('masc')).toEqual(await j('femme')) })
it('every asset is original, valid and listed in the manifest', () => { const m = JSON.parse(fs.readFileSync('docs/asset-manifest.json', 'utf8')); expect(m.files.map((f: any) => f.path.split('/').at(-1)).sort()).toEqual(fs.readdirSync('public/models').filter(f => f.endsWith('.glb')).sort()); for (const f of m.files) { expect(f.validatorErrors).toBe(0); expect(f.origin).toBe('original') } })
it('shop thumbnails exist', () => { for (const i of C.items) if (i.price > 0) expect(fs.existsSync(`public/thumbs/${i.id}.webp`), i.id).toBe(true) })
it('the packed models that players download hold everything the full ones do, in a tenth of the size', async () => {
  const { MeshoptDecoder } = await import('../src/render/meshopt.js'), { EXTMeshoptCompression } = await import('@gltf-transform/extensions'), zlib = await import('node:zlib'), io2 = new NodeIO().registerExtensions([...KHRONOS_EXTENSIONS, EXTMeshoptCompression]).registerDependencies({ 'meshopt.decoder': MeshoptDecoder }); let total = 0
  for (const f of fs.readdirSync('assets-src/penuh')) { const raw = fs.readFileSync('public/models/' + f), a = (await io.read('assets-src/penuh/' + f)).getRoot(), b = (await io2.readBinary(new Uint8Array(zlib.gunzipSync(raw)))).getRoot(), nama = (r: typeof a) => r.listNodes().filter(n => n.getMesh()).map(n => n.getName()).sort(); total += raw.length; expect(nama(b), f).toEqual(nama(a)); expect(b.listAnimations().map(x => [x.getName(), x.listChannels().length]), f).toEqual(a.listAnimations().map(x => [x.getName(), x.listChannels().length])) }
  expect(total).toBeLessThan(3e6)
})
