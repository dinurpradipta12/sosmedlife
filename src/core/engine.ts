/** All game rules. Pure functions over GameState: no React, no three.js, no storage. */
import * as T2 from './cerita'
import * as Z from './sehat'
import * as O from './obrol'
import { rule } from './segel'
import { C } from './content'
import { hashRoll, pickWeighted, roll } from './rng'
import { grade, type Answer, type Result } from './scoring'
import * as B from './atasan'
import * as W from './rintangan'
import * as X from './kasus'
import * as T from './target'
import * as G from './agensi'
import * as M from './surel'
import * as N from './rencana'
import * as A from './pet'
import * as K from './ruang'
import * as Rmh from './rumah'
import * as Kel from './keluarga'
import type { Garasi } from './kendaraan'
import type { Ngojek } from './perjalanan'
import * as Tmu from './temu'
import * as Lhn from './lahan'
import * as Dpr from './dapur'
import * as Cua from './cuaca'
import type { Gear } from './gear'
import type * as P from './kamera'
import * as R from './room'
import * as S from './social'
import { obrolan, suasana } from './tema'
import * as Q from './wadai'
import * as F from './wfc'
import { KAFE } from './kafe'
import type { Cond, Dialogue, Effect, ItemDef, Look, TaskDef } from './schema'

export type TaskStatus = 'assigned' | 'in_progress' | 'internal_review' | 'client_review' | 'revision' | 'approved' | 'delivered' | 'evaluation' | 'closed'
/** The only legal moves. Everything that changes a task goes through `move`. */
export const FLOW: Record<TaskStatus, TaskStatus[]> = {
  assigned: ['in_progress'], in_progress: ['internal_review'], internal_review: ['client_review', 'in_progress'], client_review: ['revision', 'approved'],
  revision: ['in_progress'], approved: ['delivered'], delivered: ['evaluation'], evaluation: ['closed'], closed: []
}
export const STATUS_LABEL: Record<TaskStatus, string> = { assigned: 'Baru masuk', in_progress: 'Dikerjakan', internal_review: 'Cek mandiri', client_review: 'Diperiksa klien', revision: 'Perlu revisi', approved: 'Disetujui', delivered: 'Terkirim', evaluation: 'Menunggu hasil', closed: 'Selesai' }

export interface Task { uid: string; def: string; status: TaskStatus; assignedAt: number; deadline: number; readyAt: number; clarified: boolean; revisions: number; attempts: number; quality: number; bestQuality: number; satisfaction: number; performance: number; extended: boolean; late: boolean; feedback: string; result: Result | null; answer: Answer | null; history: { at: number; to: TaskStatus }[] }
export interface Invoice { id: string; label: string; client: string; amount: number; issued: number; paid: number | null }
export interface Project { id: string; fee: number; extra: number; scope: string | null; paidFinal: boolean }
export interface Post { id: string; platform: 'linimasa' | 'kilas'; task: string; at: number; likes: number; text: string; quality: number; live?: boolean; self?: boolean }
/** Where the player lives, and on what terms. */
export interface Kos { id: string; room: string; rent: number; every: number; due?: number; /** The day this deal began. */ from?: number; deposit?: number }
export interface Message { id: number; from: string; text: string; at: number; read: boolean }
export interface GameState {
  version: number; seed: number; rng: number; name: string; handle: string; look: Look; minutes: number; place: string; weather: string
  needs: Record<string, number>; money: number; ledger: { key: string; label: string; amount: number; at: number }[]; claimed: Record<string, true>
  xp: number; level: number; chapter: number; reputation: number; skills: Record<string, number>; perks: string[]
  owned: string[]; slots: Record<string, string | null>; room: R.Room; subs: Record<string, number>; wardrobe: { top: string[]; bottom: string[]; shoes: string[]; acc: string[]; hat: string[]; bag: string[]; neck: string[] }; bag: Record<string, number>; /** Outfits the player saved to change into with one tap. */ gaya?: ({ look: Partial<Look> } | null)[]
  npcs: Record<string, { rel: number; trust: number; met: boolean; lastChat: number; heard: string[] }>; flags: Record<string, number>; seen: string[]
  quests: Record<string, { step: number; done: boolean }>; tasks: Task[]; projects: Record<string, Project>; invoices: Invoice[]; posts: Post[]; messages: Message[]; portfolio: { task: string; stars: number; at: number; note: string }[]
  lastEventDay: number; gigs: { day: number; ids: string[] }; achievements: string[]; toasts: { id: number; kind: 'good' | 'info' | 'warn'; text: string }[]; rewards?: Reward[]; /** Whensapp chats with people in the story. */ wa?: O.WaState; album?: P.Shot[]; briefs?: Record<string, { shot: string; at: number; by: string; kind: 'foto' | 'video'; caption: string }>; counter: number; stats: Record<string, number>; kos: Kos; social: S.SocialState; boss?: B.Boss; woes?: W.Woes; quota?: number; viral?: X.Viral[]; over?: X.Over; goals?: T.Goals; sehat?: Z.Sehat; agency?: G.Agency; mail?: M.Box; plan?: N.Plan[]; todo?: N.Todo[]; /** Weather the story asked for. */ cuaca?: { w: Cua.Cuaca; sampai: number }; /** On the way somewhere: the trip itself decides who gets wet. */ atap?: boolean; /** How wet the clothes are, 100 is soaked. */ basah?: number; gear?: Gear; /** Ingredients, leftovers and recipes cooked. */ dapur?: Dpr.Dapur; lahan?: Lhn.Lahan; ngojek?: Ngojek; temu?: Tmu.Temu | null; garasi?: Garasi; rumah?: Rmh.Rumah; keluarga?: Kel.Keluarga; pets?: { list: A.Pet[]; food: number; out?: string }
}
export const VERSION = 6
export const DAY = 1440
export const day = (m: number) => Math.floor(m / DAY) + 1
export const hour = (m: number) => (m % DAY) / 60
export const weekday = (m: number) => Math.floor(m / DAY) % 7
export const DAYS = ['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu', 'Minggu']
export const clock = (m: number) => `${String(Math.floor(hour(m))).padStart(2, '0')}.${String(Math.floor(m % 60)).padStart(2, '0')}`
export const rupiah = (n: number) => `${n < 0 ? '-' : ''}Rp${Math.abs(Math.round(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`
const clamp = (v: number, a = 0, b = 100) => Math.max(a, Math.min(b, v))
export const taskDef = (id: string): TaskDef => C.tasks.find(t => t.id === id)!
export const itemDef = (id: string): ItemDef => C.items.find(i => i.id === id)!
export const clientName = (id: string) => C.npcs.find(n => n.id === id)?.name ?? id

