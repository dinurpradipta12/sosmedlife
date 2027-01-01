/** The bike race in 3D: riders are the game's own people, the park rolls past in repeating stretches. */
import { Canvas, useFrame } from '@react-three/fiber'
import { memo, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import * as R from '../core/balap'
import { C } from '../core/content'
import type { Look } from '../core/schema'
import { matte } from './assets'
import { Character } from './character'
import type { Mood } from './face'
import { at, bake, ball, box, cone, cyl, slab, TRIM } from './town/kit'
import { bicycle } from './town/petshop'
import { need } from './world'
const CH = 36, N = 5, ROAD = 5.6
const ground = (k: number) => () => {
  slab(0, -0.12, 0, 60, 0.1, CH, k % 2 ? '#b3d98a' : '#abd381'); slab(0, -0.05, 0, ROAD + 0.5, 0.05, CH, '#d9b98a'); slab(0, -0.03, 0, ROAD, 0.05, CH, '#ecd3a5')
  for (const x of [-R.LANE / 2, R.LANE / 2]) for (let i = 0; i < 9; i++) slab(x, 0.02, -CH / 2 + 2 + i * 4, 0.09, 0.012, 1.7, '#fff6e2')
  for (const s of [-1, 1]) for (let i = 0; i < 18; i++) ball(s * (ROAD / 2 + 0.12), 0.02, -CH / 2 + 1 + i * 2, 0.13, i % 3 ? '#cfc3b8' : '#fff6e6', 0.7)
}
const DECOR: [string, number, number, number, number?][][] = [
  [['tree_pink', -5.2, -13, 0], ['tree_green', 5.4, -14, 30], ['lamp_globe', -3.7, -8, 0], ['bench_wood', 4.1, -6, -90], ['bush_pink', -4.3, -3, 0], ['tree_green', -7, 1, 60], ['tree_autumn', 6, 0, 0], ['flower_pink', 3.6, 3, 0], ['lamp_globe', 3.7, 8, 0], ['picnic', -5.6, 8, 20], ['tree_pine', -8, 13, 0], ['tree_pink', 5.6, 13, 80]],
  [['player_house_bare', -9, -9, 90], ['tree_orange', 5.2, -12, 0], ['mailbox_red', -4, -5, 90], ['lamp_lantern', 3.7, -8, 0], ['cart_icecream', 5, -1, -90], ['sunflowers', -3.8, 0, 0], ['bush_white', 4.2, 4, 0], ['content_shop_bare', -9, 6, 90], ['lamp_lantern', -3.7, 8, 0], ['tree_green', 6.2, 11, 40], ['tulips', -3.9, 13, 90]],
  [['tree_apple', -5.4, -13, 0], ['cafe_house_bare', 9.4, -8, -90], ['hydrangea', 3.8, -3, 0], ['lamp_globe', -3.7, -6, 0], ['swing', -5.6, -1, 90], ['tree_pink', 6.4, 2, 0], ['bush_yellow', -4.2, 5, 0], ['cart_tea', 5, 8, -90], ['tree_green', -6, 11, 70], ['lamp_globe', 3.7, 13, 0], ['rock_moss', -4.4, 15, 0]]]
const THING: Record<R.Kind, () => void> = {
  batu: () => { ball(0, 0.24, 0, 0.42, '#b9b0ae', 0.85, 1.15, 0.95); ball(-0.36, 0.14, 0.1, 0.22, '#a9a0a0', 0.85); ball(0.05, 0.5, 0, 0.25, '#8cc152', 0.5) },
  tong: () => { for (const x of [-0.32, 0.32]) at(x, 0, 0, 0, () => { box(0, 0, 0, 0.46, 0.06, 0.46, '#d9632f', 0.03); cone(0, 0.05, 0, 0.19, 0.7, '#f07a3c', 14); cyl(0, 0.24, 0, 0.145, 0.13, TRIM, 0.11, 14) }) },
  genangan: () => { ball(0, 0.0, 0, 0.72, '#8fcbe0', 0.045, 1, 0.75); ball(0.12, 0.022, -0.1, 0.36, '#c4e8f2', 0.04, 1.1, 0.6) },
  teh: () => { cyl(0, 0, 0, 0.17, 0.5, '#e8a04a', 0.23, 16); cyl(0, 0.44, 0, 0.235, 0.05, '#fff6e6', 0.235, 16); ball(-0.07, 0.52, 0.03, 0.08, '#e6f6fb'); ball(0.08, 0.53, -0.04, 0.07, '#e6f6fb'); cyl(0.06, 0.4, 0, 0.022, 0.42, '#ef6f63', 0.022, 8) }
}
const arch = (goal: boolean) => () => { for (const s of [-1, 1]) { cyl(s * 3.1, 0, 0, 0.13, 3.5, goal ? '#ef6f63' : '#8f78b8', 0.13, 12); ball(s * 3.1, 3.6, 0, 0.2, '#ffd766') } box(0, 2.75, 0, 6.3, 0.75, 0.14, goal ? '#ef6f63' : '#8f78b8', 0.1); for (let r = 0; r < 2; r++) for (let k = 0; k < 14; k++) if ((r + k) % 2) slab(-2.8 + k * 0.43, 2.88 + r * 0.24, 0.08, 0.41, 0.23, 0.02, '#fffaf0'); if (goal) for (let r = 0; r < 2; r++) for (let k = 0; k < 13; k++) slab(-2.58 + k * 0.43, 0.022, -0.25 + r * 0.4, 0.42, 0.01, 0.4, (r + k) % 2 ? '#40322f' : '#fffaf0') }
const solo = (g: THREE.BufferGeometry) => { const o = g.index ? g.toNonIndexed() : g.clone(); for (const n of Object.keys(o.attributes)) if (!['position', 'normal', 'color'].includes(n)) o.deleteAttribute(n); return o }
/** The crank: two arms and two pedals around the bottom bracket, turning with the speed of the bike. */
const AS = { y: 0.4, z: 0.02, r: 0.1, x: 0.13 }, engkol = () => { cyl(0, -0.055, 0, 0.055, 0.11, '#57505c', 0.055, 14); for (const s of [-1, 1]) { box(s * 0.07, s > 0 ? 0 : -AS.r, 0, 0.025, AS.r, 0.03, '#57505c', 0.008); box(s * AS.x, s * AS.r - 0.012, 0, 0.11, 0.024, 0.075, '#3f3a44', 0.008) } }
interface Man { g: THREE.Group; tilt: THREE.Group; c: Character; hands: [THREE.Vector3, THREE.Vector3]; lean: number; engkol: THREE.Group; kaki: [THREE.Vector3, THREE.Vector3]; putar: number }
class World {
  root = new THREE.Group(); private chunks: THREE.Mesh[] = []; private geos: THREE.BufferGeometry[] = []; private things: { o: THREE.Mesh; t: R.Thing }[] = []; private men: Man[] = []; private gates: [THREE.Mesh, number][] = []; ready = false; dead = false; private t = 0; private eye = new THREE.Vector3(0, 3.4, 6); private wind: THREE.InstancedMesh; private cheer = false
  constructor() { this.wind = new THREE.InstancedMesh(new THREE.BoxGeometry(0.02, 0.02, 1.3), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.75 }), 26); this.wind.frustumCulled = false; this.wind.visible = false; this.root.add(this.wind) }
  async build(r: R.Race, look: Look) {
    const P = await need([...new Set(DECOR.flat().map(d => d[0]))]); if (this.dead) return
    this.geos = DECOR.map((d, k) => { const parts = [solo(bake(ground(k))), ...d.filter(x => P.has(x[0])).map(([id, x, z, ry, s = 1]) => solo(P.get(id)!).applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (ry * Math.PI) / 180), new THREE.Vector3(s, s, s))))], g = mergeGeometries(parts)!; parts.forEach(p => p.dispose()); return g })
    for (let i = 0; i < N; i++) { const m = new THREE.Mesh(this.geos[0], matte); m.receiveShadow = true; this.chunks.push(m); this.root.add(m) }
    const tg = Object.fromEntries(Object.entries(THING).map(([k, f]) => [k, bake(f)])) as Record<R.Kind, THREE.BufferGeometry>; for (const t of r.things) { const o = new THREE.Mesh(tg[t.kind], matte); o.castShadow = t.kind !== 'genangan'; o.visible = false; this.root.add(o); this.things.push({ o, t }) }
    for (const [goal, s] of [[false, 2.4], [true, R.LEN]] as const) { const m = new THREE.Mesh(bake(arch(goal)), matte); this.gates.push([m, s]); this.root.add(m) }
    const who = (id: string) => C.npcs.find(n => n.id === id)!.look as Look; await Promise.all(([[look, '#ef8a7e'], [who('kevin'), '#6f9fd0'], [who('sinta'), '#b79ad0'], [who('arga'), '#8cc152']] as [Look, string][]).map(async ([l, col], i) => { const c = new Character(); await c.setLook({ ...l, hand: undefined, bag: 'none', cane: undefined }); if (this.dead) { c.dispose(); return } const g = new THREE.Group(), tilt = new THREE.Group(), b = new THREE.Mesh(bake(() => bicycle(col)), matte); b.rotation.y = Math.PI / 2; b.castShadow = true; tilt.add(b); c.play('seatedIdle', 0); c.group.position.set(0, 0.45, 0.2); c.group.rotation.y = Math.PI; tilt.add(c.group); const ek = new THREE.Group(); ek.position.set(0, AS.y, AS.z); const em = new THREE.Mesh(bake(engkol), matte); em.castShadow = true; ek.add(em); tilt.add(ek); g.add(tilt); this.root.add(g); this.men[i] = { g, tilt, c, hands: [new THREE.Vector3(), new THREE.Vector3()], lean: 0, engkol: ek, kaki: [new THREE.Vector3(), new THREE.Vector3()], putar: i * 1.3 } }))
    if (!this.dead) this.ready = true
  }
  update(r: R.Race, dt: number, cam: THREE.PerspectiveCamera, calm: boolean) {
    if (!this.ready) return; this.t += dt; const s = r.me.s, base = Math.floor(s / CH), tall = cam.aspect < 1
    this.chunks.forEach((m, j) => { const k = base - 1 + j; m.geometry = this.geos[((k % 3) + 3) % 3]; m.position.z = -(k * CH + CH / 2 - s) })
    for (const { o, t } of this.things) { const d = t.s - s, on = d > -7 && d < 95 && !(t.hit && (t.kind === 'teh' || d < -0.2)); o.visible = on; if (!on) continue; o.position.set(t.lane * R.LANE, t.kind === 'teh' ? 0.45 + Math.sin(this.t * 4 + t.s) * 0.08 : 0, -d); if (t.kind === 'teh') o.rotation.y = this.t * 2.5; else if (t.hit && t.kind !== 'genangan') { o.rotation.z += dt * 5; o.position.y = 0.2 } }
    for (const [m, at] of this.gates) { m.position.z = -(at - s); m.visible = at - s > -8 && at - s < 95 }
    const all = [r.me, ...r.foes]; this.men.forEach((m, i) => { const b = all[i], d = b.s - s, bounce = Math.abs(Math.sin(this.t * 9 + i)) * 0.018 * Math.min(1, b.v / 6), dx = b.lane * R.LANE - b.x; m.g.visible = d > -9 && d < 70 && (i === 0 || d > -0.6 || Math.abs(b.x - r.me.x) > 1.15); if (!m.g.visible) return; const near = i && Math.abs(b.x - r.me.x) < 0.7 ? Math.max(0, 1 - Math.abs(d) / 2.2) : 0; m.g.position.set(b.x + near * (r.me.x > 0.5 ? -0.8 : r.me.x < -0.5 ? 0.8 : i % 2 ? -0.8 : 0.8), b.y + bounce, -d); m.lean += (-dx * 0.32 - m.lean) * Math.min(1, dt * 12); m.tilt.rotation.z = m.lean + (b.dizzy > 0 ? Math.sin(this.t * 34) * 0.17 : 0); m.tilt.rotation.x = b.y > 0 ? Math.max(-0.25, Math.min(0.25, b.vy * 0.05)) : 0; m.c.mood = (b.dizzy > 0 ? 'surprised' : b.done || b.boost > 0 ? 'happy' : 'neutral') as Mood
      m.g.updateMatrixWorld(true); m.hands[0].set(-0.22, 1.0, -0.35); m.hands[1].set(0.22, 1.0, -0.35); for (const h of m.hands) m.tilt.localToWorld(h); m.c.handTargets = m.hands; if (b.y <= 0 && b.dizzy <= 0) m.putar -= b.v * dt * (b.boost > 0 ? 1.25 : 0.95); m.engkol.rotation.x = m.putar; for (const [q, s] of [[0, -1], [1, 1]] as const) { const a = m.putar; m.kaki[q].set(s * AS.x, AS.y + Math.cos(a) * s * AS.r + 0.075, AS.z + Math.sin(a) * s * AS.r + 0.02); m.tilt.localToWorld(m.kaki[q]) } m.c.footTargets = m.kaki; m.c.update(dt) })
    const boost = r.me.boost > 0 && !calm; this.wind.visible = boost; if (boost) { const o = new THREE.Object3D(); for (let i = 0; i < 26; i++) { const a = i * 2.4, q = 2 + (i % 5) * 0.5; o.position.set(r.me.x + Math.cos(a) * q, 1.2 + Math.sin(a) * q * 0.6, 4 - ((this.t * 26 + i * 1.7) % 16)); o.updateMatrix(); this.wind.setMatrixAt(i, o.matrix) } this.wind.instanceMatrix.needsUpdate = true }
    const intro = Math.max(0, r.wait - 0.6) / 2.4, e = new THREE.Vector3(r.me.x * 0.62 + intro * 3.6, (tall ? 4 : 2.75) - intro * 0.9, (tall ? 7.4 : 5) - intro * 1.2); if (r.me.done) { const k = Math.min(1, (r.t - r.me.done) / 1.2); e.lerp(new THREE.Vector3(r.me.x + 2, 1.7, -4.2), k); this.cheer = true } this.eye.lerp(e, 1 - Math.exp(-dt * 7)); cam.position.copy(this.eye); cam.lookAt(r.me.x * 0.7, this.cheer ? 1.05 : 1.15, r.me.done ? 0 : -4.5 + intro * 4); const fov = (tall ? 58 : 48) + (boost ? 9 : 0); if (Math.abs(cam.fov - fov) > 0.05) { cam.fov += (fov - cam.fov) * Math.min(1, dt * 6); cam.updateProjectionMatrix() }
  }
  dispose() { this.dead = true; this.men.forEach(m => m?.c.dispose()); this.geos.forEach(g => g.dispose()); this.gates.forEach(([m]) => m.geometry.dispose()); this.wind.geometry.dispose(); (this.wind.material as THREE.Material).dispose() }
}
interface Props { race: R.Race; look: Look; run: boolean; calm: boolean; onReady: () => void; onStep: () => void }
function Run({ race, look, run, calm, onReady, onStep }: Props) {
  const w = useMemo(() => new World(), []); useEffect(() => { void w.build(race, look).then(() => w.ready && onReady()); return () => w.dispose() }, [w]) // eslint-disable-line
  useFrame(({ camera }, raw) => { const dt = Math.min(raw, 0.05); if (run && w.ready) { for (let i = 0; i < 3; i++) R.step(race, dt / 3); onStep() } w.update(race, dt, camera as THREE.PerspectiveCamera, calm) })
  return <primitive object={w.root} />
}
export default memo(function BalapScene(p: Props) {
  return <Canvas shadows={{ type: THREE.PCFShadowMap }} dpr={[1, 1.5]} camera={{ fov: 48, near: 0.2, far: 110 }} gl={{ antialias: true }} onCreated={s => { s.gl.toneMapping = THREE.NoToneMapping }}><color attach="background" args={['#cfeaf3']} /><fog attach="fog" args={['#cfeaf3', 34, 92]} /><hemisphereLight args={['#fff8ec', '#a8c487', 1.95]} /><directionalLight position={[5, 11, 5]} intensity={2.2} color="#fff1d6" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={12} shadow-camera-bottom={-6} shadow-camera-far={32} shadow-normalBias={0.03} /><Run {...p} /></Canvas>
})
