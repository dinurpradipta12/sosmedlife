import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { C } from '../core/content'
import type { Look } from '../core/schema'
import { matte, props } from './assets'
import { Character } from './character'
import type { Mood } from './face'
import { TOWN } from './town/town'
import { ball, bake, box, cyl, slab, TRIM } from './town/kit'
export type Act = 'wisuda' | 'kereta' | 'bus' | 'kos'
export const inGown = (l: Look): Look => ({ ...l, hat: 'toga', hatColor: '#35344d', over: 'toga', overColor: '#35344d', top: 'tee', bottom: 'slacks', bag: 'none', neck: 'none', hand: undefined })
export const packed = (l: Look): Look => ({ ...l, bag: 'backpack', bagColor: l.bagColor ?? '#c98a5a', over: undefined, hand: undefined })
const COL = ['#f08a7e', '#f6cf5c', '#8fc3b4', '#b79ad0', '#8fb9d0', '#fff6e6']
export const hall = () => {
  slab(0, -0.3, -6, 60, 0.3, 40, '#c4dd9e'); box(0, 0, -1.6, 9.5, 0.34, 4.6, '#f3e3c8', 0.06); box(0, 0.34, -1.6, 9.1, 0.02, 4.2, '#c9605a', 0.01); box(0, -0.02, 1.05, 4.2, 0.17, 0.9, '#ead6b6', 0.05)
  for (const s of [-1, 1]) { cyl(s * 4.2, 0.34, -3.3, 0.16, 3.6, TRIM); for (let k = 0; k < 15; k++) ball(s * (4.2 - k * 0.08) + Math.sin(k * 2.1) * 0.13, 0.5 + k * 0.25, -3.1 + Math.cos(k * 1.7) * 0.14, 0.2, COL[k % 5]) }
  for (let k = 0; k <= 26; k++) { const a = Math.PI * (k / 26); ball(Math.cos(a) * 3.05, 4.0 + Math.sin(a) * 0.9, -3.15 + Math.sin(k * 1.9) * 0.1, 0.2, COL[k % 5]) }
  box(0, 0.34, -3.75, 8.2, 3.5, 0.12, '#46466b', 0.04); box(0, 2.3, -3.66, 4.6, 0.95, 0.06, '#f6cf5c', 0.05); box(0, 2.38, -3.62, 4.4, 0.79, 0.05, '#fff6e6', 0.04)
  
  for (const s of [-1, 1]) { box(s * 3.3, 0.34, -2.9, 0.5, 0.42, 0.5, '#c98a4f', 0.05); for (let k = 0; k < 6; k++) ball(s * 3.3 + Math.sin(k) * 0.16, 0.92 + (k % 3) * 0.1, -2.9 + Math.cos(k) * 0.16, 0.13, k % 2 ? '#f7b3c2' : '#fff6e6') }
}
/** Side of a coach with open windows, so whoever sits inside can be seen. */
const coach = (train: boolean) => () => {
  const c = train ? '#5f8f8a' : '#f0a35a', c2 = train ? '#f6e6c8' : '#fff0d8', L = 12.6
  box(0, 0.36, 0.72, L, 0.5, 0.12, c, 0.05); box(0, 0.42, -0.95, L, 0.72, 0.1, c2, 0.03); box(0, 2.2, -0.95, L, 0.3, 0.1, c2, 0.03); box(0, 0.36, -0.1, L, 0.1, 1.75, '#a07a5a', 0.02); box(0, 2.38, -0.1, L, 0.42, 1.95, c, 0.16); slab(0, 0.66, 0.795, L, 0.07, 0.02, c2)
  for (let k = 0; k <= 5; k++) { box(-6.1 + k * 2.44, 0.8, 0.72, 0.16, 1.64, 0.12, c, 0.04); box(-6.1 + k * 2.44, 1.1, -0.95, 0.22, 1.15, 0.1, c2, 0.03) } for (let k = 0; k < 5; k++) { const x = -4.88 + k * 2.44; slab(x, 1.12, -0.9, 2.24, 0.05, 0.14, TRIM); for (const s of [-1, 1]) box(x + s * 0.95, 1.35, -0.86, 0.26, 0.88, 0.04, train ? '#d98f7a' : '#8fb9d0', 0.04) }
  for (const x of [-4.4, -2, 0.4, 2.8, 5.2]) { box(x - 0.42, 0.46, -0.2, 0.16, 1.05, 0.72, '#7a5a86', 0.07); box(x, 0.46, -0.2, 0.86, 0.3, 0.72, '#8f6d9c', 0.08) }
  for (const x of train ? [-5, -4, -0.6, 0.6, 4, 5] : [-4.1, 4.1]) { const r = train ? 0.32 : 0.48; cyl(x, r - 0.02, 0.6, 0.01, 0.01, c); ball(x, r, 0.66, r, '#4a4350', 1, 1, 0.34); ball(x, r, 0.8, r * 0.45, '#d8cfc4', 1, 1, 0.3) }
  if (train) { box(0, 0.06, 0.2, 30, 0.06, 0.12, '#8a7d84', 0.01) }
}
const field = () => { for (let k = 0; k < 9; k++) slab(0, 0, -k * 1.7, 24, 0.1, 1.5, k % 2 ? '#a9cf74' : '#c2dc86'); for (let k = 0; k < 7; k++) { const x = -10.5 + k * 3.3, z = -2 - ((k * 5) % 9); cyl(x, 0, z, 0.09, 1.1, '#8a6242'); ball(x, 1.5, z, 0.75, k % 3 ? '#7fae5c' : '#94bd62', 0.95) } box(4, 0.1, -8, 1.9, 1.1, 1.5, '#f6e3c4', 0.05); box(4, 1.15, -8, 2.3, 0.5, 1.9, '#d9825f', 0.2) }
const hills = () => { for (let k = 0; k < 7; k++) ball(-15 + k * 5, -1.5, -((k * 3) % 5), 4.2, k % 2 ? '#a7cfa6' : '#97c49c', 0.75 + (k % 3) * 0.13, 1.25) }
const city = () => { const c = ['#e9dfe6', '#dfe6ec', '#f2e4d8', '#dce9e6']; for (let k = 0; k < 9; k++) { const x = -12 + k * 3, h = 4 + ((k * 7) % 6); box(x, 0, -((k * 3) % 4), 2.5, h, 2.2, c[k % 4], 0.12); for (let f = 0; f < h - 1; f++) slab(x, 0.8 + f, -((k * 3) % 4) + 1.12, 1.9, 0.42, 0.04, '#b9d0da') } }
const near = () => { for (let k = 0; k < 12; k++) { const x = -11 + k * 2; ball(x, 0.1, (k % 3) * 0.2, 0.42, k % 2 ? '#8dba62' : '#a5cb70', 0.7, 1.4) } }
const geos = new Map<string, THREE.BufferGeometry>(), G = (id: string, f: () => void) => geos.get(id) ?? geos.set(id, bake(f)).get(id)!
interface Man { c: Character; plan?: [string, number, Mood][]; next: number; k: number }
class World {
  root = new THREE.Group(); men: Man[] = []; belts: { o: THREE.Object3D[]; v: number; w: number }[] = []; coach: THREE.Object3D | null = null; bits: THREE.InstancedMesh | null = null; t = 0; dead = false; own: THREE.Material[] = []; ready = false; houses: THREE.Object3D[] = []; mom: Man | null = null; pick = 1; eye = new THREE.Vector3(); at = new THREE.Vector3()
  put(g: THREE.BufferGeometry, x: number, y: number, z: number, r = 0, s = 1, to: THREE.Object3D = this.root) { const m = new THREE.Mesh(g, matte); m.position.set(x, y, z); m.rotation.y = r; m.scale.setScalar(s); to.add(m); return m }
  async man(look: Look, x: number, y: number, z: number, r: number, clip: string, plan?: Man['plan']) { const c = new Character(), m: Man = { c, plan, next: plan ? 0.4 + Math.random() : 1e9, k: 0 }; await c.setLook(look); if (this.dead) { c.dispose(); return m } c.play(clip, 0); c.group.position.set(x, y, z); c.group.rotation.y = r; this.root.add(c.group); this.men.push(m); return m }
  async build(act: Act, me: Look) {
    const P = await props(); if (this.dead) return
    if (act === 'wisuda') {
      this.put(G('hall', hall), 0, 0, 0); for (const [x, z, s] of [[-7, -5, 1.2], [7.2, -5.4, 1.25], [-9.5, -2, 1], [9.6, -2.4, 1]]) this.put(P.get('tree_pink')!, x, 0, z, x, s); const party: Man['plan'] = [['cheer', 2, 'happy'], ['idle', 1.6, 'happy'], ['wave', 2.2, 'wink'], ['happy', 2, 'happy']]
      await this.man(inGown(me), 0, 0.36, 0, 0, 'cheer', party); await Promise.all([this.man(inGown(C.npcs.find(n => n.id === 'raka')!.look), -1.35, 0.36, -0.5, 0.2, 'happy', [['happy', 2, 'happy'], ['idle', 2, 'happy'], ['thumbsUp', 1.9, 'happy']]), this.man(inGown(C.npcs.find(n => n.id === 'yusuf')!.look), 1.4, 0.36, -0.6, -0.2, 'wave', [['wave', 2.2, 'happy'], ['cheer', 2, 'happy'], ['idle', 2.4, 'neutral']]), this.man(inGown(C.npcs.find(n => n.id === 'maya')!.look), 2.7, 0.36, -1.3, -0.35, 'cheer', [['cheer', 2, 'happy'], ['idle', 2, 'happy']]), this.man({ ...(C.looks.Ibu as Look), hand: undefined }, -2.75, 0.36, -0.9, 0.45, 'happy', [['idle', 2, 'happy'], ['happy', 2, 'happy'], ['listen', 2, 'happy']])])
      const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 180; const x = cv.getContext('2d')!; x.textAlign = 'center'; x.fillStyle = '#46466b'; x.font = "600 84px Fredoka, sans-serif"; x.fillText('Selamat, Wisudawan!', 512, 88); x.fillStyle = '#b8743a'; x.font = "600 44px Fredoka, sans-serif"; x.fillText('Universitas Nayanika, Angkatan 2026', 512, 150); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.3, 0.756), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); sign.position.set(0, 2.775, -3.56); this.own.push(sign.material); this.root.add(sign)
      const g = new THREE.PlaneGeometry(0.07, 0.045), m = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); this.own.push(m); this.bits = new THREE.InstancedMesh(g, m, 130); this.bits.frustumCulled = false; for (let i = 0; i < 130; i++) this.bits.setColorAt(i, new THREE.Color(COL[i % 5])); this.root.add(this.bits)
    } else if (act === 'kos') {
      const S = new THREE.Mesh(new THREE.PlaneGeometry(80, 50).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#c4dd9e' })); S.position.y = -0.02; this.own.push(S.material); this.root.add(S); const R = new THREE.Mesh(new THREE.PlaneGeometry(80, 9).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#e6d6bd' })); R.position.set(0, 0, 3.1); this.own.push(R.material); this.root.add(R)
      C.kos.houses.filter(h => !h.level).forEach((h, k) => { const g = P.get(h.house) ?? G(h.house, TOWN[h.house]), big = h.house === 'kos_anggrek', b = new THREE.Box3().setFromBufferAttribute(g.getAttribute('position') as THREE.BufferAttribute), s = (big ? 6.7 : 4.6) / Math.max(b.max.x - b.min.x, 0.1); this.houses.push(this.put(g, (k - 1) * 8.4 + (big ? 0.7 : 0), 0, (big ? -5 : -4.6) - (b.max.z * s) * 0.25, 0, s)); const x = (k - 1) * 8.4; for (const [n, dx, dz, sc] of [['mailbox_red', 1.75, -1.35, 1], ['pot_plants', -1.8, -1.5, 1], ['lamp_lantern', 4.2, -1.7, 0.85], [['tree_green', 'mango_tree', 'tree_pink'][k], -3.9, -3.4, 0.95], ['hydrangea', 2.6, -1.8, 1]] as [string, number, number, number][]) { const q = P.get(n); if (q) this.put(q, x + (big ? 0.7 + dx * 1.08 : dx), 0, dz, 0, sc) } })
      await this.man(packed(me), 0.55, 0, 0.2, 0.25, 'idle')
    } else {
      const flat = new THREE.MeshLambertMaterial({ color: '#b9dc93' }); this.own.push(flat); const f = new THREE.Mesh(new THREE.PlaneGeometry(120, 60).rotateX(-Math.PI / 2), flat); f.position.set(0, -0.03, -20); this.root.add(f); const road = new THREE.Mesh(new THREE.PlaneGeometry(120, 3.6).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: act === 'bus' ? '#a9a0a8' : '#cdbda8' })); road.position.set(0, -0.01, 0.2); this.own.push(road.material); this.root.add(road)
      const belt = (g: THREE.BufferGeometry, w: number, n: number, z: number, v: number, y = 0, s = 1) => { const o = [...Array(n)].map((_, i) => this.put(g, (i - (n - 1) / 2) * w, y, z, 0, s)); this.belts.push({ o, v, w }); return o }
      belt(G('hills', hills), 34, 3, -26, 0.7); belt(G('field', field), 24, 3, -4.2, 4.2); belt(G('near', near), 24, 3, 2.35, 9, -0.1, 0.8); const c = belt(G('city', city), 27, 3, -20, 1.1); c.forEach(o => { o.position.y = -12 }); this.coach = new THREE.Group(); this.root.add(this.coach); this.put(G('coach' + act, coach(act === 'kereta')), 0, 0, 0, 0, 1, this.coach)
      const sit = async (l: Look, x: number, r: number, mood: Mood) => { const m = await this.man({ ...l, hand: undefined, bag: 'none' }, x, 0.46, -0.15, r, 'seatedIdle'); m.c.mood = mood; m.c.lookAt = new THREE.Vector3(1.5, 1.6, 6); this.coach!.add(m.c.group) }
      await sit(me, 0.42, 0.62, 'happy'); await Promise.all([sit(C.npcs.find(n => n.id === 'dion')!.look, -1.98, 1.2, 'closed' as Mood), sit(C.npcs.find(n => n.id === 'nenek')!.look, 2.82, 0.7, 'happy'), sit(C.npcs.find(n => n.id === 'karel')!.look, 5.22, 1.1, 'neutral')])
    }
    this.ready = true
  }
  async greet(i: number) { const h = C.kos.houses[i]; if (this.mom) { this.mom.c.dispose(); this.men = this.men.filter(m => m !== this.mom) } const x = (i - 1) * 8.4, m = await this.man(C.looks[h.mom.look] as Look, x - 0.55, 0, -0.35, 0.55, 'wave', [['talk', 2.6, 'happy'], ['listen', 3, 'happy']]); m.next = 1.8; this.mom = m }
  update(dt: number, cam: THREE.PerspectiveCamera, aspect: number, act: Act, pick: number | null, progress: number, calm: boolean) {
    this.t += dt; const t = this.t, tall = aspect < 1.05
    for (const m of this.men) { if (m.plan && (m.next -= dt) < 0) { const [a, d, f] = m.plan[m.k++ % m.plan.length]; m.c.play(a, 0.25); m.c.mood = f; m.next = d } m.c.update(calm ? dt * 0.4 : dt) }
    let ex = 0, ey = 1.7, ez = 7, lx = 0, ly = 1.3
    if (act === 'wisuda') { const k = calm ? 0 : 1; ex = Math.sin(t * 0.2) * 0.7 * k; ey = 1.75; ez = (tall ? 9.5 : 7.2) - Math.min(1.2, t * 0.14) * k; ly = tall ? 1.2 : 1.05 }
    else if (act === 'kos') { const i = pick ?? 1, x = (i - 1) * 8.4, me = this.men[0]; ex = pick === null ? (tall ? 0.4 : -1.8) : x + 0.35; ez = pick === null ? (tall ? 27 : 18) : this.mom ? 5.6 : tall ? 13 : i === 2 ? 10.4 : 9.4; ey = pick === null ? 4.4 : this.mom ? 1.9 : 2.3; lx = pick === null ? (tall ? 0.4 : -1.8) : this.mom ? x : x + 0.35; ly = pick === null ? 1.7 : this.mom ? 0.95 : tall ? 0.9 : i === 2 ? 1.75 : 1.55
      if (me) { const tx = (pick === null ? 0 : x) + 0.55, d = tx - me.c.group.position.x; if (Math.abs(d) > 0.05) { me.c.play('run'); me.c.group.position.x += Math.sign(d) * Math.min(Math.abs(d), dt * 5.5); me.c.group.rotation.y = Math.sign(d) * 1.5 } else { me.c.play(this.mom ? 'listen' : 'idle'); me.c.group.rotation.y += ((this.mom ? -1.0 : 0.25) - me.c.group.rotation.y) * Math.min(1, dt * 8) } } }
    else { ex = 0.9; ey = 1.95; ez = tall ? 8.4 : 6.1; lx = 0.5; ly = tall ? 1.1 : 1.22; if (!calm) for (const b of this.belts) for (const o of b.o) { o.position.x -= b.v * dt; if (o.position.x < -b.w * 1.5) o.position.x += b.w * b.o.length } const rise = Math.max(0, Math.min(1, (progress - 0.45) * 2)); this.belts[3]?.o.forEach(o => { o.position.y += ((-12 + rise * 12) - o.position.y) * Math.min(1, dt * 0.9) }); if (this.coach && !calm) { this.coach.position.y = Math.abs(Math.sin(t * (act === 'kereta' ? 5 : 8))) * 0.018; this.coach.rotation.z = Math.sin(t * 1.3) * 0.003 } }
    const k = this.eye.lengthSq() ? 1 - Math.exp(-dt * 3.2) : 1; this.eye.lerp(new THREE.Vector3(ex, ey, ez), k); this.at.lerp(new THREE.Vector3(lx, ly, act === 'kos' && pick === null ? -4 : 0), k); cam.position.copy(this.eye); cam.lookAt(this.at)
    if (this.bits) { const d = new THREE.Object3D(); for (let i = 0; i < this.bits.count; i++) { const v = 0.6 + (i % 7) * 0.09, u = (t * v * (calm ? 0.2 : 1) + i * 0.37) % 5; d.position.set(((i * 1.73) % 9) - 4.5 + Math.sin(t + i) * 0.25, 5 - u, ((i * 0.91) % 5) - 1.6); d.rotation.set(t * 2.4 + i, t * 1.7 + i * 2, i); d.updateMatrix(); this.bits.setMatrixAt(i, d.matrix) } this.bits.instanceMatrix.needsUpdate = true }
  }
  dispose() { this.dead = true; this.men.forEach(m => m.c.dispose()); this.own.forEach(m => m.dispose()); this.bits?.geometry.dispose() }
}
function Run({ act, look, pick, mom, progress, calm, onReady }: Props) {
  const w = useMemo(() => new World(), [act]), key = JSON.stringify(look), said = useRef(false) // eslint-disable-line
  useEffect(() => { said.current = false; void w.build(act, look); return () => w.dispose() }, [w, key]) // eslint-disable-line
  useEffect(() => { if (mom !== null) void w.greet(mom); else if (w.mom) { w.mom.c.dispose(); w.men = w.men.filter(m => m !== w.mom); w.mom = null } }, [mom, w])
  useFrame(({ size, camera }, dt) => { w.update(Math.min(dt, 0.06), camera as THREE.PerspectiveCamera, size.width / size.height, act, pick, progress, calm); if (w.ready && !said.current) { said.current = true; onReady() } })
  return <primitive object={w.root} />
}
interface Props { act: Act; look: Look; pick: number | null; mom: number | null; progress: number; calm: boolean; onReady: () => void }
export default function PrologScene(p: Props) {
  const sky = p.act === 'wisuda' ? '#d6ecf5' : '#cfe9f3'
  return <Canvas className="prolog-3d" dpr={[1, 1.5]} camera={{ fov: 32, near: 0.2, far: 90 }} gl={{ antialias: true }} onCreated={s => { s.gl.toneMapping = THREE.NoToneMapping }}><color attach="background" args={[sky]} /><fog attach="fog" args={[sky, 14, 62]} /><hemisphereLight args={['#fffaf4', '#eccdb0', 2.25]} /><directionalLight position={[-3, 7, 8]} intensity={1.5} color="#fff0d8" /><Run {...p} /></Canvas>
}
