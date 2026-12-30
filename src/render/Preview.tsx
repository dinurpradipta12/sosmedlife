import { Canvas, useFrame } from '@react-three/fiber'
import { lazy, Suspense, useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { Look } from '../core/schema'
import { Character } from './character'
import { Spot } from './Spot'
const Backdrop = lazy(() => import('./Backdrop'))
/** Rotatable character viewer used by the creator, the wardrobe and the title screen. */
function Doll({ look, spin, anim }: { look: Look; spin: { yaw: number }; anim: string }) {
  const c = useMemo(() => new Character(), []), key = JSON.stringify(look)
  useEffect(() => { void c.setLook(look) }, [key, c]); useEffect(() => { if (c.ready) c.play(anim); else c.current = anim }, [anim, c]); useEffect(() => () => c.dispose(), [c])
  useFrame((_, dt) => { c.mood = anim === 'happy' ? 'happy' : 'neutral'; c.update(Math.min(dt, 0.06)); c.group.rotation.y += (spin.yaw - c.group.rotation.y) * Math.min(1, dt * 12) })
  return <primitive object={c.group} />
}
export function Preview({ look, anim = 'idle', close = false }: { look: Look; anim?: string; close?: boolean }) {
  const spin = useRef({ yaw: 0.35 }).current, drag = useRef<number | null>(null)
  return <div className="preview" role="img" aria-label="Pratinjau karakter, geser untuk memutar" tabIndex={0} onKeyDown={e => { if (e.key === 'ArrowLeft') spin.yaw -= 0.4; if (e.key === 'ArrowRight') spin.yaw += 0.4 }}
    onPointerDown={e => { drag.current = e.clientX; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={e => { if (drag.current !== null) { spin.yaw += (e.clientX - drag.current) * 0.013; drag.current = e.clientX } }} onPointerUp={() => (drag.current = null)} onPointerCancel={() => (drag.current = null)}>
    <Canvas dpr={[1, 2]} camera={{ fov: 26 }} gl={{ alpha: true, antialias: true }} onCreated={s => { s.gl.toneMapping = THREE.NoToneMapping }}>
      <Cam close={close} /><hemisphereLight args={['#fffaf4', '#e9c6ac', 2.1]} /><directionalLight position={[2, 4, 4]} intensity={1.5} color="#fff5e6" /><Suspense fallback={null}><Backdrop /></Suspense><Spot /><Doll look={look} spin={spin} anim={anim} />
    </Canvas></div>
}
function Cam({ close }: { close: boolean }) { useFrame(({ camera, size }, dt) => { const k = Math.min(1, dt * 6), far = Math.max(1, 0.74 / (size.width / size.height)), t = close ? [0, 1.32, 2.9 * far] : [0, 1.0, 4.9 * far]; camera.position.lerp(new THREE.Vector3(...(t as [number, number, number])), k); camera.lookAt(0, camera.position.y - 0.14 - (close ? 0 : 0.0), 0) }); return null }