export const DEFAULT_LOOK: Look = C.looks.player_f

export const kosHouse = (g: GameState) => g.kos.id === 'rumah' && g.rumah ? Rmh.house(g) : C.kos.houses.find(h => h.id === g.kos.id) ?? C.kos.houses[0]
/** Weekly price of a room, and what one payment comes to on the chosen terms. */
export function kosPrice(house: string, room: string, term: string) { const h = C.kos.houses.find(x => x.id === house)!, r = C.kos.rooms.find(x => x.id === room)!, t = C.kos.terms.find(x => x.id === term)!, k = (n: number) => Math.round(n / 5000) * 5000, week = k(h.rent * r.mult); return { week, pay: k(week * t.mult), days: t.days } }
export function newGame(o: { name: string; handle: string; look: Look; seed?: number; kos?: { id: string; room: string; term: string } }): GameState {
  const deal = o.kos ? kosPrice(o.kos.id, o.kos.room, o.kos.term) : null
  const seed = o.seed ?? 20260101
  const g: GameState = {
    version: VERSION, seed, rng: seed, name: o.name.trim() || 'Nara', handle: o.handle.replace(/[^a-z0-9._]/gi, '').toLowerCase() || 'nara.konten', look: { ...o.look }, minutes: 8 * 60, place: 'room', weather: 'clear',
    needs: Object.fromEntries(Object.entries(C.economy.needs).map(([k, v]) => [k, v.start])), money: 0, ledger: [], claimed: {}, xp: 0, level: 1, chapter: 1, reputation: 0,
    skills: Object.fromEntries(C.skills.skills.map(s => [s.id, 0])), perks: [], owned: ['laptop_old', 'desk', 'chair', 'bed'], slots: { laptop: 'laptop_old', desk: 'desk', chair: 'chair', bed: 'bed' }, room: { at: {}, more: {} }, subs: {},
    wardrobe: { top: ['tee', o.look.top], bottom: ['jeans', 'cuffed', o.look.bottom], shoes: ['kicks', 'slides', o.look.shoes], acc: ['none', 'glasses', 'roundglasses', o.look.acc], hat: ['none', o.look.hat ?? 'none'], bag: ['none', o.look.bag ?? 'none'], neck: ['none', o.look.neck ?? 'none'] }, bag: {},
    npcs: Object.fromEntries(C.npcs.map(n => [n.id, { rel: n.startRel, trust: 20, met: false, lastChat: -DAY, heard: [] }])), flags: {}, seen: [], quests: {}, tasks: [], projects: {}, invoices: [], posts: [], messages: [], portfolio: [],
    lastEventDay: 1, gigs: { day: 0, ids: [] }, achievements: [], toasts: [], counter: 1, stats: {}, kos: deal ? { id: o.kos!.id, room: o.kos!.room, rent: deal.pay, every: deal.days } : { id: 'kenanga', room: 'standar', rent: C.economy.rent.amount, every: C.economy.rent.everyDays }, social: S.newSocial(o.handle.replace(/[^a-z0-9._]/gi, '').toLowerCase() || 'nara.konten', o.name.trim() || 'Nara')
  }
  for (const k of Object.keys(g.wardrobe) as (keyof GameState['wardrobe'])[]) g.wardrobe[k] = [...new Set(g.wardrobe[k])]
  ledger(g, 'start', 'Tabungan awal', C.economy.startMoney)
  if (deal) { ledger(g, 'rent:1', `Bayar kos di depan, ${kosHouse(g).name}`, -deal.pay); for (const id of C.kos.rooms.find(r => r.id === o.kos!.room)!.items) { g.owned.push(id); const s = itemDef(id).slot; if (s) g.slots[s] = id } }
  R.fresh(g); update(g); return g
}
/** Something worth celebrating. Everything earned in one moment is shown together in a single popup, one icon each. `big` opens the popup; the rest ride along, or fall back to a small note. */
export interface Reward { key: string; kind: 'level' | 'chapter' | 'area' | 'cert' | 'quest' | 'badge' | 'perk' | 'skill' | 'point' | 'new' | 'uang'; icon: string; label: string; name: string; note?: string; id?: string; amount?: number }
export const BIG = ['level', 'chapter', 'area', 'cert', 'quest', 'badge', 'uang']
export function reward(g: GameState, r: Reward) { const list = (g.rewards ??= []), i = list.findIndex(x => x.key === r.key); if (i < 0) list.push(r); else list[i] = r; if (list.length > 24) list.shift() }
/** Hands over what is waiting. Without anything big it becomes ordinary notes instead of interrupting. */
export function takeRewards(g: GameState): Reward[] { const list = g.rewards ?? []; g.rewards = []; if (list.some(r => BIG.includes(r.kind))) return list.sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind)); for (const r of list) toast(g, `${r.label}: ${r.name}`, r.kind === 'new' ? 'info' : 'good'); return [] }
const ORDER = ['level', 'chapter', 'cert', 'area', 'quest', 'badge', 'uang', 'perk', 'skill', 'point', 'new']
const gains = (fx: Effect[]) => fx.map(e => e.type === 'xp' ? `+${e.add} XP` : e.type === 'reputation' ? `+${e.add} reputasi` : e.type === 'money' ? rupiah(e.add) : '').filter(Boolean).join(', ')
export function toast(g: GameState, text: string, kind: 'good' | 'info' | 'warn' = 'info') { g.toasts.push({ id: g.counter++, kind, text }); if (g.toasts.length > 6) g.toasts.shift() }
export function message(g: GameState, from: string, text: string) { g.messages.push({ id: g.counter++, from, text, at: g.minutes, read: false }) }

