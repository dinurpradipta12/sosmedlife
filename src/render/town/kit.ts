/** Tiny modelling kit: rounded, vertex-coloured solids that merge into one mesh. Shared by the city render and the in-game town props. */
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
let seed = 20261; const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296 }, rr = (a: number, b: number) => a + (b - a) * R(), pick = <T,>(a: readonly T[]) => a[Math.floor(R() * a.length)], chance = (p: number) => R() < p
const V3 = THREE.Vector3, M4 = THREE.Matrix4
// ------------------------------------------------------------ geometry kit: everything is vertex coloured and merged
let bins: THREE.BufferGeometry[][] = [[]]; let M = new M4(); const stack: THREE.Matrix4[] = []
const cache = new Map<string, THREE.BufferGeometry>()
function put(key: string, make: () => THREE.BufferGeometry, col: string, m: THREE.Matrix4) {
  let g = cache.get(key); if (!g) { g = make(); g = g.index ? g.toNonIndexed() : g; for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n); cache.set(key, g) }
  const o = g.clone().applyMatrix4(new M4().multiplyMatrices(M, m)), n = o.getAttribute('position').count, c = new THREE.Color(col), a = new Float32Array(n * 3); for (let i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b } o.setAttribute('color', new THREE.BufferAttribute(a, 3)); let b = bins.at(-1)!; if (b.length > 3000) bins.push((b = [])); b.push(o)
}
const T = (x: number, y: number, z: number, ry = 0, sx = 1, sy = 1, sz = 1, rx = 0, rz = 0) => new M4().compose(new V3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new V3(sx, sy, sz))
const q = (n: number) => Math.round(n * 10) / 10
/** Box standing on y, softly rounded. */
const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, r = 0.18, ry = 0) => { const k = Math.min(r, w / 2.2, h / 2.2, d / 2.2); put(`b${q(w)},${q(h)},${q(d)},${k.toFixed(2)}`, () => new RoundedBoxGeometry(Math.max(q(w), 0.05), Math.max(q(h), 0.05), Math.max(q(d), 0.05), 2, k), c, T(x, y + h / 2, z, ry, w / Math.max(q(w), 0.05), h / Math.max(q(h), 0.05), d / Math.max(q(d), 0.05))) }
const slab = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, ry = 0) => put('u', () => new THREE.BoxGeometry(1, 1, 1), c, T(x, y + h / 2, z, ry, w, h, d))
const cyl = (x: number, y: number, z: number, r: number, h: number, c: string, r2 = r, n = 16) => put(`c${(r2 / r).toFixed(2)},${n}`, () => new THREE.CylinderGeometry(r2 / r, 1, 1, n), c, T(x, y + h / 2, z, 0, r, h, r))
const ball = (x: number, y: number, z: number, r: number, c: string, sy = 1, sx = 1, sz = 1) => put(r < 0.13 ? 's1' : 's', () => { const g = new THREE.IcosahedronGeometry(1, r < 0.13 ? 1 : 2); g.setAttribute('normal', g.getAttribute('position').clone()); return g }, c, T(x, y, z, 0, r * sx, r * sy, r * sz))
const dome = (x: number, y: number, z: number, r: number, c: string, sy = 1) => put('d', () => new THREE.SphereGeometry(1, 20, 8, 0, 6.2832, 0, Math.PI / 2), c, T(x, y, z, 0, r, r * sy, r))
const cone = (x: number, y: number, z: number, r: number, h: number, c: string, n = 14) => put(`k${n}`, () => new THREE.ConeGeometry(1, 1, n), c, T(x, y + h / 2, z, 0, r, h, r))
const hip = (x: number, y: number, z: number, w: number, h: number, d: number, c: string) => put('hip', () => { const g = new THREE.CylinderGeometry(0.42, 1, 1, 4, 1); g.rotateY(Math.PI / 4); g.scale(Math.SQRT1_2, 1, Math.SQRT1_2); const f = g.toNonIndexed(); f.computeVertexNormals(); return f }, c, T(x, y + h / 2, z, 0, w, h, d))
const gable = (x: number, y: number, z: number, w: number, h: number, d: number, c: string, ry = 0) => put('gab', () => { const s = new THREE.Shape(); s.moveTo(-0.5, 0); s.lineTo(0.5, 0); s.lineTo(0.06, 0.96); s.quadraticCurveTo(0, 1.04, -0.06, 0.96); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }).translate(0, 0, -0.5) }, c, T(x, y, z, ry, w, h, d))
const ring = (x: number, y: number, z: number, r: number, t: number, c: string, rx = Math.PI / 2) => put(`t${(t / r).toFixed(2)}`, () => new THREE.TorusGeometry(1, t / r, 8, 36), c, T(x, y, z, 0, r, r, r, rx))
const at = (x: number, y: number, z: number, ry: number, f: () => void) => { stack.push(M); M = new M4().multiplyMatrices(M, T(x, y, z, ry)); f(); M = stack.pop()! }
const LEAF = ['#8fc06c', '#7db263', '#a3cc78', '#6fa65f', '#b4d485'], GLASS = '#9fc3cf', WARM = '#ffe2a0', TRIM = '#fffaf0'
const awning = (x: number, y: number, z: number, w: number, c: string) => { const n = Math.max(3, Math.round(w / 0.55)); for (let i = 0; i < n; i++) put('u', () => new THREE.BoxGeometry(1, 1, 1), i % 2 ? TRIM : c, T(x - w / 2 + (i + 0.5) * (w / n), y, z + 0.5, 0, w / n, 0.1, 1.15, 0.42)) }
const ICON: Record<string, () => void> = {
  play: () => { box(0, 0, 0, 3, 2.2, 0.55, '#ef6f63', 0.4); put('tri', () => new THREE.CylinderGeometry(1, 1, 1, 3).rotateX(Math.PI / 2).rotateZ(Math.PI / 2), TRIM, T(0, 1.1, 0.1, 0, 0.62, 0.62, 0.62)) }, heart: () => { ball(-0.62, 1.5, 0, 0.82, '#ef7f86', 1, 1, 0.45); ball(0.62, 1.5, 0, 0.82, '#ef7f86', 1, 1, 0.45); put('hc', () => new THREE.ConeGeometry(1, 1, 18).rotateX(Math.PI), '#ef7f86', T(0, 0.72, 0, 0, 1.34, 1.5, 0.52)) },
  chat: () => { box(0, 0.5, 0, 3, 1.9, 0.6, '#9f86d6', 0.5); cone(-0.8, 0.05, 0, 0.4, 0.7, '#9f86d6', 4); for (const x of [-0.7, 0, 0.7]) ball(x, 1.45, 0.3, 0.2, TRIM) }, camera: () => { box(0, 0, 0, 3.4, 2.2, 1.3, '#8c7f94', 0.4); box(-0.9, 2.1, 0, 0.9, 0.4, 0.8, '#6d6276', 0.12); put('ln', () => new THREE.CylinderGeometry(1, 1, 1, 22).rotateX(Math.PI / 2), '#4a4350', T(0.1, 1.05, 0.7, 0, 0.85, 0.85, 0.7)); put('ln', () => new THREE.CylinderGeometry(1, 1, 1, 22).rotateX(Math.PI / 2), '#8fc6d6', T(0.1, 1.05, 0.95, 0, 0.55, 0.55, 0.35)); ball(1.25, 1.85, 0.6, 0.16, '#f6cf78') },
  bars: () => { for (const [i, h] of [1, 1.7, 2.5].entries()) box((i - 1) * 0.95, 0, 0, 0.72, h, 0.6, ['#f6cf78', '#f3a35f', '#e58a7e'][i], 0.16) }, cup: () => { cyl(0, 0, 0, 0.8, 1.5, TRIM, 1.05); cyl(0, 1.38, 0, 0.96, 0.16, '#8a5a3f'); ring(1.15, 0.85, 0, 0.42, 0.13, TRIM, 0); for (const x of [-0.3, 0.25]) ball(x, 2.1, 0, 0.17, '#fffaf0', 2) }, bulb: () => { ball(0, 1.75, 0, 1.0, '#ffd978'); cyl(0, 0.35, 0, 0.45, 0.7, '#b7aeb4') }, book: () => { box(-0.85, 0, 0, 1.7, 2, 0.5, '#7fb2a6', 0.1); box(0.85, 0, 0, 1.7, 2, 0.5, '#8fc0b4', 0.1); box(0, 0.1, 0.12, 0.15, 1.9, 0.5, TRIM, 0.05) } }
