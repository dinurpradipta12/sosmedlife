/** The bike race: three lanes, three rivals, things to dodge and tea to grab. Pure rules, so a race can be replayed in a test. */
import { hashRoll } from './rng'
export const LANE = 1.55, LEN = 430
export type Kind = 'batu' | 'tong' | 'genangan' | 'teh'
export interface Thing { s: number; lane: number; kind: Kind; hit?: boolean }
export interface Rider { s: number; v: number; lane: number; x: number; y: number; vy: number; dizzy: number; boost: number; done: number; top: number; hits: number }
export interface Race { t: number; wait: number; me: Rider; foes: Rider[]; things: Thing[]; seed: number; events: ('tabrak' | 'teh' | 'lompat' | 'mulai')[]; turn: number }
const rider = (lane: number, top: number): Rider => ({ s: 0, v: 0, lane, x: lane * LANE, y: 0, vy: 0, dizzy: 0, boost: 0, done: 0, top, hits: 0 })
/** Every stretch leaves at least one lane open, or a puddle that can be jumped. */
export function track(seed: number): Thing[] {
  const out: Thing[] = []; let gap = 17
  for (let s = 34, i = 0; s < LEN - 22; s += gap, i++) {
    const free = Math.floor(hashRoll(seed, 'f' + i) * 3) - 1, two = hashRoll(seed, 'd' + i) < 0.3 + i * 0.018, lanes = [-1, 0, 1].filter(l => l !== free); if (!two) lanes.splice(Math.floor(hashRoll(seed, 'o' + i) * 2), 1)
    for (const l of lanes) out.push({ s, lane: l, kind: (['batu', 'tong', 'genangan'] as const)[Math.floor(hashRoll(seed, `k${i}${l}`) * 3)] }); if (i % 3 === 1) out.push({ s: s + gap / 2, lane: Math.floor(hashRoll(seed, 't' + i) * 3) - 1, kind: 'teh' }); gap = Math.max(12.5, 17 - i * 0.22)
  }
  return out
}
export const race = (seed: number): Race => ({ t: 0, wait: 3, me: rider(0, 11), foes: [rider(-1, 10.75), rider(1, 11.25), rider(0, 11.45)].map((r, i) => ({ ...r, s: i === 2 ? 1.9 : 0.6 })), things: track(seed), seed, events: [], turn: 0 })
export const steer = (r: Race, d: -1 | 1) => { if (r.wait <= 0 && !r.me.done) r.me.lane = Math.max(-1, Math.min(1, r.me.lane + d)) }
export const jump = (r: Race) => { if (r.wait <= 0 && r.me.y === 0 && !r.me.done && r.me.dizzy <= 0) { r.me.vy = 4.6; r.events.push('lompat') } }
function ride(b: Rider, dt: number, k = 1) {
  const max = (b.dizzy > 0 ? 3.4 : b.boost > 0 ? 15 : b.top) * k; b.v += (max - b.v) * Math.min(1, dt * (b.v > max ? 5 : 1.5)); b.dizzy = Math.max(0, b.dizzy - dt); b.boost = Math.max(0, b.boost - dt); b.s += b.v * dt; b.x += (b.lane * LANE - b.x) * Math.min(1, dt * 11)
  if (b.vy || b.y > 0) { b.y += b.vy * dt; b.vy -= 13.5 * dt; if (b.y <= 0) { b.y = 0; b.vy = 0 } }
}
const clash = (b: Rider, o: Thing, from: number) => o.s > from - 0.2 && o.s <= b.s + 0.55 && Math.abs(b.x - o.lane * LANE) < 0.85
export function step(r: Race, dt: number) {
  if (r.wait > 0) { r.wait -= dt; if (r.wait <= 0) r.events.push('mulai'); return } r.t += dt; const b = r.me, from = b.s
  if (!b.done) { ride(b, dt); for (const o of r.things) if (!o.hit && clash(b, o, from)) { if (o.kind === 'teh') { o.hit = true; b.boost = 2.1; r.events.push('teh') } else if (o.kind !== 'genangan' ? b.y < 0.62 : b.y < 0.12) { o.hit = true; b.dizzy = 0.75; b.boost = 0; b.hits++; r.events.push('tabrak') } else if (o.s < b.s) o.hit = true } if (b.s >= LEN) b.done = r.t } else { b.v *= 1 - dt; b.s += b.v * dt }
  r.foes.forEach((f, i) => {
    if (f.done) { f.v *= 1 - dt; f.s += f.v * dt; return }
    // rivals look ahead and sometimes misjudge; they ease off a little when far in front and push when far behind
    const lead = f.s - b.s, k = lead > 16 ? 0.93 : lead < -18 ? 1.05 : 1, near = r.things.filter(o => o.s > f.s && o.s < f.s + 6.5 && o.kind !== 'teh'), at = Math.floor(f.s / 13)
    if (near.some(o => o.lane === f.lane) && hashRoll(r.seed, `awas${i}:${at}`) > 0.07) { const ok = [-1, 0, 1].filter(l => !near.some(o => o.lane === l) && Math.abs(l - f.lane) < 2); if (ok.length) f.lane = ok[0] }
    const was = f.s; ride(f, dt, k * (0.965 + 0.07 * hashRoll(r.seed, `v${i}:${Math.floor(f.s / 60)}`))); if (r.things.some(o => o.kind !== 'teh' && o.s > was && o.s <= f.s && Math.abs(f.x - o.lane * LANE) < 0.8)) f.dizzy = 0.6; if (f.s >= LEN) f.done = r.t
  })
}
/** 1 for the winner. Whoever has not finished is ordered by distance. */
export const place = (r: Race) => 1 + r.foes.filter(f => (r.me.done ? f.done > 0 && f.done < r.me.done : f.done > 0 || f.s > r.me.s)).length