// ---------------------------------------------------------------- money: every movement has a unique key
export function ledger(g: GameState, key: string, label: string, amount: number, from?: string): boolean {
  if (g.claimed['$' + key]) return false
  if (amount < 0 && g.money + amount < 0) return false
  g.claimed['$' + key] = true; rule(g, () => { g.money += amount }); g.ledger.push({ key, label, amount, at: g.minutes })
  if (amount > 0 && key !== 'start') reward(g, { key: 'uang:' + key, kind: 'uang', icon: 'wallet', label: from ? `Dari ${from}` : 'Uang masuk', name: `+${rupiah(amount)}`, note: label, amount }); return true
}
function once(g: GameState, key: string): boolean { if (g.claimed[key]) return false; g.claimed[key] = true; return true }
export function issueInvoice(g: GameState, id: string, label: string, client: string, amount: number) { if (amount <= 0 || g.invoices.some(i => i.id === id)) return; g.invoices.push({ id, label, client, amount: Math.round(amount), issued: g.minutes, paid: null }) }
export function payInvoice(g: GameState, id: string): boolean {
  const i = g.invoices.find(x => x.id === id); if (!i || i.paid !== null) return false
  if (!ledger(g, 'inv:' + id, i.label, i.amount, i.client)) return false
  i.paid = g.minutes; return true
}
// ---------------------------------------------------------------- progression
export const xpFor = (lv: number) => Math.round(C.levels.base * Math.pow(C.levels.growth, lv - 1) + C.levels.linear * (lv - 1))
export const title = (g: GameState) => [...C.levels.titles].reverse().find(t => g.level >= t.from)!.title
export const levelCap = (g: GameState) => C.chapters.find(c => c.id === g.chapter)!.levelCap
/** A day has room for so much learning: past this, extra work still counts, but only a third as much. */
export const xpRoom = (g: GameState) => 100 + g.level * 12
export const xpToday = (g: GameState) => (g.stats['xp:' + day(g.minutes)] ?? 0)
export function addXp(g: GameState, n: number) {
  const k = 'xp:' + day(g.minutes), had = xpToday(g), full = Math.max(0, Math.min(n, xpRoom(g) - had)); if (!(k in g.stats)) for (const o of Object.keys(g.stats)) if (o.startsWith('xp:')) delete g.stats[o]
  g.stats[k] = had + n; rule(g, () => { g.xp += Math.round(full + (n - full) / 3)
  while (g.level < Math.min(C.levels.max, levelCap(g)) && g.xp >= xpFor(g.level)) { g.xp -= xpFor(g.level); g.level++; g.needs.energy = clamp(g.needs.energy + 25); const t = C.levels.titles.find(x => x.from === g.level); reward(g, { key: 'level', kind: 'level', icon: 'up', label: 'Naik level', name: `Level ${g.level}`, note: title(g) }); if (t) reward(g, { key: 'title', kind: 'perk', icon: 'career', label: 'Gelar baru', name: t.title }); const pts = perkPoints(g); if (pts > 0) reward(g, { key: 'point', kind: 'point', icon: 'star', label: 'Poin keahlian', name: `${pts} poin siap dipakai` }) }
  if (g.level >= levelCap(g)) g.xp = Math.min(g.xp, xpFor(g.level)) // grinding stops at the chapter gate
  })
}
export const skillLevel = (g: GameState, s: string) => Math.min(C.skills.maxLevel, Math.floor(Math.sqrt((g.skills[s] ?? 0) / (C.skills.xpPerLevel / 2.5))))
export const skillNeed = (lv: number) => lv * lv * (C.skills.xpPerLevel / 2.5)
export function addSkill(g: GameState, s: string, n: number) { if (!(s in g.skills)) return; const a = skillLevel(g, s); g.skills[s] += n; const b = skillLevel(g, s); if (b > a) reward(g, { key: 'skill:' + s, kind: 'skill', icon: 'skill', label: 'Keahlian naik', name: `${C.skills.skills.find(x => x.id === s)!.name} level ${b}` }) }
export const perkPoints = (g: GameState) => g.level - g.perks.length
export function perkState(g: GameState, id: string): 'owned' | 'ready' | 'locked' { const p = C.skills.perks.find(x => x.id === id)!; if (g.perks.includes(id)) return 'owned'; return perkPoints(g) > 0 && skillLevel(g, p.skill) >= p.level && (!p.requires || g.perks.includes(p.requires)) ? 'ready' : 'locked' }
export function buyPerk(g: GameState, id: string): boolean { if (perkState(g, id) !== 'ready') return false; g.perks.push(id); toast(g, `Keahlian baru: ${C.skills.perks.find(p => p.id === id)!.name}`, 'good'); return true }
const perks = (g: GameState) => C.skills.perks.filter(p => g.perks.includes(p.id)).map(p => p.effect)
export const hasHint = (g: GameState, type: string) => perks(g).some(e => e.hint?.includes(type))
export const chapterReady = (g: GameState, id = g.chapter) => C.chapters.find(c => c.id === id)!.milestones.every(m => check(g, m.cond))

