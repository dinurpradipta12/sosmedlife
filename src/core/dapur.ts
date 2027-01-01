/** The pantry and the stove: ingredients with a use-by day, a market that sells them, and dishes that need exactly what they say. */
import * as E from './engine'
import { hashRoll } from './rng'
import * as Lhn from './lahan'
import * as U from './rumah'
import * as Q from './wadai'
import * as Z from './sehat'
export type Kel = 'pokok' | 'lauk' | 'sayur' | 'bumbu' | 'buah'
export interface Bahan { id: string; name: string; harga: number; kel: Kel; /** Days it keeps in a fridge. */ awet: number; /** Keeps just as well on a shelf. */ kering?: boolean }
export const BAHAN: Bahan[] = [
  { id: 'beras', name: 'Beras', harga: 4000, kel: 'pokok', awet: 60, kering: true }, { id: 'mi', name: 'Mi kering', harga: 3000, kel: 'pokok', awet: 60, kering: true }, { id: 'tepung', name: 'Tepung', harga: 3000, kel: 'pokok', awet: 60, kering: true }, { id: 'telur', name: 'Telur', harga: 2500, kel: 'lauk', awet: 14 },
  { id: 'ayam', name: 'Ayam', harga: 12000, kel: 'lauk', awet: 5 }, { id: 'ikan', name: 'Ikan nila', harga: 11000, kel: 'lauk', awet: 4 }, { id: 'udang', name: 'Udang', harga: 16000, kel: 'lauk', awet: 4 }, { id: 'daging', name: 'Daging sapi', harga: 24000, kel: 'lauk', awet: 6 }, { id: 'tempe', name: 'Tempe', harga: 4000, kel: 'lauk', awet: 5 }, { id: 'tahu', name: 'Tahu', harga: 3500, kel: 'lauk', awet: 5 },
  { id: 'bayam', name: 'Bayam', harga: 2500, kel: 'sayur', awet: 4 }, { id: 'kangkung', name: 'Kangkung', harga: 2500, kel: 'sayur', awet: 4 }, { id: 'wortel', name: 'Wortel', harga: 3000, kel: 'sayur', awet: 10 }, { id: 'kentang', name: 'Kentang', harga: 3500, kel: 'sayur', awet: 16, kering: true }, { id: 'kol', name: 'Kol', harga: 3500, kel: 'sayur', awet: 9 }, { id: 'jagung', name: 'Jagung', harga: 3000, kel: 'sayur', awet: 7 }, { id: 'terong', name: 'Terong', harga: 3000, kel: 'sayur', awet: 7 },
  { id: 'bawang', name: 'Bawang', harga: 2000, kel: 'bumbu', awet: 24, kering: true }, { id: 'cabai', name: 'Cabai', harga: 2500, kel: 'bumbu', awet: 9 }, { id: 'tomat', name: 'Tomat', harga: 2500, kel: 'bumbu', awet: 7 }, { id: 'santan', name: 'Santan', harga: 5000, kel: 'bumbu', awet: 7 }, { id: 'gula', name: 'Gula merah', harga: 4000, kel: 'bumbu', awet: 40, kering: true },
  { id: 'pisang', name: 'Pisang', harga: 3000, kel: 'buah', awet: 6 }, { id: 'mangga', name: 'Mangga', harga: 6000, kel: 'buah', awet: 6 }, { id: 'stroberi', name: 'Stroberi', harga: 7000, kel: 'buah', awet: 5 }, { id: 'jeruk', name: 'Jeruk', harga: 4000, kel: 'buah', awet: 9 }]
