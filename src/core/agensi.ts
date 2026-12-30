/** The player's own agency: hiring, handing out projects, weekly pay and the books. Work moves on once a day. */
import { C } from './content'
import * as E from './engine'
import { hashRoll, shuffled } from './rng'
export interface Staff { name: string; skill: string; lv: number; xp: number; mood: number; wage: number; job: string | null; paid: number }
export interface Job { uid: string; client: string; t: string; skill: string; units: number; left: number; fee: number; due: number; staff: string | null }
export interface Book { w: number; in: number; out: number }
export interface Agency { name: string; since: number; office: number; rentAt: number; staff: Staff[]; jobs: Job[]; taken: string[]; brief: { day: number; boost: number }; treat: number; book: Book[]; n: number }
const clamp = (v: number) => Math.max(0, Math.min(100, v)), week = (g: E.GameState) => Math.floor(g.minutes / (7 * E.DAY)) + 1
export const canOpen = (g: E.GameState) => g.chapter >= 3
export const office = (a: Agency) => C.agensi.offices[a.office]
export const person = (n: string) => C.agensi.people.find(p => p.name === n)!
export const RAISE = 40000
function money(g: E.GameState, label: string, n: number): boolean { const a = g.agency!; if (!E.ledger(g, `tim:${g.counter++}`, label, n)) return false; let b = a.book.find(x => x.w === week(g)); if (!b) { b = { w: week(g), in: 0, out: 0 }; a.book = [...a.book, b].slice(-8) } if (n > 0) b.in += n; else b.out -= n; return true }
export function found(g: E.GameState, name: string): boolean {
  if (g.agency || !canOpen(g) || g.money < C.agensi.open) return false; const d = E.day(g.minutes)
  g.agency = { name: name.trim().slice(0, 24) || `Studio ${g.name.split(' ')[0]}`, since: d, office: 0, rentAt: d + 7, staff: [], jobs: [], taken: [], brief: { day: 0, boost: 1 }, treat: 0, book: [], n: 0 }
  money(g, 'Modal membuka agensi', -C.agensi.open); E.setFlag(g, 'agensi'); E.reward(g, { key: 'agensi', kind: 'badge', icon: 'career', label: 'Agensi berdiri', name: g.agency.name, note: 'Rekrut orang pertamamu' }); E.message(g, 'Dinur', `Resmi punya agensi! Aku bangga. Ingat, ${g.name.split(' ')[0]}: gaji tim duluan, gaya belakangan.`); E.update(g); return true
}
// ---------------------------------------------------------------- people
/** Three people a week answer the vacancy. A better name attracts better people. */
export function candidates(g: E.GameState): Staff[] { const a = g.agency!, w = week(g); return shuffled(C.agensi.people.filter(p => !a.staff.some(s => s.name === p.name)), g.seed, 'lamar' + w).slice(0, 3).map(p => { const lv = 1 + Math.floor(hashRoll(g.seed, `${p.name}${w}`) * Math.min(4, 1.6 + g.reputation / 40)); return { name: p.name, skill: p.skill, lv, xp: 0, mood: 75, wage: 90000 + lv * 50000, job: null, paid: 0 } }) }
export function hire(g: E.GameState, name: string): boolean { const a = g.agency!, s = candidates(g).find(x => x.name === name); if (!s || a.staff.length >= office(a).cap || !money(g, `Gaji minggu pertama ${name}`, -s.wage)) return false; a.staff.push({ ...s, paid: E.day(g.minutes) + 7 }); E.toast(g, `${name} bergabung dengan ${a.name}`, 'good'); E.update(g); return true }
function gone(a: Agency, name: string) { a.staff = a.staff.filter(s => s.name !== name); for (const j of a.jobs) if (j.staff === name) j.staff = null }
export function fire(g: E.GameState, name: string) { const a = g.agency!; gone(a, name); for (const s of a.staff) s.mood = clamp(s.mood - 8); E.toast(g, `${name} tidak lagi di tim`) }
export function raise(g: E.GameState, name: string, n = RAISE) { const s = g.agency?.staff.find(x => x.name === name); if (s) { s.wage += n; s.mood = clamp(s.mood + 20) } }
export const treatCost = (a: Agency) => a.staff.length * 25000
export function treat(g: E.GameState): boolean { const a = g.agency!, d = E.day(g.minutes); if (a.treat === d || !a.staff.length || !money(g, 'Traktir tim', -treatCost(a))) return false; a.treat = d; for (const s of a.staff) s.mood = clamp(s.mood + 15); g.needs.social = clamp(g.needs.social + 8); return true }
export function upgrade(g: E.GameState): boolean { const a = g.agency!, o = C.agensi.offices[a.office + 1]; if (!o || !money(g, `Pindah ke ${o.name}`, -o.cost)) return false; a.office++; for (const s of a.staff) s.mood = clamp(s.mood + 15); E.reward(g, { key: 'kantor', kind: 'badge', icon: 'home', label: 'Kantor baru', name: o.name, note: `Muat ${o.cap} orang` }); E.update(g); return true }
// ---------------------------------------------------------------- projects
export const speed = (g: E.GameState, s: Staff, j: Job) => (0.7 + s.lv * 0.3) * (s.skill === j.skill ? 1 : 0.5) * (s.mood < 30 ? 0.6 : 1) * (g.agency!.brief.day === E.day(g.minutes) ? g.agency!.brief.boost : 1)
/** Three projects on the board every day; the fee grows with the player's name. */
export function offers(g: E.GameState): Job[] { const a = g.agency!, d = E.day(g.minutes); return [0, 1, 2].map(i => { const w = C.agensi.works[Math.floor(hashRoll(g.seed, `proyek${d}:${i}`) * C.agensi.works.length)], uid = `p${d}.${i}`; return { uid, client: C.agensi.clients[Math.floor(hashRoll(g.seed, `klien${d}:${i}`) * C.agensi.clients.length)], t: w.t, skill: w.skill, units: w.units, left: w.units, fee: Math.round((w.units * 75000 * (1 + Math.min(1.5, g.reputation / 120))) / 5000) * 5000, due: d + w.units + 3, staff: null } }).filter(j => !a.taken.includes(j.uid)) }
export const room = (a: Agency) => Math.max(2, a.staff.length * 2) - a.jobs.length
export function accept(g: E.GameState, uid: string): boolean { const a = g.agency!, j = offers(g).find(x => x.uid === uid); if (!j || room(a) <= 0) return false; a.jobs.push(j); a.taken = [...a.taken, uid].slice(-12); return true }
export function drop(g: E.GameState, uid: string) { const a = g.agency!, j = a.jobs.find(x => x.uid === uid); if (!j) return; for (const s of a.staff) if (s.job === uid) s.job = null; a.jobs = a.jobs.filter(x => x !== j); g.reputation = Math.max(0, g.reputation - 1) }
export function assign(g: E.GameState, uid: string, name: string | null) { const a = g.agency!, j = a.jobs.find(x => x.uid === uid); if (!j) return; for (const s of a.staff) if (s.job === uid) s.job = null; j.staff = null; if (!name) return; const s = a.staff.find(x => x.name === name); if (!s) return; for (const o of a.jobs) if (o.staff === name) o.staff = null; s.job = uid; j.staff = name }
/** A good morning briefing makes the whole day faster. */
export function briefed(g: E.GameState, q: number) { const a = g.agency; if (!a) return; a.brief = { day: E.day(g.minutes), boost: 1 + Math.round(q / 2) / 100 }; if (q >= 60) for (const s of a.staff) s.mood = clamp(s.mood + 5) }
export const canBrief = (g: E.GameState) => g.agency!.brief.day !== E.day(g.minutes) && g.agency!.staff.length > 0
/** Runs at midnight, for the day that just ended: work, deadlines, wages and rent. */
export function newDay(g: E.GameState) {
  const a = g.agency; if (!a) return; const d = E.day(g.minutes), sunday = E.weekday(g.minutes - 60) === 6, boost = a.brief.day === d - 1 ? a.brief.boost : 1
  if (!sunday) for (const s of [...a.staff]) {
    const j = a.jobs.find(x => x.uid === s.job); if (!j) { s.job = null; s.mood = clamp(s.mood + 3); continue }
    j.left = Math.max(0, Math.round((j.left - speed(g, s, j) * boost) * 100) / 100); s.mood = clamp(s.mood - 3); if (j.left > 0) continue
    const late = d - 1 > j.due, fit = s.skill === j.skill, pay = Math.round((j.fee * (fit ? 1 : 0.75) * (late ? 0.8 : 1) * (s.mood < 30 ? 0.9 : 1)) / 5000) * 5000; money(g, `${j.t}, ${j.client}`, pay); g.stats.proyek_tim = (g.stats.proyek_tim ?? 0) + 1; g.reputation += fit && !late ? 1 : 0; E.addXp(g, 10 + j.units * 3)
    E.message(g, a.name, `${s.name} menyelesaikan ${j.t.toLowerCase()} untuk ${j.client}. ${E.rupiah(pay)} masuk.${late ? ' Klien memotong 20% karena terlambat.' : ''}`); E.toast(g, `Tim menyelesaikan ${j.t.toLowerCase()}`, 'good')
    s.job = null; s.xp += j.units; a.jobs = a.jobs.filter(x => x !== j); if (s.lv < 5 && s.xp >= s.lv * 7) { s.xp = 0; s.lv++; s.wage += 30000; E.message(g, a.name, `${s.name} naik ke level ${s.lv}. Gajinya ikut naik jadi ${E.rupiah(s.wage)}.`) }
  }
  for (const j of [...a.jobs]) if (d > j.due + 4) { drop(g, j.uid); E.message(g, j.client, `${j.t} kami batalkan, sudah terlalu lama. Maaf, ya.`); E.toast(g, `${j.client} membatalkan proyek`, 'warn') }
  for (const s of [...a.staff]) if (d >= s.paid) { if (money(g, `Gaji ${s.name}`, -s.wage)) s.paid = d + 7; else { s.mood = clamp(s.mood - 30); s.paid = d + 1; E.message(g, s.name, 'Kak, gajiku belum masuk. Kira-kira kapan, ya?'); E.toast(g, `Uangmu tidak cukup untuk gaji ${s.name}`, 'warn') } }
  for (const s of [...a.staff]) if (s.mood <= 5) { gone(a, s.name); g.reputation = Math.max(0, g.reputation - 2); E.message(g, s.name, 'Maaf, Kak, aku mengundurkan diri. Terima kasih atas kesempatannya.'); E.toast(g, `${s.name} mengundurkan diri`, 'warn') }
  if (d >= a.rentAt) { if (money(g, `Sewa ${office(a).name}`, -office(a).rent)) a.rentAt = d + 7; else { a.rentAt = d + 1; for (const s of a.staff) s.mood = clamp(s.mood - 10); E.toast(g, 'Sewa kantor belum terbayar', 'warn') } }
}
/** Changes to the team made by a story scene: `who` is the person it is about. */
export function scene(g: E.GameState, what: 'gaji' | 'mood' | 'keluar' | 'semua', who: string, add = 0) { const a = g.agency, s = a?.staff.find(x => x.name === who); if (!a) return; if (what === 'semua') for (const x of a.staff) x.mood = clamp(x.mood + add); else if (what === 'keluar') gone(a, who); else if (s && what === 'gaji') s.wage += add; else if (s) s.mood = clamp(s.mood + add) }