// ---------------------------------------------------------------- conditions + effects (shared by quests, dialogue, events)
/** Everything clients have ever paid. */
export const income = (g: GameState) => g.ledger.reduce((a, l) => a + (l.key.startsWith('inv:') && l.amount > 0 ? l.amount : 0), 0)
/** Stamina: every level makes the day a little lighter. */
export const maksEnergi = (g: GameState) => Math.min(260, 100 + (g.level - 1) * 6)
export const kuat = (g: GameState) => maksEnergi(g) / 100
/** Energy left, in the same points that work costs. */
export const tenaga = (g: GameState) => g.needs.energy * kuat(g)
export const areaOpen = (g: GameState, id: string) => { if (id === 'kantorku') return (g.agency?.office ?? 0) >= 1; const a = C.areas.find(x => x.id === id)!; return !a.soon && (!a.open || suasana().buka.includes(id) || `area_${id}` in g.flags || check(g, a.open)) }
/** Which part of town a room belongs to. */
export const areaOf = (place: string) => (place === 'petshop' ? 'taman' : KAFE[place] ? KAFE[place].area : C.areas.some(a => a.id === place) ? place : 'gang')
export function check(g: GameState, c: Cond): boolean {
  switch (c.type) {
    case 'always': return true
    case 'quota': return W.quota(g) >= c.gte
    case 'count': return (g.stats[c.stat] ?? 0) >= c.gte
    case 'sewa': return X.canPay(g, c.part)
    case 'tim': return (g.agency?.staff.length ?? 0) >= c.gte
    case 'flag': return c.flag in g.flags
    case 'notFlag': return !(c.flag in g.flags)
    case 'met': return !!g.npcs[c.npc]?.met
    case 'notMet': return !g.npcs[c.npc]?.met
    case 'questDone': return !!g.quests[c.quest]?.done
    case 'task': return g.tasks.some(t => t.def === c.task && c.in.includes(t.status))
    case 'stat': return (c.stat === 'money' ? g.money : g[c.stat]) >= c.gte
    case 'skill': return skillLevel(g, c.skill) >= c.gte
    case 'portfolio': return g.portfolio.length >= c.gte
    case 'needBelow': return g.needs[c.need] < c.lt
    case 'time': return hour(g.minutes) >= c.from && hour(g.minutes) < c.to
    case 'income': return income(g) >= c.gte
    case 'weekday': return c.in.includes(weekday(g.minutes))
    case 'rel': return (g.npcs[c.npc]?.rel ?? 0) >= c.gte
    case 'all': return c.of.every(x => check(g, x))
    case 'any': return c.of.some(x => check(g, x))
  }
}
export function apply(g: GameState, fx: Effect[] | undefined) {
  for (const e of fx ?? []) switch (e.type) {
    case 'flag': setFlag(g, e.flag); break
    case 'sehat': if (e.do === 'kena') Z.kena(g, e.id!, true); else if (e.do === 'pingsan') Z.pingsan(g); else Z.ubah(g, e.add ?? 0); break
    case 'hapus': delete g.flags[e.flag]; break
    case 'ingat': toast(g, `${e.who} akan mengingat ini`); break
    case 'xp': addXp(g, e.add); break
    case 'reputation': g.reputation = Math.max(0, g.reputation + e.add); break
    case 'need': g.needs[e.need] = clamp(g.needs[e.need] + e.add); break
    case 'rel': addRel(g, e.npc, e.add); break
    case 'skill': addSkill(g, e.skill, e.add); break
    case 'message': message(g, e.from, e.text); break
    case 'task': assign(g, e.task); break
    case 'chapter': if (g.chapter < e.to && chapterReady(g, e.to - 1)) { rule(g, () => { g.chapter = e.to }); reward(g, { key: 'chapter', kind: 'chapter', icon: 'flag', label: `Bab ${e.to} dimulai`, name: C.chapters[e.to - 1].title }) } break
    case 'deal': startProject(g, e.project, e.fee); break
    case 'time': pass(g, e.add); break
    case 'quota': g.quota = clamp(W.quota(g) + e.add); break
    case 'woe': W.start(g, e.id, e.hours); break
    case 'boss': if (e.do === 'point') { if (g.boss) g.boss.pts += e.add ?? 0 } else B.act(g, e.do); break
    case 'weather': Cua.paksa(g, e.value); break
    case 'plan': case 'game': case 'viral': case 'reda': case 'owe': case 'sewa': case 'lepas': case 'tim': X.apply(g, e); break
    case 'money': ledger(g, 'fx' + g.counter++, e.label, e.add); break
  }
}
export function setFlag(g: GameState, f: string) { if (!(f in g.flags)) g.flags[f] = g.minutes }
export function addRel(g: GameState, npc: string, n: number) { const r = g.npcs[npc]; if (!r) return; if (n > 0) n += perks(g).reduce((a, p) => a + (p.rel ?? 0), 0); r.rel = clamp(r.rel + n); r.trust = clamp(r.trust + n * 0.6) }

// ---------------------------------------------------------------- tasks
export function canAssign(g: GameState, id: string): boolean { const d = taskDef(id); if (!d || (d.requiresFlag && !(d.requiresFlag in g.flags))) return false; return d.gig ? !g.tasks.some(t => t.def === id && t.status !== 'closed') : !g.tasks.some(t => t.def === id) }
export function assign(g: GameState, id: string): Task | null {
  if (!canAssign(g, id)) return null
  const d = taskDef(id), n = g.tasks.filter(t => t.def === id).length
  const t: Task = { uid: n ? `${id}#${n + 1}` : id, def: id, status: 'assigned', assignedAt: g.minutes, deadline: Math.round(g.minutes + d.deadlineHours * 60), readyAt: 0, clarified: false, revisions: 0, attempts: 0, quality: 0, bestQuality: 0, satisfaction: 0, performance: 0, extended: false, late: false, feedback: '', result: null, answer: null, history: [{ at: g.minutes, to: 'assigned' }] }
  g.tasks.push(t); toast(g, `Tugas baru: ${d.title}`); return t
}
export const depsMet = (g: GameState, t: Task) => (taskDef(t.def).deps ?? []).every(d => g.tasks.some(x => x.def === d && ['approved', 'delivered', 'evaluation', 'closed'].includes(x.status)))
export function move(g: GameState, t: Task, to: TaskStatus) { if (!FLOW[t.status].includes(to)) throw new Error(`Perpindahan tidak sah: ${t.status} ke ${to}`); t.status = to; t.history.push({ at: g.minutes, to }) }
export function clarify(g: GameState, uid: string): boolean { const t = g.tasks.find(x => x.uid === uid)!, d = taskDef(t.def); if (!d.clarify || t.clarified || !['assigned', 'in_progress', 'revision'].includes(t.status)) return false; t.clarified = true; addSkill(g, 'komunikasi', 5); pass(g, 10); return true }
export function extend(g: GameState, uid: string): 'ok' | 'no' {
  const t = g.tasks.find(x => x.uid === uid)!, d = taskDef(t.def); if (t.extended || t.late || !['assigned', 'in_progress', 'revision'].includes(t.status)) return 'no'
  const rel = g.npcs[d.client]?.trust ?? 35, early = (t.deadline - g.minutes) / (d.deadlineHours * 60), p = 0.35 + rel / 200 + skillLevel(g, 'komunikasi') * 0.07 + (early > 0.4 ? 0.3 : 0)
  t.extended = true; addSkill(g, 'komunikasi', 5)
  if (hashRoll(g.seed, 'ext' + uid) < p) { t.deadline += 12 * 60; toast(g, `${clientName(d.client)} setuju: tenggat mundur 12 jam`, 'good'); return 'ok' }
  toast(g, `${clientName(d.client)} belum bisa memundurkan tenggat`, 'warn'); return 'no'
}
export function declineTask(g: GameState, uid: string): boolean { const i = g.tasks.findIndex(x => x.uid === uid); if (i < 0 || !taskDef(g.tasks[i].def).gig || g.tasks[i].status !== 'assigned') return false; g.tasks.splice(i, 1); toast(g, 'Kamu menolak pekerjaan itu dengan sopan'); return true }

export function workMinutes(g: GameState, d: TaskDef): number {
  let k = 1; const main = Object.entries(d.skills).sort((a, b) => b[1] - a[1])[0][0]
  for (const id of active(g)) { const e = itemDef(id).effect; k *= 1 - (e?.speed ?? 0); k *= 1 - (e?.speedSkill?.[main] ?? 0) }
  for (const p of perks(g)) k *= 1 - (p.speed ?? 0)
  k *= (1 - (kosHouse(g).effect.speed ?? 0)) * W.slow(g) * Z.lambat(g) * F.fokus(g) * (g.place === 'kantorku' ? 0.9 : 1)
  k *= 1 - skillLevel(g, main) * 0.02; if (g.needs.energy < 25) k *= 1.25; if (g.needs.mood < 25) k *= 1.1
  return Math.max(10, Math.round((d.durationMin * k) / 5) * 5)
}
export const workEnergy = (g: GameState, d: TaskDef) => Math.round(d.energy * active(g).reduce((k, id) => k * (1 - (itemDef(id).effect?.comfort ?? 0)), 1))
/** Items whose bonus applies right now: placed gear and paid subscriptions. */
export const active = (g: GameState) => [...R.shown(g), ...Object.keys(g.subs)]
export type StartBlock = 'deps' | 'tired' | 'status' | null
export function startBlock(g: GameState, t: Task): StartBlock { if (!['assigned', 'in_progress', 'revision'].includes(t.status)) return 'status'; if (!depsMet(g, t)) return 'deps'; if (g.needs.energy < 8) return 'tired'; return null }
export function begin(g: GameState, uid: string): boolean { const t = g.tasks.find(x => x.uid === uid)!; if (startBlock(g, t)) return false; if (t.status !== 'in_progress') move(g, t, 'in_progress'); return true }

