import * as THREE from 'three'
import { MeshoptDecoder } from './meshopt.js'
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js'
declare const __MODELS__: string
/** Models carry a content stamp, so a phone keeps them until they really change. They travel packed (scripts/kemas.mjs): meshopt inside gzip, both unpacked here without WebAssembly. */
const stamp = `?v=${__MODELS__}`, loader = new GLTFLoader().setMeshoptDecoder({ ...MeshoptDecoder, decodeGltfBufferAsync: undefined } as unknown as Parameters<GLTFLoader['setMeshoptDecoder']>[0]), cache = new Map<string, Promise<GLTF>>()
async function buka(b: Uint8Array<ArrayBuffer>): Promise<ArrayBuffer> {
  if (b[0] !== 0x1f || b[1] !== 0x8b) return b.buffer
  if (typeof DecompressionStream === 'function') return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  return (await import('three/examples/jsm/libs/fflate.module.js')).gunzipSync(b).slice().buffer as ArrayBuffer
}
const berkas = new THREE.FileLoader().setResponseType('arraybuffer')
const listeners = new Set<(p: number) => void>(), bytes = new Map<string, number>()
/** Packed sizes, used only for the loading bar. */
const SIZE: Record<string, number> = { char_masc: 600e3, char_femme: 760e3, anims_masc: 146e3, anims_femme: 146e3, props: 186e3, town: 649e3 }
export function onProgress(f: (p: number) => void) { listeners.add(f); return () => { listeners.delete(f) } }
export function load(name: string): Promise<GLTF> {
  let p = cache.get(name)
  // hosts that will not hand .glb files to every visitor get the same bytes as base64 JSON (see scripts/pack-models.mjs)
  if (!p && document.querySelector('meta[name="jp-models"][content="json"]')) { p = fetch(`${import.meta.env.BASE_URL}models/${name}.json${stamp}`).then(r => { if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.json() as Promise<{ glb: string }> }).then(d => { const b = Uint8Array.from(atob(d.glb), c => c.charCodeAt(0)); bytes.set(name, SIZE[name]); listeners.forEach(f => f(bytes.size / 4)); return buka(b) }).then(b => loader.parseAsync(b, '')); p.catch(() => cache.delete(name)); cache.set(name, p) }
  if (!p) { p = berkas.loadAsync(`${import.meta.env.BASE_URL}models/${name}.glb${stamp}`, e => { bytes.set(name, e.loaded); const w = [...bytes.keys()]; listeners.forEach(f => f(Math.min(1, w.reduce((a, k) => a + bytes.get(k)!, 0) / w.reduce((a, k) => a + (SIZE[k] ?? 1), 0)))) }).then(b => buka(new Uint8Array(b as ArrayBuffer))).then(b => loader.parseAsync(b, '')); p.catch(() => cache.delete(name)); cache.set(name, p) }
  return p
}
export async function loadJson<T>(name: string): Promise<T> { const r = await fetch(`${import.meta.env.BASE_URL}models/${name}.json${stamp}`); if (!r.ok) throw new Error(`${name}: ${r.status}`); return r.json() as Promise<T> }
export function toFloat(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute, size = a.itemSize) { const out = new Float32Array(a.count * size); for (let i = 0; i < a.count; i++) for (let k = 0; k < size; k++) out[i * size + k] = k < a.itemSize ? a.getComponent(i, k) : 1; return new THREE.BufferAttribute(out, size) }
/** One shared matte material for the whole world: everything static merges into a handful of draw calls. */
export const matte = new THREE.MeshLambertMaterial({ vertexColors: true })
/** What stands outside an indoor place. It keeps its own material, so the garden can be dark while the room is lit. */
export const luar = new THREE.MeshLambertMaterial({ vertexColors: true }), halaman = new Set<THREE.MeshLambertMaterial>([luar])
let propsP: Promise<Map<string, THREE.BufferGeometry>> | null = null
export function props() {
  return (propsP ??= Promise.all([load('props'), load('town')]).then(files => {
    const m = new Map<string, THREE.BufferGeometry>()
    for (const g of files) { g.scene.updateMatrixWorld(true); g.scene.traverse(o => { const s = o as THREE.Mesh; if (!s.isMesh) return; const src = s.geometry, geo = new THREE.BufferGeometry(); geo.setAttribute('position', toFloat(src.getAttribute('position') as THREE.BufferAttribute)); geo.setAttribute('normal', toFloat(src.getAttribute('normal') as THREE.BufferAttribute)); geo.setAttribute('color', toFloat(src.getAttribute('color') as THREE.BufferAttribute, 3)); geo.setIndex(src.index!.clone()); geo.applyMatrix4(s.matrixWorld); m.set(o.name, geo) }) }
    return m
  }).catch(e => { propsP = null; throw e }))
}
