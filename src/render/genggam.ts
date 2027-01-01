/** Two hands holding a phone, drawn once as a picture that lies over the real, usable phone. One unit is the height of the phone. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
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
/** One smooth body out of overlapping round limbs: where they meet they melt together, the way a hand does. */
interface Ruas { a: V; b: V; r: number; r2: number; /** How softly it melts into the rest. */ k: number }
function jarak(R: Ruas[], x: number, y: number, z: number) {
  let d = 9; for (const q of R) { const bx = q.b[0] - q.a[0], by = q.b[1] - q.a[1], bz = q.b[2] - q.a[2], px = x - q.a[0], py = y - q.a[1], pz = z - q.a[2], t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz || 1))), e = Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (q.r + (q.r2 - q.r) * t), h = Math.max(q.k - Math.abs(d - e), 0) / q.k; d = Math.min(d, e) - h * h * q.k * 0.25 } return d
}
/** Turns that body into a mesh (surface nets), with normals taken from the shape itself so nothing looks faceted. */
function kulitan(R: Ruas[], lo: V, hi: V, s: number) {
  const n = lo.map((v, i) => Math.ceil((hi[i] - v) / s) + 1), at = (i: number, j: number, k: number) => i + n[0] * (j + n[1] * k), f = new Float32Array(n[0] * n[1] * n[2]), id = new Int32Array(f.length).fill(-1), pos: number[] = [], nor: number[] = [], idx: number[] = []
  for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) f[at(i, j, k)] = jarak(R, lo[0] + i * s, lo[1] + j * s, lo[2] + k * s)
  for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
    let c = 0, x = 0, y = 0, z = 0; for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) { if (a & b) continue; const A = [a & 1, (a >> 1) & 1, a >> 2], B = [(a | b) & 1, ((a | b) >> 1) & 1, (a | b) >> 2], u = f[at(i + A[0], j + A[1], k + A[2])], v = f[at(i + B[0], j + B[1], k + B[2])]; if (u < 0 === v < 0) continue; const t = u / (u - v); c++; x += A[0] + (B[0] - A[0]) * t; y += A[1] + (B[1] - A[1]) * t; z += A[2] + (B[2] - A[2]) * t }
    if (!c) continue; const p: V = [lo[0] + (i + x / c) * s, lo[1] + (j + y / c) * s, lo[2] + (k + z / c) * s], e = 0.003, g = new THREE.Vector3(jarak(R, p[0] + e, p[1], p[2]) - jarak(R, p[0] - e, p[1], p[2]), jarak(R, p[0], p[1] + e, p[2]) - jarak(R, p[0], p[1] - e, p[2]), jarak(R, p[0], p[1], p[2] + e) - jarak(R, p[0], p[1], p[2] - e)).normalize(); id[at(i, j, k)] = pos.length / 3; pos.push(...p); nor.push(g.x, g.y, g.z)
  }
  const sisi = (a: number, b: number, c: number, d: number, balik: boolean) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; if (balik) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c) }
  for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) { const u = f[at(i, j, k)] < 0; if (u !== f[at(i + 1, j, k)] < 0) sisi(id[at(i, j - 1, k - 1)], id[at(i, j, k - 1)], id[at(i, j - 1, k)], id[at(i, j, k)], !u); if (u !== f[at(i, j + 1, k)] < 0) sisi(id[at(i - 1, j, k - 1)], id[at(i, j, k - 1)], id[at(i - 1, j, k)], id[at(i, j, k)], u); if (u !== f[at(i, j, k + 1)] < 0) sisi(id[at(i - 1, j - 1, k)], id[at(i, j - 1, k)], id[at(i - 1, j, k)], id[at(i, j, k)], !u) }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx); return g
}
/** A round mitten of a right hand, like the people of this town have: one soft ball behind the edge and a little thumb on the glass. x = 0 is the edge of the phone, z = 0 its glass; the left hand is its mirror image. */
const BADAN: Ruas[] = [
  { a: [0.072, -0.112, -0.045], b: [0.075, -0.118, -0.045], r: 0.117, r2: 0.117, k: 0.03 }, { a: [0.09, -0.19, -0.048], b: [0.135, -0.32, -0.04], r: 0.07, r2: 0.078, k: 0.03 },
  { a: [0.054, -0.112, 0.034], b: [0.014, -0.084, 0.036], r: 0.04, r2: 0.041, k: 0.014 }]
