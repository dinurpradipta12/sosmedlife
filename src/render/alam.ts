/** Open country: the ground, the sea and the far mountains around the beach and the hilltop. */
import * as THREE from 'three'
import type { Environment } from '../core/schema'
import { bake, ball, box, cone } from './town/kit'
const EXT = 9
type Rnd = () => number
/** Painted ground for places without a fence of trees. */
export function alamGround(env: Environment, canvas: (w: number, h: number, f: (c: CanvasRenderingContext2D) => void) => THREE.CanvasTexture, rnd: Rnd) {
  const W = env.size[0] + EXT * 2, D = env.size[1] + EXT * 2, PX = 1792, S = PX / W, X = (x: number) => (x + W / 2) * S, Z = (z: number) => (z + D / 2) * S, beach = env.ground === 'pantai'
  return canvas(PX, D * S, c => {
    const blob = (n: number, cols: string[], z0: number, z1: number, a: number) => { for (let i = 0; i < n; i++) { c.fillStyle = cols[i % cols.length]; c.beginPath(); c.ellipse(rnd() * PX, Z(z0 + rnd() * (z1 - z0)), (a + rnd() * a) * S, (a * 0.5 + rnd() * a * 0.5) * S, rnd() * 3, 0, 7); c.fill() } }
    if (beach) {
      c.fillStyle = env.floor; c.fillRect(0, 0, PX, D * S); blob(70, ['rgba(255,240,205,.55)', 'rgba(230,205,150,.35)'], -4, 8, 1.1); for (let i = 0; i < 2600; i++) { c.fillStyle = rnd() > 0.5 ? 'rgba(200,165,110,.4)' : 'rgba(255,250,230,.6)'; c.beginPath(); c.arc(rnd() * PX, Z(-3 + rnd() * 11), 0.8 + rnd() * 1.4, 0, 7); c.fill() }
      const wave = (z: number, col: string) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, Z(z)); for (let x = 0; x <= PX; x += 14) c.lineTo(x, Z(z + Math.sin(x * 0.008) * 0.22 + Math.sin(x * 0.021) * 0.1)); c.lineTo(PX, 0); c.closePath(); c.fill() }; wave(-1.75, '#e2c48f'); wave(-2.25, '#d2b27c'); wave(-2.6, '#a9dde0'); wave(-3.7, '#86cfdb'); wave(-5.6, '#6cc0d4'); wave(-9, '#5cb2cb')
      c.fillStyle = '#9fcb74'; c.beginPath(); c.moveTo(0, D * S); c.lineTo(0, Z(7.7)); for (let x = 0; x <= PX; x += 12) c.lineTo(x, Z(7.7 + Math.sin(x * 0.03) * 0.12 + Math.sin(x * 0.011) * 0.2)); c.lineTo(PX, D * S); c.closePath(); c.fill(); blob(60, ['rgba(146,196,104,.55)', 'rgba(190,220,140,.45)'], 9, 17, 0.8)
      for (const [x, z] of [[-6, 0.4], [3, 1], [9, 2.8], [-1, 4.2]]) for (let k = 0; k < 9; k++) { c.fillStyle = 'rgba(190,150,95,.4)'; c.beginPath(); c.ellipse(X(x + k * 0.36), Z(z + (k % 2) * 0.2 + k * 0.1), 0.07 * S, 0.11 * S, 0.3, 0, 7); c.fill() }
    } else {
      c.fillStyle = env.floor; c.fillRect(0, 0, PX, D * S); blob(110, ['rgba(146,196,104,.55)', 'rgba(198,226,146,.5)'], -8, 17, 0.7); for (let i = 0; i < 1900; i++) { const x = rnd() * PX, y = rnd() * D * S; c.fillStyle = rnd() > 0.5 ? 'rgba(112,166,82,.5)' : 'rgba(214,236,166,.6)'; for (const a of [0, 2.1, 4.2]) { c.beginPath(); c.arc(x + Math.cos(a) * 2, y + Math.sin(a) * 2, 2, 0, 7); c.fill() } }
      const g = c.createLinearGradient(0, Z(-17), 0, Z(-5.6)); g.addColorStop(0, '#7fb06a'); g.addColorStop(1, 'rgba(127,176,106,0)'); c.fillStyle = g; c.fillRect(0, 0, PX, Z(-5.6))
    }
    const wood = beach; for (const [k, col] of wood ? ([[0.24, '#b98a5c'], [0, '#dcb486']] as const) : ([[0.34, '#9cc173'], [0.12, '#d9b98a'], [0, '#ecd3a5']] as const)) { c.strokeStyle = col; c.lineCap = 'round'; for (const [a, b, x, z, w] of env.paths ?? []) { c.lineWidth = (w + k) * S; c.beginPath(); c.moveTo(X(a), Z(b)); c.lineTo(X(x), Z(z)); c.stroke() } }
    if (wood) { c.strokeStyle = 'rgba(130,85,50,.4)'; c.lineWidth = 2; for (const [a, b, x, , w] of env.paths ?? []) for (let q = a - 1; q < x + 1; q += 0.42) { c.beginPath(); c.moveTo(X(q), Z(b - w / 2)); c.lineTo(X(q), Z(b + w / 2)); c.stroke() } }
    else for (const [a, b, x, z, w] of env.paths ?? []) { const L = Math.hypot(x - a, z - b); for (let i = 0; i < L * w * 3; i++) { const t = rnd(), o = (rnd() - 0.5) * w * 0.8; c.fillStyle = ['#f6e4c0', '#e2c594', '#f1dab0'][i % 3]; c.beginPath(); c.ellipse(X(a + (x - a) * t - ((z - b) / L) * o), Z(b + (z - b) * t + ((x - a) / L) * o), (0.1 + rnd() * 0.1) * S, 0.09 * S, rnd() * 3, 0, 7); c.fill() } }
  })
}
/** What lies beyond, and the parts of it that move. */
export function alam(env: Environment, far: THREE.BufferGeometry[], inst: (p: string, x: number, y: number, z: number, r: number) => THREE.BufferGeometry, rnd: Rnd): { add: THREE.Object3D[]; live: (dt: number) => void; dispose: () => void } {
  const [W, D] = env.size, add: THREE.Object3D[] = [], own: { dispose(): void }[] = []; let t = 0
  for (let i = 0; i < 16; i++) far.push(inst(['tree', 'palm', 'bush', 'tree'][i % 4], -W / 2 - 4 + i * 2.7 + rnd(), 0, D / 2 + 3.2 + rnd() * 2.4, rnd() * 360)); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) far.push(inst(env.ground === 'pantai' ? (i % 2 ? 'palm' : 'bush') : i % 2 ? 'tree' : 'bush', s * (W / 2 + 2.2 + rnd() * 3), 0, (env.ground === 'pantai' ? -0.6 : -4.4) + i * 2, rnd() * 360))
  if (env.ground !== 'pantai') {
    // three ridges, paler the further they are, and clouds lying in the valley
    const ridge = (z: number, y: number, n: number, h: number, c: string, sp: number) => bake(() => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * sp + (rnd() - 0.5) * 2; cone(x, y, z - rnd() * 3, h * (0.95 + rnd() * 0.5), h * (0.75 + rnd() * 0.55), c, 9) } })
    const M = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true, fog: false }), g1 = [ridge(-46, -9, 8, 13, '#a9c6cf', 13), ridge(-36, -9, 8, 10, '#8fb79f', 10.5), ridge(-26, -8, 9, 7, '#7fae78', 8)]; for (const g of g1) add.push(new THREE.Mesh(g, M)); own.push(M, ...g1)
    const cl = bake(() => { for (let i = 0; i < 9; i++) { const x = -34 + i * 8.5; for (const [a, b, r] of [[0, 0, 1.8], [2, -0.3, 1.4], [-2, -0.3, 1.5], [0.8, 0.6, 1.3], [4, -0.7, 0.9]]) ball(x + a, -3.4 + b + (i % 2) * 1.2, -19 - (i % 3) * 3, r, '#ffffff', 0.6) } }), cm = new THREE.MeshLambertMaterial({ color: '#ffffff', transparent: true, opacity: 0.9, fog: false }), cloud = new THREE.Mesh(cl, cm); add.push(cloud); own.push(cl, cm)
    return { add, live: dt => { t += dt; cloud.position.x = Math.sin(t * 0.03) * 5 }, dispose: () => own.forEach(o => o.dispose()) }
  }
  const cv = document.createElement('canvas'); cv.width = cv.height = 512; const c = cv.getContext('2d')!; c.fillStyle = '#5cb2cb'; c.fillRect(0, 0, 512, 512); for (let i = 0; i < 46; i++) { const x = rnd() * 512, y = rnd() * 512, l = 26 + rnd() * 46; c.strokeStyle = i % 3 ? 'rgba(255,255,255,.38)' : 'rgba(60,140,175,.35)'; c.lineWidth = 3 + rnd() * 2.5; c.lineCap = 'round'; for (const o of [0, -512]) { c.beginPath(); c.moveTo(x + o, y); c.quadraticCurveTo(x + o + l / 2, y - 7, x + o + l, y); c.stroke() } }
  const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(20, 9); const z0 = -5.4, z1 = -62, g = new THREE.PlaneGeometry(130, z0 - z1).rotateX(-Math.PI / 2).translate(0, 0.02, (z0 + z1) / 2), m = new THREE.MeshLambertMaterial({ map: tx }), sea = new THREE.Mesh(g, m); sea.receiveShadow = false; add.push(sea); own.push(tx, g, m)
  // foam: three soft lines that run up the sand and slide back
  const foam: THREE.Mesh[] = [], fm: THREE.MeshBasicMaterial[] = []; for (let k = 0; k < 3; k++) { const q = new THREE.PlaneGeometry(W + 24, 0.34, 90, 1).rotateX(-Math.PI / 2), p = q.getAttribute('position'); for (let i = 0; i < p.count; i++) { const x = p.getX(i); p.setZ(i, p.getZ(i) * (0.7 + 0.5 * Math.sin(x * 1.3 + k * 2)) + Math.sin(x * 0.42 + k * 1.7) * 0.2 + Math.sin(x * 1.1 + k) * 0.07) } const mt = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }), f = new THREE.Mesh(q, mt); f.position.y = 0.03 + k * 0.002; foam.push(f); fm.push(mt); add.push(f); own.push(q, mt) }
  // an island and two sails far out, with the headland on either side
  const is = bake(() => { ball(-22, -1.2, -44, 7, '#8fb79f', 0.55, 1.6); ball(-15, -1, -43, 4, '#9cc3a4', 0.6, 1.4); ball(30, -1, -47, 5, '#8fb79f', 0.5, 1.8); for (const [x, z, k] of [[10, -31, '#e58f8a'], [-6, -38, '#f6cf78']] as const) { box(x, -0.1, z, 2, 0.5, 0.8, '#fffaf0', 0.2); cone(x + 0.1, 0.5, z, 0.75, 2.2, k, 4) } for (const s of [-1, 1]) for (let i = 0; i < 5; i++) ball(s * (W / 2 + 4.5 + i * 1.6), 0, -3.4 - i * 1.7, 1.2 + (i % 2) * 0.5, i % 2 ? '#a9a0a6' : '#b7aeb2', 0.6) }), im = new THREE.MeshLambertMaterial({ vertexColors: true }), island = new THREE.Mesh(is, im); add.push(island); own.push(is, im)
  return { add, dispose: () => own.forEach(o => o.dispose()), live: dt => { t += dt; tx.offset.y = t * 0.012; tx.offset.x = Math.sin(t * 0.12) * 0.02; for (let k = 0; k < 3; k++) { const q = (t * 0.13 + k / 3) % 1; foam[k].position.z = -5.2 + Math.sin(q * Math.PI * 0.5) * 2.9; fm[k].opacity = Math.sin(q * Math.PI) * 0.8 } } }
}
