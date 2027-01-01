/** Fishing with one button: tap when the float goes under, hold to reel in, let go while the fish fights. Pure rules. */
import { hashRoll } from './rng'
import { bite, ukur, type Fish, type Tangkapan } from './ikan'
export const TIME = 70
export interface Line { seed: number; t: number; at: 'tunggu' | 'gigit' | 'tarik' | 'dapat' | 'lepas'; left: number; n: number; fish: Fish | null; cm: number; /** Only everyday fish today. */ sepi: boolean; /** From 1, out in the lake, to 0, at the jetty. */ jauh: number; /** The line snaps at 1. */ tegang: number; lawan: boolean; giliran: number; k: number; got: Tangkapan[]; events: ('gigit' | 'dapat' | 'lepas' | 'plung' | 'lawan')[] }
const wait = (l: Line) => 1.1 + hashRoll(l.seed, 'w' + l.n) * 1.7
export const start = (seed: number, sepi = false): Line => { const l: Line = { seed, t: 0, at: 'tunggu', left: 2, n: 0, fish: null, cm: 0, sepi, jauh: 1, tegang: 0, lawan: false, giliran: 1, k: 0, got: [], events: [] }; l.left = wait(l); return l }
/** Hooks the fish while the float is under. Too early costs nothing. */
/** How long the catch is shown. A tap moves on once it has been seen. */
export const PAMER = 4.5
export function tap(l: Line) { if (l.at === 'dapat' && l.left < PAMER - 1) { l.left = 0; return } if (l.at !== 'gigit') return; l.at = 'tarik'; l.jauh = 1; l.tegang = 0.1; l.lawan = false; l.k = 0; l.giliran = 1.5; l.events.push('plung') }
export function step(l: Line, dt: number, hold: boolean) {
  if (l.at !== 'dapat') l.t += dt; l.left -= dt
  if (l.at === 'tunggu' && l.left <= 0) { l.at = 'gigit'; l.left = 2.4; l.fish = bite(l.seed, l.n, l.sepi); l.cm = ukur(l.fish, l.seed, l.n); l.events.push('gigit') }
  else if (l.at === 'gigit' && l.left <= 0) { l.at = 'lepas'; l.left = 0.9; l.events.push('lepas') }
  else if (l.at === 'tarik') {
    const f = l.fish!, r = hashRoll(l.seed, `g${l.n}:${l.k}`); if ((l.giliran -= dt) <= 0) { l.k++; l.lawan = !l.lawan; l.giliran = l.lawan ? 0.65 + r * 0.35 * f.wild : 1.3 + r * 0.9; if (l.lawan) l.events.push('lawan') }
    l.tegang = Math.max(0, l.tegang + (hold ? (l.lawan ? 0.5 + 0.28 * f.wild : 0.07) : -0.95) * dt); l.jauh = Math.max(0, Math.min(1, l.jauh + (hold ? (l.lawan ? -0.05 : -0.44 / (0.75 + 0.45 * f.wild)) : 0.03) * dt))
    if (l.jauh <= 0) { l.got.push({ id: f.id, cm: l.cm }); l.at = 'dapat'; l.left = PAMER; l.events.push('dapat') } else if (l.tegang >= 1) { l.at = 'lepas'; l.left = 0.9; l.events.push('lepas') }
  } else if ((l.at === 'dapat' || l.at === 'lepas') && l.left <= 0) { l.n++; l.at = 'tunggu'; l.fish = null; l.left = wait(l) }
}
export const over = (l: Line) => l.t >= TIME && l.at !== 'tarik' && l.at !== 'dapat'
