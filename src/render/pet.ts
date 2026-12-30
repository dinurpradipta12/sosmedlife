/** Six little animals. Their skins are sculpted in assets-src/pets/sculpt.py: one continuous mesh each, bound to a few bones, with a paint recipe per vertex. They face +z. */
import * as THREE from 'three'
import { C } from '../core/content'
import { load, matte, toFloat } from './assets'
type BoneDef = [string, number, number, number, string | null]
interface Part { geo: THREE.BufferGeometry; at: THREE.Vector3 }
interface Skin { geo: THREE.BufferGeometry; bones: BoneDef[]; face: Partial<Record<'face' | 'body' | 'eyeL' | 'eyeR', Part>> }
const PINK = '#f2a9a4', ACCENT: Record<string, string> = { burung: '#f3a35f', kura: '#f4e6bb', kelinci: '#fffdf8' }
const skins = new Map<string, Promise<Skin>>()
/** Mixes the painted recipe with the chosen coat: belly, darker markings, pink skin, accent. */
function dress(kind: string, color: string): Promise<Skin> {
  const key = kind + ':' + color, had = skins.get(key); if (had) return had
  const p = load('pets').then(f => {
    const d = C.pets.kinds.find(k => k.id === kind) ?? C.pets.kinds[0], t = d.colors.find(c => c.id === color) ?? d.colors[0], col = (h: string) => new THREE.Color(h), a = col(t.a), b = col(t.b), hsl = { h: 0, s: 0, l: 0 }, dark = a.clone(); a.getHSL(hsl, THREE.SRGBColorSpace); dark.setHSL(hsl.h - 0.012, Math.min(1, hsl.s * 1.06), hsl.l * (hsl.l > 0.9 ? 0.9 : 0.8), THREE.SRGBColorSpace)
    if (kind === 'kura') dark.copy(b).multiplyScalar(0.55); const mix = [b, dark, col(PINK), col(ACCENT[kind] ?? t.b)], eye = t.e === '#4b3a35' ? null : col(t.e), c = new THREE.Color()
    const get = (name: string) => f.scene.getObjectByName(name) as THREE.Mesh | undefined
    const paint = (m: THREE.Mesh, skin: boolean) => {
      const s = m.geometry.getAttribute('color') as THREE.BufferAttribute, out = new Float32Array(s.count * 3)
      for (let i = 0; i < s.count; i++) {
        if (skin) { c.copy(a); for (let k = 0; k < 4; k++) { const w = s.getComponent(i, k); if (w > 0) c.lerp(mix[k], w) } }
        else { const w = s.getW(i); if (w > 0.7) c.copy(b); else { c.setRGB(s.getX(i), s.getY(i), s.getZ(i), THREE.SRGBColorSpace); if (w > 0.2 && w < 0.3) c.lerp(a, 0.35); else if (eye && w > 0.4) c.lerp(eye, Math.min(1, Math.max(0, (s.getX(i) - 0.17) / 0.22))) } }
        c.toArray(out, i * 3)
      }
      const g = new THREE.BufferGeometry(), q = m.geometry; g.setAttribute('position', q.getAttribute('position')); g.setAttribute('normal', toFloat(q.getAttribute('normal') as THREE.BufferAttribute)); g.setAttribute('color', new THREE.BufferAttribute(out, 3)); if (skin) { g.setAttribute('skinIndex', q.getAttribute('skinIndex')); g.setAttribute('skinWeight', q.getAttribute('skinWeight')) } g.setIndex(q.index); return g
    }
    const body = get(d.id)!, face: Skin['face'] = {}; for (const k of ['face', 'body', 'eyeL', 'eyeR'] as const) { const m = get(`${d.id}_${k}`); if (m) face[k] = { geo: paint(m, false), at: new THREE.Vector3(...(m.userData.center as [number, number, number])) } }
    return { geo: paint(body, true), bones: body.userData.bones as BoneDef[], face }
  })
  p.catch(() => skins.delete(key)); skins.set(key, p); return p
}
/** How each one gets around: hop height, step rate, and size in the world. */
const GAIT: Record<string, { hop: number; rate: number; size: number; fly?: number }> = { kucing: { hop: 0.012, rate: 13, size: 1.18 }, anjing: { hop: 0.02, rate: 12.5, size: 1.2 }, kelinci: { hop: 0.15, rate: 8.5, size: 1.2 }, hamster: { hop: 0.012, rate: 24, size: 1.35 }, burung: { hop: 0, rate: 26, size: 1.35, fly: 1.02 }, kura: { hop: 0.004, rate: 8, size: 1.15 } }
export class PetModel {
  readonly group = new THREE.Group(); private inner = new THREE.Group(); private p: Record<string, THREE.Object3D> = {}; private t = Math.random() * 9; private gait; private act = ''; private actT = 0; private air = 0; private go = 0; sad = false
  private lids: THREE.Object3D[] = []; private blink = 1 + Math.random() * 3; private dead = false
  constructor(readonly kind: string, color: string) { this.gait = GAIT[kind] ?? GAIT.kucing; this.group.add(this.inner); this.inner.scale.setScalar(this.gait.size); void dress(kind, color).then(s => { if (!this.dead) this.build(s) }).catch(() => { /* offline before the first visit: tried again next time */ }) }
  private build(s: Skin) {
    const at = new Map(s.bones.map(([n, x, y, z]) => [n, new THREE.Vector3(x, y, z)])), bones = s.bones.map(([n, , , , to]) => { const b = new THREE.Bone(); b.position.copy(at.get(n)!); if (to) b.position.sub(at.get(to)!); (to ? this.p[to] : this.inner).add(b); this.p[n] = b; return b })
    const m = new THREE.SkinnedMesh(s.geo, matte), hang = (k: 'face' | 'body', bone: string) => { const f = s.face[k]; if (!f) return; const x = new THREE.Mesh(f.geo, matte); x.position.copy(at.get(bone)!).negate(); this.p[bone].add(x) }
    m.castShadow = true; m.frustumCulled = false; m.bind(new THREE.Skeleton(bones, s.bones.map(([n]) => new THREE.Matrix4().makeTranslation(at.get(n)!.clone().negate()))), new THREE.Matrix4()); this.inner.add(m); hang('face', 'head'); hang('body', 'body')
    for (const k of ['eyeL', 'eyeR'] as const) { const f = s.face[k]!, h = new THREE.Group(), x = new THREE.Mesh(f.geo, matte); h.position.copy(f.at).sub(at.get('head')!); x.position.copy(f.at).negate(); h.add(x); this.p.head.add(h); this.lids.push(h) }
  }
  /** 'happy' bounces and wags, 'eat' lowers the head. */
  play(a: 'happy' | 'eat', secs = 1.6) { this.act = a; this.actT = secs }
  update(dt: number, speed: number) {
    if (!this.p.head) return; if ((this.blink -= dt) < -0.13) this.blink = 1.8 + Math.random() * 4; const lid = this.act === 'eat' ? 0.35 : this.blink < 0 ? 0.12 : this.sad ? 0.7 : 1; for (const l of this.lids) l.scale.y += (lid - l.scale.y) * Math.min(1, dt * 30)
    const G = this.gait, P = this.p, k = (this.go += (Math.min(1, speed / 0.5) - this.go) * Math.min(1, dt * 9)), wild = this.act === 'happy' ? 1 : 0; this.t += dt * (0.6 + Math.min(2.2, speed) * 0.45 * k); if (this.actT > 0 && (this.actT -= dt) <= 0) this.act = ''; const T = this.t, s = Math.sin(T * G.rate), idle = Math.sin(performance.now() / 420 + this.group.id)
    if (G.fly) { const up = k > 0.2 || wild ? 1 : 0; this.air += (up - this.air) * Math.min(1, dt * 4); const f = this.air; this.inner.position.y = f * (G.fly + Math.sin(performance.now() / 300) * 0.05); const w = f > 0.15 ? 0.9 + Math.sin(performance.now() / 28) * 0.95 : 0.06; P.wingL.rotation.z = -w; P.wingR.rotation.z = w; this.inner.rotation.x = f * 0.28 * k; P.fl.rotation.x = P.fr.rotation.x = f * 0.9 }
    else { const hop = G.hop > 0.1; this.inner.position.y = (hop ? Math.abs(Math.sin(T * G.rate * 0.5)) : Math.abs(s)) * G.hop * k + wild * Math.abs(Math.sin(performance.now() / 95)) * 0.07; const a = hop ? 0.9 : 0.62; if (hop) { const h = Math.cos(T * G.rate * 0.5) * a * k; P.fl.rotation.x = P.fr.rotation.x = -h; P.bl.rotation.x = P.br.rotation.x = h; this.inner.rotation.x = -Math.cos(T * G.rate * 0.5) * 0.16 * k } else { P.fl.rotation.x = P.br.rotation.x = s * a * k; P.fr.rotation.x = P.bl.rotation.x = -s * a * k } }
    if (P.tail) { const wag = this.kind === 'anjing' ? Math.sin(performance.now() / (wild || k > 0.3 ? 55 : 130)) * (this.sad ? 0.05 : 0.55) : this.kind === 'kucing' ? Math.sin(performance.now() / 520) * 0.4 : 0; P.tail.rotation.z = wag; if (P.tail2) { P.tail2.rotation.z = wag * 0.7; if (P.tail3) { P.tail3.rotation.z = Math.sin(performance.now() / 520 - 0.9) * 0.5; P.tail3.rotation.x = Math.sin(performance.now() / 830) * 0.15 } } if (this.kind === 'kucing') P.tail.rotation.x = k * -0.35 }
    if (P.earL) { const flop = this.kind === 'anjing' ? s * 0.12 * k : this.kind === 'kelinci' ? -k * 0.5 + idle * 0.05 - (this.sad ? 0.9 : 0) : (this.sad ? -0.4 : 0) + (idle > 0.97 ? 0.2 : 0); if (this.kind === 'anjing') { P.earL.rotation.z = -0.12 - flop; P.earR.rotation.z = 0.12 + flop } else { P.earL.rotation.x = P.earR.rotation.x = flop; P.earL.rotation.z = 0.13; P.earR.rotation.z = -0.13 } }
    P.head.rotation.x += ((this.act === 'eat' ? 0.75 + Math.sin(performance.now() / 80) * 0.14 : this.sad ? 0.32 : idle * 0.035) - P.head.rotation.x) * Math.min(1, dt * 8); P.head.rotation.y += ((k > 0.2 ? 0 : Math.sin(performance.now() / 1700 + this.group.id) * 0.35) - P.head.rotation.y) * Math.min(1, dt * 3); P.head.rotation.z = wild * Math.sin(performance.now() / 160) * 0.18
  }
  dispose() { this.dead = true; this.group.removeFromParent(); this.group.traverse(o => { if ((o as THREE.SkinnedMesh).isSkinnedMesh) (o as THREE.SkinnedMesh).skeleton.dispose() }) }
}
