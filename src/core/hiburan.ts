/** Games just for fun: what they cost, what they give, and a little prize once a day. */
import { C } from './content'
import * as E from './engine'
import * as P from './pet'
import * as I from './ikan'
import * as Z from './sehat'
import { hashRoll } from './rng'
export type Fun = 'lompat' | 'awan' | 'bata' | 'balap' | 'mancing' | 'tangkap'
export const FUN: Record<Fun, { title: string; icon: string; intro: string; how: string; unit: string; mins: number; energy: number }> = {
  lompat: { title: 'Kejar Tayang', icon: 'lari', intro: 'Tenggat sebentar lagi! Lari dan lompat di atap kota sampai menara siaran.', how: 'Jalan dengan tombol panah, tahan Lompat supaya lebih tinggi. Kumpulkan suka, bentur kotak ide dari bawah, injak bug dari atas.', unit: 'poin', mins: 0, energy: 0 },
  awan: { title: 'Lompat Awan', icon: 'awan', intro: 'Sinyal di bawah jelek. Melompatlah dari awan ke awan, setinggi yang kamu bisa.', how: 'Lompatnya otomatis. Geser jari atau pakai panah untuk mengarahkan. Awan retak cuma kuat sekali.', unit: 'meter', mins: 0, energy: 0 },
  bata: { title: 'Bersih Notifikasi', icon: 'bata', intro: 'Ratusan notifikasi menumpuk. Pantulkan pesan dengan nampanmu sampai semuanya bersih.', how: 'Geser untuk menggerakkan nampan, ketuk untuk melempar. Tangkap hadiah yang jatuh.', unit: 'poin', mins: 0, energy: 0 },
  balap: { title: 'Balap sepeda', icon: 'bike', intro: 'Keliling taman lawan Kevin, Sinta, dan Arga. Yang kalah traktir es teh.', how: 'Pindah jalur untuk menghindar, lompati genangan, ambil es teh supaya ngebut.', unit: 'detik', mins: 30, energy: 8 },
  mancing: { title: 'Mancing di danau', icon: 'fish', intro: 'Duduk di jembatan, lempar kail, tunggu pelampungnya tenggelam.', how: 'Ketuk saat pelampung tenggelam, lalu tahan untuk menggulung. Kalau ikannya melawan, lepas sebentar supaya senarnya tidak putus. Makin langka ikannya, makin kuat tarikannya.', unit: 'tangkapan', mins: 45, energy: 4 },
  tangkap: { title: 'Tangkap camilan', icon: 'paw', intro: 'Camilan berjatuhan dari langit. Hewan peliharaanmu yang menangkap.', how: 'Geser ke kiri dan kanan. Tangkap camilan, hindari sabun mandi.', unit: 'poin', mins: 20, energy: 3 }
}
export const FUNS = Object.keys(FUN) as Fun[]
export const isFun = (id: string) => id.startsWith('aksi_')
export const funOf = (id: string) => id.slice(5) as Fun
/** Visits a day before the rare fish stop showing up, and what the neighbours spend on everyday fish in a day. */
export const RAMAI = 3
export const PRIZE = [50000, 25000, 10000, 0], CAP = 60000
export interface Out { score: number; place?: number; ikan?: I.Tangkapan[]; /** Arcade levels: which one, and whether it was finished. */ level?: number; win?: boolean }
export const better = (k: Fun, a: number, b: number | undefined) => b === undefined || (k === 'balap' ? a < b : a > b)
export interface Laku { t: I.Tangkapan; uang: number; siapa: string }
/** Whether the lake is worn out for today: everyday fish only. */
export const sepi = (g: E.GameState) => g.stats.mancing_hari === E.day(g.minutes) && (g.stats.mancing_kali ?? 0) >= RAMAI
/** Selling the day's catch along the gang. Everyday fish sell until everybody has enough; the rare ones always find a buyer. */
function jual(g: E.GameState, l: I.Tangkapan[]): Laku[] {
  const d = E.day(g.minutes); if (g.stats.mancing_hari !== d) { g.stats.mancing_hari = d; g.stats.mancing_kali = 0; g.stats.mancing_laku = 0 } g.stats.mancing_kali++
  return [...l].sort((a, b) => I.harga(b) - I.harga(a)).map((t, n) => { const mahal = I.urut(t.id) >= 3, uang = mahal ? I.harga(t) : Math.min(I.harga(t), CAP - g.stats.mancing_laku); if (!mahal) g.stats.mancing_laku += uang; return { t, uang, siapa: uang ? I.pembeli(t, n) : '' } })
}
/** `real` is a visit in the world: it takes time and energy and lifts the mood. From the arcade only the record counts. Returns what was earned. */
export function finish(g: E.GameState, k: Fun, real: boolean, o: Out): { money: number; record: boolean; laku?: Laku[] } {
  const key = 'aksi:' + k, record = o.score > 0 && better(k, o.score, g.stats[key]); if (record) g.stats[key] = o.score
  if (k === 'lompat' && o.win) g.stats['lompat:level'] = Math.max(g.stats['lompat:level'] ?? 1, (o.level ?? 1) + 1)
  for (const t of o.ikan ?? []) { const baru = !g.stats['ikan:' + t.id], k = I.KELAS[I.ikan(t.id).kelas]; g.stats['ikan:' + t.id] = (g.stats['ikan:' + t.id] ?? 0) + 1; g.stats['ikan_cm:' + t.id] = Math.max(g.stats['ikan_cm:' + t.id] ?? 0, t.cm); if (baru && real && k.xp) { E.addXp(g, k.xp); if (k.urut >= 4) E.reward(g, { key: 'ikan', kind: 'badge', icon: 'fish', label: `Ikan ${k.name}`, name: I.ikan(t.id).name, note: `${t.cm} cm, pertama kali kamu dapat` }); if (k.urut === 6) E.message(g, 'Kakek Wiryo', 'Jadi benar ada, ya? Dari kecil Kakek cerita, semua tertawa. Terima kasih, Nak. Sekarang giliran Kakek yang tertawa.') } }
  if (!real) return { money: 0, record }
  const d = E.day(g.minutes), first = !g.claimed[`${key}:${d}`], need = (n: string, v: number) => { g.needs[n] = Math.max(0, Math.min(100, g.needs[n] + v)) }; g.claimed[`${key}:${d}`] = true
  let money = 0; if (first && k === 'balap') money = PRIZE[(o.place ?? 4) - 1] ?? 0; const laku = real && o.ikan ? jual(g, o.ikan) : undefined; if (laku) money = laku.reduce((a, x) => a + x.uang, 0)
  E.pass(g, FUN[k].mins); if (k === 'balap') Z.gerak(g); need('energy', -FUN[k].energy / E.kuat(g)); need('mood', first ? 14 : 6); if (k === 'balap') { need('hunger', -5); need('social', 8) } if (k === 'tangkap') P.played(g, o.score)
  if (money > 0) E.ledger(g, `${key}:${g.counter++}`, k === 'balap' ? `Hadiah balap, juara ${o.place}` : 'Ikan dijual ke warga', money); if (first) E.addXp(g, 4); g.stats.main = (g.stats.main ?? 0) + 1; E.update(g); return { money, record, laku }
}
export const heroOf = (g: E.GameState) => P.walking(g) ?? { kind: 'kucing', color: C.pets.kinds.find(k => k.id === 'kucing')!.colors[0].id, name: 'Oyen' }
