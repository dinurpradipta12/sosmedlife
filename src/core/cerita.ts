/** The story of the game: what happens between the jobs. Written in cerita/*.txt, one scene at a time, when the player is in the right place at a fitting hour. */
import { hujan } from './cuaca'
import { C } from './content'
import * as E from './engine'
import * as W from './rintangan'
import type { Scene } from './schema'
import type { Dialogue } from './schema'
export const adegan = (id: string) => C.cerita.list.find(s => s.id === id)
export const sudah = (g: E.GameState, id: string) => 's_' + id in g.flags
export const cocok = (g: E.GameState, s: Scene) => { const h = E.hour(g.minutes); return !sudah(g, s.id) && (s.bab ?? 1) <= g.chapter && h >= s.from && h < s.to && (!s.di || s.di.includes(g.place)) && (!s.cond || E.check(g, s.cond)) && g.minutes - (g.stats['cerita:at'] ?? -1e9) >= (s.jeda ?? 8) * 60 }
/** The next scene that fits right now. Main story first, then something quiet. The shared room, with other real players in it, stays free of scenes. */
export function giliran(g: E.GameState): Scene | undefined {
  if (g.place === 'bersama' || g.over) return
  return C.cerita.list.find(s => !s.saat && cocok(g, s)) ?? C.cerita.list.find(s => ((s.saat === 'hujan' && hujan(g)) || s.saat === 'makan' || s.saat === 'rs') && cocok(g, s))
}
export function step(g: E.GameState): boolean { const s = giliran(g); if (!s) return false; W.state(g).ask = s.id; return true }
/** Something quiet that belongs to what the player is doing, such as lying on a beach chair. */
export function momen(g: E.GameState, saat: string): boolean { const w = W.state(g); if (w.ask || w.game) return false; const s = C.cerita.list.find(s => s.saat === saat && cocok(g, s)); if (!s) return false; w.ask = s.id; return true }
export function selesai(g: E.GameState, id: string) { if (adegan(id)?.saat === 'sakit') return; E.setFlag(g, 's_' + id); g.stats['cerita:at'] = g.minutes; const w = W.state(g); w.next = Math.max(w.next, g.minutes + 5 * 60) }
/** Lines that change with what the player did before. */
export function susun<T extends Dialogue>(g: E.GameState, d: T): T {
  if (!Object.values(d.nodes).some(n => n.alih)) return d
  return { ...d, nodes: Object.fromEntries(Object.entries(d.nodes).map(([k, n]) => { const a = n.alih?.find(x => E.check(g, x.cond)); return [k, a ? { ...n, mood: undefined, anim: undefined, ...a.ganti } : n] })) }
}
/** Personal stories of the residents, told when they are close enough. */
export const pribadi = (npc: string, di?: string): [string, Dialogue][] => C.cerita.warga.filter(s => s.npc === npc && (!di || !s.di || s.di.includes(di))).map(s => ['s_' + s.id, { npc, priority: 45, once: true, cond: s.cond, start: s.start, nodes: s.nodes }])
