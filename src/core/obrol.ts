/** Whensapp conversations with people in the story: family, the landlady, Dinur, friends short on cash, and strangers with a trick. Works without any connection. */
import RAW from '../content/obrolan.json'
import * as E from './engine'
import { hashRoll } from './rng'
type Hati = Partial<Record<'ibu' | 'adek', number>>
interface Fx { uang?: number; mood?: number; social?: number; energy?: number; hunger?: number; xp?: number; hati?: Hati; next?: [string, number]; buka?: string; ajar?: string; utang?: boolean; tutup?: boolean; lapor?: boolean }
export interface Opt extends Fx { t: string; back: string[] }
export interface Scene { id: string; who: string; lines: string[][]; opts: Opt[]; n?: number[]; diam?: Fx & { jam: number; lines: string[] }; gap?: number; bobot?: number; bab?: number; maks?: number; rantai?: boolean; lunas?: boolean; hati?: [keyof Hati, number, number]; nama?: string; foto?: string }
export interface Topik extends Fx { t: string; me: string; back: string[]; tagih?: boolean }
export interface Baris { me?: boolean; sys?: boolean; t: string; at: number }
export interface Obrolan { m: Baris[]; baru: number; ask?: { s: string; n: number; at: number }; nama?: string; foto?: string; blok?: boolean }
export interface WaState { rev: number; chats: Record<string, Obrolan>; last: Record<string, number>; next: number; q: { s: string; at: number; n: number }[]; hati: { ibu: number; adek: number }; utang?: { n: number }; day: number; count: number }
const D = RAW as unknown as { kontak: { id: string; name: string; look: string; bio: string }[]; scenes: Scene[]; topik: Record<string, Topik[]> }
export const SCENES = D.scenes, KONTAK = D.kontak, TOPIK = D.topik
export const scene = (id: string) => D.scenes.find(s => s.id === id)
export const wa = (g: E.GameState): WaState => (g.wa ??= { rev: 0, chats: {}, last: {}, next: g.minutes + 100, q: [], hati: { ibu: 70, adek: 55 }, day: 0, count: 0 })
const roll = (g: E.GameState, k: string) => hashRoll(g.seed, k + (g.wa?.rev ?? 0))
const clamp = (v: number) => Math.max(0, Math.min(100, v))
/** Name and face shown for a contact. Strangers show whatever they claim to be. */
export function siapa(g: E.GameState, id: string): { name: string; look: string; bio: string } {
  const k = KONTAK.find(x => x.id === id)!, c = g.wa?.chats[id]; if (id === 'kos') { const m = E.kosHouse(g).mom; return { ...k, name: `${m.name} (${g.kos.id === 'rumah' ? 'RT' : 'kos'})`, look: m.look } } return id === 'tipu' ? { ...k, name: c?.nama ?? k.name, look: c?.foto ?? '' } : k
}
const chat = (g: E.GameState, id: string) => (wa(g).chats[id] ??= { m: [], baru: 0 })
function write(g: E.GameState, id: string, t: string, me = false, sys = false) { const c = chat(g, id); c.m = [...c.m, { t, at: g.minutes, ...(me ? { me } : {}), ...(sys ? { sys } : {}) }].slice(-60); if (!me && !sys) c.baru++; wa(g).rev++ }
export const isi = (t: string, n: number, k = 1) => t.replace('{uang}', E.rupiah(Math.round((n * k) / 1000) * 1000))
export const bayar = (o: Fx, n: number) => (o.uang ? (Math.abs(o.uang) > 10 ? o.uang : Math.round((n * o.uang) / 1000) * 1000) : 0)
export const label = (o: Opt, n: number) => isi(o.t, n) + (o.uang && !o.t.includes('{uang}') && Math.abs(bayar(o, n)) >= 1000 ? ` (${bayar(o, n) > 0 ? '+' : ''}${E.rupiah(bayar(o, n))})` : '')
export const baru = (g: E.GameState) => Object.values(g.wa?.chats ?? {}).reduce((a, c) => a + (c.baru ? 1 : 0), 0)
function open(g: E.GameState, s: Scene, n: number) {
  const w = wa(g), c = chat(g, s.who), v = s.lines[Math.floor(roll(g, s.id) * s.lines.length)]; w.last[s.id] = E.day(g.minutes); if (s.who === 'tipu') { c.m = []; c.nama = s.nama; c.foto = s.foto; c.blok = false }
  for (const l of v) write(g, s.who, isi(l, n)); c.ask = { s: s.id, n, at: g.minutes }; E.toast(g, `Whensapp, ${siapa(g, s.who).name}: ${isi(v[v.length - 1], n)}`)
}
function feel(g: E.GameState, who: string, o: Fx, n: number, why: string) {
  const cash = bayar(o, n); if (cash) E.ledger(g, 'wa' + g.counter++, why, cash)
  for (const k of ['mood', 'social', 'energy', 'hunger'] as const) if (o[k]) g.needs[k] = clamp(g.needs[k] + o[k]!)
  for (const [k, v] of Object.entries(o.hati ?? {}) as ['ibu' | 'adek', number][]) wa(g).hati[k] = clamp(wa(g).hati[k] + v)
  if (o.utang) { const w = wa(g); w.utang = { n }; w.q.push({ s: roll(g, 'jujur') < 0.45 ? 'reno_balik' : 'reno_alasan', at: g.minutes + 2 * E.DAY, n }) } if (o.tutup) delete wa(g).utang
  if (o.next) wa(g).q.push({ s: o.next[0], at: g.minutes + o.next[1], n: 0 }); if (o.xp) E.addXp(g, o.xp); void who
}
const amount = (g: E.GameState, s: Scene) => (s.n ? s.n[Math.floor(roll(g, 'n' + s.id) * s.n.length)] : 0)
const free = (g: E.GameState, who: string) => !g.wa?.chats[who]?.ask
/** Runs with the game clock: what was promised for later, who got tired of waiting, and now and then somebody new. */
export function step(g: E.GameState) {
  if (!('opening_done' in g.flags) || g.over) return; const w = wa(g), h = E.hour(g.minutes), today = E.day(g.minutes); if (w.day !== today) { w.day = today; w.count = 0 }
  for (const [who, c] of Object.entries(w.chats)) { const a = c.ask, s = a && scene(a.s); if (!a || !s?.diam || g.minutes - a.at < s.diam.jam * 60) continue; delete c.ask; for (const l of s.diam.lines) write(g, who, l); feel(g, who, s.diam, a.n, '') }
  if (h < 7.5 || h >= 21.5) return
  const i = w.q.findIndex(q => q.at <= g.minutes && scene(q.s) && free(g, scene(q.s)!.who)); if (i >= 0) { const q = w.q.splice(i, 1)[0], s = scene(q.s)!; open(g, s, q.n || amount(g, s)); return }
  if (g.minutes < w.next || w.count >= 3) return; w.next = g.minutes + 240 + roll(g, 'jeda') * 200
  const can = SCENES.filter(s => !s.rantai && free(g, s.who) && today - (w.last[s.id] ?? -99) >= (s.gap ?? 4) && g.chapter >= (s.bab ?? 1) && (s.maks === undefined || g.money <= s.maks) && !(s.lunas && w.utang) && (!s.hati || (w.hati[s.hati[0]] >= s.hati[1] && w.hati[s.hati[0]] < s.hati[2])) && !(s.who === 'tipu' && SCENES.some(o => o.who === 'tipu' && today - (w.last[o.id] ?? -99) < 2)) && (s.who !== 'dinur' || !!g.boss?.hired)); if (!can.length) return
  let r = roll(g, 'pilih') * can.reduce((a, s) => a + (s.bobot ?? 1), 0); const s = can.find(x => (r -= x.bobot ?? 1) < 0) ?? can[0]; w.count++; open(g, s, amount(g, s))
}
/** Can this answer be given? Sending money needs money. */
export const boleh = (g: E.GameState, o: Fx, n: number) => { const c = bayar(o, n); return c >= 0 || g.money + c >= 0 }
export function jawab(g: E.GameState, who: string, i: number): Opt | null {
  const c = g.wa?.chats[who], a = c?.ask, s = a && scene(a.s), o = s?.opts[i]; if (!c || !a || !s || !o) return null
  // a trick takes what is there, never more than a third of it
  let n = a.n; const trick = who === 'tipu' && (o.uang ?? 0) < 0; if (trick) n = Math.max(0, Math.min(n, Math.floor(g.money / 3000) * 1000)); else if (!boleh(g, o, n)) return null
  delete c.ask; write(g, who, isi(o.t, n), true); for (const l of o.back) write(g, who, isi(l, n), false, l.startsWith('(')); c.baru = 0; feel(g, who, o, n, o.uang && o.uang > 0 ? `Dari ${siapa(g, who).name}` : trick ? 'Kena tipu di Whensapp' : `Kirim ke ${siapa(g, who).name}`)
  if (trick && n) write(g, who, `Kamu kehilangan ${E.rupiah(n)}.`, false, true); if (o.ajar) write(g, who, o.ajar, false, true); c.baru = 0; if (o.lapor) c.blok = true; E.update(g); return o
}
export const topikBisa = (g: E.GameState, who: string, i: number) => { const t = TOPIK[who]?.[i]; return !!t && !g.wa?.chats[who]?.ask && (g.wa?.last[`t:${who}:${i}`] ?? 0) < E.day(g.minutes) && boleh(g, t, 0) && (!t.tagih || !!g.wa?.utang) }
export function mulai(g: E.GameState, who: string, i: number): Topik | null {
  if (!topikBisa(g, who, i)) return null; const t = TOPIK[who][i], w = wa(g); w.last[`t:${who}:${i}`] = E.day(g.minutes); write(g, who, t.me, true)
  if (t.tagih) { const n = w.utang!.n; w.q = w.q.filter(q => !q.s.startsWith('reno_')); open(g, scene(roll(g, 'tagih') < 0.35 ? 'reno_balik' : 'reno_alasan')!, n) } else { for (const l of t.back) write(g, who, l); feel(g, who, t, 0, `Kirim ke ${siapa(g, who).name}`) } chat(g, who).baru = 0; E.update(g); return t
}
export function baca(g: E.GameState, who: string) { const c = g.wa?.chats[who]; if (c?.baru) { c.baru = 0; wa(g).rev++ } }