/** Corners that are the same in every way are kept once: a third of the memory, and much quicker to copy around. */
export function lem(g: THREE.BufferGeometry) {
  const P = g.getAttribute('position').array, N = g.getAttribute('normal').array, K = g.getAttribute('color').array, n = P.length / 3, size = 1 << Math.ceil(Math.log2(n * 2 + 2)), slot = new Int32Array(size).fill(-1), at = new Uint32Array(n), keep = new Uint32Array(n); let m = 0
  for (let i = 0; i < n; i++) { const a = i * 3; let h = 2166136261; for (let k = 0; k < 3; k++) { h = Math.imul(h ^ Math.round(P[a + k] * 8192), 16777619); h = Math.imul(h ^ Math.round(N[a + k] * 64), 16777619); h = Math.imul(h ^ Math.round(K[a + k] * 1024), 16777619) } h ^= h >>> 15; h &= size - 1
    for (;;) { const j = slot[h]; if (j < 0) { slot[h] = m; at[i] = m; keep[m++] = i; break } const b = keep[j] * 3; let same = true; for (let k = 0; k < 3 && same; k++) same = Math.abs(P[a + k] - P[b + k]) < 1e-5 && Math.abs(N[a + k] - N[b + k]) < 1e-3 && Math.abs(K[a + k] - K[b + k]) < 1e-4; if (same) { at[i] = j; break } h = (h + 1) & (size - 1) } }
  const out = new THREE.BufferGeometry(); for (const [name, src] of [['position', P], ['normal', N], ['color', K]] as const) { const v = new Float32Array(m * 3); for (let i = 0; i < m; i++) { const q = keep[i] * 3; v[i * 3] = src[q]; v[i * 3 + 1] = src[q + 1]; v[i * 3 + 2] = src[q + 2] } out.setAttribute(name, new THREE.BufferAttribute(v, 3)) }
  const ix = g.index; out.setIndex(new THREE.BufferAttribute(ix ? Uint32Array.from(ix.array, i => at[i]) : at, 1)); return out
}
/** Run a builder on its own and get one merged geometry back. */
function bake(f: () => void) { const keep = bins, km = M; bins = [[]]; M = new M4(); f(); const g = lem(mergeGeometries(bins.flat())!); bins = keep; M = km; return g }
const allBins = () => bins, matrix = () => M, reseed = (n: number) => { seed = n }
export { R, rr, pick, chance, V3, M4, put, T, box, slab, cyl, ball, dome, cone, hip, gable, ring, at, LEAF, GLASS, WARM, TRIM, awning, ICON, bake, allBins, matrix, cache, reseed }
