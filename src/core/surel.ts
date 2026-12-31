/** Email on the laptop: briefs, revisions and payments from real work, plus letters from clients that wait for an answer. */
import { C } from './content'
import * as E from './engine'
import { hashRoll } from './rng'
export interface Mail { id: string; def: string; at: number; pick?: number; back?: number }
export interface Box { read: Record<string, 1>; box: Mail[]; day: number }
export interface Letter { id: string; from: string; addr: string; subject: string; body: string; at: number; kind: 'klien' | 'tugas' | 'uang'; task?: string; mail?: Mail; old?: boolean }
export const LIVE = 2880
const box = (g: E.GameState): Box => (g.mail ??= { read: {}, box: [], day: 0 })
export const def = (id: string) => C.laptop.mails.find(m => m.id === id)
/** Can still be answered: not yet replied to and not older than two days. */
export const open = (g: E.GameState, m: Mail) => m.pick === undefined && g.minutes - m.at < LIVE
/** One letter on most mornings, two on a busy one. Nothing repeats until six others have come. */
export function newDay(g: E.GameState) {
  if (!('first_income' in g.flags) || E.weekday(g.minutes) === 6) return; const b = box(g), d = E.day(g.minutes); if (b.day === d) return; b.day = d
  for (let i = 0; i < 2; i++) { if (hashRoll(g.seed, `surel${d}:${i}`) > (i ? 0.3 : 0.8)) continue; const last = b.box.slice(-6).map(m => m.def), ok = C.laptop.mails.filter(m => !last.includes(m.id) && (!m.task || E.canAssign(g, m.task))); if (!ok.length) return; const m = ok[Math.floor(hashRoll(g.seed, `surat${d}:${i}`) * ok.length)]; b.box.push({ id: `m${d}.${i}`, def: m.id, at: (d - 1) * E.DAY + 450 + i * 190 + Math.round(hashRoll(g.seed, `jam${d}${i}`) * 90) }) }
  if (b.box.length > 24) { b.box = b.box.slice(-24); const keep = new Set(b.box.map(m => m.id)); for (const k of Object.keys(b.read)) if (k[0] === 'm' && !keep.has(k.replace('r', ''))) delete b.read[k] }
}
const domain = (n: string) => `${n.toLowerCase().replace(/^(kak|bu|pak|koh) /, '').replace(/[^a-z]/g, '')}@surel.bahari`
export function letters(g: E.GameState): Letter[] {
  const out: Letter[] = []
  for (const m of box2(g)) { const d = def(m.def); if (!d || m.at > g.minutes) continue; const head = { from: d.from, addr: d.addr, kind: 'klien' as const, mail: m }; out.push({ ...head, id: m.id, subject: d.subject, body: d.body, at: m.at }); if (m.pick !== undefined && m.back! <= g.minutes) out.push({ ...head, id: m.id + 'r', subject: `Re: ${d.subject}`, body: d.replies[m.pick].r, at: m.back! }) }
  for (const t of g.tasks.slice(-14)) {
    const d = E.taskDef(t.def), from = E.clientName(d.client), h = { from, addr: domain(from), task: t.uid }
    out.push({ ...h, kind: 'tugas', id: `t:${t.uid}`, subject: `Brief: ${d.title}`, at: t.assignedAt, body: `${d.brief}\n\nYang diminta: ${d.deliverable}\nTenggat: ${E.DAYS[E.weekday(t.deadline)]}, hari ${E.day(t.deadline)}, jam ${E.clock(t.deadline)}\nBayaran: ${d.reward.money ? E.rupiah(d.reward.money) : 'masuk biaya proyek'}` })
    const revs = t.history.filter(x => x.to === 'revision'); revs.forEach((x, i) => { const now = i === revs.length - 1 && !t.history.some(y => y.to === 'approved'); out.push({ ...h, kind: 'tugas', id: `v:${t.uid}:${i}`, subject: `Revisi ${i + 1}: ${d.title}`, at: x.at, old: !now, body: now ? t.feedback : 'Revisi ini sudah kamu kerjakan. Terima kasih!' }) })
    const ok = t.history.find(x => x.to === 'approved'); if (ok) out.push({ ...h, kind: 'tugas', id: `a:${t.uid}`, subject: `Disetujui: ${d.title}`, at: ok.at, body: t.feedback })
  }
  for (const i of g.invoices.slice(-12)) if (i.paid !== null) out.push({ id: `i:${i.id}`, from: 'Bank Arunika', addr: 'notifikasi@bankbahari.id', kind: 'uang', subject: `Dana masuk ${E.rupiah(i.amount)}`, at: i.paid, body: `Pembayaran dari ${i.client} untuk "${i.label}" sudah masuk ke rekeningmu.\n\nJumlah: ${E.rupiah(i.amount)}` })
  return out.sort((a, b) => b.at - a.at)
}
const box2 = (g: E.GameState) => g.mail?.box ?? []
export const isRead = (g: E.GameState, id: string) => !!g.mail?.read[id]
export const unread = (g: E.GameState) => letters(g).filter(l => !isRead(g, l.id)).length
export const waiting = (g: E.GameState) => box2(g).filter(m => m.at <= g.minutes && open(g, m)).length
export const read = (g: E.GameState, id: string) => { box(g).read[id] = 1 }
export const readAll = (g: E.GameState) => { for (const l of letters(g)) box(g).read[l.id] = 1 }
export function reply(g: E.GameState, id: string, i: number): boolean {
  const m = box(g).box.find(x => x.id === id), d = m && def(m.def); if (!m || !d || !open(g, m) || !d.replies[i]) return false
  m.pick = i; E.pass(g, 10); E.apply(g, d.replies[i].effects); m.back = g.minutes + 20; g.stats.surel = (g.stats.surel ?? 0) + 1; E.update(g); return true
}
