import { Canvas, useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Look } from '../core/schema'
import { Character } from './character'
import type { Mood } from './face'
import { speaking } from './speaking'
export interface Speaker { look: Look; anim?: string; mood?: Mood }
const VIEW = 1.62 // metres of character shown from the bottom edge to the top of the picture
/** The two people in a conversation, standing either side of the dialogue box: neighbour left, player right. */
function Pair({ left, right, on }: { left: Speaker | null; right: Speaker; on: 'left' | 'right' }) {
  const a = useMemo(() => new Character(), []), b = useMemo(() => new Character(), []), rig = useRef([{ k: 0, x: 1 }, { k: 0, x: 1 }]), kl = JSON.stringify(left?.look), kr = JSON.stringify(right.look)
  useEffect(() => { a.group.visible = false; if (left) void a.setLook(left.look).then(() => { a.group.visible = true }) }, [kl, a]) // eslint-disable-line
  useEffect(() => { b.group.visible = false; void b.setLook({ ...right.look, hand: undefined }).then(() => { b.group.visible = true }) }, [kr, b]) // eslint-disable-line
  useEffect(() => () => { a.dispose(); b.dispose() }, [a, b])
  useFrame(({ size, camera }, raw) => {
    const dt = Math.min(raw, 0.06), cam = camera as THREE.PerspectiveCamera, px = Math.max(VIEW / size.height, 2.1 / size.width), H = size.height * px, w = size.width * px, box = Math.min(720, size.width - 20) * px, gap = (w - box) / 2, wide = gap > 0.62
    cam.fov = 14; const D = H / 2 / Math.tan((7 * Math.PI) / 180), cy = (wide ? 1.96 - VIEW : 0.72 - 150 * px) + H / 2; cam.position.set(0, cy, D); cam.lookAt(0, cy, 0); cam.updateProjectionMatrix()
    const hx = wide ? box / 2 + Math.min(gap / 2, 0.52) : w / 2 - 0.5
    for (const [i, c, s] of [[0, a, left], [1, b, right]] as const) {
      if (!s || !c.ready) continue; const me = (i ? 'right' : 'left') === on, r = rig.current[i], side = i ? 1 : -1; r.k += ((me ? 1 : 0) - r.k) * Math.min(1, dt * 9); r.x += (0 - r.x) * Math.min(1, dt * 8)
      c.group.position.set(side * (hx + r.x * 0.5 + (1 - r.k) * 0.05), -(1 - r.k) * 0.05, r.k * 0.3 - 0.3); c.group.rotation.y = -side * 0.5; c.group.scale.setScalar(0.95 + r.k * 0.05)
      const an = me ? s.anim ?? (s.look.hand === 'phone' ? 'phone' : 'talk') : s.look.hand === 'phone' ? 'phone' : 'listen'; if (c.current !== an) c.play(an, 0.25); c.mood = me ? s.mood ?? 'neutral' : 'neutral'; c.talking = me && speaking.on; c.lookAt = new THREE.Vector3(-side * 0.6, 1.3, 2.4); c.update(dt)
    }
  })
  return <>{left && <primitive object={a.group} />}<primitive object={b.group} /></>
}
export default function Portraits(p: { left: Speaker | null; right: Speaker; on: 'left' | 'right' }) {
  return <div className="talkers" aria-hidden="true" data-on={p.on}><Canvas dpr={[1, 1.5]} gl={{ alpha: true, antialias: true }} onCreated={s => { s.gl.toneMapping = THREE.NoToneMapping }}><hemisphereLight args={['#fffaf4', '#e9c6ac', 2.1]} /><directionalLight position={[1, 4, 5]} intensity={1.5} color="#fff5e6" /><Pair {...p} /></Canvas></div>
}