/** Grade the work, spend time and energy, then wait at the self-check stage. */
export function submit(g: GameState, uid: string, a: Answer): Result {
  const t = g.tasks.find(x => x.uid === uid)!; if (t.status !== 'in_progress') throw new Error('Tugas belum dimulai')
  const d = taskDef(t.def), r = grade(C.challenges[d.challenge], a)
  const used = t.attempts ? 0.4 : 1; t.attempts++; t.quality = r.quality; t.bestQuality = Math.max(t.bestQuality, r.quality); t.result = r; t.answer = a
  move(g, t, 'internal_review'); g.needs.energy = clamp(g.needs.energy - (workEnergy(g, d) * used) / kuat(g)); const lama = Math.round(workMinutes(g, d) * used); pass(g, lama); Z.kerja(g, lama); return r
}
export const rework = (g: GameState, uid: string) => { const t = g.tasks.find(x => x.uid === uid)!; if (t.status === 'internal_review') move(g, t, 'in_progress') }
export function sendToClient(g: GameState, uid: string) {
  const t = g.tasks.find(x => x.uid === uid)!; if (t.status !== 'internal_review') return
  move(g, t, 'client_review'); t.late = g.minutes > t.deadline; t.readyAt = g.minutes + 30 + Math.round(hashRoll(g.seed, 'rev' + uid + t.attempts) * 60)
}
/** Client taste is separate from quality: good work can bounce, weak work can pass, skill shifts the odds. */
export function clientScore(g: GameState, t: Task): number {
  const d = taskDef(t.def), n = g.npcs[d.client], taste = (hashRoll(g.seed, `taste${t.uid}:${t.revisions}`) - 0.5) * 22
  return clamp(t.quality * 0.78 + (n ? n.rel * 0.12 + n.trust * 0.06 : 9) + (t.clarified ? 7 + perks(g).reduce((a, p) => a + (p.clarify ?? 0), 0) * 3 : 0) + skillLevel(g, 'komunikasi') * 1.5 + perks(g).reduce((a, p) => a + (p.satisfaction ?? 0), 0) + taste + t.revisions * 6 - (t.late ? 12 : 0))
}
function review(g: GameState, t: Task) {
  const d = taskDef(t.def); t.satisfaction = Math.round(clientScore(g, t))
  if (t.satisfaction >= d.threshold || t.revisions >= 3) {
    move(g, t, 'approved'); t.feedback = t.quality >= 78 ? 'Pas sekali. Terima kasih!' : t.quality >= 55 ? 'Sudah oke, kita pakai.' : 'Hmm, ya sudah, kita coba pakai ini dulu.'
    toast(g, `${clientName(d.client)} menyetujui ${d.title}`, 'good'); deliver(g, t)
  } else {
    move(g, t, 'revision'); t.revisions++; const weak = [...(t.result?.criteria ?? [])].sort((a, b) => a.score / a.max - b.score / b.max)[0]
    t.feedback = weak && weak.score / weak.max < 0.8 ? `Bagian "${weak.label}" masih kurang. ${weak.note}` : 'Sudah bagus, tapi rasanya belum "nendang". Coba satu versi lagi, ya.'
    t.deadline = Math.max(t.deadline, g.minutes + 12 * 60); toast(g, `${clientName(d.client)} minta revisi: ${d.title}`, 'warn')
  }
}
function deliver(g: GameState, t: Task) {
  const d = taskDef(t.def); move(g, t, 'delivered')
  if (d.reward.money) { const amt = Math.round((d.reward.money * (t.late ? 1 - C.economy.latePenalty : 1)) / 1000) * 1000; issueInvoice(g, 'task:' + t.uid, d.title, clientName(d.client), amt); payInvoice(g, 'task:' + t.uid); setFlag(g, 'paid_' + d.id) }
  if (once(g, 'xp:' + t.uid)) { addXp(g, Math.round(d.reward.xp * (0.6 + t.quality / 200))); for (const [s, n] of Object.entries(d.skills)) addSkill(g, s, Math.round(n * (0.5 + t.quality / 130))); g.reputation = Math.max(0, g.reputation + (t.quality >= 60 ? d.reward.reputation : t.quality >= 40 ? 1 : 0) - (t.late ? 1 : 0)); addRel(g, d.client, t.quality >= 75 ? 4 : 2) }
  if (!g.portfolio.some(p => p.task === d.id)) g.portfolio.push({ task: d.id, stars: t.result?.stars ?? 1, at: g.minutes, note: '' })
  else { const p = g.portfolio.find(x => x.task === d.id)!; p.stars = Math.max(p.stars, t.result?.stars ?? 1) }
  if (d.platform) { S.ensureClient(g, d.client); toast(g, `${d.title} siap diunggah dari akun klien`) }
  if (d.platform) g.posts.push({ live: false, id: t.uid, platform: d.platform, task: d.id, at: g.minutes, likes: 0, text: t.answer?.type === 'write' ? t.answer.text : d.title, quality: t.quality })
  t.readyAt = g.minutes + (d.platform ? 180 : 60); move(g, t, 'evaluation')
  const pr = C.projects.find(p => p.scopeChange?.after === d.id); if (pr && g.projects[pr.id] && !g.projects[pr.id].scope) { setFlag(g, 'scope_pending'); message(g, clientName(pr.client), 'Ada yang mau saya tambahkan. Mampir ke kafe sebentar, ya.') }
}
function evaluate(g: GameState, t: Task) {
  const d = taskDef(t.def); const p = g.posts.find(x => x.id === t.uid); t.performance = Math.round(clamp(t.quality * 0.8 + hashRoll(g.seed, 'perf' + t.uid) * 28 - 4 + (p?.self ? 6 : 0))); if (p && p.live === false) { p.live = true; p.at = g.minutes } if (p) p.likes = Math.round((40 + g.reputation * 9) * (0.4 + t.performance / 60))
  move(g, t, 'closed'); g.stats.closed = (g.stats.closed ?? 0) + 1; if (t.performance >= 85) g.reputation += 1
  toast(g, d.platform ? `${d.title} tayang: ${p?.likes} suka` : `${d.title} selesai dipakai klien`)
  const pr = C.projects.find(x => x.tasks.includes(d.id)), s = pr && g.projects[pr.id]
  if (pr && s && !s.paidFinal && pr.tasks.every(id => g.tasks.some(x => x.def === id && x.status === 'closed'))) { s.paidFinal = true; const dep = Math.round(s.fee * C.economy.depositRate); issueInvoice(g, 'final:' + pr.id, `Pelunasan ${pr.title}`, clientName(pr.client), s.fee - dep + s.extra); payInvoice(g, 'final:' + pr.id) }
}
function startProject(g: GameState, id: string, fee: number) {
  if (g.projects[id]) return; const p = C.projects.find(x => x.id === id)!; g.projects[id] = { id, fee, extra: 0, scope: null, paidFinal: false }
  issueInvoice(g, 'dp:' + id, `Uang muka ${p.title}`, clientName(p.client), Math.round(fee * C.economy.depositRate)); payInvoice(g, 'dp:' + id); for (const t of p.tasks) assign(g, t)
}
export function resolveScope(g: GameState, projectId: string, optId: string): string {
  const p = C.projects.find(x => x.id === projectId)!, s = g.projects[projectId], o = p.scopeChange!.options.find(x => x.id === optId)!; if (!s || s.scope) return ''
  s.scope = optId; const bonus = 1 + perks(g).reduce((a, x) => a + (x.scope ?? 0), 0); s.extra = Math.round((o.fee * bonus) / 1000) * 1000
  addRel(g, p.client, o.rel); if (o.energy) g.needs.energy = clamp(g.needs.energy + o.energy); if (o.mood) g.needs.mood = clamp(g.needs.mood + o.mood); for (const [k, v] of Object.entries(o.xp)) addSkill(g, k, v)
  if (o.hours) for (const t of g.tasks) if (p.tasks.includes(t.def) && !['delivered', 'evaluation', 'closed'].includes(t.status)) t.deadline += o.hours * 60
  setFlag(g, 'scope_done'); return o.result
}
export function finishLesson(g: GameState, id: string, a: Answer): Result {
  const r = grade(C.challenges[id], a); g.needs.energy = clamp(g.needs.energy - (5) / kuat(g)); pass(g, 35)
  if (r.quality >= 60 && once(g, 'lesson:' + id)) { setFlag(g, 'lesson_' + id); addXp(g, 18); addSkill(g, K.lesson(id)?.skill ?? 'strategi', K.here(g) ? 20 : 16) }
  if (r.quality >= 60) K.record(g, id, r.quality)
  update(g); return r
}
export function gigsToday(g: GameState): string[] {
  const d = day(g.minutes); if (g.gigs.day !== d) { const pool = C.tasks.filter(t => t.gig && t.client !== 'dinur').map(t => t.id); g.gigs = { day: d, ids: pool.map(id => [hashRoll(g.seed, `gig${d}${id}`), id] as const).sort((a, b) => a[0] - b[0]).slice(0, 4).map(x => x[1]) } }
  return g.gigs.ids.slice(0, X.spreading(g) ? 1 : g.agency ? 4 : 2).filter(id => canAssign(g, id) && !g.tasks.some(t => t.def === id && day(t.assignedAt) === d))
}
// ---------------------------------------------------------------- shop, room, clothes
export type BuyResult = 'ok' | 'owned' | 'poor' | 'base'
export function buy(g: GameState, id: string): BuyResult {
  const i = itemDef(id); if (i.base && i.base !== g.look.base) return 'base'
  if (i.subscription ? id in g.subs : g.owned.includes(id)) return 'owned'
  if (g.money < i.price) return 'poor'
  if (!ledger(g, i.subscription ? `sub:${id}:${g.minutes}` : 'buy:' + id, i.name, -i.price)) return 'poor'
  if (i.subscription) g.subs[id] = g.minutes + C.economy.subscriptionDays * DAY
  else { g.owned.push(id); if (R.decorItem(id) && !R.unpack(g, id)) toast(g, `${i.name} menunggu di gudang. Buka Tata kamar untuk memasangnya`); if (i.wear) g.wardrobe[i.wear.part].push(i.wear.value) }
  g.needs.mood = clamp(g.needs.mood + 4); toast(g, `${i.name} sudah jadi milikmu`, 'good'); update(g); return 'ok'
}
export function wear(g: GameState, patch: Partial<Look>): boolean { for (const k of ['top', 'bottom', 'shoes', 'acc', 'hat', 'bag', 'neck'] as const) if (patch[k] && !g.wardrobe[k].includes(patch[k]!)) return false; g.look = { ...g.look, ...patch }; return true }
export const cozy = (g: GameState) => active(g).reduce((a, id) => a + (itemDef(id).effect?.cozy ?? 0), 0)

