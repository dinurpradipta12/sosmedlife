/** Billboards and posters around town, and the sign of whoever sponsors the cafe. */
import * as THREE from 'three'
import type { Environment } from '../core/schema'
import { compose, type Kind } from '../iklan/gambar'
import { adIn, count, loadPic, SLOTS, useSponsor, type Ad } from '../sponsor'
import { KAFE } from '../core/kafe'
import { bake, ball, box, cyl, slab } from './town/kit'
const FRAME: Record<string, { w: number; h: number; y: number }> = { baliho: { w: 2.3, h: 2.3 * 9 / 16, y: 1.72 }, poster: { w: 0.84, h: 1.12, y: 0.98 }, kafe: { w: 0.9, h: 0.9, y: 0 } }
/** Where the cafe sign goes: over its door in the alley, and on the wall inside. */
const CAFE: Record<string, { slot: string; x: number; y: number; z: number; s: number }> = { gang: { slot: 'kafe', x: 3.48, y: 3.4, z: -7.53, s: 1.12 }, cafe: { slot: 'kafe', x: -1.6, y: 1.62, z: -2.73, s: 1 },
  kota: { slot: 'kafe_kota', x: 13.6, y: 3.36, z: -3.54, s: 1.15 }, taman: { slot: 'kafe_taman', x: -2.4, y: 2.72, z: -3.8, s: 0.95 }, pantai: { slot: 'kafe_pantai', x: 17.45, y: 2.72, z: 6.27, s: 0.9 }, kafe_kota: { slot: 'kafe_kota', x: 4.25, y: 1.62, z: -3.13, s: 1.05 }, kafe_taman: { slot: 'kafe_taman', x: 4.25, y: 1.62, z: -3.13, s: 1.05 }, kafe_pantai: { slot: 'kafe_pantai', x: 4.25, y: 1.62, z: -3.13, s: 1.05 } }
/** The name over the door of each new cafe, sponsored or not. */
const NAMA: Record<string, [string, number, number, number, number, string]> = { kota: ['kafe_kota', 13.6, 2.36, -3.27, 2.5, '#4a4350'], taman: ['kafe_taman', -2.4, 2.2, -3.62, 2.0, '#6f8f5a'], pantai: ['kafe_pantai', 17.45, 2.22, 6.33, 2.3, '#5fa9b6'] }
const stand = (kind: string) => bake(() => { const f = FRAME[kind], b = f.y - f.h / 2
  if (kind === 'baliho') { for (const s of [-0.95, 0.95]) { cyl(s, 0, -0.03, 0.065, b + 0.2, '#6d6276'); cyl(s, 0, -0.03, 0.12, 0.1, '#4f4858') } box(0, b - 0.09, -0.03, f.w + 0.2, f.h + 0.18, 0.09, '#8a5a3c', 0.05); slab(0, f.y + f.h / 2 + 0.09, 0.02, f.w + 0.34, 0.07, 0.22, '#e98a5a'); for (const s of [-0.7, 0, 0.7]) { slab(s, f.y + f.h / 2 + 0.16, 0.12, 0.03, 0.03, 0.24, '#4f4858'); ball(s, f.y + f.h / 2 + 0.16, 0.25, 0.06, '#ffe39a') } }
  else if (kind === 'poster') { for (const s of [-0.34, 0.34]) slab(s, 0, 0, 0.07, b, 0.09, '#6d6276'); box(0, 0, 0, 0.9, 0.07, 0.26, '#4f4858', 0.03); box(0, b - 0.06, -0.02, f.w + 0.14, f.h + 0.14, 0.09, '#5b8f86', 0.05); slab(0, f.y + f.h / 2 + 0.07, 0.01, f.w + 0.24, 0.05, 0.2, '#fff6e2') }
  else { box(0, -f.h / 2 - 0.05, -0.045, f.w + 0.1, f.h + 0.1, 0.06, '#8a5a3c', 0.06) } })
