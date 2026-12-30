/** The content plan: posts written ahead that go up by themselves, and the player's own to-do cards. */
import { C } from './content'
import * as E from './engine'
import * as S from './social'
export const PILLARS = ['Edukasi', 'Hiburan', 'Promosi', 'Komunitas'] as const
export type Pillar = (typeof PILLARS)[number]
export const SLOTS = [{ id: 'pagi', n: 'Pagi', h: 8 }, { id: 'siang', n: 'Siang', h: 12 }, { id: 'malam', n: 'Malam', h: 19 }] as const
export interface Plan { id: string; day: number; slot: number; app: S.App; acct: string; pillar: Pillar; text: string; shot?: string; post?: string; score?: number }
export interface Todo { id: string; t: string; col: 0 | 1 | 2; star?: boolean; paid?: boolean }
export const when = (day: number, slot: number) => (day - 1) * E.DAY + SLOTS[slot].h * 60
export const monday = (g: E.GameState, plus = 0) => { const d = E.day(g.minutes); return d - ((d - 1) % 7) + plus * 7 }
export const at = (g: E.GameState, day: number, slot: number) => g.plan?.find(p => p.day === day && p.slot === slot)
export const future = (g: E.GameState, day: number, slot: number) => when(day, slot) > g.minutes
export function save(g: E.GameState, p: Omit<Plan, 'id' | 'post' | 'score'>): boolean {
  const text = p.text.trim().slice(0, 280); if (text.length < 10 || !future(g, p.day, p.slot) || p.day > monday(g, 2) - 1) return false
  const old = at(g, p.day, p.slot); g.plan = [...(g.plan ?? []).filter(x => x !== old), { ...p, text, id: old?.id ?? `pl${g.counter++}` }]; return true
}
export const remove = (g: E.GameState, id: string) => { g.plan = (g.plan ?? []).filter(p => p.id !== id || p.post) }
/** Called as time passes, also at night: whatever is due goes up, without using phone data. */
export function step(g: E.GameState) {
  for (const p of g.plan ?? []) { if (p.post || when(p.day, p.slot) > g.minutes) continue; const shot = g.album?.find(s => s.id === p.shot), pic: S.Pic | undefined = p.app === 'reads' ? undefined : shot ? { shot: shot.id, q: shot.score } : { who: 'me', pose: 'wave', mood: 'happy', place: 'kamar' }, m = S.publish(g, { app: p.app, text: p.text, pic, acct: p.acct, free: true }); p.post = m?.id ?? '-'; p.score = m?.score; if (m) E.toast(g, `Konten terjadwal tayang di ${{ lifagram: 'Lifagram', reads: 'Reads', nyetok: 'Nyetok' }[p.app]}`, 'good') }
}
export const mix = (g: E.GameState, from: number) => { const w = (g.plan ?? []).filter(p => p.day >= from && p.day < from + 7); return { n: w.length, live: w.filter(p => p.post).length, by: PILLARS.map(k => ({ k, n: w.filter(p => p.pillar === k).length })) } }
export function advice(g: E.GameState, from: number): string { const m = mix(g, from), promo = m.by.find(b => b.k === 'Promosi')!.n; return !m.n ? 'Isi lima kotak dengan tiga pilar berbeda untuk dapat bonus akhir minggu.' : promo > 1 && promo > m.n / 2 ? 'Terlalu banyak promosi. Selipkan edukasi atau hiburan.' : m.n < 5 ? `${5 - m.n} konten lagi untuk bonus akhir minggu.` : m.by.filter(b => b.n).length < 3 ? 'Jumlahnya cukup. Tambah satu pilar lagi supaya seimbang.' : 'Rencananya seimbang. Bonus menunggu setelah semuanya tayang.' }
/** Monday morning: a steady, varied week is rewarded, and old weeks are tidied away. */
export function newDay(g: E.GameState) {
  if (E.weekday(g.minutes) !== 0 || !g.plan?.length) return; const from = E.day(g.minutes) - 7, m = mix(g, from)
  if (m.live >= 5 && m.by.filter(b => b.n).length >= 3) { E.addSkill(g, 'strategi', 14); g.reputation += 1; E.reward(g, { key: 'rencana', kind: 'quest', icon: 'calendar', label: 'Minggu konsisten', name: `${m.live} konten sesuai rencana`, note: '+20 XP, +1 reputasi' }); E.addXp(g, 20) }
  g.plan = g.plan.filter(p => p.day >= from)
}
export const idea = (p: Pillar, not: string) => { const l = C.laptop.ideas[p], i = l.indexOf(not); return l[i < 0 ? Math.floor(Math.random() * l.length) : (i + 1) % l.length] }
// ---------------------------------------------------------------- to-do cards
export function add(g: E.GameState, t: string): boolean { const s = t.trim().slice(0, 80); if (!s || (g.todo ?? []).length >= 30) return false; g.todo = [...(g.todo ?? []), { id: `td${g.counter++}`, t: s, col: 0 }]; return true }
export function shift(g: E.GameState, id: string, d: 1 | -1) {
  const x = g.todo?.find(y => y.id === id); if (!x) return; x.col = Math.max(0, Math.min(2, x.col + d)) as Todo['col']
  if (x.col === 2 && !x.paid) { x.paid = true; const k = 'todo:' + E.day(g.minutes), n = g.stats[k] ?? 0; for (const o of Object.keys(g.stats)) if (o.startsWith('todo:') && o !== k) delete g.stats[o]; g.stats[k] = n + 1; if (n < 3) g.needs.mood = Math.min(100, g.needs.mood + 2) }
}
export const star = (g: E.GameState, id: string) => { const x = g.todo?.find(y => y.id === id); if (x) x.star = !x.star }
export const drop = (g: E.GameState, id: string) => { g.todo = (g.todo ?? []).filter(x => x.id !== id) }