// ---------------------------------------------------------------- everyday actions
export type Eatery = 'food' | 'warung' | 'cafe' | 'pujasera' | 'pantai' | 'apotek' | 'kafe_kota' | 'kafe_taman' | 'kafe_pantai'
/** Half an hour of running: a little tired, much lighter. */
export function jog(g: GameState) { pass(g, 30); Z.gerak(g); g.needs.mood = clamp(g.needs.mood + 9); g.needs.energy = clamp(g.needs.energy - (5) / kuat(g)); g.needs.hunger = clamp(g.needs.hunger - 5); if (once(g, 'jog:' + day(g.minutes))) addXp(g, 4); update(g) }
/** Sitting somewhere nice until an idea arrives. The first time in each place counts most. */
export function inspire(g: GameState) { pass(g, 25); g.needs.mood = clamp(g.needs.mood + 7); if (once(g, `idea:${g.place}:${day(g.minutes)}`)) { addSkill(g, 'strategi', 5); toast(g, 'Dapat satu ide konten', 'good') } if (once(g, 'visit:' + g.place)) addXp(g, 12); update(g) }
export function eat(g: GameState, where: Eatery, id: string): boolean {
  if (Q.menahan(g)) { toast(g, 'Sedang puasa. Tunggu jam 18.00, ya'); return false }
  const f = C.economy[where].find(x => x.id === id)!; if (f.item && !(g.bag[f.item] > 0)) return false; if (g.money < f.cost) return false
  if (f.cost) ledger(g, `eat:${g.counter++}`, f.name, -f.cost); if (f.item) g.bag[f.item]--
  const lapar = g.needs.hunger; pass(g, f.minutes ?? (f.obat || where === 'apotek' ? 5 : 20)); Z.makan(g, f, lapar); g.needs.hunger = clamp(g.needs.hunger + f.hunger); g.needs.mood = clamp(g.needs.mood + f.mood); g.needs.energy = clamp(g.needs.energy + (f.energy ?? 0)); setFlag(g, 'ate'); update(g); return true
}
export function sleep(g: GameState, nap = false) {
  const h = hour(g.minutes), mins = nap ? 60 : Math.round(((h < 5 ? 7 : 31) - h) * 60); const bonus = 1 + active(g).reduce((a, id) => a + (itemDef(id).effect?.sleep ?? 0), 0) + (kosHouse(g).effect.sleep ?? 0)
  const hunger = g.needs.hunger; pass(g, mins, true); if (!nap) W.rested(g); g.needs.energy = Math.min(Z.maks(g), clamp(g.needs.energy + (nap ? 14 : 82) * bonus)); g.needs.hunger = clamp(hunger - (nap ? 3 : 18)); g.needs.mood = clamp(g.needs.mood + (nap ? 4 : 12) + (nap ? 0 : cozy(g) + (kosHouse(g).effect.mood ?? 0))); update(g)
}
export function pickMango(g: GameState): boolean { if (!once(g, 'mango:' + day(g.minutes))) return false; g.bag.mango = (g.bag.mango ?? 0) + 1; g.needs.mood = clamp(g.needs.mood + 3); toast(g, 'Dapat satu mangga matang', 'good'); return true }
export const mangoReady = (g: GameState) => !g.claimed['mango:' + day(g.minutes)]
export function pet(g: GameState) { if (once(g, 'pet:' + day(g.minutes))) { g.needs.mood = clamp(g.needs.mood + 6); toast(g, 'Oyen mendengkur. Suasana hati naik', 'good') } }
export function read(g: GameState) { pass(g, 45); const s = C.skills.skills[Math.floor(roll(g) * C.skills.skills.length)].id; if (once(g, 'read:' + day(g.minutes))) addSkill(g, s, 6); g.needs.mood = clamp(g.needs.mood + 3); update(g) }
export function hangout(g: GameState) { pass(g, 60); g.needs.social = clamp(g.needs.social + 14); g.needs.mood = clamp(g.needs.mood + 6); update(g) }

