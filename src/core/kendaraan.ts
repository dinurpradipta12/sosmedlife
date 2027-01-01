/** Getting around faster: what is for sale, petrol, upkeep, and what a trip costs. Nobody drives through the streets; a trip simply takes less time. */
import * as E from './engine'
import { hashRoll } from './rng'
export interface Unit { id: string; n: number; /** 0 to 100. */ isi: number; /** 0 when just serviced, 100 when it is due. */ aus: number; km: number }
export interface Garasi { list: Unit[]; /** The one in use, or null for walking and the angkot. */ pakai: number | null; /** Where it stands now. */ di?: string }
export interface Jenis { id: string; name: string; tag: string; desc: string; price: number; level: number; /** Share of the normal travel time. */ cepat: number; /** Percent of a tank per normal minute of travel. */ boros: number; tangki: number; servis: number; prop: string; mood: number; kind: 'sepeda' | 'motor' | 'mobil' }
export const JENIS: Jenis[] = [
  { id: 'sepeda', name: 'Sepeda keranjang', tag: 'Tanpa bensin', desc: 'Murah, sehat, dan tidak pernah antre di SPBU. Capeknya sedikit terasa.', price: 450000, level: 1, cepat: 0.8, boros: 0, tangki: 0, servis: 25000, prop: 'sepeda_ku', mood: 1, kind: 'sepeda' },
  { id: 'motor_tua', name: 'Motor bekas', tag: 'Hemat di awal', desc: 'Tangan ketiga, tapi mesinnya masih mau diajak kompromi. Lebih cepat minta servis.', price: 1900000, level: 4, cepat: 0.6, boros: 0.2, tangki: 32000, servis: 90000, prop: 'motor_tua', mood: 1, kind: 'motor' },
  { id: 'motor_matic', name: 'Motor matic baru', tag: 'Paling praktis', desc: 'Irit, jarang rewel, dan bagasinya muat tripod.', price: 3900000, level: 7, cepat: 0.5, boros: 0.15, tangki: 38000, servis: 80000, prop: 'motor_matic', mood: 2, kind: 'motor' },
  { id: 'mobil_kecil', name: 'Mobil mungil bekas', tag: 'Tidak kehujanan', desc: 'AC-nya dingin, catnya masih mulus kalau dilihat dari kanan.', price: 9500000, level: 12, cepat: 0.45, boros: 0.19, tangki: 110000, servis: 240000, prop: 'mobil_kecil', mood: 4, kind: 'mobil' },
  { id: 'mobil_keluarga', name: 'Mobil keluarga baru', tag: 'Paling nyaman', desc: 'Muat satu keluarga, semua alat konten, dan oleh-oleh dari Ibu.', price: 18500000, level: 18, cepat: 0.4, boros: 0.16, tangki: 140000, servis: 260000, prop: 'mobil_keluarga', mood: 6, kind: 'mobil' }]
