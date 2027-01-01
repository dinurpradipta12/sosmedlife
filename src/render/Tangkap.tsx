/** Your pet on the lawn, treats raining down. Also a small stage to look at one pet up close. */
import { Canvas, useFrame } from '@react-three/fiber'
import { memo, useEffect, useMemo } from 'react'
import * as THREE from 'three'
import * as T from '../core/tangkap'
import { matte } from './assets'
import { PetModel } from './pet'
import { bake, ball, box, cone, cyl, put, slab, T as M, TRIM } from './town/kit'
import { need } from './world'
const lawn = () => { slab(0, -0.12, -3, 40, 0.12, 22, '#b3d98a'); for (let k = 0; k < 60; k++) ball(((k * 7.3) % 16) - 8, 0, ((k * 3.7) % 9) - 6.5, 0.1 + (k % 3) * 0.04, k % 2 ? '#9bcc60' : '#c9e3a8', 0.25, 1.4) }
const FOOD: Record<string, (() => void)[]> = {
  camilan: [() => { box(0, -0.06, 0, 0.36, 0.12, 0.1, '#fbe9cf', 0.05); for (const s of [-1, 1]) for (const y of [-0.05, 0.06]) ball(s * 0.18, y, 0, 0.085, '#fbe9cf') }, () => { ball(0, 0, 0, 0.17, '#8fb9d0', 0.62, 1.3, 0.5); cone(-0.27, -0.1, 0, 0.1, 0.2, '#8fb9d0', 4); ball(0.12, 0.03, 0.08, 0.025, '#40322f') }, () => { put('wortel', () => new THREE.ConeGeometry(1, 1, 14).rotateX(Math.PI), '#f0924a', M(0, -0.06, 0, 0, 0.12, 0.42, 0.12)); for (const s of [-1, 0, 1]) ball(s * 0.06, 0.22, 0, 0.05, '#7db348', 1.8, 0.6, 0.6) }, () => { cyl(0, -0.05, 0, 0.17, 0.1, '#d99a63', 0.17, 18); for (let k = 0; k < 5; k++) ball(Math.sin(k * 1.3) * 0.09, 0.06, Math.cos(k * 1.3) * 0.09, 0.025, '#6a4540') }],
  bintang: [() => { for (let k = 0; k < 5; k++) { const a = k * 1.2566; ball(Math.sin(a) * 0.13, Math.cos(a) * 0.13, 0, 0.1, '#ffd766', 1, 1, 0.55) } ball(0, 0, 0, 0.13, '#ffd766', 1, 1, 0.6) }], sabun: [() => { box(0, -0.09, 0, 0.42, 0.18, 0.28, '#f4b3c8', 0.08); box(0, 0.06, 0, 0.26, 0.05, 0.14, '#fbd6e2', 0.02); for (const [x, y, r] of [[0.2, 0.2, 0.08], [-0.18, 0.18, 0.06], [0.05, 0.26, 0.05]]) ball(x, y, 0, r, TRIM) }]
}
const geos = new Map<string, THREE.BufferGeometry>(), geo = (k: string, f: () => void) => geos.get(k) ?? geos.set(k, bake(f)).get(k)!
type Hero = { kind: string; color: string }
class World {
  root = new THREE.Group(); pet: PetModel; private pool = new Map<number, THREE.Mesh>(); private t = 0; private face = 1; dead = false
  constructor(h: Hero) { this.pet = new PetModel(h.kind, h.color); this.pet.group.scale.setScalar(h.kind === 'hamster' || h.kind === 'burung' ? 2.8 : h.kind === 'kura' || h.kind === 'kelinci' ? 2.2 : 1.85); this.root.add(this.pet.group); const l = new THREE.Mesh(geo('lawn', lawn), matte); l.receiveShadow = true; this.root.add(l) }
  async build() { const P = await need(['tree_pink', 'tree_green', 'bush_pink', 'bush_yellow', 'fence_wood', 'petshop_front', 'tulips']); if (this.dead) return; for (const [id, x, z, r] of [['petshop_front', 0, -7.4, 0], ['tree_pink', -5.4, -6, 0], ['tree_green', 5.4, -6.4, 1], ['tree_green', -8.4, -8, 2], ['tree_pink', 8.6, -8, 1], ['bush_pink', -3, -4.2, 0], ['bush_yellow', 3.2, -4.3, 0], ['tulips', -4.6, -2.8, 0], ['tulips', 4.6, -2.8, 0], ['fence_wood', -5, -4.8, 0], ['fence_wood', 5.2, -5, 0]] as const) { const m = new THREE.Mesh(P.get(id)!, matte); m.position.set(x, 0, z); m.rotation.y = r; m.castShadow = true; this.root.add(m) } }
  update(c: T.Catch, dt: number, cam: THREE.PerspectiveCamera) {
    this.t += dt; const g = this.pet.group, d = c.to - c.x; if (Math.abs(d) > 0.05) this.face = Math.sign(d); const busy = c.v > 0.4; g.position.x = c.x; g.rotation.y += ((busy ? this.face * 1.15 : 0) - g.rotation.y) * Math.min(1, dt * 14); g.rotation.z = c.wet > 0 ? Math.sin(this.t * 30) * 0.12 : 0; this.pet.sad = c.wet > 0; this.pet.update(dt, busy ? Math.min(2.2, c.v * 0.5) : 0)
    const live = new Set(c.items.map(i => i.id)); for (const [id, m] of this.pool) if (!live.has(id)) { m.removeFromParent(); this.pool.delete(id) } for (const i of c.items) { let m = this.pool.get(i.id); if (!m) { const l = FOOD[i.kind], k = i.look % l.length; m = new THREE.Mesh(geo(i.kind + k, l[k]), matte); m.castShadow = true; m.scale.setScalar(1.25); this.root.add(m); this.pool.set(i.id, m) } m.position.set(i.x, i.y, 0); m.rotation.set(0.25, i.kind === 'bintang' ? this.t * 4 : Math.sin(this.t * 3 + i.id) * 0.7, Math.sin(this.t * 2 + i.id) * 0.4) }
    const want = (T.WIDE + 0.8) / cam.aspect, z = Math.max(8.2, want / Math.tan((cam.fov * Math.PI) / 360)); cam.position.set(c.x * 0.12, 2.7, z); cam.lookAt(c.x * 0.08, 2.35, 0)
  }
  dispose() { this.dead = true; this.pet.dispose() }
}
const Lights = () => <><color attach="background" args={['#cfeaf3']} /><fog attach="fog" args={['#cfeaf3', 16, 40]} /><hemisphereLight args={['#fff8ec', '#a8c487', 2]} /><directionalLight position={[3, 9, 6]} intensity={2.1} color="#fff1d6" castShadow shadow-mapSize={[1024, 1024]} shadow-camera-left={-8} shadow-camera-right={8} shadow-camera-top={8} shadow-camera-bottom={-6} shadow-normalBias={0.03} /></>
interface Props { game: T.Catch; hero: Hero; run: boolean; slow: number; onStep: () => void }
function Run({ game, hero, run, slow, onStep }: Props) { const w = useMemo(() => new World(hero), []); useEffect(() => { void w.build(); return () => w.dispose() }, [w]); useFrame(({ camera }, raw) => { const dt = Math.min(raw, 0.05); if (run) { T.step(game, dt, slow); for (const e of game.events) if (e === 'dapat' || e === 'bintang') w.pet.play('happy', 0.35); onStep() } w.update(game, dt, camera as THREE.PerspectiveCamera) }); return <primitive object={w.root} /> } // eslint-disable-line
export default memo(function TangkapScene(p: Props) { return <Canvas shadows={{ type: THREE.PCFShadowMap }} dpr={[1, 1.5]} camera={{ fov: 36, near: 0.2, far: 60 }} gl={{ antialias: true }} onCreated={s => { s.gl.toneMapping = THREE.NoToneMapping }}><Lights /><Run {...p} /></Canvas> })
/** Turntable for the adoption desk. */
const FRAME: Record<string, [number, number]> = { hamster: [0.17, 1.15], burung: [0.27, 1.45], kura: [0.16, 1.5], kelinci: [0.34, 1.95], kucing: [0.35, 2.05], anjing: [0.4, 2.35] }
function One({ hero, cheer }: { hero: Hero; cheer: number }) { const m = useMemo(() => new PetModel(hero.kind, hero.color), [hero.kind, hero.color]); useEffect(() => { if (cheer) m.play('happy', 1.8) }, [cheer, m]); useFrame(({ camera }, dt) => { const [y, z] = FRAME[hero.kind] ?? [0.35, 2]; m.group.rotation.y = Math.sin(performance.now() / 1900) * 0.55; m.update(Math.min(dt, 0.05), 0); camera.position.set(0, y + 0.22, z * 0.92); camera.lookAt(0, y, 0) }); return <primitive object={m.group} /> }
export function PetView(p: { hero: Hero; cheer?: number }) { return <Canvas className="pet-view" dpr={[1, 1.5]} camera={{ fov: 30, near: 0.05, far: 20 }} gl={{ alpha: true, antialias: true }} onCreated={s => { s.gl.toneMapping = THREE.NoToneMapping }}><hemisphereLight args={['#fffaf4', '#e9c6ac', 2.1]} /><directionalLight position={[1.5, 4, 4]} intensity={1.7} color="#fff5e6" /><One hero={p.hero} cheer={p.cheer ?? 0} /></Canvas> }
