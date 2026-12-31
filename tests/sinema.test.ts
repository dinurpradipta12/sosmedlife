import * as THREE from 'three'
import { expect, it } from 'vitest'
import { film, frame, pilih, SHOTS } from '../src/render/sinema'
it('kamera film tidak pernah mengambil gambar dari bawah', () => {
  const p = new THREE.Vector3(), a = new THREE.Vector3(); for (const s of SHOTS) for (const [h, low] of [[1.28, false], [0.95, true], [0.42, true]] as const) for (const yaw of [0, 1, 2, 3, 4, 5]) for (const tilt of [-0.5, 0, 0.9]) for (const t of [0, 2, 5]) { const f = film(); pilih(f, s.id); f.t = t; f.yaw = yaw; f.tilt = tilt; frame(f, 0, 0, h, Math.PI, low, p, a); expect(p.y, s.id).toBeGreaterThanOrEqual(h * 0.72 - 1e-6); if (low && -p.z > 0.2) expect(p.y, s.id).toBeGreaterThanOrEqual(h + 1.2) }
})