// ---------------------------------------------------------------- people
export function npcAt(g: GameState, id: string) { const keluar = Kel.jadwal(g, id); if (keluar) return keluar as (typeof C.npcs)[number]['schedule'][number]; const n = C.npcs.find(x => x.id === id)!, h = hour(g.minutes), s = n.schedule.find(s => h >= s.from && h < s.to)!; return n.cond && !check(g, n.cond) ? { from: s.from, to: s.to, place: null, act: 'sleep' } as typeof s : s }
export interface Talk { id: string; tree: Dialogue }
export function pickDialogue(g: GameState, npc: string): Talk {
  const job = npc === 'dinur' ? B.waiting(g) : null; if (job) return { id: 'agenda', tree: B.talk(g, job) }
  const best = [...Object.entries(C.dialogues), ...T2.pribadi(npc, g.place)].filter(([id, d]) => d.npc === npc && !(d.once && g.seen.includes(id)) && (!d.cond || check(g, d.cond))).sort((a, b) => (b[1].priority ?? 0) - (a[1].priority ?? 0))[0]
  if (best) return { id: best[0], tree: T2.susun(g, best[1]) }
  const n = g.npcs[npc], pool = (C.smalltalk[npc] ?? []).filter(s => !s.cond || check(g, s.cond)); let fresh = pool.filter(s => !n.heard.includes(s.t)); if (!fresh.length) { n.heard = n.heard.slice(-1); fresh = pool.filter(s => !n.heard.includes(s.t)) }
  const special = fresh.filter(s => s.cond), from = special.length ? special : fresh, pesta = obrolan(), kini = `tema:${npc}:${day(g.minutes)}`, s = pesta.length && !g.claimed[kini] ? { t: pesta[Math.floor(hashRoll(g.seed, kini) * pesta.length)], mood: 'happy' } : from[Math.floor(roll(g) * from.length)] ?? pool[0]; if (pesta.length && !g.claimed[kini]) g.claimed[kini] = true; else n.heard.push(s.t)
  return { id: 'small', tree: { start: 'a', npc, nodes: { a: { by: npc, text: s.t, mood: s.mood, options: [{ t: 'Ngobrol sebentar', next: 'b' }, { t: 'Sampai nanti', next: 'c' }] }, b: { by: npc, text: 'Enak juga ngobrol begini. Hati-hati di jalan, ya.', mood: 'happy', end: true, effects: [{ type: 'need', need: 'social', add: 12 }, { type: 'rel', npc, add: 2 }] }, c: { by: npc, text: 'Oke, sampai nanti.', end: true, effects: [{ type: 'need', need: 'social', add: 4 }] } } } }
}
/** A mini-game from a longer story: half the effort of real work, and it decides how the story goes on. */
export function finishCase(g: GameState, id: string, a: Answer): Result { const r = grade(C.challenges[id], a); g.needs.energy = clamp(g.needs.energy - (4) / kuat(g)); pass(g, 25); addSkill(g, 'komunikasi', r.quality >= 60 ? 10 : 4); if (r.quality >= 60) addXp(g, 12); X.played(g, r.quality); update(g); return r }
export function finishDialogue(g: GameState, npc: string | undefined, id: string) { if (id !== 'small' && id !== 'agenda' && id !== 'woe' && !g.seen.includes(id)) g.seen.push(id); if (id.startsWith('s_')) setFlag(g, id); if (npc && g.npcs[npc]) { Kel.bertemu(g, npc); const n = g.npcs[npc]; n.met = true; if (g.minutes - n.lastChat > 240) { addRel(g, npc, 1); n.lastChat = g.minutes } } pass(g, 10); update(g) }

