/** Keeps the numbers that count honest. Money, XP, level and chapter may only move through the rules; a value changed from outside is put back.
 *  This stops the console and edited saves. It cannot stop someone who rewrites the program itself: whatever runs on a player's device is theirs. */
import type { GameState } from './engine'
type Kept = Pick<GameState, 'money' | 'xp' | 'level' | 'chapter'>
const KEYS = ['money', 'xp', 'level', 'chapter'] as const, book = new WeakMap<object, Kept>()
let on = true
export const guard = (v: boolean) => { on = v }
const snap = (g: GameState): Kept => ({ money: g.money, xp: g.xp, level: g.level, chapter: g.chapter })
/** From here on this state is watched. */
export const watch = (g: GameState) => { book.set(g, snap(g)); return g }
/** Puts back what changed without the rules. True when something had been touched. */
export function mend(g: GameState): boolean { const k = book.get(g); if (!k) return false; if (!on) { book.set(g, snap(g)); return false } let bad = false; for (const f of KEYS) if (g[f] !== k[f]) { g[f] = k[f]; bad = true } return bad }
/** The only way for the rules to change one of these numbers. */
export function rule<T>(g: GameState, f: () => T): T { mend(g); const r = f(); if (book.has(g)) book.set(g, snap(g)); return r }
/** A mark over a whole save, so an edited copy no longer matches. */
export function stamp(savedAt: number, state: unknown): string { const t = `${savedAt}|sosmed|${JSON.stringify(state)}`; let a = 0x811c9dc5, b = 0x9e3779b9; for (let i = 0; i < t.length; i++) { const c = t.charCodeAt(i); a = Math.imul(a ^ c, 0x01000193); b = Math.imul(b ^ (c + (i & 255)), 0x5bd1e995); b ^= b >>> 15 } return (a >>> 0).toString(36) + (b >>> 0).toString(36) }
