import { describe, expect, it } from 'vitest'
import * as A from '../src/core/awan'
import * as B from '../src/core/bata'
import * as L from '../src/core/lompat'
/** Runs right and jumps at edges, walls and bugs. */
const lari = (n: number, wait = 0) => {
  const l = L.level(n); let held = 0, i = 0, from = 0; while (!l.done && i++ < 120 * 200) {
    const on = l.ground, edge = !!on && l.x > on.x + on.w - 0.35 && !l.solids.some(p => p !== on && p.x <= on.x + on.w + 0.05 && p.x + p.w > l.x + 0.6 && p.y + p.h < l.y + 0.3 && p.y + p.h > l.y - 3), wall = l.solids.some(p => p !== on && p.x > l.x && p.x - l.x < 1.1 && p.y < l.y + 1.2 && p.y + p.h > l.y + 0.1), foe = l.foes.some(f => !f.dead && Math.abs(f.y - l.y) < 1 && f.x - l.x > 0 && f.x - l.x < 2.1)
    const to = l.solids.filter(p => p.kind !== 'ide' && p.kind !== 'kosong' && p.x + p.w > from + 0.4).sort((a, b) => a.x - b.x)[0], dir = on || !to || to.w > 5 ? 1 : l.x < to.x + to.w * 0.35 ? 1 : l.x > to.x + to.w * 0.65 ? -1 : 0, go = !!on && (wall || foe || edge); if (on) from = on.x + on.w; if (go) held = 0.5; held -= 1 / 120; L.step(l, 1 / 120, { dir: l.t < wait ? 0 : dir as -1 | 0 | 1, jump: go && l.t >= wait, held: held > 0 })
  } return l
}
describe('Kejar Tayang', () => {
  it('every one of the first 25 levels can be finished by plainly running and jumping', () => { const bad: number[] = []; for (let n = 1; n <= 25; n++) if (![0, 0.4, 0.8, 1.2, 1.6, 2, 2.4, 2.8].some(w => lari(n, w).done === 'menang')) bad.push(n); expect(bad).toEqual([]) })
  it('no gap is wider than a jump, and doing nothing runs out of time', () => { for (let n = 1; n <= 40; n++) { const s = L.level(n).solids.filter(p => p.kind !== 'ide').sort((a, b) => a.x - b.x); let end = -9; for (const p of s) { if (end > -9) expect(p.x - end, `level ${n}`).toBeLessThan(4.3); end = Math.max(end, p.x + p.w + (p.span ?? 0)) } } const l = L.level(1); for (let i = 0; i < 60 * 200; i++) L.step(l, 1 / 60, { dir: 0, jump: false, held: false }); expect(l.done).toBe('kalah') })
})
describe('Lompat Awan', () => {
  const naik = (seed: number, play: boolean) => { const s = A.start(seed); let i = 0; while (!s.over && i++ < 60 * 120) { let d = 0; if (play) { const c = s.clouds.filter(q => !q.gone && q.kind !== 'rapuh' && q.y < s.y + (s.vy > 0 ? (s.vy * s.vy) / (2 * A.GRAV) : 0) - 0.3).sort((a, b) => b.y - a.y)[0]; if (c) d = Math.max(-1, Math.min(1, (c.x - s.x) * 1.4)) } A.step(s, 1 / 60, d) } return A.meter(s) }
  it('the next cloud is always within one bounce, and steering climbs high', () => { for (let seed = 1; seed < 12; seed++) { const s = A.start(seed); s.cam = 300; A.step(s, 0, 0); const y = s.clouds.filter(c => c.kind !== 'rapuh').map(c => c.y).sort((a, b) => a - b); for (let i = 1; i < y.length; i++) if (y[i] > 302) expect(y[i] - y[i - 1]).toBeLessThan(A.TOP * 1.01) } const a = [1, 2, 3, 4, 5, 6].map(s => naik(s, true)); expect(a.reduce((x, y) => x + y) / 6).toBeGreaterThan(60); expect(naik(3, false)).toBeLessThan(60) })
})
describe('Bersih Notifikasi', () => {
  it('following the ball clears walls, standing still loses', () => { const run = (follow: boolean) => { const m = B.start(5); let i = 0; while (!m.over && i++ < 60 * 150) { B.lepas(m); if (follow) { const b = m.balls.filter(q => q.vy < 0).sort((p, q) => p.y - q.y)[0]; if (b) m.to = b.x + Math.sin(i / 30) * 1 } B.step(m, 1 / 60) } return m }; const a = run(true), b = run(false); expect(a.wave).toBeGreaterThan(1); expect(b.over).toBe(true); expect(a.score).toBeGreaterThan(b.score) })
})
