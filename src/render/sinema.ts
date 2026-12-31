/** Film mode: a handful of camera moves around the player, cut together like a short film. Pure maths, no scene objects. */
import * as THREE from 'three'
export type Shot = 'siluet' | 'keliling' | 'dekat' | 'derek' | 'samping' | 'langit' | 'ikuti'
export const SHOTS: { id: Shot; name: string }[] = [{ id: 'siluet', name: 'Siluet' }, { id: 'keliling', name: 'Keliling' }, { id: 'dekat', name: 'Wajah' }, { id: 'samping', name: 'Samping' }, { id: 'derek', name: 'Dari atas' }, { id: 'langit', name: 'Langit' }, { id: 'ikuti', name: 'Ikuti' }]
const CUT = 5.2, ROLL: Shot[] = ['siluet', 'dekat', 'derek', 'samping', 'keliling', 'langit']
export interface Film { auto: boolean; shot: Shot; t: number; total: number; yaw: number; tilt: number; zoom: number }
export const film = (): Film => ({ auto: true, shot: 'siluet', t: 0, total: 0, yaw: 0, tilt: 0, zoom: 1 })
export const pilih = (f: Film, s: Shot | null) => { f.auto = s === null; if (s) f.shot = s; f.t = 0; f.yaw = f.tilt = 0; f.zoom = 1 }
export function advance(f: Film, dt: number) { f.t += dt; f.total += dt; if (f.auto && f.t > CUT) { f.t = 0; f.shot = ROLL[(ROLL.indexOf(f.shot) + 1) % ROLL.length] } }
/** Where the camera is and what it looks at, for a head at height h above (x, z). low means sitting or lying down. */
export function frame(f: Film, x: number, z: number, h: number, face: number, low: boolean, pos: THREE.Vector3, aim: THREE.Vector3): number {
  const t = f.t, k = Math.min(1, t / CUT), s = k * k * (3 - 2 * k); let fov = 38
  switch (f.shot) {
    case 'siluet': pos.set(x + 0.9 - s * 1.5, h * 0.75 + 0.15, z + (low ? 3.6 : 4.1) - s * 0.5); aim.set(x + 0.25, h + 4.3 + s * 0.8, z - 14); fov = 52; break
    case 'keliling': { const a = low ? face + Math.PI - 1.3 + Math.min(2.6, t * 0.3) : 0.6 + t * 0.3; pos.set(x + Math.sin(a) * 4, h + (low ? 1.1 : 0.35), z + Math.cos(a) * 4); aim.set(x, h * 0.86, z); fov = 36; break }
    case 'dekat': if (low) { const lie = h < 0.6, a = face + (lie ? 2.1 : 1.25) - s * 0.2, d = 2.1 - s * 0.4, hx = x - Math.sin(face) * (lie ? 0.6 : 0), hz = z - Math.cos(face) * (lie ? 0.6 : 0); pos.set(hx + Math.sin(a) * d, h + (lie ? 1.15 : 0.5), hz + Math.cos(a) * d); aim.set(hx, h, hz); fov = 32; break } else { const a = face + 0.55 - s * 0.25, d = 2.5 - s * 0.7; pos.set(x + Math.sin(a) * d, h + 0.08, z + Math.cos(a) * d); aim.set(x, h - 0.03, z); fov = 30; break }
    case 'samping': pos.set(x + 3.1, h + 0.1, z + 1.7 - s * 1.1); aim.set(x - 0.4, h + 1.0, z - 2.6); fov = 46; break
    case 'derek': pos.set(x + 1.2 - s, 1.3 + s * 6.2, z + 4.4 + s * 5.2); aim.set(x, h + 3.4, z - 9); fov = 52; break
    case 'langit': pos.set(x, 1.5, z + 2.2); aim.set(x - 7 + s * 14, 14, z - 28); fov = 56; break
    case 'ikuti': pos.set(x - Math.sin(face) * 3.6, h + 0.6, z - Math.cos(face) * 3.6); aim.set(x + Math.sin(face) * 3, h, z + Math.cos(face) * 3); fov = 42
  }
  if (f.yaw || f.tilt) { const c = new THREE.Vector3(x, h, z), up = new THREE.Vector3(0, 1, 0); for (const v of [pos, aim]) v.sub(c).applyAxisAngle(up, f.yaw).add(c); aim.y += f.tilt * 9; pos.y -= f.tilt * 1.6 } // never from below: the lens stays at chest height or higher, and well above anyone sitting or lying down
  pos.y = Math.max(pos.y, low ? h + 0.35 : h * 0.72); if (low && Math.sin(face) * (pos.x - x) + Math.cos(face) * (pos.z - z) > 0.15) pos.y = Math.max(pos.y, h + 1.25); return THREE.MathUtils.clamp(fov * f.zoom, 14, 72)
}