export class Boards {
  private root = new THREE.Group(); private place = ''; private own: { dispose(): void }[] = []; private at: { slot: string; x: number; z: number }[] = []; private run = 0; private wood = new THREE.MeshLambertMaterial({ vertexColors: true }); private off: () => void
  constructor(scene: THREE.Object3D) { scene.add(this.root); this.off = useSponsor.subscribe((s, p) => { if (s.list !== p.list) this.build() }) }
  private env: Environment | null = null
  show(place: string, env: Environment) { this.place = place; this.env = env; this.build() }
  private clear() { for (const o of this.own) o.dispose(); this.own = []; this.root.clear(); this.at = [] }
  private build() {
    this.clear(); const run = ++this.run; if (!this.env) return
    for (const a of this.env.iklan ?? []) this.put(SLOTS.find(s => s.id === a.slot)!.kind, a.slot, adIn(a.slot), [a.x, 0, a.z], a.r, 1, run)
    const c = CAFE[this.place], ad = c ? adIn(c.slot) : null, n = NAMA[this.place]; if (n) this.nama(n, run); if (c && ad) this.put('kafe', c.slot, ad, [c.x, c.y, c.z], 0, c.s, run)
  }
  private nama([place, x, y, z, w, bg]: (typeof NAMA)[string], run: number) {
    const ad = adIn(KAFE[place].slot), text = ad?.rename ? ad.brand : KAFE[place].own, c = document.createElement('canvas'); c.width = 768; c.height = 140; const t = new THREE.CanvasTexture(c), g = new THREE.PlaneGeometry(w, (w * 140) / 768), mat = new THREE.MeshLambertMaterial({ map: t }), m = new THREE.Mesh(g, mat); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.position.set(x, y, z); this.root.add(m); this.own.push(t, g, mat)
    const draw = () => { if (run !== this.run) return; const k = c.getContext('2d')!; k.fillStyle = bg; k.fillRect(0, 0, 768, 140); k.strokeStyle = '#fff6e2'; k.lineWidth = 7; k.strokeRect(10, 10, 748, 120); k.fillStyle = '#fffaf0'; k.textAlign = 'center'; k.textBaseline = 'middle'; let n = 82; do { k.font = `600 ${n}px Fredoka, sans-serif`; n -= 3 } while (k.measureText(text).width > 690 && n > 20); k.fillText(text, 384, 74); t.needsUpdate = true }; draw(); void document.fonts?.load('600 82px Fredoka').then(draw, () => {})
  }
  private put(kind: Kind, slot: string, ad: Ad | null, [x, y, z]: [number, number, number], r: number, s: number, run: number) {
    const f = FRAME[kind], g = new THREE.Group(), geo = stand(kind), face = new THREE.PlaneGeometry(f.w, f.h), mat = new THREE.MeshLambertMaterial({ color: '#fff6e2' }), m = new THREE.Mesh(geo, this.wood), p = new THREE.Mesh(face, mat); m.castShadow = kind !== 'kafe'; m.receiveShadow = true; p.position.set(0, f.y, kind === 'baliho' ? 0.03 : 0.04); if (kind === 'kafe') p.position.z = 0.004; g.add(m, p); g.position.set(x, y, z); g.rotation.y = (r * Math.PI) / 180; g.scale.setScalar(s); this.root.add(g); this.own.push(geo, face, mat); this.at.push({ slot, x, z })
    void Promise.all([loadPic(ad), document.fonts?.load('600 40px Fredoka').catch(() => null)]).then(([img]) => { if (run !== this.run) return; const t = new THREE.CanvasTexture(compose(kind, img, ad ?? { bg: '#ffd45c', fit: 'pas' })); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; mat.map = t; mat.color.set('#ffffff'); mat.needsUpdate = true; this.own.push(t) })
  }
  /** A look counts when the player stands close enough to read it. */
  update(x: number, z: number) { for (const a of this.at) if (Math.hypot(a.x - x, a.z - z) < 4.2) count(adIn(a.slot), 'lihat') }
  dispose() { this.off(); this.clear(); this.wood.dispose(); this.root.removeFromParent() }
}
