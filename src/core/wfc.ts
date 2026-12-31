/** Working from a cafe: the clock runs while you sit, and a decent stretch pays off a little. Real money still comes from the work itself. */
import * as E from './engine'
import { isKafe } from './kafe'
/** Minutes a day that count, so nobody has to sit there forever. */
export const BATAS = 240, MINIMAL = 30
const key = (g: E.GameState) => `wfc:${E.day(g.minutes)}`
/** 1 while working at a cafe, 2 with a drink on the table. */
export const FOKUS = { 1: 0.92, 2: 0.85 } as Record<number, number>
export const fokus = (g: E.GameState) => (isKafe(g.place) ? FOKUS[g.stats.wfc ?? 0] ?? 1 : 1)
export const sisa = (g: E.GameState) => Math.max(0, BATAS - (g.stats[key(g)] ?? 0))
export function mulai(g: E.GameState) { g.stats.wfc = 1; E.setFlag(g, 'opened_laptop'); E.update(g) }
export function minum(g: E.GameState, where: E.Eatery, id: string) { if (!E.eat(g, where, id)) return false; g.stats.wfc = 2; return true }
export interface Hasil { menit: number; xp: number; mood: number }
export function hitung(menit: number, minum: boolean): Hasil { const n = Math.floor(menit / 30); return { menit, xp: n * 2 + (n && minum ? 2 : 0), mood: Math.min(14, n * 2) } }
/** Close the lid. `from` is the game minute the session began. */
export function selesai(g: E.GameState, from: number): Hasil {
  const menit = Math.max(0, Math.floor(g.minutes - from)), had = g.stats.wfc ?? 0, h = hitung(Math.min(menit, sisa(g)), had === 2), k = key(g); g.stats.wfc = 0; if (!had) return { menit, xp: 0, mood: 0 }
  for (const x of Object.keys(g.stats)) if (x.startsWith('wfc:') && x !== k) delete g.stats[x]
  g.stats[k] = (g.stats[k] ?? 0) + h.menit; if (h.xp) { g.needs.mood = Math.min(100, g.needs.mood + h.mood); E.addXp(g, h.xp) } E.update(g); return { ...h, menit }
}
