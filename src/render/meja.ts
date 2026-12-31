/** Work from a cafe, seen from your own chest: a table, your laptop, your hands, and whatever stands beside them.
 *  All of it hangs from the camera, so the laptop screen is always exactly where the real, usable one is drawn on top. */
import * as THREE from 'three'
import type { Look } from '../core/schema'
import { compose } from '../iklan/gambar'
import { loadPic, type Ad } from '../sponsor'
import type { Kafe } from '../core/kafe'
import { matte } from './assets'
import { SKINS } from './character'
import { bake, ball, box, cyl, put, ring, slab, T } from './town/kit'
export type Sikap = 'santai' | 'dekat' | 'lihat'
export const FOV = 60, JARAK = 0.62
export interface Kotak { x: number; y: number; w: number; h: number }
/** Where the laptop screen sits for each way of sitting, in layout pixels. Always 16 by 10. */
export function bingkai(s: Sikap, W: number, H: number): Kotak { const h = s === 'dekat' ? Math.min(H * 0.92, (W - 184) / 1.6) : Math.min(H * 0.68, (W * 0.62) / 1.6), w = h * 1.6; return { w, h, x: (W - w) / 2, y: s === 'dekat' ? (H - h) / 2 : s === 'santai' ? H * 0.085 + (H * 0.68 - h) * 0.4 : H * 0.93 } }
const lid = (c: string) => bake(() => { box(0, -0.55, -0.03, 1.72, 1.1, 0.05, '#2d2a33', 0.03); box(0, -0.56, -0.055, 1.74, 1.12, 0.03, c, 0.03); cyl(0, 0.516, 0, 0.007, 0.012, '#6d6776', 0.007, 8); box(0, -0.6, 0.0, 1.5, 0.05, 0.05, '#25222b', 0.02) })
const deck = (c: string, d: string) => bake(() => { box(0, -0.66, 0.52, 1.76, 0.06, 1.08, c, 0.05); slab(0, -0.602, 0.36, 1.56, 0.006, 0.52, '#2d2a33'); for (let r = 0; r < 5; r++) for (let k = 0; k < 13; k++) { if (r === 4 && k > 2 && k < 10) continue; box(-0.7 + k * 0.1167, -0.6, 0.15 + r * 0.103, 0.1, 0.018, 0.086, d, 0.012) } box(0, -0.6, 0.562, 0.78, 0.018, 0.086, d, 0.012); slab(0, -0.601, 0.83, 0.52, 0.004, 0.32, '#00000022'.slice(0, 7)) })
/** A mitten with a sleeve, the same soft shape the characters have. */
const halus = (x: number, y: number, z: number, sx: number, sy: number, sz: number, c: string, ry = 0) => put('halus', () => new THREE.SphereGeometry(1, 28, 20), c, T(x, y, z, ry, sx, sy, sz))
const hand = (skin: string, sleeve: string, side: number) => { const dark = '#' + new THREE.Color(sleeve).multiplyScalar(0.84).getHexString(), arm = (key: string, r0: number, r1: number, len: number, z: number, c: string) => put(key, () => { const p = [[0, 0], [r0 * 0.7, 0], [r0, 0.03]]; for (let k = 1; k <= 8; k++) p.push([r0 + (r1 - r0) * (k / 8), 0.03 + (len - 0.03) * (k / 8)]); return new THREE.LatheGeometry(p.map(q => new THREE.Vector2(q[0], q[1])), 28).rotateX(Math.PI / 2) }, c, new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(0.05, side * 0.34, 0)).setPosition(side * 0.03, -0.004, z))
  return bake(() => { halus(0, 0, 0, 0.098, 0.066, 0.125, skin); for (const [x, z, r] of [[-0.063, -0.1, 0.033], [-0.021, -0.122, 0.035], [0.022, -0.12, 0.035], [0.062, -0.096, 0.032]]) halus(x, -0.014, z, r, r * 0.95, r * 1.7, skin); halus(-side * 0.1, -0.012, -0.025, 0.034, 0.034, 0.066, skin, side * 0.5); arm('lengan', 0.07, 0.085, 0.24, 0.05, skin); arm('manset', 0.118, 0.12, 0.075, 0.2, dark); arm('baju', 0.108, 0.18, 1.1, 0.25, sleeve) }) }
