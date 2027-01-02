/** The town map, built from the very places you walk through: their own paths, buildings and trees, set on one island. */
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { C } from '../../src/core/content'
import { matte } from '../../src/render/assets'
import { ball, bake, box, cone, cyl, dome, gable, slab } from '../../src/render/town/kit'
import { need } from '../../src/render/world'
const W = 2400, H = 1350, E = C.environments
/** Where each walkable place lies on the island: centre and scale. */
const AT: Record<string, [number, number, number]> = { gang: [-1, 10, 1], taman: [-38, 7, 1.18], kota: [37, 4, 1.2], pantai: [37.5, 25.6, 0.54], bukit: [-49, -14, 0.62], skatepark: [-13.6, -7.5, 0.5] }
const SOON: Record<string, [number, number]> = { kampus: [-30, -18], kantor: [2, -20], pasar: [31, -17] }
/** The hospital has no street of its own to walk through: one building, on the road between the alley and the square. */
const RS: [number, number] = [13, -7.6]
const BIG = /house|shop|building|front|office|hub|warung/
const GROUND = 150, PX = 4096, S = PX / GROUND, X = (x: number) => (x + GROUND / 2) * S
/** A soft closed coast through these points. */
const COAST: [number, number][] = [[-56, 4], [-60, -8], [-60, -22], [-46, -28], [-30, -30], [-12, -30], [6, -33], [22, -30], [40, -28], [52, -18], [57, -2], [58, 12], [58, 26], [46, 31.5], [20, 31], [4, 29], [-14, 28], [-26, 25], [-42, 24], [-53, 16]]
function ground() {
  const e = document.createElement('canvas'); e.width = e.height = PX; const c = e.getContext('2d')!; let s = 7; const R = () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
  const shore = (k: number) => { c.beginPath(); const p = COAST.map(([x, z]) => { const l = Math.hypot(x, z); return [X(x + (x / l) * k), X(z + (z / l) * k)] }), m = (a: number[], b: number[]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; const f = m(p[p.length - 1], p[0]); c.moveTo(f[0], f[1]); p.forEach((q, i) => { const n = m(q, p[(i + 1) % p.length]); c.quadraticCurveTo(q[0], q[1], n[0], n[1]) }); c.closePath() }
  c.fillStyle = '#7cc4d6'; c.fillRect(0, 0, PX, PX); for (const [k, col] of [[7, '#8acddb'], [4.6, '#9bd7e0'], [2.9, '#b9e4e6'], [2.2, '#f7ecc9'], [0, '#c3e09a']] as const) { shore(k); c.fillStyle = col; c.fill() }
  c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineCap = 'round'; c.lineWidth = 0.16 * S; for (let i = 0; i < 70; i++) { const a = R() * 6.28, d = 62 + R() * 14, x = Math.cos(a) * d, z = Math.sin(a) * d * 0.72; c.beginPath(); c.moveTo(X(x), X(z)); c.quadraticCurveTo(X(x + 0.8), X(z - 0.35), X(x + 1.6), X(z)); c.stroke() }
  c.save(); shore(-1); c.clip(); for (let i = 0; i < 130; i++) { c.fillStyle = i % 2 ? 'rgba(170,210,120,.5)' : 'rgba(214,234,168,.55)'; c.beginPath(); c.ellipse(X(-55 + R() * 110), X(-32 + R() * 66), (1.5 + R() * 3) * S, (1 + R() * 1.6) * S, R() * 3, 0, 7); c.fill() } c.restore()
  // town roads: pale, wide enough to read, only where the game really connects two places
  const road = (pts: [number, number][], w: number, dash = false) => { const line = (k: number, col: string) => { c.strokeStyle = col; c.lineWidth = k * S; c.lineJoin = c.lineCap = 'round'; c.beginPath(); pts.forEach(([x, z], i) => { if (!i) c.moveTo(X(x), X(z)); else { const [px, pz] = pts[i - 1], [nx, nz] = pts[i + 1] ?? [x, z]; if (i < pts.length - 1) c.quadraticCurveTo(X(x), X(z), X((x + nx) / 2), X((z + nz) / 2)); else c.lineTo(X(x), X(z)); void px; void pz } }); c.stroke() }; c.setLineDash([]); if (dash) c.setLineDash([1.2 * S, 1.6 * S]); if (!dash) line(w + 0.9, '#a9cd80'); line(w, dash ? 'rgba(255,248,226,.9)' : '#f1dcb0'); if (!dash) { c.setLineDash([1.1 * S, 1.3 * S]); line(0.22, 'rgba(255,255,255,.9)') } c.setLineDash([]) }
  road([[-20, 9.4], [-23, 8], [-26, 8.6]], 2.6); road([[18.5, 5.6], [21, 5], [24, 5.6]], 2.6)
  road([[-1, -4], [-1, -9], [6, -11], [22, -10], [37, -9]], 0.9, true); road([[-1, -9], [-14, -11], [-28, -11]], 0.9, true); road([[31, -9.6], [31, -11.5]], 0.9, true); road([[2, -10], [2, -13]], 0.9, true)
  for (const [r, col] of [[1, '#aed57f'], [0.86, '#a3cd74'], [0.73, '#98c46a']] as const) { c.fillStyle = col; c.beginPath(); c.ellipse(X(AT.bukit[0]), X(AT.bukit[1]), 13 * r * S, 9.6 * r * S, 0, 0, 7); c.fill() }
  // each place in its own ground, exactly as it is laid out in the game
  for (const [id, [ox, oz, k]] of Object.entries(AT)) {
    const env = E[id], [w, d] = env.size, r = 3 * S; c.fillStyle = id === 'kota' ? '#e9d4b4' : id === 'pantai' || id === 'bukit' ? 'rgba(0,0,0,0)' : '#a9cf7c'; c.beginPath(); c.roundRect(X(ox - (w / 2) * k - 0.5), X(oz - (d / 2) * k - 0.5), (w * k + 1) * S, (d * k + 1) * S, r); c.fill(); c.fillStyle = id === 'skatepark' ? '#d5cdca' : id === 'kota' ? '#f5e6cb' : id === 'pantai' ? '#f7e6bd' : '#b9dc8d'; c.beginPath(); c.roundRect(X(ox - (w / 2) * k), X(oz - (d / 2) * k), w * k * S, (id === 'pantai' ? 20.6 : d) * k * S, r * 0.9); c.fill()
    const flip = id === 'pantai' ? -1 : 1, T = (x: number, z: number): [number, number] => [X(ox + x * k * flip), X(oz + z * k * flip)]
    if (id === 'kota') { c.save(); c.beginPath(); c.roundRect(X(ox - (w / 2) * k), X(oz - (d / 2) * k), w * k * S, d * k * S, r * 0.9); c.clip(); c.strokeStyle = 'rgba(190,150,110,.28)'; c.lineWidth = 0.06 * S; for (let i = -14; i < 15; i++) { c.beginPath(); c.moveTo(...T(i, -7)); c.lineTo(...T(i, 7)); c.stroke(); c.beginPath(); c.moveTo(...T(-14, i)); c.lineTo(...T(14, i)); c.stroke() } c.restore(); for (const [q, col] of [[3.9, '#dda98c'], [3.5, '#f7ead3'], [2.5, '#ecc9a5']] as const) { c.fillStyle = col; c.beginPath(); c.arc(...T(0, 1.7), q * k * S, 0, 7); c.fill() } }
    if (id === 'taman') { c.fillStyle = '#f4e6bd'; c.beginPath(); c.ellipse(...T(1.6, 8.3), 9.6 * k * S, 2.9 * k * S, 0, 0, 7); c.fill(); c.fillStyle = '#7fcbdb'; c.beginPath(); c.ellipse(...T(1.6, 8.4), 9 * k * S, 2.45 * k * S, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.45)'; for (let i = 0; i < 9; i++) { c.beginPath(); c.ellipse(...T(-5 + i * 1.7, 7.6 + (i % 3) * 0.7), 0.7 * S, 0.1 * S, 0, 0, 7); c.fill() } }
    c.lineCap = 'round'; for (const [g, col] of [[0.5, '#94bd69'], [0, '#f0d6a6']] as const) { c.strokeStyle = col; for (const [a, b, x, z, t] of env.paths ?? []) { c.lineWidth = (t + g) * k * S; c.beginPath(); c.moveTo(...T(a, b)); c.lineTo(...T(x, z)); c.stroke() } }
  }
  c.fillStyle = '#c9e5a4'; for (const [x, z] of Object.values(SOON)) { c.beginPath(); c.ellipse(X(x), X(z), 11 * S, 6.6 * S, 0, 0, 7); c.fill() }
  const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 16; return t
}
/** Places that are not open yet: a few honest shapes, half behind the clouds. */
const LATER: Record<string, () => void> = {
  kampus: () => { for (const [x, z, w, r] of [[0, -2.4, 9, 0], [-6.4, 0.8, 5, 1.57], [6.4, 0.8, 5, 1.57]] as const) { box(x, 0, z, r ? 3 : w, 2.4, r ? w : 3, '#fbeedb', 0.1); gable(x, 2.4, z, 3.6, 1.5, w + 0.5, '#cf7a5c', r ? 0 : 1.5708) } box(0, 0, -0.7, 2.4, 3.4, 0.8, '#fff6e6', 0.1); cone(0, 3.4, -0.7, 1.7, 1.5, '#cf7a5c', 4); cyl(0, 0, 3, 1.5, 0.3, '#e8d9c0'); dome(0, 0.3, 3, 1.1, '#8fc3b4') },
  kantor: () => { for (const [x, z, h, c] of [[-5, -1, 7, '#c4d9e4'], [-1.6, -2.6, 9.5, '#d8cbe6'], [2, -0.6, 6, '#f2d9c4'], [5.4, -2, 8, '#c9e0d6']] as const) { box(x, 0, z, 2.7, h, 2.7, c, 0.12); for (let y = 0.7; y < h - 0.7; y += 1) { slab(x, y, z + 1.36, 2.2, 0.5, 0.03, '#8fb3c6'); slab(x + 1.36, y, z, 0.03, 0.5, 2.2, '#8fb3c6') } box(x, h, z, 1.6, 0.5, 1.6, '#fffaf0', 0.1) } },
  pasar: () => { for (let i = 0; i < 6; i++) { const x = -6 + i * 2.4, c = ['#e58f8a', '#f6cf78', '#8fc3b4', '#9a84c0', '#e9a857', '#8fb9d0'][i]; for (const z of [-1.6, 1.9]) { box(x, 0, z, 1.8, 0.8, 1, '#c79468', 0.05); for (const s of [-0.8, 0.8]) cyl(x + s, 0.7, z, 0.05, 1.1, '#fffaf0'); gable(x, 1.75, z, 1.7, 0.6, 2.1, z > 0 ? c : ['#8fb9d0', '#e58f8a', '#f6cf78', '#8fc3b4', '#9a84c0', '#e9a857'][i], 1.5708) } } }
}
const cloud = (x: number, y: number, z: number, k: number) => { for (const [a, b, c, r] of [[0, 0, 0, 1.5], [1.5, -0.2, 0.2, 1.15], [-1.5, -0.25, 0.1, 1.2], [0.6, 0.55, -0.2, 1.1], [-0.7, 0.5, -0.1, 1.0], [2.6, -0.45, 0, 0.75], [-2.6, -0.5, 0.1, 0.7]]) ball(x + a * k, y + b * k, z + c * k, r * k, '#ffffff', 0.72) }
const boat = (x: number, z: number, c: string) => { box(x, 0, z, 2.6, 0.7, 1.1, '#fffaf0', 0.3); box(x, 0.45, z, 2.7, 0.16, 1.2, c, 0.06); cyl(x, 0.6, z, 0.06, 2.8, '#a8744a'); gable(x + 0.65, 0.95, z, 1.2, 2.2, 0.08, c); }
async function main() {
  const gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); gl.setSize(W, H); gl.toneMapping = THREE.NoToneMapping; gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFShadowMap; document.body.append(gl.domElement)
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#7cc4d6'); const g = new THREE.Mesh(new THREE.PlaneGeometry(GROUND, GROUND).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: ground() })); g.receiveShadow = true; scene.add(g)
  const ids = new Set<string>(['tree_green', 'tree_pink', 'tree_orange', 'tree_pine', 'bus_stop', 'rs_front']); for (const id of Object.keys(AT)) for (const p of E[id].placements) if (p.prop) ids.add(p.prop); const P = await need([...ids]), parts: THREE.BufferGeometry[] = []
  const put = (prop: string, x: number, z: number, r: number, s: number) => { const q = P.get(prop); if (!q) return; const h = q.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (r * Math.PI) / 180), new THREE.Vector3(s, s, s))); parts.push(h.index ? h.toNonIndexed() : h) }
  for (const [id, [ox, oz, k]] of Object.entries(AT)) for (const p of E[id].placements) if (p.prop && !/^flower_|^picnic$/.test(p.prop) && !(id === 'taman' && p.z > 8)) put(p.prop, ox + p.x * k * (id === 'pantai' ? -1 : 1), oz + p.z * k * (id === 'pantai' ? -1 : 1), p.r + (id === 'pantai' && !/^(kebun|lamp)/.test(p.prop) ? 180 : 0), k * (BIG.test(p.prop) ? 1.16 : /fountain|waterfall|cart|stall|stage/.test(p.prop) ? 1.25 : 1.05))
  for (const [i, [x, z]] of ([[-14, -24], [-11, -21], [-15, -19.5], [15, -24], [18, -21], [14.5, -18.5], [46, -16], [49, -12.5], [-51, 14.5], [-23, 20.5], [-26.5, 21.5], [20, -7], [-12, 25.5], [9, 25.5]] as [number, number][]).entries()) put(['tree_green', 'tree_pink', 'tree_pine', 'tree_green', 'tree_orange'][i % 5], x, z, i * 47, 1.25)
  put('rs_front', RS[0], RS[1], 0, 1.35)
  for (const q of parts) for (const n of Object.keys(q.attributes)) if (!['position', 'normal', 'color'].includes(n)) q.deleteAttribute(n)
  const add = (q: THREE.BufferGeometry, m: THREE.Material = matte, sh = true) => { const o = new THREE.Mesh(q, m); o.castShadow = sh; o.receiveShadow = true; scene.add(o); return o }; add(mergeGeometries(parts)!)
  for (const [id, f] of Object.entries(LATER)) { const o = add(bake(f)); o.position.set(SOON[id][0], 0, SOON[id][1]); o.scale.setScalar(id === 'pasar' ? 1.15 : 1.05) }
  add(bake(() => { boat(-49, 31, '#e58f8a'); boat(20, 37, '#f6cf78'); boat(-20, -40, '#9a84c0'); for (let i = 0; i < 6; i++) box(-34, 0.1, 25 + i * 0.95, 2, 0.16, 0.92, '#c79468', 0.03) }))
  const white = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.93, emissive: '#dfeaf0', emissiveIntensity: 0.35 }); add(bake(() => { for (const [nama, [x, z]] of Object.entries(SOON)) { if (nama === 'pasar') continue; cloud(x - 7.5, 3.4, z + 4.4, 1.25); cloud(x + 7, 3.1, z + 4.7, 1.15); cloud(x - 0.4, 2.6, z + 6.2, 1); cloud(x + 10, 5, z - 2, 0.9); cloud(x - 10.6, 5, z - 1.5, 0.95) } }), white, false)
  const sun = new THREE.DirectionalLight('#fff1d6', 2.1); sun.position.set(-34, 70, 34); sun.castShadow = true; sun.shadow.mapSize.set(4096, 4096); Object.assign(sun.shadow.camera, { left: -72, right: 72, top: 60, bottom: -60, far: 200 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.08; scene.add(sun, new THREE.HemisphereLight('#fff8ec', '#b7cf97', 1.75))
  const cam = new THREE.PerspectiveCamera(20, W / H, 1, 600), look = new THREE.Vector3(0, 0, 3.6), a = (52 * Math.PI) / 180, d = 194; cam.position.set(0, Math.sin(a) * d, look.z + Math.cos(a) * d); cam.lookAt(look); cam.updateMatrixWorld(); gl.render(scene, cam)
  const pin = (x: number, y: number, z: number) => { const v = new THREE.Vector3(x, y, z).project(cam); return [((v.x + 1) / 2) * 100, ((1 - v.y) / 2) * 100].map(n => Math.round(n * 10) / 10) }, k = AT.kota, t = AT.taman, n = AT.gang
  Object.assign(window, { pins: { gang: pin(n[0], 2.6, n[1] + 2.4), taman: pin(t[0] + 1.4, 1.5, t[1] - 0.5), kota: pin(k[0] - 5.4, 0.4, k[1] + 5 * k[2]), mall: pin(k[0], 7.6, k[1] - 4.6 * k[2]), rs: pin(RS[0], 6.4, RS[1]), pasar: pin(SOON.pasar[0] - 5, 2.8, SOON.pasar[1]), kampus: pin(SOON.kampus[0], 4.4, SOON.kampus[1] - 0.7), pantai: pin(AT.pantai[0], 1.6, AT.pantai[1] - 1), kantorku: pin(k[0] - 13.45 * k[2], 5.4, k[1] - 4.5 * k[2]), skatepark: pin(AT.skatepark[0] + 2.5, 1.2, AT.skatepark[1] - 1), bukit: pin(AT.bukit[0] + 1, 2, AT.bukit[1] - 1), kantor: pin(SOON.kantor[0], 8, SOON.kantor[1]) } }); document.title = 'ok'
}
void main()
