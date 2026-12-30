import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { C } from '../core/content'
import type { Look } from '../core/schema'
import { vh, vw } from '../rotate'
import { matte } from './assets'
import { Character } from './character'
import type { Mood } from './face'
import { ball, bake, box, cyl, reseed, slab, TRIM } from './town/kit'
import { TOWN } from './town/town'

const HORIZON = '#dff0f7'
const bus = () => { box(0, 0.35, 0, 5.6, 2.1, 1.9, '#f3a35f', 0.35); box(0, 1.3, 0, 5.0, 0.72, 1.96, '#86a3b3', 0.1); box(2.6, 1.2, 0, 0.5, 0.85, 1.6, '#86a3b3', 0.1); box(0, 2.42, 0, 5.1, 0.14, 1.6, TRIM, 0.06); slab(0, 0.85, 0.96, 5.2, 0.12, 0.02, TRIM); for (const x of [-1.7, 1.7]) for (const z of [-0.85, 0.85]) ball(x, 0.42, z, 0.42, '#4a4350', 1, 1, 0.4); for (const z of [-0.6, 0.6]) ball(2.8, 0.75, z, 0.13, '#fff3c4') }
const car = (c: string) => () => { box(0, 0.3, 0, 3.0, 0.72, 1.45, c, 0.3); box(-0.15, 0.85, 0, 1.75, 0.7, 1.28, c, 0.28); box(-0.15, 0.95, 0, 1.5, 0.42, 1.32, '#8fabbb', 0.12); box(-0.15, 0.95, 0, 1.8, 0.42, 1.1, '#8fabbb', 0.12); for (const x of [-0.95, 0.95]) for (const z of [-0.66, 0.66]) ball(x, 0.32, z, 0.33, '#4a4350', 1, 1, 0.4); for (const z of [-0.48, 0.48]) ball(1.48, 0.7, z, 0.12, '#fff3c4') }
const plaza = () => {
  slab(0, -0.6, -62, 170, 0.3, 120, '#b9dc93'); slab(0, -0.2, 6, 90, 0.2, 22.5, '#f4e3c6')
  for (let r = 0; r < 14; r++) for (let k = -16; k <= 16; k++) if ((r * 7 + k * 5) % 4) slab(k * 1.0 + (r % 2) * 0.5, 0, 8.2 - r, 0.95, 0.012, 0.95, ['#f0dab6', '#f8ead0', '#eed3b4'][Math.abs(r * 3 + k) % 3])
  slab(0, -0.2, -8.2, 170, 0.17, 5.6, '#b5acb0'); for (let k = -22; k < 22; k++) slab(k * 2.2, -0.02, -8.2, 1.1, 0.01, 0.12, '#fff3dc'); for (let k = 0; k < 6; k++) slab(0, -0.02, -6.1 - k * 0.82, 3.4, 0.012, 0.44, '#fff6e6')
  slab(0, -0.2, -13, 170, 0.26, 4.2, '#f1e3cb')
}
const skyline = () => { const col = ['#e9dfe6', '#dfe6ec', '#f2e4d8', '#dce9e6', '#ece0ea']; for (let k = 0; k < 26; k++) { const x = (k - 12.5) * 3.6, h = 6 + ((k * 37) % 11), z = -34 - ((k * 13) % 9); box(x, 0, z, 3.1, h, 3, col[k % 5], 0.3); for (let f = 0; f < h / 1.3 - 1; f++) slab(x, 0.9 + f * 1.3, z + 1.52, 2.5, 0.5, 0.05, '#bcd0da') } }
const cloud = () => { for (const [x, y, r] of [[0, 0, 1.3], [1.4, -0.2, 0.95], [-1.45, -0.25, 1], [0.6, 0.5, 0.9], [2.4, -0.4, 0.55], [-2.4, -0.45, 0.6]]) ball(x, y, 0, r, '#ffffff', 0.72, 1.15, 0.7) }
const balloon = () => { ball(0, 2.4, 0, 1.15, '#f08a7e', 1.12); for (let k = 0; k < 8; k++) { const a = k * 0.785; ball(Math.sin(a) * 0.5, 2.4, Math.cos(a) * 0.5, 0.72, k % 2 ? '#fff6e6' : '#f6cf5c', 1.62) } cyl(0, 0.95, 0, 0.3, 0.2, '#f08a7e', 0.5); box(0, 0.1, 0, 0.55, 0.45, 0.55, '#c98a4f', 0.1); for (const x of [-0.22, 0.22]) for (const z of [-0.22, 0.22]) cyl(x, 0.5, z, 0.02, 0.6, '#8a5a3a', 0.02, 5) }

