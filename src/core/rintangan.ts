/** Everyday trouble: a data plan that runs out, slow wifi, loud neighbours, late meetings, endless revisions and clients who pay too little. */
import { C } from './content'
import * as Cerita from './cerita'
import * as E from './engine'
import { hashRoll } from './rng'
import type { Dialogue } from './schema'
import * as X from './kasus'
import type { App } from './social'
export interface Woes { next: number; count: number; last: string[]; ask: string | null; on: { id: string; until: number }[]; plan?: X.Plan[]; arcs?: Record<string, X.Arc>; game?: { id: string; ok: string; no: string } | null }
export const state = (g: E.GameState) => (g.woes ??= { next: g.minutes + 5 * 60, count: 0, last: [], ask: null, on: [] })
export const def = (id: string) => C.rintangan.list.find(w => w.id === id) ?? Cerita.adegan(id)
export const talk = (g: E.GameState, id: string): Dialogue => { const w = def(id)!; return X.fill(g, Cerita.susun(g, { start: w.start, nodes: w.nodes as Dialogue['nodes'] }), w.arc) }
/** What is still bothering the player right now. */
export const active = (g: E.GameState) => (g.woes?.on ?? []).filter(o => o.until > g.minutes)
export const slow = (g: E.GameState) => active(g).reduce((k, o) => k * ({ wifi: 1.35, dangdut: 1.15, ngantuk: 1.2, mikro: 1.2, laptop: 1.3, sakit: 1.25 }[o.id] ?? 1), 1)
export function start(g: E.GameState, id: string, hours: number) { const w = state(g); w.on = [...w.on.filter(o => o.id !== id && o.until > g.minutes), { id, until: g.minutes + hours * 60 }] }
export function rested(g: E.GameState) { if (g.woes) g.woes.on = g.woes.on.filter(o => o.id !== 'ngantuk') }
/** Called while the player is awake. At most one trouble at a time, roughly one a day, never the same twice in a row. Follow-ups of a longer story come at their own hour. */
export function tick(g: E.GameState) {
  if (!('class_done' in g.flags)) return; const w = state(g); if (w.ask || w.game) return; if (X.due(g) || Cerita.step(g)) return; const h = E.hour(g.minutes), late = h >= 21.5; if ( g.minutes < w.next - (late ? 9 * 60 : 0)) return
  const ok = C.rintangan.list.filter(x => h >= x.from && h < x.to && (!x.place || x.place === g.place) && (!x.cond || E.check(g, x.cond)) && !w.last.slice(-3).includes(x.id) && X.open(g, x)); if (!ok.length) return
  let r = hashRoll(g.seed, `woe${w.count}`) * ok.reduce((a, x) => a + x.weight, 0); w.ask = (ok.find(x => (r -= x.weight) < 0) ?? ok[0]).id; X.begin(g, w.ask)
}
export function done(g: E.GameState) { const w = state(g); if (!w.ask) return; if (Cerita.adegan(w.ask)) { Cerita.selesai(g, w.ask); w.ask = null; X.settle(g); return } w.last = [...w.last, w.ask].slice(-6); w.ask = null; X.settle(g); w.count++; g.stats.woes = (g.stats.woes ?? 0) + 1; w.next = g.minutes + Math.round((11 + hashRoll(g.seed, `gap${w.count}`) * 13) * 60) }
// ---------------------------------------------------------------- phone data
const Q = () => C.rintangan.quota
export const quota = (g: E.GameState) => Math.max(0, Math.round(g.quota ?? 100))
export const wifi = (g: E.GameState) => Q().wifi.includes(g.place)
export const online = (g: E.GameState) => wifi(g) || quota(g) > 0
export function spend(g: E.GameState, n: number, always = false) { if (wifi(g) && !always) return; const a = quota(g); g.quota = Math.max(0, a - n); if (a > 20 && g.quota <= 20 && g.quota > 0) E.toast(g, 'Kuota internet tinggal sedikit', 'warn'); if (a > 0 && !g.quota) E.toast(g, 'Kuota internet habis', 'warn') }
export const openApp = (g: E.GameState, app: App) => spend(g, Q().open[app])
export const post = (g: E.GameState) => spend(g, Q().post)
export const newDay = (g: E.GameState) => spend(g, Q().daily, true)
export function buy(g: E.GameState, id: string): boolean { const p = Q().packs.find(x => x.id === id)!; if (!E.ledger(g, `quota:${g.counter++}`, `Kuota, ${p.name.toLowerCase()}`, -p.price)) return false; g.quota = Math.min(100, quota(g) + p.add); E.toast(g, `${p.name} aktif, kuota ${g.quota}%`, 'good'); return true }
export const canAsk = (g: E.GameState) => !g.claimed['tether:' + E.day(g.minutes)]
/** A neighbour shares a little when the wallet is empty, so nobody is ever stuck. */
export function ask(g: E.GameState): boolean { if (!canAsk(g)) return false; g.claimed['tether:' + E.day(g.minutes)] = true; g.quota = Math.min(100, quota(g) + Q().gift); E.toast(g, 'Raka menyalakan hotspot sebentar buatmu', 'good'); return true }