/** Skin that blushes where things meet and at the tips. */
function rona(g: THREE.BufferGeometry, kulit: string) {
  const o = g.toNonIndexed(), p = o.getAttribute('position'), n = o.getAttribute('normal'), a = new Float32Array(p.count * 3), asal = new THREE.Color(kulit), dasar = asal.clone().lerp(new THREE.Color('#fff2e6'), 0.2 * asal.getHSL({ h: 0, s: 0, l: 0 }).l ** 2), merah = dasar.clone().lerp(new THREE.Color('#f2705c'), 0.42), c = new THREE.Color(), dekat = (x: number, y: number, z: number, q: V, r: number) => Math.max(0, 1 - Math.hypot(x - q[0], y - q[1], z - q[2]) / r)
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), d = 0.02, cekung = Math.max(0, Math.min(1, (d - jarak(BADAN, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d)) / d * 2.2)), bawah = Math.max(0, n.getX(i) * -0.3 - n.getY(i) * 0.5), pipi = dekat(x, y, z, [0.012, -0.08, 0.076], 0.045) * 0.45
    c.copy(dasar).lerp(merah, Math.min(1, cekung + bawah * 0.3 + pipi)); a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b } o.setAttribute('color', new THREE.BufferAttribute(a, 3)); return o
}
let polos: THREE.BufferGeometry | null = null
const tangan = (kulit: string, baju: string) => {
  const gelap = '#' + new THREE.Color(baju).multiplyScalar(0.82).getHexString(); polos ??= kulitan(BADAN, [-0.12, -0.6, -0.16], [0.33, 0.13, 0.13], 0.0065)
  const lengannya = bake(() => { lengan('hp_manset', [[0.092, -0.232, -0.046], [0.108, -0.268, -0.042], [0.126, -0.306, -0.038]], [0.088, 0.097, 0.096], gelap); bola(0.092, -0.232, -0.046, 0.088, 0.022, 0.088, gelap, 0.45); bola(0.126, -0.306, -0.038, 0.096, 0.02, 0.096, gelap, 0.45); lengan('hp_baju', [[0.118, -0.29, -0.04], [0.235, -0.58, 0.0], [0.38, -0.98, 0.04]], [0.09, 0.122, 0.155], baju) })
  return mergeGeometries([rona(polos, kulit), lengannya])!
}
/** Mirrored, with every triangle turned the right way round again. */
const cermin = (g: THREE.BufferGeometry) => { const m = (g.index ? g.toNonIndexed() : g.clone()).scale(-1, 1, 1); for (const n of ['position', 'normal', 'color']) { const a = m.getAttribute(n); if (!a) continue; for (let i = 0; i < a.count; i += 3) { const t = [a.getX(i + 1), a.getY(i + 1), a.getZ(i + 1)] as const; a.setXYZ(i + 1, a.getX(i + 2), a.getY(i + 2), a.getZ(i + 2)); a.setXYZ(i + 2, ...t) } } return m }
const kept = new Map<string, Promise<string>>()
export function genggam(look: Look, ratio: number): Promise<string> {
  const kulit = SKINS[look.skin] ?? SKINS[2], key = [kulit, look.topColor, ratio.toFixed(3)].join(); return kept.get(key) ?? (kept.set(key, lukis(1330, 910, s => {
    const layar = new THREE.Mesh(new THREE.BoxGeometry(ratio, 1, 0.03), new THREE.MeshBasicMaterial({ colorWrite: false })); layar.position.z = -0.015; layar.renderOrder = -1; s.add(layar); const g = tangan(kulit, look.topColor), a = new THREE.Mesh(g, matte), b = new THREE.Mesh(cermin(g), matte); a.position.x = ratio / 2; b.position.x = -ratio / 2; s.add(a, b)
    const c = new THREE.OrthographicCamera(-BINGKAI.w / 2, BINGKAI.w / 2, BINGKAI.h / 2 - BINGKAI.y, -BINGKAI.h / 2 - BINGKAI.y, 0.1, 10); c.position.z = 4; return c
  })), kept.get(key)!)
}
