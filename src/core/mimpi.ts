/** Dreams. Unfinished work comes back at night as client ghosts; a tidy desk brings a sweet dream instead. Decided before falling asleep, never at random alone. */
import { C } from './content'
import * as E from './engine'
import * as P from './pet'
import { hashRoll } from './rng'
export type Dream = 'buruk' | 'indah'
export const isDream = (id: string) => id.startsWith('mimpi_')
const OPEN = ['assigned', 'in_progress', 'revision'], LOOK: Record<string, string> = { 'Bu Tari': 'tari', 'Daun Kecil': 'maya', 'Rajut Senja': 'vina', 'Karang Taruna': 'bagas' }
export const open = (g: E.GameState) => g.tasks.filter(t => OPEN.includes(t.status)).sort((a, b) => a.deadline - b.deadline)
/** What would keep anyone awake: late or due within a day, or a low mood. */
export function worry(g: E.GameState): string | null {
  const t = open(g)[0]; if (t && t.deadline < g.minutes) return `${E.taskDef(t.def).title} sudah lewat tenggat`; if (t && t.deadline - g.minutes < 32 * 60) return `Tenggat ${E.taskDef(t.def).title} sudah dekat`
  if (g.woes?.arcs?.mikro) return 'Pesan Pak Gunawan terbawa sampai tidur'; if (g.needs.mood < 30) return 'Suasana hatimu sedang berat'; return null
}
/** Nightmares at most every third night, sweet dreams every fourth. The first of each always comes. */
export function tonight(g: E.GameState): Dream | null {
  const d = E.day(g.minutes), last = g.stats['mimpi:malam'] ?? -99, w = worry(g), r = hashRoll(g.seed, 'mimpi' + d); if (!('class_done' in g.flags)) return null
  if (w) return d - last >= 3 && (r < 0.75 || !('mimpi_buruk' in g.flags)) ? 'buruk' : null
  return d - last >= 4 && g.needs.mood >= 50 && (r < 0.6 || !('mimpi_indah' in g.flags)) ? 'indah' : null
}
export const mark = (g: E.GameState, k: Dream, day: number) => { g.stats['mimpi:malam'] = day; E.setFlag(g, 'mimpi_' + k) }
/** Who haunts tonight. */
export interface Cast { look: string; name: string; task?: string; uid?: string }
export const cast = (g: E.GameState): Cast[] => { const l: Cast[] = open(g).slice(0, 4).map(t => { const d = E.taskDef(t.def), n = C.npcs.find(x => x.id === d.client); return { look: n?.id ?? LOOK[d.client] ?? 'vina', name: n?.name ?? d.client, task: d.title, uid: t.uid } }); for (const x of ['Bu Meri', 'Pak Toni', 'Kak Selly', 'Tante Lis']) if (l.length < 4) l.push({ look: x, name: x }); return l }
export const boss = (g: E.GameState): Cast => (g.woes?.arcs?.mikro || !open(g).length ? { look: 'Pak Gunawan', name: 'Pak Gunawan' } : cast(g)[0])
export const NAG = ['Kak, udah tidur?', 'Revisi dikit ya', 'P', 'Logonya gedein lagi', 'Cuma ganti font kok', 'Bisa jadi hari ini?', 'Fontnya kurang ceria', 'Kok belum dibalas?', 'Final_v9 mana?', 'Sebentar aja, Kak', 'Yang kemarin lebih bagus', 'Ini gampang kan?']
// ---------------------------------------------------------------- the nightmare, in view angles: yaw to the right, pitch up, d from far (1) to the bed (0)
export const SECS = 40, HIT = 0.15
export interface Ghost { id: number; kind: 'iseng' | 'tugas' | 'bos'; who: number; say: string; yaw: number; pitch: number; d: number; v: number; hp: number; lit: number; sway: number; from: number; gone: number; why: '' | 'usir' | 'tangkap' | 'takut' | 'peluk' }
export type Ev = { e: 'muncul' | 'usir' | 'tangkap' | 'takut' | 'kaget' | 'bela' | 'gelap' | 'nyala' | 'pindah' | 'bos'; who?: number; yaw?: number }
export interface Night { seed: number; t: number; aim: [number, number]; ghosts: Ghost[]; n: number; next: number; life: number; pet: boolean; dark: number; blinked: number; boss: 0 | 1 | 2; won: number[]; score: number; events: Ev[]; over: '' | 'menang' | 'kalah'; cast: number; tasks: number }
/** Places a ghost can come out of: wardrobe, window, door, under the desk, the ceiling corner. */
export const NEST: [number, number][] = [[-0.56, 0.02], [-0.16, 0.12], [0.6, 0.02], [0.27, -0.1], [-0.36, 0.24], [0.42, 0.25]]
export const start = (seed: number, cast: number, tasks: number, pet: boolean): Night => ({ seed, t: 0, aim: [0, 0], ghosts: [], n: 0, next: 1.6, life: 3, pet, dark: 0, blinked: 0, boss: 0, won: [], score: 0, events: [], over: '', cast, tasks })
const roll = (s: Night, k: string) => hashRoll(s.seed, k + s.n)
function spawn(s: Night, kind: Ghost['kind'], d = 1) {
  const used = s.ghosts.filter(g => !g.why).map(g => g.from), free = NEST.map((_, i) => i).filter(i => !used.includes(i)), from = free[Math.floor(roll(s, 'dari') * free.length)] ?? 0, who = kind === 'tugas' ? Math.floor(roll(s, 'siapa') * Math.max(1, s.tasks)) : Math.floor(roll(s, 'siapa') * s.cast), k = s.t / SECS
  s.ghosts.push({ id: s.n, kind, who: kind === 'bos' ? -1 : who, say: NAG[Math.floor(roll(s, 'kata') * NAG.length)], yaw: NEST[from][0], pitch: NEST[from][1], d, v: kind === 'bos' ? 0.15 : kind === 'tugas' ? 0.16 : 0.2 + k * 0.15, hp: kind === 'bos' ? 3.3 : kind === 'tugas' ? 1.15 : 0.7, lit: 0, sway: roll(s, 'goyang') * 6.28, from, gone: 0, why: '' }); s.events.push({ e: kind === 'bos' ? 'bos' : 'muncul', yaw: NEST[from][0] }); s.n++
}
/** How far the light is from a ghost, allowing for its size as it nears. */
export const off = (g: Ghost, a: readonly [number, number]) => Math.hypot(g.yaw - a[0], (g.pitch - a[1]) * 0.8) - 0.09 * (1 - g.d)
const leave = (s: Night, g: Ghost, why: Ghost['why']) => { g.why = why; g.gone = 0.7; s.events.push({ e: why === 'peluk' ? 'kaget' : (why as 'usir'), who: g.who, yaw: g.yaw }) }
/** A tap: takes the paper from a ghost that brings real work. Returns whether something was caught. */
export function grab(s: Night, yaw: number, pitch: number): boolean { const g = s.ghosts.filter(x => x.kind === 'tugas' && !x.why && off(x, [yaw, pitch]) < 0.17).sort((a, b) => a.d - b.d)[0]; if (!g) return false; leave(s, g, 'tangkap'); s.score += 3; if (!s.won.includes(g.who)) s.won.push(g.who); return true }
export function step(s: Night, dt: number) {
  if (s.over) return; s.t += dt
  // the lamp dies twice, and something is always closer when it comes back
  for (const [i, at] of [13, 25].entries()) if (s.blinked === i && s.t >= at) { s.blinked++; s.dark = 1.25; s.events.push({ e: 'gelap' }) }
  if (s.dark > 0) { s.dark -= dt; if (s.dark <= 0) { s.dark = 0; s.events.push({ e: 'nyala' }); if (!s.boss) spawn(s, 'iseng', 0.5) } }
  if (!s.boss && s.t > SECS * 0.68) { s.boss = 1; spawn(s, 'bos'); s.next = s.t + 3 }
  if (s.t >= s.next && s.t < SECS - 3 && s.dark <= 0) { const live = s.ghosts.filter(g => !g.why).length, k = s.t / SECS; if (live < (s.boss === 1 ? 2 : 4)) spawn(s, s.n % 4 === 2 && s.boss !== 1 ? 'tugas' : 'iseng'); s.next = s.t + (s.boss === 1 ? 3 : 2.1 - k * 0.8) }
  for (const g of s.ghosts) {
    if (g.why) { g.gone -= dt; continue } const lit = s.dark <= 0 && off(g, s.aim) < HIT; g.lit += ((lit ? 1 : 0) - g.lit) * Math.min(1, dt * 12)
    g.d -= g.v * dt * (lit ? 0.12 : 1); const n = NEST[g.from], k = 1 - g.d; g.yaw = n[0] * (1 - k * 0.55) + Math.sin(s.t * 1.7 + g.sway) * 0.05; g.pitch = n[1] * (1 - k) + Math.sin(s.t * 2.3 + g.sway) * 0.025
    if (lit) { const was = Math.ceil(g.hp / 1.1); g.hp -= dt; if (g.kind === 'bos' && g.hp > 0 && Math.ceil(g.hp / 1.1) < was) { const o = NEST.map((_, i) => i).filter(i => i !== g.from && Math.abs(NEST[i][0] - g.yaw) > 0.3); g.from = o[Math.floor(roll(s, 'pindah' + was) * o.length)]; g.d = Math.min(1, g.d + 0.22); s.events.push({ e: 'pindah', yaw: NEST[g.from][0] }) } }
    if (g.hp <= 0) { leave(s, g, g.kind === 'tugas' ? 'takut' : 'usir'); if (g.kind !== 'tugas') s.score += g.kind === 'bos' ? 5 : 1; if (g.kind === 'bos') s.boss = 2 }
    else if (g.d <= 0) { if (g.kind === 'tugas') { leave(s, g, 'takut') } else if (s.pet) { s.pet = false; leave(s, g, 'usir'); s.events.push({ e: 'bela' }); if (g.kind === 'bos') { g.why = ''; g.d = 0.75 } } else { s.life--; if (g.kind === 'bos' && s.life > 0) { g.d = 0.8; s.events.push({ e: 'kaget', who: -1, yaw: g.yaw }) } else leave(s, g, 'peluk'); if (s.life <= 0) s.over = 'kalah' } }
  }
  s.ghosts = s.ghosts.filter(g => !g.why || g.gone > 0); if (!s.over && s.boss === 2 && s.t >= SECS - 4 || s.t >= SECS + 8) s.over = 'menang'
}
// ---------------------------------------------------------------- waking up
export interface Wake { line: string; hint?: { title: string; text: string }; energy: number; mood: number }
const need = (g: E.GameState, n: string, v: number) => { g.needs[n] = Math.max(0, Math.min(100, g.needs[n] + v)) }
export function wake(g: E.GameState, k: Dream, o: { win: boolean; score: number; caught?: string[] }, real: boolean): Wake {
  const key = 'mimpi:' + k; if (o.score > (g.stats[key] ?? 0)) g.stats[key] = o.score
  if (!real) return { line: '', energy: 0, mood: 0 }
  if (k === 'indah') { const m = 10 + Math.min(10, Math.floor(o.score / 2)); need(g, 'mood', m); need(g, 'energy', 12); for (const p of P.list(g)) p.love = Math.min(100, p.love + 4); E.addSkill(g, 'riset', 4); E.addXp(g, 4); E.update(g); return { line: 'Kamu bangun sambil tersenyum, dengan satu ide baru di kepala.', energy: 12, mood: m } }
  const t = open(g).find(x => o.caught?.includes(x.uid)) ?? (o.win ? open(g)[0] : undefined), ch = t && C.challenges[E.taskDef(t.def).challenge]
  const e = o.win ? 10 : -14, m = o.win ? 8 : -6; need(g, 'energy', e); need(g, 'mood', m); if (o.win) E.addXp(g, 8); E.update(g)
  return { line: o.win ? 'Kamarmu kembali tenang. Tidurmu nyenyak sampai pagi.' : 'Kamu terbangun dengan jantung berdebar. Tidurnya kurang nyenyak.', hint: ch ? { title: E.taskDef(t!.def).title, text: ch.hint } : undefined, energy: e, mood: m }
}
// ---------------------------------------------------------------- the sweet dream: stars drift past, nothing can go wrong
export const CALM = 26
export interface Star { id: number; yaw: number; pitch: number; d: number; v: number; kind: 0 | 1 | 2; sway: number; got: number }
export interface Sweet { seed: number; t: number; stars: Star[]; n: number; next: number; score: number; events: number[] }
export const calm = (seed: number): Sweet => ({ seed, t: 0, stars: [], n: 0, next: 0.4, score: 0, events: [] })
export function drift(s: Sweet, dt: number) {
  s.t += dt; if (s.t > s.next && s.t < CALM - 3) { const r = (k: string) => hashRoll(s.seed, k + s.n); s.stars.push({ id: s.n, yaw: (r('x') * 2 - 1) * 0.62, pitch: -0.42, d: 0.25 + r('d') * 0.75, v: 0.13 + r('v') * 0.09, kind: r('k') > 0.86 ? 2 : r('k') > 0.6 ? 1 : 0, sway: r('s') * 6.28, got: 0 }); s.n++; s.next = s.t + 0.42 + r('t') * 0.35 }
  s.stars = s.stars.filter(a => { if (a.got > 0) return (a.got -= dt) > 0; a.pitch += a.v * dt; a.yaw += Math.sin(s.t * 1.2 + a.sway) * 0.03 * dt; return a.pitch < 0.5 })
}
export function pick(s: Sweet, yaw: number, pitch: number): boolean { const a = s.stars.filter(x => !x.got).map(x => ({ x, o: Math.hypot(x.yaw - yaw, x.pitch - pitch) })).filter(q => q.o < 0.12).sort((p, q) => p.o - q.o)[0]; if (!a) return false; a.x.got = 0.5; s.score += a.x.kind === 2 ? 3 : 1; s.events.push(a.x.kind); return true }
