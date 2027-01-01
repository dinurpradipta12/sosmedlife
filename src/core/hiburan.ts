/** Games just for fun: what they cost, what they give, and a little prize once a day. */
import { C } from './content'
import * as E from './engine'
import * as P from './pet'
import * as Z from './sehat'
import { hashRoll } from './rng'
export type Fun = 'lompat' | 'awan' | 'bata' | 'balap' | 'mancing' | 'tangkap'
export const FUN: Record<Fun, { title: string; icon: string; intro: string; how: string; unit: string; mins: number; energy: number }> = {
  lompat: { title: 'Kejar Tayang', icon: 'lari', intro: 'Tenggat sebentar lagi! Lari dan lompat di atap kota sampai menara siaran.', how: 'Jalan dengan tombol panah, tahan Lompat supaya lebih tinggi. Kumpulkan suka, bentur kotak ide dari bawah, injak bug dari atas.', unit: 'poin', mins: 0, energy: 0 },
  awan: { title: 'Lompat Awan', icon: 'awan', intro: 'Sinyal di bawah jelek. Melompatlah dari awan ke awan, setinggi yang kamu bisa.', how: 'Lompatnya otomatis. Geser jari atau pakai panah untuk mengarahkan. Awan retak cuma kuat sekali.', unit: 'meter', mins: 0, energy: 0 },
  bata: { title: 'Bersih Notifikasi', icon: 'bata', intro: 'Ratusan notifikasi menumpuk. Pantulkan pesan dengan nampanmu sampai semuanya bersih.', how: 'Geser untuk menggerakkan nampan, ketuk untuk melempar. Tangkap hadiah yang jatuh.', unit: 'poin', mins: 0, energy: 0 },
  balap: { title: 'Balap sepeda', icon: 'bike', intro: 'Keliling taman lawan Kevin, Sinta, dan Arga. Yang kalah traktir es teh.', how: 'Pindah jalur untuk menghindar, lompati genangan, ambil es teh supaya ngebut.', unit: 'detik', mins: 30, energy: 8 },
  mancing: { title: 'Mancing di danau', icon: 'fish', intro: 'Duduk di jembatan, lempar kail, tunggu pelampungnya tenggelam.', how: 'Ketuk saat pelampung tenggelam, lalu tahan untuk menggulung. Kalau ikannya melawan, lepas sebentar supaya senarnya tidak putus.', unit: 'ikan', mins: 45, energy: 4 },
  tangkap: { title: 'Tangkap camilan', icon: 'paw', intro: 'Camilan berjatuhan dari langit. Hewan peliharaanmu yang menangkap.', how: 'Geser ke kiri dan kanan. Tangkap camilan, hindari sabun mandi.', unit: 'poin', mins: 20, energy: 3 }
}
export const FUNS = Object.keys(FUN) as Fun[]
export const isFun = (id: string) => id.startsWith('aksi_')
export const funOf = (id: string) => id.slice(5) as Fun
export interface Fish { id: string; name: string; worth: number; rare: number; wild: number; c: string }
export const FISH: Fish[] = [
  { id: 'sandal', name: 'Sandal jepit', worth: 500, rare: 14, wild: 0.35, c: '#7ba6dc' }, { id: 'mujair', name: 'Mujair', worth: 5000, rare: 30, wild: 0.7, c: '#9aa7a0' }, { id: 'nila', name: 'Nila', worth: 7000, rare: 26, wild: 0.85, c: '#d98f8a' },
  { id: 'lele', name: 'Lele', worth: 9000, rare: 18, wild: 1.05, c: '#6d6276' }, { id: 'gurame', name: 'Gurame', worth: 15000, rare: 9, wild: 1.25, c: '#c9a25a' }, { id: 'koi', name: 'Koi emas', worth: 30000, rare: 3, wild: 1.55, c: '#f0924a' }]
export function bite(seed: number, n: number): Fish { let r = hashRoll(seed, 'ikan' + n) * FISH.reduce((a, f) => a + f.rare, 0); return FISH.find(f => (r -= f.rare) < 0) ?? FISH[1] }
export const PRIZE = [50000, 25000, 10000, 0], CAP = 60000
export interface Out { score: number; place?: number; fish?: string[]; /** Arcade levels: which one, and whether it was finished. */ level?: number; win?: boolean }
export const better = (k: Fun, a: number, b: number | undefined) => b === undefined || (k === 'balap' ? a < b : a > b)
/** `real` is a visit in the world: it takes time and energy and lifts the mood. From the arcade only the record counts. Returns what was earned. */
export function finish(g: E.GameState, k: Fun, real: boolean, o: Out): { money: number; record: boolean } {
  const key = 'aksi:' + k, record = o.score > 0 && better(k, o.score, g.stats[key]); if (record) g.stats[key] = o.score
  if (k === 'lompat' && o.win) g.stats['lompat:level'] = Math.max(g.stats['lompat:level'] ?? 1, (o.level ?? 1) + 1)
  for (const f of o.fish ?? []) g.stats['ikan:' + f] = (g.stats['ikan:' + f] ?? 0) + 1
  if (!real) return { money: 0, record }
  const d = E.day(g.minutes), first = !g.claimed[`${key}:${d}`], need = (n: string, v: number) => { g.needs[n] = Math.max(0, Math.min(100, g.needs[n] + v)) }; g.claimed[`${key}:${d}`] = true
  let money = 0; if (first && k === 'balap') money = PRIZE[(o.place ?? 4) - 1] ?? 0; if (k === 'mancing') { const got = g.stats[`panen:${d}`] ?? 0; for (const x of Object.keys(g.stats)) if (x.startsWith('panen:') && x !== `panen:${d}`) delete g.stats[x]; money = Math.min(CAP - got, (o.fish ?? []).reduce((a, id) => a + (FISH.find(f => f.id === id)?.worth ?? 0), 0)); g.stats[`panen:${d}`] = got + money }
  E.pass(g, FUN[k].mins); if (k === 'balap') Z.gerak(g); need('energy', -FUN[k].energy); need('mood', first ? 14 : 6); if (k === 'balap') { need('hunger', -5); need('social', 8) } if (k === 'tangkap') P.played(g, o.score)
  if (money > 0) E.ledger(g, `${key}:${g.counter++}`, k === 'balap' ? `Hadiah balap, juara ${o.place}` : 'Hasil jual ikan', money); if (first) E.addXp(g, 4); g.stats.main = (g.stats.main ?? 0) + 1; E.update(g); return { money, record }
}
export const heroOf = (g: E.GameState) => P.walking(g) ?? { kind: 'kucing', color: C.pets.kinds.find(k => k.id === 'kucing')!.colors[0].id, name: 'Oyen' }
