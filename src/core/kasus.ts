/** Longer troubles that unfold over days: a friend who borrows, a client who complains or never pays, a hovering boss, and rent that is overdue. */
import { C } from './content'
import * as E from './engine'
import { hashRoll } from './rng'
import type { Cond, Dialogue, Effect } from './schema'
import type { Item } from './social'
import * as W from './rintangan'
import * as A from './agensi'
import * as R from './room'
import * as U from './rumah'
export interface Plan { id: string; at: number; now?: boolean }
/** One run of a story: who it is about, how big the sums are, what is still owed, and when it may come back. */
export interface Arc { n: number; k: number; owe: number; on: boolean; at: number }
export interface Viral { id: string; at: number; until: number; by: string }
export interface Over { at: number; days: number; earned: number; jobs: number }
const def = (id: string) => W.def(id)!, SEWA = 'sewa'
// ---------------------------------------------------------------- casting and sums
const arcOf = (g: E.GameState, arc?: string): Arc => (arc && W.state(g).arcs?.[arc]) || { n: 0, k: 1, owe: 0, on: false, at: 0 }
const crew = (g: E.GameState, n: number) => { const l = g.agency?.staff ?? []; return l.length ? l[n % l.length].name : 'Tim' }
const name = (list: string[], g: E.GameState, arc: string, n: number) => list[(n + Math.floor(hashRoll(g.seed, 'cast' + arc) * list.length)) % list.length]
/** Fills in names and sums, so the same story comes back with other people and other amounts. */
export function fill(g: E.GameState, d: Dialogue, arc?: string): Dialogue {
  const a = arcOf(g, arc), key = arc ?? '', cash = (n: number) => Math.round((n * a.k) / 5000) * 5000, mom = E.kosHouse(g).mom.look
  const text = (s: string) => s.replace(/\{rp:(\d+)\}/g, (_, n) => E.rupiah(cash(+n))).replaceAll('{teman}', name(C.rintangan.cast.teman, g, key, a.n)).replaceAll('{klien}', name(C.rintangan.cast.klien, g, key, a.n)).replaceAll('{ibukos}', mom).replaceAll('{staf}', arc === 'kantor' ? crew(g, a.n) : '').replaceAll('{staf2}', arc === 'kantor' ? crew(g, a.n + 1) : '').replaceAll('{sisa}', E.rupiah(a.owe)).replaceAll('{sewa}', E.rupiah(rentDue(g))).replaceAll('{sisahari}', String(Math.max(1, daysLeft(g))))
  const walk = (v: unknown): unknown => { if (typeof v === 'string') return text(v); if (Array.isArray(v)) return v.map(walk); if (!v || typeof v !== 'object') return v; const o = Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x)])) as Record<string, unknown>; if (o.type === 'money') o.add = cash(o.add as number); if (o.type === 'owe' && o.set) o.set = cash(o.set as number); if (o.type === 'tim' && 'do' in o) o.who = crew(g, a.n); if ((o as Cond).type === 'stat' && o.stat === 'money') o.gte = cash(o.gte as number); return o }
  return arc ? (walk(d) as Dialogue) : d
}
// ---------------------------------------------------------------- the story queue
export function plan(g: E.GameState, id: string, hours: number) { const w = W.state(g); (w.plan ??= []).push({ id, at: Math.round(g.minutes + hours * 60), ...(hours <= 0 ? { now: true } : {}) }) }
/** Brings up the next planned scene when its time has come and it is a decent hour. */
export function due(g: E.GameState): boolean {
  const w = W.state(g), h = E.hour(g.minutes), i = (w.plan ?? []).findIndex(p => { const d = W.def(p.id); return !d || (p.at <= g.minutes && (p.now || (h >= d.from && h < d.to))) }); if (i < 0) return false
  const [p] = w.plan!.splice(i, 1); if (!W.def(p.id) || (def(p.id).arc === SEWA && p.id !== 'sewa_awal' && !g.stats.debt)) return false; w.ask = p.id; return true
}
/** Whether a new story may start: not while it is still running, not too soon after, and never more than two at once. */
export function open(g: E.GameState, x: { id: string; arc?: string; first?: boolean }): boolean {
  if (!x.arc) return true; if (!x.first) return false; const w = W.state(g), a = w.arcs?.[x.arc]; return !a?.on && Object.values(w.arcs ?? {}).filter(y => y.on).length < 2 && (!a || g.minutes >= a.at + (C.rintangan.rest[x.arc] ?? 8) * E.DAY)
}
export function begin(g: E.GameState, id: string) { const d = def(id); if (!d.arc || !d.first) return; const w = W.state(g), o = w.arcs?.[d.arc]; (w.arcs ??= {})[d.arc] = { n: o ? o.n + 1 : 0, k: 1 + (g.chapter - 1) * 0.25 + [0, 0.4, -0.2, 0.2, 0.6][o ? (o.n + 1) % 5 : 0], owe: 0, on: true, at: g.minutes } }
/** After a scene: when nothing more is planned for a story, it is over and counts as solved. */
export function settle(g: E.GameState) {
  const w = W.state(g)
  for (const [k, a] of Object.entries(w.arcs ?? {})) { if (!a.on || w.game || (w.plan ?? []).some(p => W.def(p.id)?.arc === k)) continue; a.on = false; a.at = g.minutes; g.stats.kasus = (g.stats.kasus ?? 0) + 1 }
}
/** The mini-game inside a story has been played, or walked away from. */
export function played(g: E.GameState, quality: number) { const w = W.state(g), t = w.game; if (!t) return; w.game = null; plan(g, quality >= 60 ? t.ok : t.no, 0) }
// ---------------------------------------------------------------- going viral
export const spreading = (g: E.GameState) => W.active(g).some(o => o.id === 'viral')
function spread(g: E.GameState, id: string) {
  const v = C.rintangan.viral[id]; if (!v) return; const arc = def(W.state(g).ask ?? '')?.arc ?? '', a = arcOf(g, arc), nm = v.by === 'teman' || v.by === 'klien' ? name(C.rintangan.cast[v.by], g, arc, a.n) : '', by = C.social.authors.find(x => x.name === nm)?.id ?? v.by
  g.viral = [...(g.viral ?? []), { id, at: g.minutes - 40, until: g.minutes + 5 * E.DAY, by }].slice(-6); if (!v.calm) { W.start(g, 'viral', 48); const me = g.social.accounts[0]; me.base = Math.max(5, Math.round(me.base * 0.92)) } g.social.rev++
}
export const calm = (g: E.GameState) => { for (const v of g.viral ?? []) if (!C.rintangan.viral[v.id]?.calm) v.until = Math.min(v.until, g.minutes); const w = W.state(g); w.on = w.on.filter(o => o.id !== 'viral'); g.social.rev++ }
/** What people are saying about the player, as ordinary posts in the feed. */
export const posts = (g: E.GameState, app: string, now: number): Item[] => (g.viral ?? []).filter(v => v.at <= now && v.until > now && C.rintangan.viral[v.id]?.app === app).map(v => { const d = C.rintangan.viral[v.id]; return { id: `v:${v.id}@${v.at}`, app: d.app, by: v.by, text: d.text.replaceAll('{handle}', g.social.accounts[0].handle), at: v.at, pic: d.pic, tag: d.tag } })
// ---------------------------------------------------------------- rent
export const GRACE = 5
/** What the landlady wants now: the arrears, or else the coming payment. */
export const rentDue = (g: E.GameState) => g.stats.debt || g.kos.rent
export const nextRent = (g: E.GameState) => { const d = E.day(g.minutes); return d + g.kos.every - ((((d - (g.kos.from ?? 1)) % g.kos.every) + g.kos.every) % g.kos.every) }
export const daysLeft = (g: E.GameState) => (g.stats.debt && g.kos.due ? Math.max(0, Math.ceil((g.kos.due - g.minutes) / E.DAY)) : 99)
export const canPay = (g: E.GameState, part: number) => g.money >= Math.ceil(rentDue(g) * part)
export function late(g: E.GameState) { g.kos.due ??= g.minutes + GRACE * E.DAY; const w = W.state(g); w.plan = (w.plan ?? []).filter(p => W.def(p.id)?.arc !== SEWA); plan(g, 'sewa_telat', 2); warn(g) }
function warn(g: E.GameState) { const w = W.state(g); w.plan = (w.plan ?? []).filter(p => p.id !== 'sewa_akhir'); plan(g, 'sewa_akhir', Math.max(1, (g.kos.due! - g.minutes) / 60 - 30)) }
export function pay(g: E.GameState, what: 'bayar' | 'separuh' | 'tempo' | 'ibu'): boolean {
  const debt = g.stats.debt ?? 0, clear = () => { g.stats.debt = 0; g.kos.due = undefined; const w = W.state(g); w.plan = (w.plan ?? []).filter(p => W.def(p.id)?.arc !== SEWA) }
  if (!debt) { if (what !== 'bayar' || !g.kos.rent) return false; return E.ledger(g, 'rent:' + nextRent(g), `Sewa ${E.kosHouse(g).name}, dibayar awal`, -g.kos.rent) }
  if (what === 'ibu') { E.ledger(g, 'ibu:' + g.counter++, 'Kiriman Ibu dari kampung', debt); what = 'bayar' }
  if (what === 'bayar') { if (!E.ledger(g, 'debt:' + g.counter++, 'Pelunasan sewa kos', -debt)) return false; clear(); E.toast(g, 'Sewa kos lunas', 'good'); return true }
  if (what === 'separuh') { const n = Math.ceil(debt / 2); if (!E.ledger(g, 'debt:' + g.counter++, 'Cicilan sewa kos', -n)) return false; g.stats.debt = debt - n }
  g.kos.due = (g.kos.due ?? g.minutes + E.DAY) + (what === 'separuh' ? 2 : 3) * E.DAY; warn(g); E.toast(g, `Batas bayar mundur, ${daysLeft(g)} hari lagi`); return true
}
/** Checked while awake: when the last day has passed, the room is gone and the story ends. */
export function evict(g: E.GameState) {
  if (!(g.stats.debt ?? 0)) return; if (g.kos.due === undefined) { late(g); return } if (g.over || g.minutes < g.kos.due || W.state(g).ask || W.state(g).game) return
  if (g.rumah?.jadi) { U.mengungsi(g); return }
  g.over = { at: g.minutes, days: E.day(g.minutes), earned: g.ledger.reduce((a, l) => a + (l.amount > 0 && l.key !== 'start' ? l.amount : 0), 0), jobs: g.stats.closed ?? 0 }
}
export const FRESH = 400000
/** Another try from the village: the same person with the same skills, but the cheapest room and little money. */
export function comeback(g: E.GameState) {
  const from = g.minutes, d = E.day(g.minutes), days = 14 + ((8 - (((d - 1) % 7) + 1)) % 7); g.minutes = (d - 1 + days) * E.DAY + 8 * 60; const gap = g.minutes - from
  for (const t of g.tasks) { t.deadline += gap; if (t.readyAt > from) t.readyAt += gap } for (const k of Object.keys(g.subs)) delete g.subs[k]
  if (g.rumah?.kredit) g.rumah.kredit.hari += days; if (g.rumah?.siap) g.rumah.siap += days; if (g.keluarga) g.keluarga.temu = g.minutes
  g.stats.debt = 0; g.stats.rantau = (g.stats.rantau ?? 1) + 1; g.over = undefined; g.viral = []; g.reputation = Math.round(g.reputation * 0.7); delete g.flags.kirim_ibu; if (g.boss) { g.boss.id = null; g.boss.done = false }
  if (g.agency) { g.agency = undefined; E.message(g, 'Dinur', 'Agensimu tutup dulu, ya. Timmu sudah kutitipkan ke tempat baik. Nanti kita bangun lagi.') }
  const w = W.state(g); Object.assign(w, { plan: (w.plan ?? []).filter(p => W.def(p.id)?.arc === 'cerita'), on: [], ask: null, game: w.game?.id.startsWith('cerita_') ? w.game : null, next: g.minutes + 20 * 60 }); for (const a of Object.values(w.arcs ?? {})) a.on = false
  const deal = E.kosPrice('melati', 'kosongan', 'minggu'); g.kos = { id: 'melati', room: 'kosongan', rent: deal.pay, every: deal.days }; R.arrange(g, false); E.ledger(g, 'modal:' + g.counter++, 'Modal merantau lagi dari Ibu', FRESH); E.ledger(g, 'rent:' + E.day(g.minutes), `Bayar kos di depan, ${E.kosHouse(g).name}`, -deal.pay)
  Object.assign(g.needs, { energy: 85, hunger: 75, mood: 60, social: 65 }); g.place = 'room'; E.message(g, 'Ibu', 'Hati-hati di jalan, ya. Kali ini sewanya dicatat di kalender. Rumah selalu ada buat kamu.'); g.goals = undefined; E.update(g)
}
// ---------------------------------------------------------------- effects from dialogue
export function apply(g: E.GameState, e: Extract<Effect, { type: 'plan' | 'game' | 'viral' | 'reda' | 'owe' | 'sewa' | 'lepas' | 'tim' }>) {
  const w = W.state(g); switch (e.type) {
    case 'plan': plan(g, e.or && hashRoll(g.seed, `odds${e.id}:${w.count}`) < (e.odds ?? 0.5) ? e.or : e.id, e.hours); break
    case 'game': w.game = { id: e.id, ok: e.ok, no: e.no }; break
    case 'viral': spread(g, e.id); break
    case 'reda': calm(g); break
    case 'lepas': w.on = w.on.filter(o => o.id !== e.id); break
    case 'sewa': pay(g, e.do); break
    case 'tim': A.scene(g, e.do, (e as { who?: string }).who ?? '', e.add); break
    case 'owe': { const a = w.arcs?.nunggak; if (!a) break; if (e.pay && a.owe) E.ledger(g, 'owe:' + g.counter++, `Tagihan ${name(C.rintangan.cast.klien, g, 'nunggak', a.n)}`, Math.round(a.owe * e.pay)); if (e.set !== undefined) a.owe = e.set; else if (e.pay) a.owe = Math.round(a.owe * (1 - e.pay)); break }
  }
}
