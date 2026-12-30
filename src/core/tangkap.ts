/** Catching treats: they fall faster and faster, soap ruins the fun. Pure rules. */
import { hashRoll } from './rng'
export const WIDE = 2.6, SECS = 45
export type Bit = 'camilan' | 'bintang' | 'sabun'
export interface Drop { id: number; x: number; y: number; v: number; kind: Bit; look: number }
export interface Catch { seed: number; t: number; x: number; to: number; v: number; items: Drop[]; score: number; combo: number; best: number; n: number; next: number; wet: number; events: ('dapat' | 'bintang' | 'sabun' | 'lolos')[] }
export const start = (seed: number): Catch => ({ seed, t: 0, x: 0, to: 0, v: 0, items: [], score: 0, combo: 0, best: 0, n: 0, next: 0.4, wet: 0, events: [] })
export function step(c: Catch, dt: number, slow = 1) {
  c.t += dt; c.wet = Math.max(0, c.wet - dt); const top = c.wet > 0 ? 2 : 7.5, d = c.to - c.x, was = c.x; c.x += Math.sign(d) * Math.min(Math.abs(d), top * dt); c.x = Math.max(-WIDE, Math.min(WIDE, c.x)); c.v = Math.abs(c.x - was) / Math.max(dt, 1e-3)
  if (c.t >= c.next && c.t < SECS - 1.6) { const k = c.t / SECS, r = hashRoll(c.seed, 'j' + c.n), kind: Bit = r < 0.2 + k * 0.12 ? 'sabun' : r > 0.92 ? 'bintang' : 'camilan'; c.items.push({ id: c.n, x: (hashRoll(c.seed, 'x' + c.n) * 2 - 1) * WIDE, y: 5.6, v: ((kind === 'bintang' ? 3.6 : 2.4) + k * 2.1) / slow, kind, look: Math.floor(hashRoll(c.seed, 'l' + c.n) * 4) }); c.n++; c.next = c.t + (0.85 - k * 0.42) * slow }
  c.items = c.items.filter(i => { i.y -= i.v * dt; if (i.y < 0.75 && i.y > 0.1 && Math.abs(i.x - c.x) < 0.55) { if (i.kind === 'sabun') { c.score = Math.max(0, c.score - 3); c.combo = 0; c.wet = 0.9; c.events.push('sabun') } else { c.combo++; c.best = Math.max(c.best, c.combo); c.score += (i.kind === 'bintang' ? 5 : 1) + (c.combo % 5 === 0 ? 2 : 0); c.events.push(i.kind === 'bintang' ? 'bintang' : 'dapat') } return false } if (i.y <= 0.1) { if (i.kind !== 'sabun') { c.combo = 0; c.events.push('lolos') } return false } return true })
}
