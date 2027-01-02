/** The player's own agency: hiring, handing out projects, weekly pay and the books. Brands keep coming, the team works office hours, and whatever needs the boss lands on the player's desk. */
import { C } from './content'
import * as E from './engine'
import { hashRoll, shuffled } from './rng'
export interface Staff { name: string; skill: string; lv: number; xp: number; mood: number; wage: number; job: string | null; paid: number }
export interface Job { uid: string; client: string; t: string; skill: string; units: number; left: number; fee: number; due: number; staff: string | null; /** From a brand that comes back every week. */ tetap?: boolean }
/** Something on the player's own desk. Left alone for a day it settles itself, less well. */
export interface Meja { id: string; kind: 'cek' | 'tanya' | 'rapat'; n: number; at: number; staff?: string; client?: string; job?: Job }
export interface Book { w: number; in: number; out: number }
export interface Agency { name: string; since: number; office: number; rentAt: number; staff: Staff[]; jobs: Job[]; taken: string[]; brief: { day: number; boost: number }; treat: number; book: Book[]; n: number; /** Work is handed out by itself unless this is false. */ auto?: boolean; meja?: Meja[]; beres?: string[]; tetap?: string[]; bantu?: { day: number; n: number } }
const clamp = (v: number) => Math.max(0, Math.min(100, v)), week = (g: E.GameState) => Math.floor(g.minutes / (7 * E.DAY)) + 1
export const canOpen = (g: E.GameState) => g.chapter >= 3
export const office = (a: Agency) => C.agensi.offices[a.office]
export const person = (n: string) => C.agensi.people.find(p => p.name === n)!
export const RAISE = 40000
function money(g: E.GameState, label: string, n: number): boolean { const a = g.agency!; if (!E.ledger(g, `tim:${g.counter++}`, label, n)) return false; let b = a.book.find(x => x.w === week(g)); if (!b) { b = { w: week(g), in: 0, out: 0 }; a.book = [...a.book, b].slice(-8) } if (n > 0) b.in += n; else b.out -= n; return true }
export function found(g: E.GameState, name: string): boolean {
  if (g.agency || !canOpen(g) || g.money < C.agensi.open) return false; const d = E.day(g.minutes)
  g.agency = { name: name.trim().slice(0, 24) || `Studio ${g.name.split(' ')[0]}`, since: d, office: 0, rentAt: d + 7, staff: [], jobs: [], taken: [], brief: { day: 0, boost: 1 }, treat: 0, book: [], n: 0 }
  money(g, 'Modal membuka agensi', -C.agensi.open); E.setFlag(g, 'agensi'); E.reward(g, { key: 'agensi', kind: 'badge', icon: 'career', label: 'Agensi berdiri', name: g.agency.name, note: 'Rekrut orang pertamamu' }); taruh(g, 'rapat'); E.message(g, 'Dinur', `Resmi punya agensi! Aku bangga. Ingat, ${g.name.split(' ')[0]}: gaji tim duluan, gaya belakangan.`); E.update(g); return true
}
// ---------------------------------------------------------------- people
/** Three people a week answer the vacancy. A better name attracts better people. */
export function candidates(g: E.GameState): Staff[] { const a = g.agency!, w = week(g); return shuffled(C.agensi.people.filter(p => !a.staff.some(s => s.name === p.name)), g.seed, 'lamar' + w).slice(0, 3).map(p => { const lv = 1 + Math.floor(hashRoll(g.seed, `${p.name}${w}`) * Math.min(4, 1.6 + g.reputation / 40)); return { name: p.name, skill: p.skill, lv, xp: 0, mood: 75, wage: 90000 + lv * 50000, job: null, paid: 0 } }) }
export function hire(g: E.GameState, name: string): boolean { const a = g.agency!, s = candidates(g).find(x => x.name === name); if (!s || a.staff.length >= office(a).cap || !money(g, `Gaji minggu pertama ${name}`, -s.wage)) return false; a.staff.push({ ...s, paid: E.day(g.minutes) + 7 }); sibuk(g); E.toast(g, `${name} bergabung dengan ${a.name}`, 'good'); E.update(g); return true }
function gone(a: Agency, name: string) { a.staff = a.staff.filter(s => s.name !== name); for (const j of a.jobs) if (j.staff === name) j.staff = null }
export function fire(g: E.GameState, name: string) { const a = g.agency!; gone(a, name); for (const s of a.staff) s.mood = clamp(s.mood - 8); E.toast(g, `${name} tidak lagi di tim`) }
export function raise(g: E.GameState, name: string, n = RAISE) { const s = g.agency?.staff.find(x => x.name === name); if (s) { s.wage += n; s.mood = clamp(s.mood + 20) } }
export const treatCost = (a: Agency) => a.staff.length * 25000
export function treat(g: E.GameState): boolean { const a = g.agency!, d = E.day(g.minutes); if (a.treat === d || !a.staff.length || !money(g, 'Traktir tim', -treatCost(a))) return false; a.treat = d; for (const s of a.staff) s.mood = clamp(s.mood + 15); g.needs.social = clamp(g.needs.social + 8); return true }
export function upgrade(g: E.GameState): boolean { const a = g.agency!, o = C.agensi.offices[a.office + 1]; if (!o || !money(g, `Pindah ke ${o.name}`, -o.cost)) return false; a.office++; for (const s of a.staff) s.mood = clamp(s.mood + 15); E.reward(g, { key: 'kantor', kind: 'badge', icon: 'home', label: 'Kantor baru', name: o.name, note: `Muat ${o.cap} orang. Datangi di Alun-Alun Kota` }); E.update(g); return true }
// ---------------------------------------------------------------- projects
export const speed = (g: E.GameState, s: Staff, j: Job) => (0.7 + s.lv * 0.3) * (s.skill === j.skill ? 1 : 0.5) * (s.mood < 30 ? 0.6 : 1) * (g.agency!.brief.day === E.day(g.minutes) ? g.agency!.brief.boost : 1)
/** Brands that write in today: more with every person on the team, and mostly for what the team is good at. The fee grows with the player's name. */
export function offers(g: E.GameState): Job[] { const a = g.agency!, d = E.day(g.minutes); return Array.from({ length: Math.min(12, 3 + Math.ceil(a.staff.length * 1.3)) }, (_, i) => { const s = a.staff[i], pool = s ? C.agensi.works.filter(w => w.skill === s.skill) : C.agensi.works, w = pool[Math.floor(hashRoll(g.seed + (d * 32 + i) * 7919, 'proyek') * pool.length)], uid = `p${d}.${i}`; return { uid, client: C.agensi.clients[Math.floor(hashRoll(g.seed + (d * 32 + i) * 7919, 'klien') * C.agensi.clients.length)], t: w.t, skill: w.skill, units: w.units, left: w.units, fee: harga(g, w.units), due: d + w.units + 3, staff: null } }).filter(j => !a.taken.includes(j.uid)) }
const harga = (g: E.GameState, units: number) => Math.round((units * 60000 * (1 + Math.min(1.5, g.reputation / 120))) / 5000) * 5000
export const room = (a: Agency) => Math.max(3, a.staff.length * 3) - a.jobs.length
export function accept(g: E.GameState, uid: string): boolean { const a = g.agency!, j = offers(g).find(x => x.uid === uid); if (!j || room(a) <= 0) return false; a.jobs.push(j); a.taken = [...a.taken, uid].slice(-40); sibuk(g); return true }
export function drop(g: E.GameState, uid: string) { const a = g.agency!, j = a.jobs.find(x => x.uid === uid); if (!j) return; for (const s of a.staff) if (s.job === uid) s.job = null; a.jobs = a.jobs.filter(x => x !== j); if (j.tetap) a.tetap = a.tetap?.filter(c => c !== j.client); g.reputation = Math.max(0, g.reputation - 1) }
export function assign(g: E.GameState, uid: string, name: string | null) { const a = g.agency!, j = a.jobs.find(x => x.uid === uid); if (!j) return; for (const s of a.staff) if (s.job === uid) s.job = null; j.staff = null; if (!name) return; const s = a.staff.find(x => x.name === name); if (!s) return; for (const o of a.jobs) if (o.staff === name) o.staff = null; s.job = uid; j.staff = name }
/** A good morning briefing makes the whole day faster. */
export function briefed(g: E.GameState, q: number) { const a = g.agency; if (!a) return; a.brief = { day: E.day(g.minutes), boost: 1 + Math.round(q / 2) / 100 }; if (q >= 60) for (const s of a.staff) s.mood = clamp(s.mood + 5) }
export const canBrief = (g: E.GameState) => g.agency!.brief.day !== E.day(g.minutes) && g.agency!.staff.length > 0
// ---------------------------------------------------------------- keeping everybody busy
/** Anyone without work takes the most urgent project that suits them, or the next brand in line. */
export function sibuk(g: E.GameState) {
  const a = g.agency!; if (a.auto === false) return
  for (const s of a.staff) { if (s.job && a.jobs.some(j => j.uid === s.job)) continue; s.job = null; const free = a.jobs.filter(j => !j.staff).sort((x, y) => x.due - y.due); let j = free.find(x => x.skill === s.skill); if (!j) { const o = offers(g); j = o.find(x => x.skill === s.skill) ?? (free.length ? undefined : o[0]); if (j) { a.jobs.push(j); a.taken = [...a.taken, j.uid].slice(-40) } else j = free[0] } if (j) { j.staff = s.name; s.job = j.uid } }
}
export const MEJA = { cek: { name: 'Cek hasil', menit: 20, energi: 2, xp: 6, icon: 'task' }, tanya: { name: 'Tim bertanya', menit: 10, energi: 1, xp: 4, icon: 'chat' }, rapat: { name: 'Brand mau ketemu', menit: 45, energi: 5, xp: 10, icon: 'career' } } as const
const pool = (m: Pick<Meja, 'kind' | 'job'>) => (m.kind === 'cek' ? C.agensi.meja.cek[m.job!.skill as 'Desain']! : C.agensi.meja[m.kind])
export const soal = (m: Meja) => { const l = pool(m), q = l[m.n % l.length], isi = (t: string) => t.replaceAll('{nama}', m.staff ?? 'Tim').replaceAll('{klien}', m.client ?? 'klien'); return { t: isi(q.t), o: shuffled(q.o.map((x, i) => ({ t: isi(x.t), v: x.v, r: isi(x.r), i })), m.n, m.id) } }
function taruh(g: E.GameState, kind: Meja['kind'], more: Partial<Meja> = {}) { const a = g.agency!, n = a.n++, client = more.client ?? C.agensi.clients[Math.floor(hashRoll(g.seed + n * 7919, 'tamu') * C.agensi.clients.length)]; a.meja = [...(a.meja ?? []), { id: `m${n}`, kind, n, at: g.minutes, client, ...more }]; const m = a.meja[a.meja.length - 1]; E.toast(g, kind === 'cek' ? `${m.staff ?? 'Kamu'} selesai: ${m.job!.t.toLowerCase()}. Cek dulu sebelum dikirim` : kind === 'tanya' ? `${m.staff} butuh pendapatmu` : `${m.client} mau ketemu kamu`, 'info') }
/** Finished work waits for the player's eye before it goes to the brand. */
function serah(g: E.GameState, j: Job, s?: Staff) {
  const a = g.agency!, late = E.day(g.minutes) > j.due, fit = !s || s.skill === j.skill; a.jobs = a.jobs.filter(x => x !== j); taruh(g, 'cek', { staff: s?.name, client: j.client, job: { ...j, left: 0, fee: Math.round((j.fee * (fit ? 1 : 0.75) * (late ? 0.8 : 1)) / 5000) * 5000 } })
  for (const x of a.staff) if (x.job === j.uid) x.job = null; if (!s) return; s.xp += j.units; if (s.lv < 5 && s.xp >= s.lv * 7) { s.xp = 0; s.lv++; s.wage += 30000; E.message(g, a.name, `${s.name} naik ke level ${s.lv}. Gajinya ikut naik jadi ${E.rupiah(s.wage)}.`) }
}
function bayar(g: E.GameState, m: Meja, k: number) { const j = m.job!; money(g, `${j.t}, ${j.client}`, Math.round((j.fee * k) / 5000) * 5000); g.stats.proyek_tim = (g.stats.proyek_tim ?? 0) + 1 }
const angkat = (a: Agency, m: Meja) => { a.meja = a.meja!.filter(x => x !== m) }
/** The player decides. Returns what came of it, or null when too tired. */
export function putuskan(g: E.GameState, id: string, i: number): { v: number; r: string; plus: string } | null {
  const a = g.agency!, m = a.meja?.find(x => x.id === id), K = m && MEJA[m.kind]; if (!m || !K || E.tenaga(g) < K.energi + 3) return null; const o = soal(m).o.find(x => x.i === i)!, s = a.staff.find(x => x.name === m.staff); let plus = ''; angkat(a, m); a.beres = [...(a.beres ?? []), id].slice(-20)
  if (m.kind === 'cek') { const k = [0.85, 1, 1.1][o.v]; bayar(g, m, k); if (o.v === 2) g.reputation++; if (s) s.mood = clamp(s.mood + [-4, 0, 4][o.v]); plus = `${E.rupiah(Math.round((m.job!.fee * k) / 5000) * 5000)} masuk` }
  else if (m.kind === 'tanya') { if (s) s.mood = clamp(s.mood + [-10, 2, 12][o.v]); plus = o.v === 2 ? `Suasana hati ${m.staff} naik` : o.v ? '' : `Suasana hati ${m.staff} turun` }
  else if (o.v) { const w = C.agensi.works[Math.floor(hashRoll(g.seed + m.n * 7919, 'rapat') * C.agensi.works.length)], lama = a.tetap ?? [], tetap = o.v === 2 && !lama.includes(m.client!) && lama.length < Math.max(2, a.staff.length); if (tetap) a.tetap = [...lama, m.client!]; proyek(g, m.client!, w, tetap); plus = tetap ? `${m.client} jadi klien tetap` : `${m.client} memesan ${w.t.toLowerCase()}`; sibuk(g) }
  g.needs.energy = clamp(g.needs.energy - (K.energi) / E.kuat(g)); E.addXp(g, o.v ? K.xp : 2); E.addSkill(g, 'strategi', o.v === 2 ? 6 : 2); E.pass(g, K.menit); E.update(g); return { v: o.v, r: o.r, plus }
}
function proyek(g: E.GameState, client: string, w: { t: string; skill: string; units: number }, tetap: boolean) { const a = g.agency!; a.jobs.push({ uid: `k${a.n++}`, client, t: w.t, skill: w.skill, units: w.units, left: w.units, fee: Math.round((harga(g, w.units) * (tetap ? 1.15 : 1)) / 5000) * 5000, due: E.day(g.minutes) + w.units + 5, staff: null, ...(tetap ? { tetap } : {}) }) }
/** How much faster the team goes with the boss in the office. */
export const HADIR = 1.15
export const BANTU = 4
/** The boss rolls up their sleeves: an hour on one project. */
export const bisaBantu = (g: E.GameState): string | null => { const a = g.agency!, d = E.day(g.minutes); return a.bantu?.day === d && a.bantu.n >= BANTU ? 'Hari ini sudah cukup' : E.tenaga(g) < 12 ? 'Kamu terlalu lelah' : null }
export function bantu(g: E.GameState, uid: string): boolean { const a = g.agency!, j = a.jobs.find(x => x.uid === uid), d = E.day(g.minutes); if (!j || bisaBantu(g)) return false; a.bantu = { day: d, n: a.bantu?.day === d ? a.bantu.n + 1 : 1 }; g.needs.energy = clamp(g.needs.energy - (7) / E.kuat(g)); j.left = Math.max(0, Math.round((j.left - 0.7) * 100) / 100); const s = a.staff.find(x => x.name === j.staff); if (s) s.mood = clamp(s.mood + 3); E.addXp(g, 6); E.addSkill(g, ({ Desain: 'desain', Menulis: 'menulis', Video: 'desain', Data: 'analitik' } as Record<string, string>)[j.skill], 6); if (j.left <= 0) { serah(g, j, s); sibuk(g) } E.pass(g, 60); E.update(g); return true }
export const buka = (g: E.GameState) => E.weekday(g.minutes) !== 6 && E.hour(g.minutes) >= 9 && E.hour(g.minutes) < 17
/** One office hour at a time, nine to five, Sundays off. */
export function step(g: E.GameState, was: number) {
  const a = g.agency; if (!a || Math.floor(was / 60) === Math.floor(g.minutes / 60)) return; const h = Math.floor(was / 60) % 24; if (h < 9 || h >= 17 || E.weekday(was) === 6) return; const d = E.day(was); if (h === 9) sibuk(g)
  for (const s of [...a.staff]) { const j = a.jobs.find(x => x.uid === s.job); if (!j) { s.job = null; continue } j.left = Math.max(0, Math.round((j.left - (speed(g, s, j) / 8) * (g.place === 'kantorku' ? HADIR : 1)) * 1000) / 1000); if (j.left <= 0) serah(g, j, s) }
  sibuk(g); if (h === 16) for (const s of a.staff) s.mood = clamp(s.mood + (s.job ? -2 : 3))
  // the day brings questions and visitors, a few at a time
  const n = (k: Meja['kind']) => (a.meja ?? []).filter(m => m.kind === k).length, T = a.staff.length, at = (k: string, i: number, lo: number, hi: number) => lo + Math.floor(hashRoll(g.seed + (d * 8 + i) * 7919, k) * (hi - lo))
  for (let i = 0; i < (T ? 1 + +(T >= 4) : 0); i++) if (h === at('tanya', i, 9, 16) && n('tanya') < 2) taruh(g, 'tanya', { staff: a.staff[Math.floor(hashRoll(g.seed + (d * 8 + i) * 7919, 'siapa') * T)].name })
  for (let i = 0; i < 1 + +(T >= 5); i++) if (h === at('rapat', i, 9, 15) && n('rapat') < 2) taruh(g, 'rapat')
}
/** Runs at midnight, for the day that just ended: what was left on the desk, deadlines, wages and rent. */
export function newDay(g: E.GameState) {
  const a = g.agency; if (!a) return; const d = E.day(g.minutes), wd = E.weekday(g.minutes)
  if (E.weekday(g.minutes - 60) === 6) for (const s of a.staff) s.mood = clamp(s.mood + 12)
  for (const m of [...(a.meja ?? [])]) if (g.minutes - m.at > E.DAY) { angkat(a, m); if (m.kind === 'cek') { bayar(g, m, 0.9); E.message(g, a.name, `${m.job!.t} untuk ${m.client} terpaksa dikirim tanpa kamu cek. Klien minta potongan 10%.`) } else if (m.kind === 'tanya') { const s = a.staff.find(x => x.name === m.staff); if (s) s.mood = clamp(s.mood - 4) } }
  if (wd === 0 || wd === 3) for (const c of a.tetap ?? []) { const w = C.agensi.works[Math.floor(hashRoll(g.seed + (d * 31 + c.length) * 7919, c) * C.agensi.works.length)]; if (a.jobs.length < Math.max(3, a.staff.length * 3) + 3) proyek(g, c, w, true) }
  for (const j of [...a.jobs]) if (d > j.due + 4) { drop(g, j.uid); E.message(g, j.client, `${j.t} kami batalkan, sudah terlalu lama. Maaf, ya.`); E.toast(g, `${j.client} membatalkan proyek`, 'warn') }
  for (const s of [...a.staff]) if (d >= s.paid) { if (money(g, `Gaji ${s.name}`, -s.wage)) s.paid = d + 7; else { s.mood = clamp(s.mood - 30); s.paid = d + 1; E.message(g, s.name, 'Kak, gajiku belum masuk. Kira-kira kapan, ya?'); E.toast(g, `Uangmu tidak cukup untuk gaji ${s.name}`, 'warn') } }
  for (const s of [...a.staff]) if (s.mood <= 5) { gone(a, s.name); g.reputation = Math.max(0, g.reputation - 2); E.message(g, s.name, 'Maaf, Kak, aku mengundurkan diri. Terima kasih atas kesempatannya.'); E.toast(g, `${s.name} mengundurkan diri`, 'warn') }
  if (d >= a.rentAt) { if (money(g, `Sewa ${office(a).name}`, -office(a).rent)) a.rentAt = d + 7; else { a.rentAt = d + 1; for (const s of a.staff) s.mood = clamp(s.mood - 10); E.toast(g, 'Sewa kantor belum terbayar', 'warn') } }
}
/** Changes to the team made by a story scene: `who` is the person it is about. */
export function scene(g: E.GameState, what: 'gaji' | 'mood' | 'keluar' | 'semua', who: string, add = 0) { const a = g.agency, s = a?.staff.find(x => x.name === who); if (!a) return; if (what === 'semua') for (const x of a.staff) x.mood = clamp(x.mood + add); else if (what === 'keluar') gone(a, who); else if (s && what === 'gaji') s.wage += add; else if (s) s.mood = clamp(s.mood + add) }
