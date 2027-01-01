/** Close-up character checks: any look, any angle, one image. Driven by tools/qa/shoot.mjs. */
import * as THREE from 'three'
import { C } from '../../src/core/content'
import type { Look } from '../../src/core/schema'
import { Character } from '../../src/render/character'
const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }), scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 0.1, 40); gl.toneMapping = THREE.NoToneMapping; scene.background = new THREE.Color('#dee8d0')
const sun = new THREE.DirectionalLight('#fff5e6', 1.5); sun.position.set(2, 4, 4); scene.add(new THREE.HemisphereLight('#fffaf4', '#e9c6ac', 2.1), sun)
const cache = new Map<string, Character>()
/** [base look, overrides, yaw deg, pitch deg, centre height, framed height, clip, time] */
type Shot = [string, Partial<Look>, number, number, number, number, string?, number?]
;(window as unknown as { shoot: unknown }).shoot = async (shots: Shot[], cols = 4, s = 420) => {
  const out = document.createElement('canvas'); out.width = cols * s; out.height = Math.ceil(shots.length / cols) * s; const x = out.getContext('2d')!; gl.setSize(s, s, false); const info: number[] = []
  for (const [i, [who, o, yaw, pitch, cy, h, anim, t]] of shots.entries()) {
    const key = who + JSON.stringify(o); let c = cache.get(key); if (!c) { c = new Character(); await c.setLook({ ...(C.looks[who] as Look), ...o }); cache.set(key, c) }
    c.play(anim ?? 'idle', 0); const dt = 1 / 30; for (let k = 0; k < (t ?? 0.4) / dt; k++) c.update(dt)
    c.group.rotation.y = (yaw * Math.PI) / 180; scene.add(c.group); const d = h / 2 / Math.tan((10 * Math.PI) / 180), p = (pitch * Math.PI) / 180; cam.position.set(0, cy + Math.sin(p) * d, Math.cos(p) * d); cam.lookAt(0, cy, 0); gl.render(scene, cam); x.drawImage(gl.domElement, (i % cols) * s, Math.floor(i / cols) * s); scene.remove(c.group); info.push(c.triangles)
  }
  return { png: out.toDataURL('image/png'), info }
}
document.title = 'ready'
/** Shop pictures for props that are modelled at runtime. Driven by tools/qa/thumbs.mjs. */
import { matte } from '../../src/render/assets'
import { need } from '../../src/render/world'
;(window as unknown as { thumb: unknown }).thumb = async (prop: string, s = 176) => {
  const P = await need([prop]), r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), sc = new THREE.Scene(), m = new THREE.Mesh(P.get(prop)!, matte), c = new THREE.PerspectiveCamera(22, 1, 0.05, 60), b = new THREE.Box3().setFromObject(m).getBoundingSphere(new THREE.Sphere()); r.setSize(s * 2, s * 2, false); r.setClearColor(0, 0)
  const l = new THREE.DirectionalLight('#fff5e6', 1.6); l.position.set(3, 5, 4); sc.add(m, l, new THREE.HemisphereLight('#fffaf4', '#e9c6ac', 2.1)); const d = b.radius / Math.sin((11 * Math.PI) / 180) * 0.92; c.position.copy(b.center).add(new THREE.Vector3(0.55, 0.42, 0.9).normalize().multiplyScalar(d)); c.lookAt(b.center); r.render(sc, c)
  const o = document.createElement('canvas'); o.width = o.height = s; o.getContext('2d')!.drawImage(r.domElement, 0, 0, s, s); const u = o.toDataURL('image/webp', 0.9); r.dispose(); return u
}
/** Shop pictures for clothes: the garment alone, in a colour that shows it well. */
;(window as unknown as { baju: unknown }).baju = async (base: 'masc' | 'femme', part: string, value: string, tint: string, s = 176) => {
  const c = new Character(), mesh = `${/bag|neck/.test(part) ? 'extra' : part}_${value}`; c.solo = [mesh]; await c.setLook({ ...(C.looks[base === 'masc' ? 'player_m' : 'player_f'] as Look), hat: 'none', bag: 'none', neck: 'none', acc: 'none', hair: undefined, [part]: value, [part + 'Color']: tint, innerColor: '#fbefd9' } as Look); c.bind(); c.group.updateMatrixWorld(true); c.group.rotation.y = 0.42; c.group.updateMatrixWorld(true)
  const b = new THREE.Box3(), v = new THREE.Vector3(); c.group.traverse(o => { const m = o as THREE.SkinnedMesh; if (m.isSkinnedMesh) for (let i = 0; i < m.geometry.attributes.position.count; i++) b.expandByPoint(m.localToWorld(m.getVertexPosition(i, v))) })
  const r = new THREE.WebGLRenderer({ alpha: true, antialias: true, preserveDrawingBuffer: true }), sc = new THREE.Scene(), q = b.getBoundingSphere(new THREE.Sphere()), cam = new THREE.PerspectiveCamera(20, 1, 0.05, 40), l = new THREE.DirectionalLight('#fff5e6', 1.5); l.position.set(2, 4, 4); sc.add(c.group, l, new THREE.HemisphereLight('#fffaf4', '#e9c6ac', 2.1)); r.setSize(s, s, false); r.setClearColor(0, 0); cam.position.copy(q.center).add(new THREE.Vector3(0, 0.25, 1).normalize().multiplyScalar(q.radius / Math.sin((10 * Math.PI) / 180) * 0.86)); cam.lookAt(q.center); r.render(sc, cam); const u = r.domElement.toDataURL('image/webp', 0.9); r.dispose(); return u
}
