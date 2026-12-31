/** Personal space: nobody stands inside anybody else. Pure, so it is unit-testable. */
import type { Grid } from './nav'
export interface Body { x: number; z: number; /** Half of the room this body needs. */ r: number; /** Which way it walks, or null when it stands still. */ head: number | null; /** Seated or behind a counter: others go around. */ fixed?: boolean; floor?: number; /** Seconds this one has been held up while walking. */ jam?: number }
type Free = (x: number, z: number) => boolean
/** Moves as far as the furniture allows. False when there is no room at all. */
function shove(b: Body, dx: number, dz: number, free: Free) {
  if (free(b.x + dx, b.z + dz) || !free(b.x, b.z)) { b.x += dx; b.z += dz; return true }
  if (Math.abs(dx) > 1e-5 && free(b.x + dx, b.z)) { b.x += dx; return true } if (Math.abs(dz) > 1e-5 && free(b.x, b.z + dz)) { b.z += dz; return true } return false
}
/** One frame of making room. Whoever walks goes around; two people standing on one spot both step aside. */
export function spread(all: Body[], free: Free, dt: number) {
  const held = new Set<Body>()
  for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) {
    const a = all[i], b = all[j]; if ((a.fixed && b.fixed) || Math.abs((a.floor ?? 0) - (b.floor ?? 0)) > 1) continue
    let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); const need = a.r + b.r; if (d >= need - 1e-4) continue
    if (d < 0.01) { const t = i * 2.4 + j * 1.7; dx = Math.sin(t); dz = Math.cos(t); d = 1 } dx /= d; dz /= d
    const gap = need - Math.hypot(b.x - a.x, b.z - a.z), go = (q: Body) => !q.fixed && q.head !== null, wa = a.fixed ? 0 : b.fixed ? 1 : go(a) === go(b) ? 0.5 : go(a) ? 1 : 0
    const push = (q: Body, sx: number, sz: number, w: number) => {
      if (!w || q.fixed) return w === 0; const k = Math.min(gap * w, dt * (q.head === null ? 1.6 : 3.6)); let mx = sx * k, mz = sz * k
      if (q.head !== null) { held.add(q); const hx = Math.sin(q.head), hz = Math.cos(q.head); if (hx * sx + hz * sz < 0) { const t = hx * sz - hz * sx >= 0 ? 1 : -1; mx += sz * t * k * 0.7; mz -= sx * t * k * 0.7 } }
      return shove(q, mx, mz, free)
    }
    if (!push(a, -dx, -dz, wa)) push(b, dx, dz, 1); if (!push(b, dx, dz, 1 - wa)) push(a, -dx, -dz, 1)
  }
  for (const q of all) q.jam = held.has(q) ? (q.jam ?? 0) + dt : 0
}
/** The same floor plan with people standing on it, for planning a way around them. */
export function withPeople(g: Grid, people: { x: number; z: number; r: number }[]): Grid {
  const blocked = g.blocked.slice(); for (const p of people) { const n = Math.ceil(p.r / g.cell), ci = Math.floor((p.x - g.x0) / g.cell), cj = Math.floor((p.z - g.z0) / g.cell); for (let j = cj - n; j <= cj + n; j++) for (let i = ci - n; i <= ci + n; i++) if (i >= 0 && j >= 0 && i < g.w && j < g.h && Math.hypot(g.x0 + (i + 0.5) * g.cell - p.x, g.z0 + (j + 0.5) * g.cell - p.z) < p.r) blocked[j * g.w + i] = 1 } return { ...g, blocked }
}
