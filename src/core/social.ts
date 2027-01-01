import { cafe } from './nama'
/** The three phone apps: Lifagram (photos), Reads (text), Nyetok (short video). Pure rules, no UI.
 *  Feeds are worked out from the seed and the clock, so they keep moving without filling up the save file. */
import { C } from './content'
import DR from '../content/drama.json'
import * as W from './rintangan'
import * as X from './kasus'
import * as E from './engine'
import { hashRoll, shuffled } from './rng'
export type App = 'lifagram' | 'reads' | 'nyetok'
export interface Pic { who?: string; pose?: string; mood?: string; place?: string; item?: string; shot?: string; q?: number; view?: string; light?: string; who2?: string; items?: string[]; words?: string; tint?: string }
export interface Account { id: string; handle: string; name: string; bio: string; kind: 'pribadi' | 'klien'; base: number; client?: string }
export interface MyPost { id: string; app: App; acct: string; text: string; pic?: Pic; at: number; score: number }
export interface MyComment { on: string; acct: string; text: string; at: number }
export interface Story { id: string; acct: string; text: string; pic?: Pic; bg: string; at: number }
export interface Application { job: string; at: number; ready: number; text: string; folio: boolean; status: 'dikirim' | 'diterima' | 'belum' | 'dilaporkan' }
export interface SocialState { rev: number; acct: string; accounts: Account[]; posts: MyPost[]; comments: MyComment[]; liked: Record<string, 1>; saved: Record<string, 1>; follows: Record<string, 1>; stories: Story[]; seenStories: Record<string, 1>; apps: Application[]; notifAt: number; scrolled: { day: number; n: number } }
/** One thing in a feed, whoever wrote it. */
export interface Item { id: string; app: App; by: string; text: string; at: number; pic?: Pic; sound?: string; tag: string; job?: string; mine?: MyPost; task?: string; title?: string; /** An episode of a drawn serial. */ drama?: { id: string; ep: number } }
export interface Who { id: string; handle: string; name: string; bio: string; followers: number; npc?: string; color?: string; me?: boolean }

export const newSocial = (handle: string, name: string): SocialState => ({ rev: 0, acct: 'me', accounts: [{ id: 'me', handle, name, bio: 'Baru pindah ke kota. Belajar bikin konten.', kind: 'pribadi', base: 38 }], posts: [], comments: [], liked: {}, saved: {}, follows: { raka: 1, bimo: 1, nadia: 1 }, stories: [], seenStories: {}, apps: [], notifAt: 0, scrolled: { day: 0, n: 0 } })
const S = (g: E.GameState) => g.social, bump = (g: E.GameState) => { g.social.rev++ }
export const account = (g: E.GameState, id = S(g).acct) => S(g).accounts.find(a => a.id === id) ?? S(g).accounts[0]
/** Resolve any author id: one of the player's accounts, a neighbour, or a shop. */
export function who(g: E.GameState, id: string): Who {
  const a = S(g).accounts.find(x => x.id === id); if (a) return { id, handle: a.handle, name: a.name, bio: a.bio, followers: followers(g, id), me: true, color: a.kind === 'klien' ? '#c98a4f' : undefined, npc: a.client && C.npcs.some(n => n.id === a.client) ? a.client : a.client === 'Bu Tari' ? 'tari' : undefined }
  const p = C.social.authors.find(x => x.id === id); if (!p) return { id, handle: id, name: id, bio: '', followers: 0 }
  return { id, handle: p.handle, name: p.name, bio: p.bio, followers: p.followers + (S(g).follows[id] ? 1 : 0), npc: p.npc, color: p.color }
}