const table = (c: string) => bake(() => { box(0, -0.76, 0.55, 9, 0.1, 3.3, c, 0.05); const k = new THREE.Color(c).multiplyScalar(0.86).getHexString(); for (let i = 0; i < 6; i++) slab(0, -0.6595, -0.85 + i * 0.52, 8.98, 0.0015, 0.012, '#' + k) })
const gelas = () => bake(() => { cyl(0, 0, 0, 0.13, 0.4, '#fffaf0', 0.172, 26); cyl(0, 0.385, 0, 0.16, 0.012, '#8a5a3f', 0.16, 26); ring(0, 0.4, 0, 0.168, 0.012, '#fffdf6'); ring(0.2, 0.2, 0, 0.085, 0.022, '#fffaf0', 0); cyl(0, -0.012, 0, 0.21, 0.014, '#b98558', 0.21, 26) })
const kartu = () => bake(() => { box(0, 0, 0, 0.62, 0.06, 0.2, '#8a5a3c', 0.025); box(0, 0.04, 0, 0.56, 0.58, 0.025, '#fffaf0', 0.02) })
const uap = () => { const e = document.createElement('canvas'); e.width = e.height = 64; const c = e.getContext('2d')!, q = c.createRadialGradient(32, 32, 2, 32, 32, 30); q.addColorStop(0, 'rgba(255,255,255,.55)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(e) }
/** The house emblem, used while nobody sponsors the table. */
function emblem(c: CanvasRenderingContext2D, S: number, k: Kafe) { c.fillStyle = { gang: '#8fae84', kota: '#4f7f7a', taman: '#7db348', pantai: '#5fa9b6' }[k.lap]; c.fillRect(0, 0, S, S); c.fillStyle = '#fffaf0'; c.beginPath(); c.arc(S / 2, S * 0.4, S * 0.25, 0, 7); c.fill(); c.fillStyle = '#6b4632'; c.beginPath(); c.roundRect(S * 0.38, S * 0.33, S * 0.21, S * 0.17, [4, 4, S * 0.08, S * 0.08]); c.fill(); c.lineWidth = S * 0.022; c.strokeStyle = '#6b4632'; c.beginPath(); c.arc(S * 0.6, S * 0.4, S * 0.045, -1.4, 1.4); c.stroke(); for (const x of [0.44, 0.52]) { c.beginPath(); c.moveTo(S * x, S * 0.3); c.quadraticCurveTo(S * (x + 0.03), S * 0.265, S * x, S * 0.225); c.stroke() } c.fillStyle = '#fffaf0'; c.textAlign = 'center'; let n = S * 0.12; do { c.font = `600 ${n}px Fredoka, sans-serif`; n -= 2 } while (c.measureText(k.own).width > S * 0.86); c.fillText(k.own, S / 2, S * 0.83) }
/** A bowl with something warm in it, and the spoon that goes with it. */
const mangkuk = () => bake(() => { cyl(0, 0, 0, 0.11, 0.05, '#fffaf0', 0.1, 26); cyl(0, 0.04, 0, 0.15, 0.13, '#fffaf0', 0.24, 30); cyl(0, 0.166, 0, 0.216, 0.012, '#e8b35a', 0.216, 30); for (let k = 0; k < 9; k++) ball(Math.sin(k * 2.4) * (0.05 + (k % 3) * 0.05), 0.178, Math.cos(k * 2.4) * (0.05 + (k % 3) * 0.05), 0.03, ['#7db348', '#fff1c9', '#e5675c'][k % 3], 1, 0.6, 1); ring(0, 0.172, 0, 0.232, 0.012, '#e58a6c') })
const sendok = () => bake(() => { cyl(0, 0, -0.2, 0.012, 0.001, '#d9dbe3', 0.012, 8); box(0, -0.02, -0.17, 0.022, 0.012, 0.26, '#d9dbe3', 0.005); ball(0, -0.012, -0.33, 0.045, '#e6e8ef', 0.8, 0.35, 1.2) })
export type Saji = 'minum' | 'makan'
export class Meja {
  group = new THREE.Group(); private own: { dispose(): void }[] = []; private right: THREE.Mesh; private left: THREE.Mesh; private mug = new THREE.Group(); private steam: THREE.Sprite[] = []; private logo: THREE.MeshLambertMaterial; private t = 0; private lively = 0; private dead = false; private front = new THREE.Group(); private bowl!: THREE.Mesh; private spoon!: THREE.Mesh; private suap = 0
  /** At home there is no cafe: a plain mug and no card on the table. */
  constructor(look: Look, kafe: Kafe | null, pro: boolean, ad: Ad | null) {
    const add = (g: THREE.BufferGeometry, to: THREE.Object3D = this.front) => { const m = new THREE.Mesh(g, matte); m.frustumCulled = false; to.add(m); this.own.push(g); return m }, shell = pro ? '#c9ccd6' : '#d9cdb8', first = add(table(kafe?.meja ?? '#c98f5c')); first.renderOrder = 10; first.onBeforeRender = r => r.clearDepth()
    add(lid(shell)); add(deck(shell, pro ? '#4d4957' : '#6b6259')); const sk = SKINS[look.skin] ?? SKINS[2], sl = look.topColor; this.right = add(hand(sk, sl, 1)); this.left = add(hand(sk, sl, -1))
    // the mug and the card on the table both carry the cafe's sponsor
    const tex = new THREE.CanvasTexture(Object.assign(document.createElement('canvas'), { width: 256, height: 256 })); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; this.logo = new THREE.MeshLambertMaterial({ map: tex }); const wrap = new THREE.CylinderGeometry(0.1665, 0.142, 0.26, 24, 1, true, -0.62, 1.24), face = new THREE.PlaneGeometry(0.5, 0.5); this.own.push(tex, this.logo, wrap, face)
    const band = new THREE.Mesh(wrap, this.logo), sign = new THREE.Mesh(face, this.logo), card = new THREE.Group(); band.position.y = 0.21; add(gelas(), this.mug); this.mug.add(band); this.mug.position.set(1.12, -0.66, -0.16); this.mug.rotation.y = -0.38; add(kartu(), card); sign.position.set(0, 0.335, 0.015); card.add(sign); card.scale.setScalar(0.8); card.position.set(-1.27, -0.66, -0.3); card.rotation.set(-0.12, 0.3, 0)
    const st = uap(), sm = new THREE.SpriteMaterial({ map: st, transparent: true, depthWrite: false, opacity: 0.5 }); this.own.push(st, sm); for (let i = 0; i < 3; i++) { const s = new THREE.Sprite(sm); this.steam.push(s); this.mug.add(s) } this.mug.visible = false; this.bowl = add(mangkuk()); this.bowl.position.set(0.74, -0.6, 0.34); this.bowl.visible = false; this.spoon = add(sendok(), this.right); this.spoon.visible = false; card.visible = !!kafe; this.front.add(this.mug, card); this.group.add(this.front); this.front.traverse(o => { if (o.renderOrder < 10) o.renderOrder = 11; o.frustumCulled = false })
    void Promise.all([loadPic(ad), document.fonts?.load('600 40px Fredoka').catch(() => null)]).then(([i]) => { if (this.dead) return; const cv = tex.image as HTMLCanvasElement, c = cv.getContext('2d')!; if (ad && i) c.drawImage(compose('kafe', i, ad), 0, 0, 256, 256); else if (kafe) emblem(c, 256, ad?.rename ? { ...kafe, own: ad.brand } : kafe); else { c.fillStyle = '#f6b7a4'; c.fillRect(0, 0, 256, 256); c.fillStyle = '#fffaf0'; c.beginPath(); c.moveTo(128, 190); c.bezierCurveTo(20, 110, 70, 50, 128, 96); c.bezierCurveTo(186, 50, 236, 110, 128, 190); c.fill() } tex.needsUpdate = true })
  }
  /** A drink arrived. */
  set minum(v: boolean) { this.mug.visible = v }
  /** Four spoonfuls, about nine seconds. */
  makan() { this.suap = 9; this.bowl.visible = this.spoon.visible = true }
  get kenyang() { return this.suap <= 0 }
  /** Somebody pressed something: the fingers move for a moment. */
  ketuk() { this.lively = Math.min(1.1, this.lively + 0.55) }
  /** Put everything where the screen rectangle says, in front of this camera. */
  place(dt: number, cam: THREE.PerspectiveCamera, r: Kotak, W: number, H: number) {
    this.t += dt; this.lively = Math.max(0, this.lively - dt); const u = (2 * JARAK * Math.tan((FOV * Math.PI) / 360)) / H, s = r.h * u, on = Math.min(1, this.lively * 2.4)
    this.group.position.copy(cam.position); this.group.quaternion.copy(cam.quaternion); this.front.position.set((r.x + r.w / 2 - W / 2) * u, -(r.y + r.h / 2 - H / 2) * u, -JARAK); this.front.scale.setScalar(s)
    const hand = (m: THREE.Mesh, side: number, p: number) => { const a = Math.sin(this.t * 15 + p) * on, b = Math.sin(this.t * 6.5 + p * 2) * on; m.position.set(side * 0.36 + b * 0.035, -0.535 + Math.max(0, a) * 0.035 + Math.sin(this.t * 1.5 + p) * 0.003, 0.4 + b * 0.02); m.rotation.set(-0.06 + a * 0.05, side * 0.2, 0) }; hand(this.right, 1, 0); hand(this.left, -1, 2.3)
    if (this.suap > 0) { this.suap -= dt; const k = (Math.max(0, this.suap) % 2.25) / 2.25, lift = Math.sin(Math.min(1, Math.max(0, (1 - k) * 1.5 - 0.35)) * Math.PI), m = this.right; m.position.set(0.86 - lift * 0.1, -0.33 + lift * 0.2, 0.62 - lift * 0.12); m.rotation.set(-0.42 + lift * 0.72, 0.32 + lift * 0.28, 0); if (this.suap <= 0) this.bowl.visible = this.spoon.visible = false }
    for (const [i, o] of this.steam.entries()) { const k = (this.t * 0.28 + i / 3) % 1; o.position.set(Math.sin(this.t + i * 2) * 0.03, 0.42 + k * 0.42, 0); o.scale.setScalar(0.12 + k * 0.22); (o.material as THREE.SpriteMaterial).opacity = 0.34 }
  }
  dispose() { this.dead = true; for (const o of this.own) o.dispose(); this.group.removeFromParent() }
}
/** Both hands around the phone. The phone itself is the real, usable one drawn on top; the thumbs are drawn with it. */
export class Genggam {
  group = new THREE.Group(); private own: THREE.BufferGeometry[] = []; private sides: THREE.Mesh[] = []; private t = 0; private naik = 0
  constructor(look: Look) {
    const skin = SKINS[look.skin] ?? SKINS[2], sleeve = look.topColor, dark = '#' + new THREE.Color(sleeve).multiplyScalar(0.84).getHexString()
    for (const side of [1, -1]) {
      const g = bake(() => { halus(side * 0.045, -0.13, -0.04, 0.085, 0.17, 0.07, skin); halus(side * 0.05, -0.02, -0.02, 0.055, 0.11, 0.055, skin); for (let k = 0; k < 4; k++) halus(side * 0.004, 0.1 - k * 0.068, -0.005, 0.036, 0.033, 0.036, skin)
        const arm = (key: string, r0: number, r1: number, a: number, b: number, c: string) => put(key, () => new THREE.LatheGeometry([[0, 0], [r0 * 0.75, 0], [r0, 0.02], [r1, 1]].map(q => new THREE.Vector2(q[0], q[1])), 28), c, new THREE.Matrix4().compose(new THREE.Vector3(side * (0.06 + a * 0.62), -0.22 - a * 0.78, -0.03 + a * 0.2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(side * 0.62, -0.78, 0.2).normalize()), new THREE.Vector3(1, b - a, 1))); arm('g1', 0.066, 0.074, 0, 0.2, skin); arm('g2', 0.098, 0.1, 0.12, 0.2, dark); arm('g3', 0.09, 0.15, 0.17, 1.2, sleeve) })
      const m = new THREE.Mesh(g, matte); m.frustumCulled = false; m.renderOrder = 11; this.own.push(g); this.sides.push(m); this.group.add(m)
    } this.sides[0].renderOrder = 10; this.sides[0].onBeforeRender = r => r.clearDepth()
  }
  place(dt: number, cam: THREE.PerspectiveCamera, r: Kotak, W: number, H: number) { this.t += dt; this.naik += (1 - this.naik) * (1 - Math.exp(-dt * 9)); const u = (2 * JARAK * Math.tan((FOV * Math.PI) / 360)) / H; this.group.quaternion.copy(cam.quaternion); this.group.position.copy(cam.position); for (const [i, m] of this.sides.entries()) { const s = i ? -1 : 1; m.scale.setScalar(r.h * u); m.position.set((r.x + r.w / 2 - W / 2 + s * r.w * 0.5) * u, (-(r.y + r.h / 2 - H / 2) - (1 - this.naik) * H * 0.5) * u + Math.sin(this.t * 1.4) * 0.0008, -JARAK) } }
  dispose() { for (const o of this.own) o.dispose(); this.group.removeFromParent() }
}