export const bahan = (id: string) => BAHAN.find(b => b.id === id)!
export const KEL: [Kel, string][] = [['pokok', 'Bahan pokok'], ['lauk', 'Lauk'], ['sayur', 'Sayur'], ['bumbu', 'Bumbu'], ['buah', 'Buah']]
export interface Resep { id: string; name: string; butuh: Record<string, number>; menit: number; hunger: number; mood: number; energy?: number; sehat?: number; cerita: string }
export const RESEP: Resep[] = [
  { id: 'dadar', name: 'Nasi telur dadar', butuh: { beras: 1, telur: 2, bawang: 1 }, menit: 20, hunger: 48, mood: 6, cerita: 'Andalan akhir bulan, enaknya tidak ikut turun.' }, { id: 'nasgor', name: 'Nasi goreng', butuh: { beras: 1, telur: 1, bawang: 1, cabai: 1 }, menit: 25, hunger: 58, mood: 10, cerita: 'Baunya sampai ke kamar sebelah.' },
  { id: 'mikuah', name: 'Mi kuah sayur', butuh: { mi: 1, telur: 1, bayam: 1 }, menit: 20, hunger: 46, mood: 8, sehat: 1, cerita: 'Mi instan versi yang dipikirkan dulu.' }, { id: 'migoreng', name: 'Mi goreng kol', butuh: { mi: 1, telur: 1, kol: 1, bawang: 1 }, menit: 25, hunger: 54, mood: 9, cerita: 'Kolnya bikin kenyang, telurnya bikin senang.' },
  { id: 'orek', name: 'Orek tempe', butuh: { beras: 1, tempe: 1, cabai: 1, gula: 1 }, menit: 30, hunger: 58, mood: 8, sehat: 1, cerita: 'Manis, pedas, dan selalu habis duluan.' }, { id: 'bening', name: 'Sayur bening', butuh: { beras: 1, bayam: 1, jagung: 1 }, menit: 25, hunger: 48, mood: 6, sehat: 2, cerita: 'Masakan Ibu kalau kamu lagi kurang enak badan.' },
  { id: 'kangkung', name: 'Tumis kangkung', butuh: { beras: 1, kangkung: 1, bawang: 1, cabai: 1 }, menit: 20, hunger: 50, mood: 8, sehat: 2, cerita: 'Lima menit di wajan, hilang dalam dua menit.' }, { id: 'terong', name: 'Terong balado', butuh: { beras: 1, terong: 1, cabai: 1, tomat: 1 }, menit: 30, hunger: 54, mood: 9, sehat: 1, cerita: 'Bahkan yang tidak suka terong minta tambah.' },
  { id: 'sup', name: 'Sup ayam', butuh: { beras: 1, ayam: 1, wortel: 1, kentang: 1 }, menit: 45, hunger: 68, mood: 11, sehat: 3, cerita: 'Hangatnya sampai ke ujung kaki.' }, { id: 'geprek', name: 'Ayam geprek', butuh: { beras: 1, ayam: 1, tepung: 1, cabai: 2 }, menit: 40, hunger: 72, mood: 14, cerita: 'Level pedasnya kamu yang tentukan, menyesalnya juga.' },
  { id: 'bakar', name: 'Ikan bakar', butuh: { beras: 1, ikan: 1, bawang: 1, tomat: 1 }, menit: 45, hunger: 70, mood: 13, sehat: 2, cerita: 'Oyen sudah duduk manis di depan pintu.' }, { id: 'soto', name: 'Soto ayam', butuh: { beras: 1, ayam: 1, kol: 1, telur: 1, bawang: 1 }, menit: 60, hunger: 76, mood: 15, sehat: 2, cerita: 'Tiap kota punya versinya. Ini versi kamarmu.' },
  { id: 'opor', name: 'Opor ayam', butuh: { beras: 1, ayam: 1, santan: 1, bawang: 1 }, menit: 60, hunger: 76, mood: 16, cerita: 'Serasa Lebaran di hari Selasa.' }, { id: 'udang', name: 'Udang balado', butuh: { beras: 1, udang: 1, cabai: 1, tomat: 1, bawang: 1 }, menit: 40, hunger: 72, mood: 17, sehat: 1, cerita: 'Makan pakai tangan, tidak usah gengsi.' },
  { id: 'rendang', name: 'Rendang', butuh: { beras: 1, daging: 2, santan: 2, cabai: 2, bawang: 2 }, menit: 150, hunger: 90, mood: 26, sehat: 1, cerita: 'Butuh sabar, santan, dan keyakinan. Semuanya terbayar.' }, { id: 'tahuisi', name: 'Tahu isi', butuh: { tahu: 1, wortel: 1, tepung: 1 }, menit: 30, hunger: 30, mood: 9, cerita: 'Cabai rawitnya wajib digigit di tengah.' },
  { id: 'bakwan', name: 'Bakwan jagung', butuh: { jagung: 1, tepung: 1, bawang: 1 }, menit: 25, hunger: 32, mood: 10, cerita: 'Pinggirannya yang garing selalu jadi rebutan.' }, { id: 'pisgor', name: 'Pisang goreng', butuh: { pisang: 1, tepung: 1 }, menit: 20, hunger: 28, mood: 11, cerita: 'Teman hujan paling setia.' },
  { id: 'kolak', name: 'Kolak pisang', butuh: { pisang: 1, santan: 1, gula: 1 }, menit: 35, hunger: 32, mood: 14, cerita: 'Manisnya pelan-pelan, seperti kenangan.' }, { id: 'esbuah', name: 'Es buah', butuh: { mangga: 1, stroberi: 1, jeruk: 1 }, menit: 10, hunger: 18, mood: 16, energy: 5, sehat: 2, cerita: 'Segar, ramai warnanya, pantas difoto dulu.' },
  { id: 'jusmangga', name: 'Jus mangga', butuh: { mangga: 2 }, menit: 8, hunger: 14, mood: 10, energy: 6, sehat: 1, cerita: 'Dari pohon gang langsung ke gelas.' }]