export const jenis = (id: string) => JENIS.find(j => j.id === id)!
const k1 = (n: number) => Math.round(n / 1000) * 1000
export const state = (g: E.GameState): Garasi => (g.garasi ??= { list: [], pakai: null })
export const aktif = (g: E.GameState): Unit | null => g.garasi?.list.find(u => u.n === g.garasi!.pakai) ?? null
const habis = (u: Unit, menit: number) => jenis(u.id).boros * menit > u.isi + 0.01
/** Minutes this trip really takes, and by what. Nothing is used up yet. */
export function tempuh(g: E.GameState, menit: number): { menit: number; unit: Unit | null; habis: boolean } { const u = aktif(g); if (!u) return { menit, unit: null, habis: false }; if (habis(u, menit)) return { menit, unit: null, habis: true }; return { menit: Math.max(3, Math.round(menit * jenis(u.id).cepat)), unit: u, habis: false } }
/** Makes the trip: petrol goes down, wear goes up, and an overdue service can leave you by the roadside. Returns the minutes it took. */
export function pergi(g: E.GameState, menit: number, ke: string): number {
  const t = tempuh(g, menit), u = t.unit; if (!u) { if (t.habis) E.toast(g, 'Bensinnya kurang, jadi kamu naik angkot', 'warn'); return t.menit }
  const j = jenis(u.id); u.isi = Math.max(0, u.isi - j.boros * menit); u.aus = Math.min(130, u.aus + menit * (j.id === 'motor_tua' ? 0.16 : j.kind === 'sepeda' ? 0.05 : 0.09)); u.km += Math.round(menit * (j.kind === 'sepeda' ? 0.2 : 0.5)); state(g).di = ke
  if (j.kind === 'sepeda') g.needs.energy = Math.max(3, g.needs.energy - 1.5); g.needs.mood = Math.min(100, g.needs.mood + j.mood * 0.5)
  if (j.boros && u.isi < 20 && u.isi + j.boros * menit >= 20) E.toast(g, 'Bensin tinggal sedikit. Isi dari aplikasi Garasi', 'warn')
  if (u.aus >= 100 && u.aus - menit * 0.16 < 100) E.message(g, 'Bengkel Nayanika', `${j.name} sudah waktunya servis. Kalau dibiarkan, bisa mogok di jalan.`)
  if (u.aus >= 100 && hashRoll(g.seed + u.km * 7919, 'mogok') < 0.25) { E.toast(g, `${j.name} mogok. Kamu mendorongnya sampai bengkel, 25 menit`, 'warn'); g.needs.mood = Math.max(5, g.needs.mood - 8); return t.menit + 25 }
  return t.menit
}
export const biayaIsi = (u: Unit) => k1((jenis(u.id).tangki * (100 - u.isi)) / 100)
/** With a carport at home half the checks are done yourself. */
export const biayaServis = (u: Unit, murah = false) => k1(jenis(u.id).servis * (murah ? 0.75 : 1))
export const hargaJual = (u: Unit) => k1(jenis(u.id).price * Math.max(0.35, 0.72 - u.km * 0.0004 - (u.aus >= 100 ? 0.08 : 0)))
/** Why this one cannot be bought right now, or null. */
export function halang(g: E.GameState, id: string): string | null { const j = jenis(id); return g.garasi?.list.some(u => u.id === id) ? 'Sudah kamu punya' : g.level < j.level ? `Terbuka di level ${j.level}` : (g.garasi?.list.length ?? 0) >= 3 ? 'Tempat parkirmu penuh, jual satu dulu' : j.kind === 'mobil' && !g.rumah?.jadi ? 'Mobil butuh halaman. Punya rumah sendiri dulu' : g.money < j.price ? `Kurang ${E.rupiah(j.price - g.money)}` : null }
export function beli(g: E.GameState, id: string): boolean {
  if (halang(g, id)) return false; const j = jenis(id), s = state(g), n = g.counter++; if (!E.ledger(g, `kendaraan:${n}`, j.name, -j.price)) return false
  s.list = [...s.list, { id, n, isi: 100, aus: j.id === 'motor_tua' ? 35 : 0, km: 0 }]; s.pakai = n; s.di = g.place; E.setFlag(g, j.kind === 'mobil' ? 'punya_mobil' : j.kind === 'motor' ? 'punya_motor' : 'punya_sepeda'); g.needs.mood = Math.min(100, g.needs.mood + 12)
  E.reward(g, { key: 'kendaraan', kind: 'badge', icon: j.kind === 'sepeda' ? 'bike' : j.kind, label: 'Kendaraan baru', name: j.name, note: `Perjalanan ${Math.round((1 - j.cepat) * 100)}% lebih cepat` }); E.update(g); return true
}
export function isi(g: E.GameState, n: number): boolean { const u = g.garasi?.list.find(x => x.n === n); if (!u) return false; const c = biayaIsi(u); if (c <= 0 || !E.ledger(g, `bensin:${g.counter++}`, `Bensin ${jenis(u.id).name}`, -c)) return false; u.isi = 100; E.pass(g, 5); E.update(g); return true }
export function servis(g: E.GameState, n: number, murah = false): boolean { const u = g.garasi?.list.find(x => x.n === n); if (!u || u.aus < 10 || !E.ledger(g, `servis:${g.counter++}`, `Servis ${jenis(u.id).name}`, -biayaServis(u, murah))) return false; u.aus = 0; E.pass(g, 40); E.update(g); return true }
export function pilih(g: E.GameState, n: number | null) { const s = state(g); s.pakai = s.pakai === n ? null : n; s.di = g.place }
export function jual(g: E.GameState, n: number): number { const s = state(g), u = s.list.find(x => x.n === n); if (!u) return 0; const w = hargaJual(u); s.list = s.list.filter(x => x !== u); if (s.pakai === n) s.pakai = s.list[0]?.n ?? null; E.ledger(g, `jual_kendaraan:${n}`, `Jual ${jenis(u.id).name}`, w); E.update(g); return w }