// ------------------------------------------------------------------ feeds
const PER_DAY: Record<App, number> = { lifagram: 5, reads: 7, nyetok: 5 }, SPAN = 5
/** Today's and the last few days' posts. Pools are dealt like a shuffled deck, so nothing repeats until everything has been seen. */
export function feed(g: E.GameState, app: App, now = g.minutes): Item[] {
  const out: Item[] = [], pool = C.social[app] as { id: string; by: string; t: string; pic?: Pic; sound?: string; tag: string }[], n = PER_DAY[app], today = E.day(now)
  for (let d = today; d > today - SPAN; d--) for (let k = 0; k < n; k++) {
    const i = (d + 400) * n + k, cyc = Math.floor(i / pool.length), p = shuffled(pool, g.seed, `${app}${cyc}`)[i % pool.length], id = `${p.id}@${d}.${k}`, at = Math.round((d - 1) * E.DAY + (k ? 360 + hashRoll(g.seed, id) * 960 : 20))
    if (at <= now) out.push({ id, app, by: p.by, text: p.t, at, pic: p.pic, sound: p.sound, tag: p.tag })
  }
  if (app === 'nyetok') out.push(...serialItems(g, now))
  out.push(...X.posts(g, app, now)); for (const j of jobs(g, app, now)) out.push(j); for (const m of S(g).posts) if (m.app === app && m.at <= now) out.push(mineToItem(m)); for (const t of taskItems(g)) if (t.app === app) out.push(t); for (const [k, b] of Object.entries(g.briefs ?? {})) if ((b.kind === 'foto' ? 'lifagram' : 'nyetok') === app && b.at <= now) out.push({ id: 'b:' + k, app, by: b.by, text: b.caption, at: b.at, pic: { shot: b.shot }, sound: 'suara asli', tag: 'umum' })
  return out.sort((a, b) => b.at - a.at)
}
/** Serials on Nyetok: six new episodes a day, so every account returns each second day with the next part of its story. */
const DRAMA = 6, babak = (i: number) => { const d = DR[i % DR.length], ep = Math.floor(i / DR.length) % d.eps.length; return { d, ep, text: `Episode ${ep + 1}: ${d.eps[ep].t}. ${d.judul}` } }
function serialItems(g: E.GameState, now: number): Item[] { const out: Item[] = [], today = E.day(now); for (let d = Math.max(1, today - SPAN + 1); d <= today; d++) for (let k = 0; k < DRAMA; k++) { const { d: s, ep, text } = babak(d * DRAMA + k), id = `dr_${s.id}:${ep}@${d}`, at = Math.round((d - 1) * E.DAY + (k < 3 ? 25 + k * 90 : 300 + hashRoll(g.seed, id) * 900)); if (at <= now) out.push({ id, app: 'nyetok', by: 'dr_' + s.id, text, at, sound: s.musik, tag: 'drama', drama: { id: s.id, ep } }) } return out }
/** Openings rotate: two or three are live on any given day. The dodgy one is always somewhere in the mix. */
export function jobs(g: E.GameState, app?: App, now = g.minutes): Item[] {
  const d = E.day(now), out: Item[] = []
  for (const [i, j] of C.social.jobs.entries()) { const from = Math.floor((d + i) / 3) * 3 - i, at = Math.max(0, (from - 1) * E.DAY) + 420 + Math.round(hashRoll(g.seed, j.id + from) * 90) - (d <= 2 ? 400 : 0); const a = applied(g, j.id); if (a?.status === 'dilaporkan' || a?.status === 'diterima') continue; if (at <= now && (!app || j.app === app)) out.push({ id: `${j.id}@${from}`, app: j.app, by: j.by, text: j.text, at, tag: 'loker', job: j.id }) }
  return out.sort((a, b) => b.at - a.at)
}
const mineToItem = (m: MyPost): Item => ({ id: m.id, app: m.app, by: m.acct, text: m.text, at: m.at, pic: m.pic, tag: 'mine', mine: m })
const APP_OF = { linimasa: 'lifagram', kilas: 'nyetok' } as const
export const clientKey = (client: string) => 'k_' + client.replace(/\W/g, '').toLowerCase()
/** Client work that has gone live, shown on the client's own account. */
function taskItems(g: E.GameState): Item[] { return g.posts.filter(p => p.live !== false).map(p => ({ id: 'w:' + p.id, app: APP_OF[p.platform], by: clientKey(E.taskDef(p.task).client), text: p.text, at: p.at, tag: 'work', task: p.id, title: E.taskDef(p.task).title })) }
/** Approved client work waiting for someone to press upload. */
export const drafts = (g: E.GameState, app?: App) => g.posts.filter(p => p.live === false && (!app || APP_OF[p.platform] === app)).map(p => ({ ...p, app: APP_OF[p.platform], acct: clientKey(E.taskDef(p.task).client), title: E.taskDef(p.task).title }))
export const byAuthor = (g: E.GameState, app: App, id: string): Item[] => {
  const own = S(g).accounts.some(a => a.id === id); if (own) return [...S(g).posts.filter(p => p.acct === id && p.app === app).map(mineToItem), ...taskItems(g).filter(t => t.by === id && t.app === app)].sort((a, b) => b.at - a.at)
  if (id.startsWith('dr_')) { const i = DR.findIndex(s => 'dr_' + s.id === id); return app === 'nyetok' && i >= 0 ? DR[i].eps.map((_, ep) => ({ id: `${id}:${ep}@p`, app, by: id, text: babak(ep * DR.length + i).text, at: g.minutes - 1500 - ep * 2900, sound: DR[i].musik, tag: 'drama', drama: { id: DR[i].id, ep } })) : [] }
  return (C.social[app] as { id: string; by: string; t: string; pic?: Pic; sound?: string; tag: string }[]).filter(p => p.by === id).map((p, i) => ({ id: `${p.id}@p`, app, by: id, text: p.t, at: g.minutes - 1500 - i * 2900, pic: p.pic, sound: p.sound, tag: p.tag }))
}

