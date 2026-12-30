/** Pets: adopting, feeding, and how much they like you. A hungry pet sulks, but nothing bad ever happens to it. */
import { C } from './content'
import * as E from './engine'
export interface Pet { id: string; kind: string; color: string; name: string; food: number; love: number; since: number; pet: number }
export const LEVEL = 7, MAX = 4
export const kind = (id: string) => C.pets.kinds.find(k => k.id === id)!
export const color = (p: { kind: string; color: string }) => { const k = kind(p.kind); return k.colors.find(c => c.id === p.color) ?? k.colors[0] }
export const list = (g: E.GameState) => g.pets?.list ?? []
export const stock = (g: E.GameState) => g.pets?.food ?? 0
/** The one that goes for walks. */
export const walking = (g: E.GameState) => list(g).find(p => p.id === g.pets?.out)
export const canVisit = (g: E.GameState) => g.level >= LEVEL || 'petshop' in g.flags
export const happy = (p: Pet) => p.food >= 25 && p.love >= 40
export const mood = (p: Pet) => (p.food < 15 ? 'Lapar sekali' : p.food < 40 ? 'Mulai lapar' : p.love < 25 ? 'Masih malu-malu' : p.love < 60 ? 'Mulai akrab' : p.love < 90 ? 'Sayang kamu' : 'Tidak mau jauh darimu')
const clamp = (n: number) => Math.max(0, Math.min(100, n))
export function adopt(g: E.GameState, k: string, c: string, name: string): 'ok' | 'penuh' | 'kurang' | 'level' {
  const d = kind(k); if (!canVisit(g)) return 'level'; if (list(g).length >= MAX) return 'penuh'; const n = name.trim().slice(0, 14) || d.names[g.counter % d.names.length]
  if (!E.ledger(g, 'adopsi:' + g.counter, `Adopsi ${d.name.toLowerCase()} ${n}`, -d.price)) return 'kurang'
  const p: Pet = { id: 'pet' + g.counter++, kind: k, color: c, name: n, food: 70, love: 20, since: E.day(g.minutes), pet: -999 }; g.pets = { list: [...list(g), p], food: stock(g) + 3, out: g.pets?.out ?? p.id }
  E.setFlag(g, 'punya_hewan'); g.needs.mood = clamp(g.needs.mood + 15); E.update(g); return 'ok'
}
export function buyFood(g: E.GameState, id: string): boolean { const f = C.pets.food.find(x => x.id === id)!; if (!E.ledger(g, 'pakan:' + g.counter++, f.name, -f.price)) return false; g.pets = { list: list(g), out: g.pets?.out, food: stock(g) + f.n }; E.toast(g, `${f.name} masuk tas, sekarang ${g.pets.food} porsi`, 'good'); return true }
const by = (g: E.GameState, id: string) => list(g).find(p => p.id === id)
export function feed(g: E.GameState, id: string): boolean { const p = by(g, id); if (!p || !stock(g) || p.food > 92) return false; g.pets!.food--; p.food = clamp(p.food + 45); p.love = clamp(p.love + 3); return true }
/** Stroking helps most when it is not done all the time. */
export function stroke(g: E.GameState, id: string): boolean { const p = by(g, id); if (!p) return false; const fresh = g.minutes - p.pet > 180; if (fresh) { p.pet = g.minutes; p.love = clamp(p.love + 3); g.needs.mood = clamp(g.needs.mood + 4) } return fresh }
export const walk = (g: E.GameState, id: string | undefined) => { if (g.pets) g.pets.out = id }
export const rename = (g: E.GameState, id: string, n: string) => { const p = by(g, id); if (p && n.trim()) p.name = n.trim().slice(0, 14) }
/** After a game of catch, the one that played likes you better. */
export function played(g: E.GameState, score: number) { const p = walking(g); if (p) { p.love = clamp(p.love + Math.min(10, 3 + Math.floor(score / 8))); p.food = clamp(p.food - 5) } }
/** Every midnight: a day's appetite, a little less closeness when ignored, and warmth from the ones that are doing well. */
export function newDay(g: E.GameState) {
  let sad = ''; for (const p of list(g)) { const k = kind(p.kind); p.food = clamp(p.food - k.appetite); if (p.food < 15) { p.love = clamp(p.love - 6); sad = p.name } else if (g.minutes - p.pet > 2 * E.DAY) p.love = clamp(p.love - 2); if (happy(p)) for (const [n, v] of Object.entries(k.gift)) g.needs[n] = clamp(g.needs[n] + v) }
  if (sad) E.toast(g, `${sad} lapar. Isi mangkuknya, ya`, 'warn')
}
/** The day the shop starts letting you in. */
export function update(g: E.GameState) { if (g.level < LEVEL || 'petshop' in g.flags) return; E.setFlag(g, 'petshop'); E.reward(g, { key: 'area:petshop', kind: 'area', icon: 'paw', label: 'Tempat baru', name: 'Pet Shop Kak Deya', note: 'Di Taman Danau, buka jam 8 sampai 20', id: 'taman' }); E.message(g, 'Kak Deya', 'Halo, tetangga! Pet Shop di Taman Danau sudah bisa kamu masuki. Ada hamster, kelinci, burung, kucing, anjing, dan kura-kura yang menunggu rumah.') }