export const resep = (id: string) => RESEP.find(r => r.id === id)!
export interface Tumpuk { id: string; n: number; /** The last day it is good. */ sampai: number }
export interface Dapur { isi: Tumpuk[]; /** Cooked and put away for later. */ jadi: Tumpuk[]; /** Times cooked. */ masak: Record<string, number>; /** The dish whose ingredients are on the shopping list. */ incar?: string }
const hari = (g: E.GameState) => E.day(g.minutes), jepit = (v: number) => Math.max(0, Math.min(100, v))
/** How much fits, and whether it is kept cold. Without a fridge there is still the shelf above the stove. */
export function tempat(g: E.GameState): { nama: string; muat: number; dingin: boolean } { const ada = (id: string) => id in g.room.at, n = (ada('fridge') ? 60 : 0) + (ada('fridge_mini') ? 26 : 0); return n ? { nama: ada('fridge') ? 'Kulkas pastel' : 'Kulkas mini', muat: n + 6, dingin: true } : { nama: 'Rak dapur', muat: 16, dingin: false } }
const awal = (g: E.GameState): Dapur => { const d = hari(g); return { isi: [['beras', 3, 60], ['telur', 3, 7], ['bawang', 2, 24], ['mi', 2, 60], ['bayam', 1, 2]].map(([id, n, a]) => ({ id: id as string, n: n as number, sampai: d + (a as number) })), jadi: [], masak: {} } }
export const state = (g: E.GameState): Dapur => (g.dapur ??= awal(g))
export const lihat = (g: E.GameState): Dapur => g.dapur ?? awal(g)
export const punya = (g: E.GameState, id: string) => lihat(g).isi.reduce((a, t) => a + (t.id === id ? t.n : 0), 0)
export const terisi = (g: E.GameState) => [...lihat(g).isi, ...lihat(g).jadi].reduce((a, t) => a + t.n, 0)
export const sisa = (g: E.GameState) => Math.max(0, tempat(g).muat - terisi(g))
export const awet = (g: E.GameState, id: string) => { const b = bahan(id); return tempat(g).dingin || b.kering ? b.awet : Math.max(1, Math.round(b.awet * 0.4)) }
/** Puts things away. Returns how many fitted. */
export function simpan(g: E.GameState, id: string, n: number): number { const s = state(g), m = Math.min(n, sisa(g)); if (m <= 0) return 0; const sampai = hari(g) + awet(g, id), t = s.isi.find(x => x.id === id && x.sampai === sampai); g.dapur = { ...s, isi: t ? s.isi.map(x => (x === t ? { ...x, n: x.n + m } : x)) : [...s.isi, { id, n: m, sampai }] }; return m }
/** Uses the oldest first. */
function ambil(g: E.GameState, id: string, n: number) { const s = state(g), isi = [...s.isi].sort((a, b) => a.sampai - b.sampai); for (const t of isi) if (t.id === id && n > 0) { const k = Math.min(n, t.n); n -= k; isi[isi.indexOf(t)] = { ...t, n: t.n - k } } g.dapur = { ...state(g), isi: isi.filter(t => t.n > 0) } }
export function buang(g: E.GameState, id: string) { const s = state(g); g.dapur = { ...s, isi: s.isi.filter(t => t.id !== id), jadi: s.jadi.filter(t => t.id !== id) } }
export const kurang = (g: E.GameState, r: Resep) => Object.entries(r.butuh).map(([id, n]) => ({ id, n: n - punya(g, id) })).filter(x => x.n > 0)
export const bisa = (g: E.GameState, r: Resep) => !kurang(g, r).length
export const pernah = (g: E.GameState, id: string) => (lihat(g).masak[id] ?? 0) > 0
export function incar(g: E.GameState, id: string | undefined) { g.dapur = { ...state(g), incar: id } }
/** What the list still needs. */
export const daftar = (g: E.GameState) => { const r = lihat(g).incar; return r ? kurang(g, resep(r)) : [] }
/** Cooks a dish. `nanti` puts it in the fridge instead of on the table. */
export function masak(g: E.GameState, id: string, nanti: boolean): boolean {
  const r = resep(id); if (!r || !bisa(g, r) || (!nanti && Q.menahan(g))) return false; for (const [k, n] of Object.entries(r.butuh)) ambil(g, k, n); E.pass(g, r.menit)
  const s = state(g), baru = !s.masak[id]; g.dapur = { ...s, masak: { ...s.masak, [id]: (s.masak[id] ?? 0) + 1 }, ...(s.incar === id ? { incar: undefined } : {}) }; g.stats.masak = (g.stats.masak ?? 0) + 1
  if (baru) { E.addXp(g, 8); const n = Object.keys(state(g).masak).length; if (n === RESEP.length) { E.addXp(g, 60); E.reward(g, { key: 'badge:dapur', kind: 'badge', icon: 'trophy', label: 'Pencapaian', name: 'Juru Masak Gang', note: `Semua ${RESEP.length} resep sudah kamu masak` }) } else E.toast(g, `Resep baru: ${r.name}, ${n} dari ${RESEP.length}`, 'good') }
  E.setFlag(g, 'ate'); if (nanti) { const d = state(g); g.dapur = { ...d, jadi: [...d.jadi, { id, n: 1, sampai: hari(g) + (tempat(g).dingin ? 4 : 1) }] }; E.update(g) } else santap(g, r, 15); return true
}
function santap(g: E.GameState, r: Resep, menit: number) { const lapar = g.needs.hunger; E.pass(g, menit); Z.makan(g, r, lapar); g.needs.hunger = jepit(g.needs.hunger + r.hunger); g.needs.mood = jepit(g.needs.mood + r.mood); g.needs.energy = jepit(g.needs.energy + (r.energy ?? 0)); if (U.serumah(g) && g.keluarga) g.needs.social = jepit(g.needs.social + 6); E.update(g) }
/** Heats up something that was cooked earlier. */
export function hangatkan(g: E.GameState, id: string): boolean { const s = state(g), t = [...s.jadi].sort((a, b) => a.sampai - b.sampai).find(x => x.id === id); if (!t || Q.menahan(g)) return false; g.dapur = { ...s, jadi: s.jadi.map(x => (x === t ? { ...x, n: x.n - 1 } : x)).filter(x => x.n > 0) }; santap(g, resep(id), 15); return true }
/** From the garden and the mango tree: what is waiting to be put away. */
export const PANEN = ['tomat', 'cabai', 'stroberi'] as const
export const kebun = (g: E.GameState) => [...PANEN.map(id => ({ id: id as string, n: Lhn.milik(g).panen[id] ?? 0 })), { id: 'mangga', n: g.bag.mango ?? 0 }].filter(x => x.n > 0)
export function bawaPulang(g: E.GameState): number { let m = 0; for (const { id, n } of kebun(g)) { const k = simpan(g, id, n); m += k; if (!k) continue; if (id === 'mangga') g.bag = { ...g.bag, mango: n - k }; else { const L = Lhn.state(g); g.lahan = { ...L, panen: { ...L.panen, [id]: n - k } } } } return m }
/** In the morning whatever is past its day goes out, with one note about it. */
export function newDay(g: E.GameState) { const s = g.dapur; if (!s) return; const d = hari(g), basi = [...s.isi, ...s.jadi].filter(t => t.sampai < d); if (!basi.length) return; g.dapur = { ...s, isi: s.isi.filter(t => t.sampai >= d), jadi: s.jadi.filter(t => t.sampai >= d) }; const n = [...new Set(basi.map(t => (bahan(t.id) ?? resep(t.id)).name.toLowerCase()))]; E.toast(g, `Sudah tidak segar, jadi dibuang: ${n.slice(0, 3).join(', ')}${n.length > 3 ? ` dan ${n.length - 3} lainnya` : ''}`) }
// ------------------------------------------------------------ the market
export const LAPAK: Record<string, { nama: string; jenis: string; sapa: string; jual: string[] }> = {
  ps_sayur: { nama: 'Bu Sumi', jenis: 'Sayur segar', sapa: 'Baru dipetik tadi subuh. Pegang saja, masih berembun.', jual: ['bayam', 'kangkung', 'wortel', 'kol', 'jagung', 'terong', 'kentang'] }, ps_lauk: { nama: 'Pak Karta', jenis: 'Ikan dan daging', sapa: 'Ikannya masih melotot, artinya segar!', jual: ['ayam', 'ikan', 'udang', 'daging'] },
  ps_tahu: { nama: 'Mbak Tutik', jenis: 'Tahu, tempe, telur', sapa: 'Tempenya bungkus daun, wanginya beda.', jual: ['tempe', 'tahu', 'telur'] }, ps_bumbu: { nama: 'Pak Hasan', jenis: 'Sembako dan bumbu', sapa: 'Mau masak apa hari ini? Nanti kupilihkan.', jual: ['beras', 'mi', 'tepung', 'bawang', 'cabai', 'tomat', 'santan', 'gula'] }, ps_buah: { nama: 'Mpok Nur', jenis: 'Buah', sapa: 'Cicip dulu satu, baru tawar.', jual: ['pisang', 'mangga', 'stroberi', 'jeruk'] } }
export const buka = (g: E.GameState) => { const h = E.hour(g.minutes); return h >= 5 && h < 18 }
/** Prices move a little every day, and a few things are on offer. */
export const murah = (g: E.GameState, id: string) => hashRoll(g.seed + hari(g) * 7919, 'murah' + id) < 0.16
export const harga = (g: E.GameState, id: string) => Math.max(500, Math.round((bahan(id).harga * (murah(g, id) ? 0.65 : 0.92 + hashRoll(g.seed + hari(g) * 7919, 'harga' + id) * 0.26)) / 500) * 500)
export function beli(g: E.GameState, id: string, n = 1): 'ok' | 'penuh' | 'uang' { const h = harga(g, id) * n; if (sisa(g) < n) return 'penuh'; if (g.money < h || !E.ledger(g, `pasar:${g.counter++}`, `${bahan(id).name} di pasar`, -h)) return 'uang'; simpan(g, id, n); return 'ok' }