// ---------------------------------------------------------------- time
/** Advance the clock. Large jumps are split so nothing scheduled in between is skipped. */
export function pass(g: GameState, mins: number, asleep = false) {
  let left = mins; for (const [k, v] of Object.entries(C.economy.needs)) if (!Number.isFinite(g.needs[k])) g.needs[k] = v.start
  while (left > 0) {
    const step = Math.min(left, 15), before = day(g.minutes), was = g.minutes; left -= step; g.minutes += step; Q.step(g, was); G.step(g, was); Tmu.step(g)
    if (!asleep) for (const [k, v] of Object.entries(C.economy.needs)) g.needs[k] = clamp(g.needs[k] + (v.perHour * step * (k === 'hunger' && Q.menahan(g) ? 0.45 : k === 'energy' ? 1 / kuat(g) : 1)) / 60)
    else for (const k of ['mood', 'social']) g.needs[k] = clamp(g.needs[k] - 0.02 * step)
    for (const t of g.tasks) { if (t.status === 'client_review' && g.minutes >= t.readyAt) review(g, t); else if (t.status === 'evaluation' && g.minutes >= t.readyAt) evaluate(g, t) }
    Z.step(g, step, asleep); S.step(g); N.step(g); O.step(g); if (day(g.minutes) !== before) newDay(g); Cua.step(g, step, !!asleep)
  }
}
function newDay(g: GameState) {
  const d = day(g.minutes); Lhn.newDay(g, Cua.hujan(g) || Cua.pernahHujan(g, d - 1)); Dpr.newDay(g)
  if (rentDay(g, d) && !g.claimed['$rent:' + d]) { const r = { label: `Sewa ${kosHouse(g).name}`, amount: g.kos.rent }; if (!ledger(g, 'rent:' + d, r.label, -r.amount)) { if (once(g, 'rentlate:' + d)) { g.stats.debt = (g.stats.debt ?? 0) + r.amount; X.late(g); message(g, kosHouse(g).mom.name, `Sewanya belum masuk, ya. Ibu tunggu paling lama ${X.daysLeft(g)} hari lagi.`) } } }
  for (const [id, until] of Object.entries(g.subs)) if (g.minutes >= until) { if (ledger(g, `sub:${id}:${d}`, `${itemDef(id).name} (perpanjangan)`, -itemDef(id).price)) g.subs[id] = until + C.economy.subscriptionDays * DAY; else { delete g.subs[id]; toast(g, `${itemDef(id).name} berhenti karena saldo kurang`, 'warn') } }
  Z.newDay(g); B.newDay(g); G.newDay(g); M.newDay(g); N.newDay(g); A.newDay(g); W.newDay(g); Rmh.newDay(g); Kel.newDay(g); Tmu.newDay(g); if (X.spreading(g)) g.needs.mood = clamp(g.needs.mood - 6)
  if (g.kos.rent > 0 && X.nextRent(g) - d === 2 && !g.stats.debt && 'class_done' in g.flags && hashRoll(g.seed, 'awal' + d) < 0.5) X.plan(g, 'sewa_awal', 8)
  if (g.lastEventDay < d && roll(g) < 0.6) { g.lastEventDay = d; const e = pickWeighted(g, C.events.filter(x => check(g, x.cond))); if (e) { apply(g, e.effects); message(g, e.title, e.text) } }
}
/** Rent falls due every so many days, counted from the day you moved in. */
export const rentDay = (g: GameState, d: number) => { const f = g.kos.from ?? 1; return g.kos.rent > 0 && d > f && (d - f) % g.kos.every === 0 }
/** Small real-time tick from the game loop. */
export function tick(g: GameState, mins: number) { if (g.over) return; pass(g, mins); if ((g.stats.debt ?? 0) > 0 && g.money >= g.stats.debt + 50000) X.pay(g, 'bayar'); X.evict(g); if (!g.over) { Z.tick(g); W.tick(g) } update(g) }

const ACH: [string, string, (g: GameState) => boolean][] = [
  ['first_pay', 'Cuan pertama', g => 'first_income' in g.flags], ['five_star', 'Lima bintang', g => g.tasks.some(t => t.result?.stars === 5 && t.status === 'closed')], ['boundary', 'Batas yang sehat', g => ['price', 'swap', 'decline'].includes(g.projects.kopi?.scope ?? '')],
  ['clarifier', 'Bertanya itu keren', g => g.tasks.filter(t => t.clarified).length >= 3], ['cozy', 'Kamar rasa rumah', g => cozy(g) >= 7], ['opening', '104 cangkir', g => 'opening_done' in g.flags], ['sistem', 'Satu piring jeruk', g => 'punya_sistem' in g.flags], ['jawaban', 'Jawaban untuk Bu RT', g => 'jawaban_ibu' in g.flags], ['klaim', 'Kwitansinya jangan hilang', g => 'pernah_klaim' in g.flags], ['tamat', 'Pertanyaan itu lagi', g => 'cerita_tamat' in g.flags]]
export const ACHIEVEMENTS = ACH.map(([id, name]) => ({ id, name }))
/** Settle quests and achievements until nothing changes. Safe to call at any time. */
export function update(g: GameState) {
  for (let i = 0, changed = true; changed && i < 40; i++) {
    changed = false
    for (const q of C.quests) {
      let s = g.quests[q.id]
      if (!s) { if (q.chapter <= g.chapter + 1 && check(g, q.auto)) { s = g.quests[q.id] = { step: 0, done: false }; changed = true; reward(g, { key: 'new:' + q.id, kind: 'new', icon: 'quest', label: 'Misi baru', name: q.title }) } else continue }
      if (s.done) continue
      while (s.step < q.steps.length && check(g, q.steps[s.step].goal)) { s.step++; changed = true }
      if (s.step >= q.steps.length) { s.done = true; changed = true; if (once(g, 'quest:' + q.id)) { reward(g, { key: 'quest:' + q.id, kind: 'quest', icon: 'check', label: 'Misi selesai', name: q.title, note: gains(q.effects) || undefined }); apply(g, q.effects) } }
    }
  }
  Kel.step(g); T.advance(g); T.update(g); A.update(g)
  for (const a of C.areas) if (a.open && !a.soon && !(`area_${a.id}` in g.flags) && check(g, a.open)) { setFlag(g, 'area_' + a.id); reward(g, { key: 'area:' + a.id, kind: 'area', icon: a.icon, label: 'Kawasan terbuka', name: a.name, note: a.does.slice(0, 2).join(', '), id: a.id }); message(g, 'Raka', `${a.name} sekarang bisa kamu datangi! Buka peta dari pojok layar, atau lewat halte.`) }
  for (const [id, name, ok] of ACH) if (!g.achievements.includes(id) && ok(g)) { g.achievements.push(id); reward(g, { key: 'badge:' + id, kind: 'badge', icon: 'trophy', label: 'Pencapaian', name }) }
}
export const activeQuest = (g: GameState) => { const qs = C.quests.filter(q => g.quests[q.id] && !g.quests[q.id].done); return qs.map(q => ({ q, step: q.steps[g.quests[q.id].step] })) }