interface Actor { c: Character; next: number; step: number; home: number; plan: [string, number, Mood][] }
interface Mover { o: THREE.Object3D; c?: Character; v: number; span: number }
/** The living picture behind the title: two heroes up close, a plaza with neighbours and traffic behind them. */
class TitleWorld {
  root = new THREE.Group(); heroes: Actor[] = []; movers: Mover[] = []; sway: THREE.Object3D[] = []; clouds: THREE.Object3D[] = []; petals!: THREE.InstancedMesh; ride: THREE.Object3D | null = null
  t = 0; dead = false; ptr = new THREE.Vector2(); eye = new THREE.Vector2(); own: THREE.BufferGeometry[] = []; portrait = false
  private put(g: THREE.BufferGeometry, x: number, y: number, z: number, ry = 0, s = 1, cast = false) { const m = new THREE.Mesh(g, matte); m.position.set(x, y, z); m.rotation.y = ry; m.scale.setScalar(s); m.castShadow = cast; m.receiveShadow = true; this.root.add(m); return m }
  async build(hero: Look | null, lite: boolean, tick: (p: number) => void) {
    let n = 0; const jobs = lite ? 26 : 30, geo = new Map<string, THREE.BufferGeometry>()
    const step = async () => { tick(Math.min(1, ++n / jobs)); await new Promise(r => setTimeout(r)); if (this.dead) throw new Error('closed') }
    const G = async (id: string, f?: () => void) => { let g = geo.get(id); if (!g) { reseed(77); g = bake(f ?? TOWN[id]); geo.set(id, g); this.own.push(g); await step() } return g }
    // heroes first: their files are the slow part, so start them while the plaza is being modelled
    const f = hero?.base === 'femme' ? hero : C.looks.player_f, m = hero?.base === 'masc' ? hero : C.looks.player_m
    const people = [f, m].map(look => { const c = new Character(); return { c, done: c.setLook({ ...look, hand: undefined }).then(step) } }), walkers = (lite ? ['raka', 'tari', 'mila'] : ['raka', 'tari', 'mila', 'joko', 'nadia', 'kakek', 'gilang']).map(id => { const c = new Character(); return { id, c, done: c.setLook({ ...(C.looks[id] as Look), hand: undefined, cane: undefined }).then(step) } })
    void Promise.allSettled([...people, ...walkers].map(p => p.done))
    this.put(await G('plaza', plaza), 0, 0, 0); this.put(await G('skyline', skyline), 0, 0, 0)
    for (const [id, x, z, r, s] of [['agency_office', -13.2, -14.8, 0.12, 1.25], ['cafe_house', -6.4, -14.6, 0.05, 1.2], ['town_hall', 0, -16.5, 0, 1.35], ['creative_hub', 7.2, -14.6, -0.05, 1.2], ['content_shop', 14.3, -14.6, -0.12, 1.25]] as const) this.put(await G(id), x, 0.05, z, r, s)
    for (const [id, x, z, s] of [['tree_pink', -7, -3.2, 1.35], ['tree_pink', 7.6, -3.2, 1.35], ['tree_green', -11.5, -4.2, 1.3], ['tree_green', 12, -4, 1.3], ['tree_green', -3.6, -12, 1], ['tree_green', 3.7, -12, 1], ['tree_green', -17.5, -11.6, 1.4], ['tree_green', 18.4, -11.6, 1.4]] as const) this.sway.push(this.put(await G(id), x, 0, z, x, s, z > -2))
    for (const [id, x, z, r, s] of [['fountain', 4.6, -2.6, 0, 1.1], ['cart_icecream', -4.7, -2.7, 0.5, 1.1], ['bench_cat', -2.5, 0.2, 0.35, 1.05], ['lamp_lantern', -7.4, -4.9, 0, 1.3], ['lamp_lantern', 7.8, -4.9, 0, 1.3], ['lamp_lantern', 2.6, -5, 0, 1.2], ['signpost', 2.5, 0.3, -0.3, 1.05], ['hedge_planter', -5.4, 3.6, 0.3, 1.2], ['hedge_planter', 5.3, 3.3, -0.3, 1.2]] as const) this.put(await G(id), x, 0, z, r, s, z > -3)
    const cl = await G('cloud', cloud); for (let k = 0; k < 7; k++) { const o = new THREE.Mesh(cl, new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false, transparent: true, opacity: 0.92 })); o.position.set((k - 3) * 9 + (k % 2) * 3, 9.5 + ((k * 5) % 4) * 1.3, -30 - (k % 3) * 2); o.scale.setScalar(0.9 + (k % 3) * 0.35); this.clouds.push(o); this.root.add(o) }
    this.ride = this.put(await G('balloon', balloon), 9, 7, -24, 0, 1.15)
    const lane = (o: THREE.Object3D, x: number, z: number, v: number, span: number, c?: Character) => { o.position.set(x, 0, z); o.rotation.y = c ? (v > 0 ? Math.PI / 2 : -Math.PI / 2) : v > 0 ? 0 : Math.PI; this.movers.push({ o, c, v, span }) }
    lane(this.put(await G('bus', bus), 0, 0, 0), -9, -9.6, 2.6, 27); lane(this.put(await G('car1', car('#8fb9d0')), 0, 0, 0), 14, -6.9, -3.1, 26); lane(this.put(await G('car2', car('#f6cf78')), 0, 0, 0), -2, -6.9, -3.1, 26)
    const pg = new THREE.CircleGeometry(0.045, 6); pg.scale(1, 0.6, 1); this.own.push(pg); this.petals = new THREE.InstancedMesh(pg, new THREE.MeshBasicMaterial({ color: '#f7b3c2', side: THREE.DoubleSide }), lite ? 26 : 60); this.petals.frustumCulled = false; this.root.add(this.petals)
    for (const [k, w] of walkers.entries()) { await w.done; w.c.play(w.id === 'mila' || w.id === 'gilang' ? 'run' : 'walk', 0); w.c.mood = 'happy'; const kid = w.id === 'mila' || w.id === 'gilang', dir = k % 2 ? -1 : 1; lane(w.c.group, -9 + ((k * 5.3) % 18), -3.6 - (k % 3) * 0.7, dir * (kid ? 1.9 : w.id === 'kakek' ? 0.6 : 0.95), 11, w.c); this.root.add(w.c.group) }
    for (const [k, p] of people.entries()) { await p.done; const c = p.c; c.group.traverse(o => { o.castShadow = true }); this.root.add(c.group); this.heroes.push({ c, next: 1.2 + k * 1.6, step: 0, home: 0, plan: k ? [['thumbsUp', 1.9, 'happy'], ['idle', 3.4, 'neutral'], ['wave', 2.2, 'happy'], ['idle', 3, 'think'], ['cheer', 1.9, 'happy'], ['idle', 3.6, 'neutral']] : [['wave', 2.4, 'wink'], ['idle', 3.2, 'neutral'], ['cheer', 1.9, 'happy'], ['idle', 3.6, 'neutral'], ['listen', 2.4, 'happy'], ['idle', 2.8, 'wink']] }); c.play('idle', 0) }
    tick(1)
  }
  /** A tap near a hero makes them react. */
  poke(x: number, y: number, cam: THREE.Camera) { for (const h of this.heroes) { const p = h.c.group.position.clone().setY(1.05).project(cam); if (Math.abs(p.x - x) < (this.portrait ? 0.4 : 0.24) && Math.abs(p.y - y) < 0.7) { const a = ['cheer', 'happy', 'wave'][h.step++ % 3]; h.c.play(a, 0.15); h.c.mood = 'happy'; h.next = 1.9; return true } } return false }
  update(dt: number, cam: THREE.PerspectiveCamera, aspect: number, calm: boolean) {
    this.t += dt; const t = this.t, P = (this.portrait = aspect < 1.05), H = P ? Math.max(5.5, 2.75 / aspect) : 2.8, dist = H / (2 * Math.tan(THREE.MathUtils.degToRad(cam.fov / 2))), cy = P ? H * 0.17 : H * 0.465, hz = 4.6, hx = P ? 0.66 : Math.min(2.3, (H * aspect) / 2 - 0.62)
    this.eye.lerp(this.ptr, Math.min(1, dt * 3)); const drift = calm ? 0 : 1, ex = this.eye.x * 0.28 * drift + Math.sin(t * 0.22) * 0.1 * drift, ey = this.eye.y * 0.1 * drift
    cam.position.set(ex, cy + 0.12 + ey, hz + dist); cam.lookAt(ex * 0.35, cy, hz - 2)
    const look = new THREE.Vector3(this.ptr.x * hx * 1.6, 1.4, hz + 3)
    this.heroes.forEach((h, k) => {
      const s = k ? 1 : -1; h.c.group.position.set(s * hx, 0, hz); h.c.group.rotation.y = -s * 0.24; h.c.lookAt = look; h.next -= dt
      if (h.next < 0) { const [a, d, m] = h.plan[h.step++ % h.plan.length]; h.c.play(a, 0.28); h.c.mood = m; h.next = d } h.c.update(dt)
    })
    if (calm) { this.movers.forEach(m => m.c?.update(0.0001)); return }
    for (const m of this.movers) { m.o.position.x += m.v * dt; if (Math.abs(m.o.position.x) > m.span) m.o.position.x = -Math.sign(m.v) * m.span; m.c?.update(dt); if (!m.c) m.o.position.y = Math.abs(Math.sin(t * 7 + m.span)) * 0.015 }
    this.sway.forEach((o, k) => { o.rotation.z = Math.sin(t * 0.9 + k * 1.3) * 0.016; o.rotation.x = Math.sin(t * 0.7 + k) * 0.01 }); this.clouds.forEach((o, k) => { o.position.x += dt * (0.22 + (k % 3) * 0.08); if (o.position.x > 34) o.position.x = -34 }); if (this.ride) { this.ride.position.y = 7.4 + Math.sin(t * 0.5) * 0.4; this.ride.position.x = 10.5 + Math.sin(t * 0.12) * 2.4 }
    const d = new THREE.Object3D(); for (let i = 0; i < this.petals.count; i++) { const s = 0.28 + (i % 7) * 0.05, u = (t * s + i * 0.713) % 4.2; d.position.set(((i * 1.93) % 9) - 4.5 + Math.sin(t * 0.8 + i) * 0.35 + u * 0.2, 3.7 - u, ((i * 0.77) % 5) + 0.6); d.rotation.set(t * 1.3 + i, t + i * 2, i); d.updateMatrix(); this.petals.setMatrixAt(i, d.matrix) } this.petals.instanceMatrix.needsUpdate = true
  }
  dispose() { this.dead = true; this.heroes.forEach(h => h.c.dispose()); this.movers.forEach(m => m.c?.dispose()); this.own.forEach(g => g.dispose()) }
}
function Run({ world, calm, onReady, built }: { world: TitleWorld; calm: boolean; onReady: () => void; built: React.RefObject<boolean> }) {
  const { camera, gl, setDpr } = useThree(), shown = useMemo(() => ({ n: 0, t: 0, f: 0, dpr: Math.min(devicePixelRatio, 1.75) }), [])
  useEffect(() => {
    const at = (e: PointerEvent) => [(e.clientX / vw()) * 2 - 1, 1 - (e.clientY / vh()) * 2] as const, mv = (e: PointerEvent) => { world.ptr.set(...at(e)) }, dn = (e: PointerEvent) => { mv(e); if (!(e.target as HTMLElement).closest?.('button')) world.poke(...at(e), camera) }
    addEventListener('pointermove', mv); addEventListener('pointerdown', dn); return () => { removeEventListener('pointermove', mv); removeEventListener('pointerdown', dn) }
  }, [world, camera, gl])
  useFrame(({ size }, raw) => {
    if (!built.current) return; world.update(Math.min(raw, 0.06), camera as THREE.PerspectiveCamera, size.width / size.height, calm)
    if (++shown.n === 3) onReady()
    shown.t += raw; shown.f++; if (shown.t > 2) { const fps = shown.f / shown.t; shown.t = shown.f = 0; if (fps < 28 && shown.dpr > 0.6) { shown.dpr = Math.max(0.6, shown.dpr - 0.25); setDpr(shown.dpr) } }
  })
  return <primitive object={world.root} />
}
export default function TitleScene({ hero, calm, lite, onProgress, onReady, onFail }: { hero: Look | null; calm: boolean; lite: boolean; onProgress: (p: number) => void; onReady: () => void; onFail: () => void }) {
  const world = useMemo(() => new TitleWorld(), []), built = useMemo(() => ({ current: false }), [])
  useEffect(() => { world.build(hero, lite, onProgress).then(() => { built.current = true }, () => { if (!world.dead) onFail() }); return () => world.dispose() }, [world]) // eslint-disable-line
  return <Canvas className="title-3d" shadows={{ type: THREE.PCFShadowMap }} dpr={Math.min(devicePixelRatio, lite ? 1 : 1.75)} camera={{ fov: 30, near: 0.5, far: 90 }} gl={{ alpha: true, antialias: true }} fallback={null} onCreated={s => { s.gl.toneMapping = THREE.NoToneMapping; s.scene.fog = new THREE.Fog(HORIZON, 17, 62); s.gl.domElement.addEventListener('webglcontextlost', onFail) }}>
    <hemisphereLight args={['#fffaf4', '#eccdb0', 2.25]} /><directionalLight position={[-5, 9, 11]} intensity={1.5} color="#fff0d8" castShadow shadow-mapSize={lite ? [1024, 1024] : [2048, 2048]} shadow-bias={-0.0006} shadow-normalBias={0.03} shadow-radius={4}><orthographicCamera attach="shadow-camera" args={[-8, 8, 7, -7, 0.5, 34]} /></directionalLight>
    <Run world={world} calm={calm} onReady={onReady} built={built} />
  </Canvas>
}
