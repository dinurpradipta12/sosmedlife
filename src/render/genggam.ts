/** Two hands holding a phone, drawn once as a picture that lies over the real, usable phone. One unit is the height of the phone. */
import * as THREE from 'three'
import type { Look } from '../core/schema'
import { matte } from './assets'
import { SKINS } from './character'
import { lukis } from './photo'
import { bake, put, T } from './town/kit'
/** How much wider and taller than the phone the picture is, and how far it reaches below. */
export const BINGKAI = { w: 1.9, h: 1.3, y: 0.15 }
type V = [number, number, number]
const bola = (x: number, y: number, z: number, sx: number, sy: number, sz: number, c: string, rz = 0) => put('halus', () => new THREE.SphereGeometry(1, 32, 24), c, T(x, y, z, 0, sx, sy, sz, 0, rz))
/** A rounded limb through these points, thick as the radii say. */
const lengan = (key: string, p: V[], r: number[], c: string) => put(key, () => { const cv = new THREE.CatmullRomCurve3(p.map(q => new THREE.Vector3(...q))), n = 40, m = 24, fr = cv.computeFrenetFrames(n, false), pos: number[] = [], idx: number[] = [], at = (t: number) => { const u = t * (r.length - 1), i = Math.min(r.length - 2, Math.floor(u)), k = u - i, s = k * k * (3 - 2 * k); return r[i] + (r[i + 1] - r[i]) * s }; for (let i = 0; i <= n; i++) { const t = i / n, o = cv.getPoint(t), w = at(t); for (let j = 0; j <= m; j++) { const a = (j / m) * Math.PI * 2, d = fr.normals[i].clone().multiplyScalar(Math.cos(a) * w).addScaledVector(fr.binormals[i], Math.sin(a) * w).add(o); pos.push(d.x, d.y, d.z) } } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, a + 1, b, b, a + 1, b + 1) } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g }, c, new THREE.Matrix4())
const jari = (key: string, p: V[], r: number[], c: string) => { lengan(key, p, r, c); const a = p[0], b = p.at(-1)!; bola(...a, r[0], r[0], r[0], c); bola(...b, r.at(-1)!, r.at(-1)!, r.at(-1)!, c) }
/** The right hand; the left one is its mirror image. x = 0 is the edge of the phone, z = 0 its glass. */
const tangan = (kulit: string, baju: string) => bake(() => {
  const terang = '#' + new THREE.Color(kulit).lerp(new THREE.Color('#ffffff'), 0.3).getHexString(), gelap = '#' + new THREE.Color(baju).multiplyScalar(0.82).getHexString()
  for (let k = 0; k < 4; k++) { const y = 0.075 - k * 0.062, o = [0.004, 0.012, 0.01, 0][k]; jari('hp_j' + k, [[-0.06, y + 0.012, -0.06], [0.0 + o, y + 0.008, -0.052], [0.026 + o, y - 0.006, -0.03], [0.05, y - 0.03, -0.045]], [0.03, 0.031, 0.032, 0.036], kulit) }
  bola(0.052, -0.13, -0.045, 0.052, 0.15, 0.045, kulit, -0.06); bola(0.045, -0.235, -0.012, 0.056, 0.085, 0.05, kulit, 0.42)
  jari('hp_ibu', [[0.058, -0.245, 0.0], [0.03, -0.185, 0.03], [-0.006, -0.125, 0.036], [-0.04, -0.075, 0.03]], [0.046, 0.041, 0.034, 0.03], kulit); bola(-0.043, -0.066, 0.052, 0.0155, 0.021, 0.0125, terang, 0.6)
  lengan('hp_perg', [[0.052, -0.22, -0.03], [0.09, -0.32, -0.03], [0.135, -0.42, -0.02]], [0.052, 0.054, 0.06], kulit); lengan('hp_manset', [[0.112, -0.36, -0.024], [0.128, -0.4, -0.02], [0.142, -0.432, -0.018]], [0.071, 0.077, 0.077], gelap); bola(0.112, -0.36, -0.024, 0.071, 0.02, 0.071, gelap, 0.38); lengan('hp_baju', [[0.134, -0.415, -0.02], [0.24, -0.66, 0.0], [0.36, -0.95, 0.04]], [0.072, 0.105, 0.135], baju)
})
/** Mirrored, with every triangle turned the right way round again. */
const cermin = (g: THREE.BufferGeometry) => { const m = (g.index ? g.toNonIndexed() : g.clone()).scale(-1, 1, 1); for (const n of ['position', 'normal', 'color']) { const a = m.getAttribute(n); if (!a) continue; for (let i = 0; i < a.count; i += 3) { const t = [a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)] as const; a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2)); a.setXYZ(i + 2, ...t) } } return m }
const kept = new Map<string, Promise<string>>()
export function genggam(look: Look, ratio: number): Promise<string> {
  const kulit = SKINS[look.skin] ?? SKINS[2], key = [kulit, look.topColor, ratio.toFixed(3)].join(); return kept.get(key) ?? (kept.set(key, lukis(1330, 910, s => {
    const layar = new THREE.Mesh(new THREE.BoxGeometry(ratio, 1, 0.03), new THREE.MeshBasicMaterial({ colorWrite: false })); layar.position.z = -0.015; layar.renderOrder = -1; s.add(layar); const g = tangan(kulit, look.topColor), a = new THREE.Mesh(g, matte), b = new THREE.Mesh(cermin(g), matte); a.position.x = ratio / 2; b.position.x = -ratio / 2; s.add(a, b)
    const c = new THREE.OrthographicCamera(-BINGKAI.w / 2, BINGKAI.w / 2, BINGKAI.h / 2 - BINGKAI.y, -BINGKAI.h / 2 - BINGKAI.y, 0.1, 10); c.position.z = 4; return c
  })), kept.get(key)!)
}
