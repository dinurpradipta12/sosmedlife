/** Dinur, the player's manager: daily agendas (odd jobs, working from the cafe, presenting, pitching) and a weekly wage. */
import { C } from './content'
import * as E from './engine'
import * as Z from './sehat'
import { hashRoll } from './rng'
import type { Agenda, Dialogue } from './schema'
export interface Boss { day: number; id: string | null; done: boolean; pts: number; count: number; last: string[]; hired: number }
export const KIND: Record<Agenda['kind'], string> = { palugada: 'Palugada', wfc: 'WFC', present: 'Present', pitching: 'Pitching' }
export const FROM = 9, TO = 17
export const agenda = (id: string) => C.atasan.agenda.find(a => a.id === id)
/** What Dinur is still waiting for today, if anything. */
export function waiting(g: E.GameState): Agenda | null { const b = g.boss; return b?.id && !b.done && b.day === E.day(g.minutes) && E.hour(g.minutes) < TO ? agenda(b.id) ?? null : null }
/** Never the same agenda twice in a row, and a different kind from last time whenever possible. */
function invite(g: E.GameState, b: Boss, note = '') {
  const d = E.day(g.minutes), lastKind = agenda(b.last.at(-1) ?? '')?.kind, ok = C.atasan.agenda.filter(a => (!a.cond || E.check(g, a.cond)) && (!a.task || E.canAssign(g, a.task)) && !b.last.slice(-6).includes(a.id)), other = ok.filter(a => a.kind !== lastKind), pool = other.length ? other : ok
  if (!pool.length) return; const a = pool[Math.floor(hashRoll(g.seed, `boss${d}:${b.count}`) * pool.length)]
  b.day = d; b.id = a.id; b.done = false; b.pts = 0; b.count++; b.last = [...b.last, a.id].slice(-8)
  E.message(g, 'Dinur', `${note}${a.invite} Aku di sana sampai jam 5 sore.`); E.toast(g, `Dinur mengajak: ${a.title}`)
}
export function newDay(g: E.GameState) {
  const b = g.boss; if (!b) return; const d = E.day(g.minutes)
  if (b.id && !b.done) { E.message(g, 'Dinur', 'Kemarin kutunggu sampai sore. Lain kali kabari saja kalau nggak bisa, ya. Aman kok.'); E.addRel(g, 'dinur', -2) }
  b.id = null; b.done = false
  if (d > b.hired && (d - b.hired) % 7 === 0 && E.ledger(g, 'wage:' + d, 'Gaji mingguan dari Dinur', C.atasan.wage)) E.message(g, 'Dinur', `Gaji minggu ini sudah kutransfer, ${E.rupiah(C.atasan.wage)}. Makasih kerja kerasnya!`)
  if (E.weekday(g.minutes) < 5 || hashRoll(g.seed, 'weekend' + d) < 0.35) invite(g, b, E.weekday(g.minutes) >= 5 ? 'Maaf ganggu akhir pekan, boleh ditolak. ' : '')
}
export function act(g: E.GameState, what: 'hire' | 'skip' | 'done', pts = 0) {
  if (what === 'hire') { if (g.boss) return; g.boss = { day: 0, id: null, done: false, pts: 0, count: 0, last: [], hired: E.day(g.minutes) }; if (E.hour(g.minutes) < 15) invite(g, g.boss); return }
  const b = g.boss, a = b?.id ? agenda(b.id) : null; if (!b || !a || b.done) return
  b.done = true; if (what === 'skip') { E.message(g, 'Dinur', 'Oke, aman. Makasih sudah bilang dari awal.'); return }
  b.pts += pts; const max = a.q.length, k = max ? b.pts / max : 1, tier = k >= 0.8 ? 2 : k >= 0.45 ? 1 : 0
  E.setFlag(g, 'agenda_pertama'); if (a.task) { E.assign(g, a.task); E.addRel(g, 'dinur', 2); return }
  E.pass(g, a.minutes); Z.kerja(g, a.minutes); g.needs.energy = Math.max(0, g.needs.energy - (a.energy) / E.kuat(g)); g.needs.mood = Math.min(100, g.needs.mood + (a.mood ?? 0) + (tier === 2 ? 4 : 0)); g.needs.social = Math.min(100, g.needs.social + 10)
  for (const [s, n] of Object.entries(a.skill)) E.addSkill(g, s, Math.round(n * (0.5 + k * 0.6)))
  const big = a.kind === 'present' || a.kind === 'pitching', pay = Math.round((a.pay * (a.kind === 'pitching' ? [0.2, 0.6, 1][tier] : [0.6, 0.85, 1][tier])) / 5000) * 5000, xp = Math.round((big ? 26 : 16) * (0.6 + k * 0.4)), rep = big ? tier : tier === 2 ? 1 : 0
  if (pay) E.ledger(g, `boss:${b.count}`, a.title, pay); g.reputation += rep; E.addRel(g, 'dinur', [0, 2, 4][tier]); if (a.with) E.addRel(g, a.with, [0, 1, 3][tier])
  g.stats['boss_' + a.kind] = (g.stats['boss_' + a.kind] ?? 0) + 1
  const verdict = a.kind === 'pitching' ? ['Klien masih pikir-pikir', 'Klien minta revisi penawaran', 'Pitching tembus!'] : a.kind === 'present' ? ['Present selesai, banyak catatan', 'Present lancar', 'Present memukau!'] : ['Selesai, masih bisa lebih rapi', 'Selesai dengan baik', 'Dinur puas banget!']
  E.reward(g, { key: 'boss', kind: 'quest', icon: a.kind === 'wfc' ? 'chat' : a.kind === 'palugada' ? 'task' : 'trophy', label: verdict[tier], name: a.title, note: [pay ? E.rupiah(pay) : '', `+${xp} XP`, rep ? `+${rep} reputasi` : ''].filter(Boolean).join(', ') }); E.addXp(g, xp)
  // some days one thing leads to another
  if (E.hour(g.minutes) < 13.5 && hashRoll(g.seed, `again${b.count}`) < 0.4) invite(g, b, 'Satu lagi, boleh? ')
}
/** Turns an agenda into an ordinary dialogue: opening, questions with replies, then the wrap-up. */
export function talk(g: E.GameState, a: Agenda): Dialogue {
  const nodes: Dialogue['nodes'] = {}, turn = (i: number) => (i < a.q.length ? 'q' + i : 'z'), poor = g.needs.energy < 10
  nodes.a = { by: 'dinur', mood: 'happy', anim: 'wave', text: a.open, options: [{ t: { palugada: 'Siap, serahkan padaku', wfc: 'Yuk, mulai', present: 'Aku siap presentasi', pitching: 'Gas, kita pitching' }[a.kind], next: turn(0), ...(poor ? { require: { type: 'notFlag' as const, flag: 'kerja_dinur' }, locked: 'Kamu terlalu lelah. Istirahat atau makan dulu.' } : {}) }, { t: 'Maaf Kak, hari ini aku nggak bisa', next: 'no' }] }
  nodes.no = { by: 'dinur', text: 'Oke, nggak apa-apa. Lebih baik bilang sekarang daripada nanti. Istirahat, ya.', end: true, effects: [{ type: 'boss', do: 'skip' }] }
  a.q.forEach((q, i) => {
    const off = Math.floor(hashRoll(g.seed, `${a.id}:${g.boss?.count}:q${i}`) * q.o.length), order = q.o.map((_, j) => (j + off) % q.o.length)
    nodes['q' + i] = { by: q.by, text: q.t, options: order.map(j => ({ t: q.o[j].t, next: `r${i}${j}`, effects: [{ type: 'boss', do: 'point', add: q.o[j].v }] })) }
    q.o.forEach((o, j) => { nodes[`r${i}${j}`] = { by: q.by, text: o.r, mood: o.v >= 0.8 ? 'happy' : o.v < 0.25 ? 'think' : undefined, next: turn(i + 1) } })
  })
  nodes.z = { by: 'dinur', mood: 'happy', text: a.close, end: true, effects: [{ type: 'boss', do: 'done' }] }
  return { npc: 'dinur', start: 'a', nodes }
}
