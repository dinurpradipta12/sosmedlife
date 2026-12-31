import { describe, expect, it } from 'vitest'
import { spread, withPeople, type Body } from '../src/core/jarak'
import { findPath, type Grid } from '../src/core/nav'
const at = (x: number, z: number, o: Partial<Body> = {}): Body => ({ x, z, r: 0.34, head: null, ...o }), run = (b: Body[], n = 90, free = (_x: number, _z: number) => true) => { for (let i = 0; i < n; i++) spread(b, free, 1 / 60) }
const gap = (a: Body, b: Body) => Math.hypot(a.x - b.x, a.z - b.z)
describe('jarak antar karakter', () => {
  it('lima orang di titik yang sama akhirnya terpisah', () => { const b = [0, 1, 2, 3, 4].map(() => at(0, 0)); run(b, 240); for (const p of b) for (const q of b) if (p !== q) expect(gap(p, q)).toBeGreaterThan(0.62) })
  it('yang duduk tidak bergeser', () => { const s = at(0, 0, { fixed: true, r: 0.2 }), p = at(0.1, 0); run([s, p]); expect([s.x, s.z]).toEqual([0, 0]); expect(gap(s, p)).toBeGreaterThan(0.5) })
  it('yang berjalan memutar, yang diam tetap di tempat', () => { const n = at(0, 0), w = at(0, -2, { head: 0 }); let min = 9; for (let i = 0; i < 300; i++) { const t = Math.atan2(-w.x, 2 - w.z); w.head = t; w.x += Math.sin(t) * 0.02; w.z += Math.cos(t) * 0.02; spread([n, w], () => true, 1 / 60); min = Math.min(min, gap(n, w)); if (w.z > 1.9) break } expect(w.z).toBeGreaterThan(1.5); expect(min).toBeGreaterThan(0.6); expect(gap(n, at(0, 0))).toBe(0) })
  it('beda lantai tidak saling mendorong', () => { const a = at(0, 0), b = at(0.1, 0, { floor: 3 }); run([a, b]); expect(gap(a, b)).toBeCloseTo(0.1) })
  it('tidak pernah didorong ke dalam perabot', () => { const free = (x: number) => x < 0.1, a = at(0, 0), b = at(0.05, 0); run([a, b], 200, free); expect(Math.max(a.x, b.x)).toBeLessThan(0.1); expect(gap(a, b)).toBeGreaterThan(0.6) })
  it('rute memutari orang yang berdiri di tengah jalan', () => { const g: Grid = { x0: -3, z0: -3, w: 40, h: 40, cell: 0.15, blocked: new Uint8Array(1600) }, p = findPath(withPeople(g, [{ x: 0, z: 0, r: 0.6 }]), [0, -2], [0, 2]); expect(p.length).toBeGreaterThan(1); expect(Math.max(...p.map(q => Math.abs(q[0])))).toBeGreaterThan(0.4) })
})
