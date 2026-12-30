/** Fishing: wait for the float to dip, then hold and let go to keep the fish inside the green zone. Pure rules. */
import { hashRoll } from './rng'
import { bite, type Fish } from './hiburan'
export const TIME = 75, ZONE = 0.3
export interface Line { seed: number; t: number; at: 'tunggu' | 'gigit' | 'tarik' | 'dapat' | 'lepas'; left: number; n: number; fish: Fish | null; pos: number; to: number; zone: number; zv: number; pull: number; got: string[]; nibble: boolean; events: ('gigit' | 'dapat' | 'lepas' | 'plung')[] }
const wait = (l: Line) => 1.6 + hashRoll(l.seed, 'w' + l.n) * 2.6
export const start = (seed: number): Line => { const l: Line = { seed, t: 0, at: 'tunggu', left: 2, n: 0, fish: null, pos: 0.3, to: 0.5, zone: 0.2, zv: 0, pull: 0.35, got: [], nibble: false, events: [] }; l.left = wait(l); return l }
/** A tap: hooks the fish while the float is under, scares it away when too early. */
export function tap(l: Line) { if (l.at === 'gigit') { l.at = 'tarik'; l.pull = 0.35; l.pos = 0.3; l.to = 0.5; l.zone = 0.18; l.zv = 0; l.events.push('plung') } else if (l.at === 'tunggu' && !l.nibble && l.left < 1.4) { l.left = wait(l); l.events.push('plung') } }
export function step(l: Line, dt: number, hold: boolean) {
  l.t += dt; l.left -= dt
  if (l.at === 'tunggu' && l.left <= 0) { l.at = 'gigit'; l.left = 1.05; l.fish = bite(l.seed, l.n); l.events.push('gigit') }
  else if (l.at === 'gigit' && l.left <= 0) { l.at = 'lepas'; l.left = 0.9; l.events.push('lepas') }
  else if (l.at === 'tarik') {
    const f = l.fish!; if (Math.abs(l.to - l.pos) < 0.03 || hashRoll(l.seed, `g${l.n}:${Math.floor(l.t * 1.4)}`) < 0.02) l.to = 0.08 + hashRoll(l.seed, `p${l.n}:${Math.floor(l.t * 9)}`) * 0.84; l.pos += Math.sign(l.to - l.pos) * Math.min(Math.abs(l.to - l.pos), dt * 0.38 * f.wild)
    l.zv += (hold ? 2.3 : -1.9) * dt; l.zv *= 1 - 1.5 * dt; l.zone += l.zv * dt; if (l.zone < 0) { l.zone = 0; l.zv = Math.max(0, -l.zv * 0.25) } if (l.zone > 1 - ZONE) { l.zone = 1 - ZONE; l.zv = Math.min(0, -l.zv * 0.25) }
    l.pull += (l.pos >= l.zone - 0.03 && l.pos <= l.zone + ZONE + 0.03 ? 0.27 : -0.17 - f.wild * 0.05) * dt; if (l.pull >= 1) { l.got.push(f.id); l.at = 'dapat'; l.left = 1.3; l.events.push('dapat') } else if (l.pull <= 0) { l.at = 'lepas'; l.left = 0.9; l.events.push('lepas') }
  } else if ((l.at === 'dapat' || l.at === 'lepas') && l.left <= 0) { l.n++; l.at = 'tunggu'; l.fish = null; l.left = wait(l) }
}
export const over = (l: Line) => l.t >= TIME && l.at !== 'tarik' && l.at !== 'dapat'