// ------------------------------------------------------------------ numbers
const grow = (h: number) => 1 - Math.exp(-Math.max(0, h) / 5)
const finalLikes = (g: E.GameState, m: MyPost) => Math.round((7 + account(g, m.acct).base * 0.4) * (0.35 + m.score / 62) * (0.75 + 0.5 * hashRoll(g.seed, 'lk' + m.id)))
export function likes(g: E.GameState, p: Item): number {
  const mine = S(g).liked[p.id] ? 1 : 0; if (p.mine) return Math.floor(finalLikes(g, p.mine) * grow((g.minutes - p.at) / 60)) + mine
  if (p.task) { const w = g.posts.find(x => x.id === p.task)!; return (w.likes || Math.floor(18 * grow((g.minutes - p.at) / 60))) + mine }
  if (p.tag === 'viral') return Math.floor((2200 + 3800 * hashRoll(g.seed, 'lk' + p.id)) * grow((g.minutes - p.at) / 60)) + mine
  const f = who(g, p.by).followers; return Math.floor((6 + f * (0.03 + 0.09 * hashRoll(g.seed, 'lk' + p.id))) * grow((g.minutes - p.at) / 60)) + mine
}
export function followers(g: E.GameState, id = S(g).acct): number {
  const a = account(g, id); let n = a.base; for (const m of S(g).posts) if (m.acct === id) n += Math.floor(finalLikes(g, m) * 0.14 * grow((g.minutes - m.at) / 60)); for (const w of g.posts) if (w.live !== false && clientKey(E.taskDef(w.task).client) === id) n += Math.floor((w.likes || 0) * 0.12); return n
}
/** What makes a post travel: a clear opening, a question or invitation, a few tags, a face with feeling, and the right hour. */
export function judge(app: App, text: string, pic: Pic | undefined, minutes: number, sameDay: number): { score: number; tips: string[] } {
  const t = text.trim(), tips: string[] = []; let s = 24
  if (t.length >= 25 && t.length <= (app === 'reads' ? 260 : 200)) s += 16; else tips.push(t.length < 25 ? 'Ceritakan sedikit lebih banyak.' : 'Terlalu panjang untuk dibaca sambil lewat.')
  if (/[?]|\b(yuk|coba|ceritakan|kasih tahu|menurut|pilih|simpan|mampir|tim)\b/i.test(t)) s += 16; else tips.push('Ajak orang menjawab, misalnya dengan satu pertanyaan.')
  const first = t.split(/[.!?\n]/)[0] ?? ''; if (first.length > 5 && first.length <= 60) s += 14; else tips.push('Buat kalimat pertama pendek dan jelas.')
  const h = (minutes % E.DAY) / 60; if ((h >= 11 && h < 13.5) || (h >= 17.5 && h < 21.5)) s += 12; else tips.push('Jam makan siang dan malam lebih ramai.')
  if (app !== 'reads') { if (pic?.shot) { s += Math.round((pic.q ?? 50) * 0.2); if ((pic.q ?? 50) < 55) tips.push('Coba foto yang subjeknya lebih jelas.') } else if (pic && pic.pose !== 'idle' && pic.mood !== 'neutral') s += 10; else tips.push('Pose dan ekspresi yang hidup bikin orang berhenti.') } else s += 6
  const tags = (t.match(/#\w+/g) ?? []).length; if (tags > 5) { s -= 8; tips.push('Tagarnya terlalu banyak.') } else if (tags) s += 6
  if (sameDay >= 3) { s -= 14; tips.push('Sudah banyak unggahan hari ini. Beri jeda.') }
  return { score: Math.max(5, Math.min(100, s)), tips }
}

// ------------------------------------------------------------------ comments and notifications
export interface Comment { by: string; text: string; at: number; me?: boolean; reply?: boolean }
export function comments(g: E.GameState, p: Item): Comment[] {
  const out: Comment[] = [], T = C.social.comments, people = shuffled(C.social.authors.filter(a => a.npc && a.id !== p.by), g.seed, 'c' + p.id), own = p.mine ?? (p.task ? g.posts.find(x => x.id === p.task) : null)
  const n = own ? Math.min(7, 1 + Math.floor((p.mine ? finalLikes(g, p.mine) : g.posts.find(x => x.id === p.task)!.likes) / 7)) : p.tag === 'viral' ? 7 : 1 + Math.floor(hashRoll(g.seed, 'n' + p.id) * 4), sc = p.mine?.score ?? (p.task ? g.posts.find(x => x.id === p.task)!.quality : 0), pool = shuffled(own ? (sc >= 62 ? [...T.good, ...T.mid] : sc >= 40 ? T.mid : T.low) : T[p.tag] ?? T.umum, g.seed, 't' + p.id)
  for (let i = 0; i < Math.min(n, pool.length, people.length); i++) out.push({ by: people[i].id, text: pool[i], at: Math.round(p.at + 8 + (i + hashRoll(g.seed, `ca${i}${p.id}`)) * 55) })
  for (const c of S(g).comments) if (c.on === p.id) { out.push({ by: c.acct, text: c.text, at: c.at, me: true }); const k = 'r' + c.at + p.id, voice = p.mine || p.task ? people[Math.floor(hashRoll(g.seed, k + 'w') * people.length)].id : p.by; if (c.text.trim().length > 2 && hashRoll(g.seed, k) < 0.78) { const q = c.text.includes('?') ? T.ask : T.reply; out.push({ by: voice, text: q[Math.floor(hashRoll(g.seed, k + 't') * q.length)], at: c.at + 12 + Math.round(hashRoll(g.seed, k + 'd') * 30), reply: true }) } }
  return out.filter(c => c.at <= g.minutes).sort((a, b) => a.at - b.at)
}
export interface Notif { id: string; at: number; by: string; text: string; on?: Item }
export function notifs(g: E.GameState, app?: App): Notif[] {
  const out: Notif[] = [], own = [...S(g).posts.map(mineToItem), ...taskItems(g)].filter(p => !app || p.app === app)
  for (const p of own) { const cs = comments(g, p).filter(c => !c.me); for (const c of cs) out.push({ id: p.id + c.at + c.by, at: c.at, by: c.by, text: `mengomentari: "${c.text}"`, on: p }); const l = likes(g, p); if (l >= 5 && p.at + 60 <= g.minutes) out.push({ id: p.id + 'l', at: p.at + 60, by: cs[0]?.by ?? 'raka', text: `dan ${l - 1} lainnya menyukai unggahanmu`, on: p }) }
  for (const c of S(g).comments) if (!own.some(p => p.id === c.on)) { const p = find(g, c.on); if (!p || (app && p.app !== app)) continue; for (const r of comments(g, p)) if (r.reply && r.at > c.at && r.by === p.by) { out.push({ id: c.on + r.at, at: r.at, by: r.by, text: `membalas komentarmu: "${r.text}"`, on: p }); break } }
  return out.sort((a, b) => b.at - a.at).slice(0, 40)
}
export const unseen = (g: E.GameState, app?: App) => notifs(g, app).filter(n => n.at > S(g).notifAt).length
export function find(g: E.GameState, id: string): Item | undefined { for (const a of ['lifagram', 'reads', 'nyetok'] as App[]) { const p = feed(g, a).find(x => x.id === id); if (p) return p } return undefined }

// ------------------------------------------------------------------ things the player does
export const like = (g: E.GameState, id: string, only = false) => { const l = S(g).liked; if (l[id]) { if (!only) delete l[id] } else l[id] = 1; bump(g) }
export const save = (g: E.GameState, id: string) => { const l = S(g).saved; if (l[id]) delete l[id]; else l[id] = 1; bump(g) }
export const follow = (g: E.GameState, id: string) => { const l = S(g).follows; if (l[id]) delete l[id]; else l[id] = 1; bump(g) }
const daily = (g: E.GameState, key: string, max: number) => { const k = `sos:${key}:${E.day(g.minutes)}`; const n = g.stats[k] ?? 0; if (n >= max) return false; g.stats[k] = n + 1; for (const o of Object.keys(g.stats)) if (o.startsWith('sos:') && !o.endsWith(':' + E.day(g.minutes))) delete g.stats[o]; return true }
const need = (g: E.GameState, k: string, n: number) => { g.needs[k] = Math.max(0, Math.min(100, g.needs[k] + n)) }
export function comment(g: E.GameState, on: string, text: string): boolean { const t = text.trim().slice(0, 160); if (!t) return false; S(g).comments.push({ on, acct: S(g).acct, text: t, at: g.minutes }); if (S(g).comments.length > 120) S(g).comments.shift(); if (daily(g, 'com', 4)) need(g, 'social', 2); const p = find(g, on), a = p && who(g, p.by); if (a?.npc && daily(g, 'rel' + a.npc, 1)) E.addRel(g, a.npc, 1); bump(g); return true }
export function publish(g: E.GameState, o: { app: App; text: string; pic?: Pic; acct?: string; free?: boolean }): MyPost | null {
  const acct = o.acct && S(g).accounts.some(a => a.id === o.acct) ? o.acct : S(g).acct
  const text = o.text.trim(); if (text.length < 3) return null; const today = S(g).posts.filter(p => p.acct === acct && p.app === o.app && E.day(p.at) === E.day(g.minutes)).length, j = judge(o.app, text, o.pic, g.minutes, today)
  const m: MyPost = { id: `me${g.counter++}`, app: o.app, acct, text: text.slice(0, 280), pic: o.pic, at: g.minutes, score: W.active(g).some(w => w.id === 'algo') ? Math.round(j.score * 0.6) : j.score }; S(g).posts.push(m); if (S(g).posts.length > 80) S(g).posts.shift()
  if (daily(g, 'post', 2)) { E.addSkill(g, 'menulis', j.score >= 60 ? 4 : 2); need(g, 'mood', 3); need(g, 'social', 4) }
  g.stats.unggah = (g.stats.unggah ?? 0) + 1; if (!o.free) W.post(g); E.setFlag(g, 'first_post'); bump(g); E.update(g); return m
}
export function story(g: E.GameState, o: { text: string; pic?: Pic; bg: string }) { S(g).stories.push({ id: `st${g.counter++}`, acct: S(g).acct, text: o.text.trim().slice(0, 90), pic: o.pic, bg: o.bg, at: g.minutes }); if (S(g).stories.length > 20) S(g).stories.shift(); if (daily(g, 'story', 2)) need(g, 'social', 3); bump(g) }
/** Upload approved client work yourself: your caption, your timing, and a small bonus when the numbers come in. */
export function publishWork(g: E.GameState, id: string, text: string): boolean { const p = g.posts.find(x => x.id === id && x.live === false); if (!p) return false; p.live = true; p.self = true; p.at = g.minutes; if (text.trim()) p.text = text.trim().slice(0, 280); E.addSkill(g, 'komunikasi', 4); E.toast(g, `${E.taskDef(p.task).title} sudah tayang di akun klien`, 'good'); bump(g); return true }
/** Accounts whose story ring is lit, newest first. Everyone's stories last a day. */
export function storyRings(g: E.GameState): { id: string; items: Story[]; seen: boolean }[] {
  const out: { id: string; items: Story[]; seen: boolean }[] = [], alive = S(g).stories.filter(s => g.minutes - s.at < E.DAY); for (const a of S(g).accounts) { const items = alive.filter(s => s.acct === a.id); if (items.length) out.push({ id: a.id, items, seen: items.every(s => S(g).seenStories[s.id]) }) }
  const d = E.day(g.minutes); for (const p of shuffled(C.social.lifagram, g.seed, 'story' + d)) { if (out.length > 8) break; if (!p.pic || out.some(o => o.id === p.by)) continue; const id = `s${p.id}@${d}`, at = (d - 1) * E.DAY + 300 + Math.round(hashRoll(g.seed, id) * 200); if (at > g.minutes) continue; out.push({ id: p.by, items: [{ id, acct: p.by, text: C.social.comments[p.tag]?.[0] ? p.t.split('.')[0] + '.' : p.t, pic: { ...p.pic, pose: 'wave' }, bg: '#7b5e8a', at }], seen: !!S(g).seenStories[id] }) }
  return out.sort((a, b) => Number(a.seen) - Number(b.seen))
}
export const watch = (g: E.GameState, id: string) => { S(g).seenStories[id] = 1; const k = Object.keys(S(g).seenStories); if (k.length > 80) delete S(g).seenStories[k[0]]; bump(g) }
export const openNotifs = (g: E.GameState) => { S(g).notifAt = g.minutes; bump(g) }
/** Scrolling lifts the mood a little, then stops helping. */
export function scroll(g: E.GameState) { E.setFlag(g, 'scrolled'); const s = S(g).scrolled, d = E.day(g.minutes); if (s.day !== d) S(g).scrolled = { day: d, n: 0 }; const n = ++S(g).scrolled.n; if (n <= 12) need(g, 'mood', 0.8); else if (n > 24) need(g, 'energy', -0.5); if (n === 24) E.toast(g, 'Jempol mulai pegal. Mungkin cukup dulu.'); E.update(g) }
export function addAccount(g: E.GameState, handle: string, name: string): 'ok' | 'ada' | 'penuh' | 'kosong' { const h = handle.toLowerCase().replace(/[^a-z0-9._]/g, ''); if (h.length < 3) return 'kosong'; if (S(g).accounts.some(a => a.handle === h) || C.social.authors.some(a => a.handle === h)) return 'ada'; if (S(g).accounts.filter(a => a.kind === 'pribadi').length >= 3) return 'penuh'; const id = `a${g.counter++}`; S(g).accounts.push({ id, handle: h, name: name.trim() || h, bio: '', kind: 'pribadi', base: 0 }); S(g).acct = id; bump(g); return 'ok' }
export const useAccount = (g: E.GameState, id: string) => { if (S(g).accounts.some(a => a.id === id)) { S(g).acct = id; bump(g) } }
export const editBio = (g: E.GameState, name: string, bio: string) => { const a = account(g); if (a.kind === 'pribadi') { a.name = name.trim().slice(0, 24) || a.name; a.bio = bio.trim().slice(0, 90); bump(g) } }
/** The first job for a client hands over the keys to their account. */
export function ensureClient(g: E.GameState, client: string) { const id = clientKey(client); if (S(g).accounts.some(a => a.id === id)) return; S(g).accounts.push({ id, handle: C.social.clients[client] ?? id, name: client === 'laras' ? cafe() : client === 'Bu Tari' ? 'Dapur Bu Tari' : E.clientName(client), bio: 'Akun klien. Kamu admin.', kind: 'klien', base: 120 + Math.round(hashRoll(g.seed, id) * 260), client }); bump(g) }

// ------------------------------------------------------------------ job hunting
export const jobDef = (id: string) => C.social.jobs.find(j => j.id === id)!
export const sawJob = (g: E.GameState) => { if (!('saw_job' in g.flags)) { E.setFlag(g, 'saw_job'); E.update(g) } }
export const applied = (g: E.GameState, job: string) => [...S(g).apps].reverse().find(a => a.job === job)
export function canApply(g: E.GameState, job: string): boolean { const a = applied(g, job); return !a || (a.status === 'belum' && g.minutes - a.ready > E.DAY / 2) }
export function apply(g: E.GameState, job: string, text: string, folio: boolean): boolean { if (!canApply(g, job) || text.trim().length < 20) return false; const j = jobDef(job); S(g).apps.push({ job, at: g.minutes, ready: g.minutes + (j.scam ? 6 : 150 + Math.round(hashRoll(g.seed, 'ap' + job + g.minutes) * 240)), text: text.trim().slice(0, 300), folio, status: 'dikirim' }); if (daily(g, 'apply', 2)) E.addSkill(g, 'komunikasi', 3); E.setFlag(g, 'applied_job'); bump(g); E.update(g); return true }
export function report(g: E.GameState, job: string): boolean { const j = jobDef(job); if (!j.scam) return false; const a = applied(g, job); if (a?.status === 'dilaporkan') return true; S(g).apps.push({ job, at: g.minutes, ready: g.minutes, text: '', folio: false, status: 'dilaporkan' }); need(g, 'mood', 6); E.addXp(g, 10); E.toast(g, 'Betul, itu penipuan. Laporanmu diterima.', 'good'); bump(g); E.update(g); return true }
/** Called as time passes: employers answer. */
export function step(g: E.GameState) {
  for (const a of S(g).apps) {
    if (a.status !== 'dikirim' || g.minutes < a.ready) continue; const j = jobDef(a.job); if (!j) { a.status = 'belum'; continue } const n = j.need, by = who(g, j.by).name
    const ok = !j.scam && (!n.cls || 'class_done' in g.flags) && g.portfolio.length >= (n.folio ?? 0) && (!n.folio || a.folio) && g.chapter >= (n.chapter ?? 1)
    if (ok && j.task && E.canAssign(g, j.task)) { a.status = 'diterima'; E.message(g, by, j.yes); E.assign(g, j.task); const c = E.taskDef(j.task).client; ensureClient(g, c) }
    else { a.status = 'belum'; E.message(g, by, ok ? 'Terima kasih! Untuk sekarang pekerjaannya sudah terisi. Nanti kami kabari lagi.' : (n.folio && g.portfolio.length >= n.folio && !a.folio) ? 'Terima kasih. Contoh karyanya lupa dilampirkan, ya? Boleh dikirim ulang.' : j.no); if (j.scam) need(g, 'mood', -5) }
    bump(g)
  }
}
export const ago = (g: E.GameState, at: number) => { const m = Math.max(0, g.minutes - at); return m < 2 ? 'baru saja' : m < 60 ? `${Math.floor(m)} menit` : m < E.DAY ? `${Math.floor(m / 60)} jam` : `${Math.floor(m / E.DAY)} hari` }
export const short = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1)} jt` : n >= 1e4 ? `${Math.floor(n / 1e3)} rb` : n >= 1e3 ? `${(n / 1e3).toFixed(1).replace('.', ',')} rb` : String(n))
