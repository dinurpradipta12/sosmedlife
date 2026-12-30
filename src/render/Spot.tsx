import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
/** Soft contact shadow under a standing character. */
export function Spot({ x = 0, y = 0, z = 0, r = 0.42 }: { x?: number; y?: number; z?: number; r?: number }) {
  const tex = useMemo(() => { const c = document.createElement('canvas'); c.width = c.height = 64; const k = c.getContext('2d')!, g = k.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(90,60,50,.5)'); g.addColorStop(0.55, 'rgba(90,60,50,.28)'); g.addColorStop(1, 'rgba(90,60,50,0)'); k.fillStyle = g; k.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c) }, []); useEffect(() => () => tex.dispose(), [tex])
  return <mesh rotation-x={-Math.PI / 2} position={[x, y + 0.012, z]}><planeGeometry args={[r * 2, r * 2]} /><meshBasicMaterial map={tex} transparent depthWrite={false} /></mesh>
}
