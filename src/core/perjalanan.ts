/** Every trip across town: on foot, in your own vehicle, or with Ngojek. What it costs, how long it takes, and who drives. */
import { dijalan } from './cuaca'
import * as E from './engine'
import * as V from './kendaraan'
import { hashRoll } from './rng'
export interface Ngojek { kali: number; /** Last trips, newest first. */ riwayat: { ke: string; sopir: string; harga: number; at: number; bintang?: number }[] }
/** 'u:3' is the player's own vehicle number 3. */
export type Moda = 'kaki' | 'ngojek_motor' | 'ngojek_mobil' | `u:${number}`
export type Rupa = 'kaki' | 'dibonceng' | 'penumpang' | 'sepeda' | 'motor' | 'mobil'
export interface Pilihan { moda: Moda; nama: string; icon: string; menit: number; harga: number; ket: string; halang: string | null; rupa: Rupa }
export interface Sopir { id: string; nama: string; nilai: string; kendaraan: string; /** One line on the road, one at the door. */ kata: string[]; pamit: string; skin: number }
export const SOPIR: Sopir[] = [
  { id: 'udin', nama: 'Bang Udin', nilai: '4,9', kendaraan: 'Motor oranye, helm wangi', kata: ['Helmnya baru dicuci, Kak. Yang punya rambut wangi cuma saya.', 'Saya hafal semua polisi tidur di kota ini. Kenal baik.', 'Kerja di sosmed ya, Kak? Istri saya jualan keripik, lho.'], pamit: 'Sampai, Kak. Semoga rezekinya lancar!', skin: 3 },
  { id: 'santo', nama: 'Mas Santo', nilai: '4,8', kendaraan: 'Motor bebek, suaranya halus', kata: ['Lewat jalan tikus, ya. Tikusnya sudah kenal saya.', 'Pegangan, Kak. Di depan ada tanjakan patah hati.', 'Kemarin penumpang saya ketiduran. Sampai rumah, minta diantar balik.'], pamit: 'Sudah sampai, Kak. Hati-hati di jalan, eh, di tempat.', skin: 2 },
  { id: 'yanti', nama: 'Mbak Yanti', nilai: '5,0', kendaraan: 'Motor matic, joknya empuk', kata: ['Kalau kecepetan bilang, ya. Kalau kelambatan, sabar.', 'Anak saya follow akun Kakak, katanya captionnya lucu.', 'Saya narik sambil hafalan rute. Tes saya, Kak!'], pamit: 'Sampai! Jangan lupa makan, Kak.', skin: 1 },
  { id: 'darto', nama: 'Pak Darto', nilai: '4,7', kendaraan: 'Motor tua, mesinnya sabar', kata: ['Dulu sini sawah semua, Nak. Sekarang sinyal semua.', 'Pelan asal sampai. Kalau cepat, yang sampai cuma helmnya.', 'Saya pernah antar artis. Lupa namanya, ingat parfumnya.'], pamit: 'Nah, sampai. Salam buat orang rumah.', skin: 4 },
  { id: 'rian', nama: 'Bang Rian', nilai: '4,9', kendaraan: 'Motor baru, cicilan ke-3', kata: ['Cicilan motor tinggal tiga puluh tiga kali lagi. Semangat!', 'Kakak mau ketemu klien? Tenang, kemeja saya ikut rapi.', 'Saya lagi bikin konten ojek. Hook-nya: jangan jadi ojek.'], pamit: 'Sampai, Kak! Sukses ketemunya.', skin: 2 }]
const LAIN = ['Mobil oranye, AC dingin', 'Mobil bersih, ada permen', 'Mobil kecil, lega di belakang']
export const sopirKe = (g: E.GameState): Sopir => SOPIR[(Math.floor(hashRoll(g.seed, 'sopir') * SOPIR.length) + (g.ngojek?.kali ?? 0)) % SOPIR.length]
export const mobilnya = (s: Sopir) => LAIN[SOPIR.indexOf(s) % LAIN.length]
const k1 = (n: number) => Math.round(n / 1000) * 1000
export const tarif = (menit: number, mobil: boolean) => (mobil ? k1(12000 + menit * 900) : k1(6000 + menit * 400))
export const DEKAT = 7
/** Everything that could take you there, best first. */
export function pilihan(g: E.GameState, menit: number): Pilihan[] {
  const out: Pilihan[] = []
  for (const u of g.garasi?.list ?? []) { const j = V.jenis(u.id), kurang = j.boros * menit > u.isi + 0.01; out.push({ moda: `u:${u.n}`, nama: j.name, icon: j.kind === 'sepeda' ? 'bike' : j.kind, menit: Math.max(3, Math.round(menit * j.cepat)), harga: 0, ket: kurang ? 'Bensinnya kurang' : j.boros ? `Bensin ${Math.round(u.isi)}%` : 'Tanpa bensin', halang: kurang ? 'Isi bensin dulu di aplikasi Garasi' : null, rupa: j.kind }) }
  out.sort((a, b) => Number(!!a.halang) - Number(!!b.halang) || Number(b.moda === `u:${g.garasi?.pakai}`) - Number(a.moda === `u:${g.garasi?.pakai}`))
  const uang = (n: number) => (g.money < n ? 'Saldonya kurang' : null), a = tarif(menit, false), b = tarif(menit, true)
  out.push({ moda: 'ngojek_motor', nama: 'Ngojek motor', icon: 'helm', menit: Math.max(3, Math.round(menit * 0.65)), harga: a, ket: 'Dijemput, tinggal duduk', halang: uang(a), rupa: 'dibonceng' }, { moda: 'ngojek_mobil', nama: 'Ngojek mobil', icon: 'mobil', menit: Math.max(3, Math.round(menit * 0.6)), harga: b, ket: 'Adem dan tidak kehujanan', halang: uang(b), rupa: 'penumpang' })
  out.push({ moda: 'kaki', nama: 'Jalan kaki', icon: 'lari', menit: Math.round(menit * 1.4), harga: 0, ket: 'Gratis, sedikit capek', halang: null, rupa: 'kaki' }); return out
}
/** The vehicle in use when it can make the trip: then nobody has to be asked. */
export const utama = (g: E.GameState, menit: number): Pilihan | null => pilihan(g, menit).find(p => p.moda === `u:${g.garasi?.pakai}` && !p.halang) ?? null
/** Pays and makes the trip. Returns the minutes, or null when it cannot be done. */
export function jalan(g: E.GameState, ke: string, menit: number, moda: Moda, sopir?: Sopir): number | null {
  const p = pilihan(g, menit).find(x => x.moda === moda); if (!p || p.halang) return null; if (moda.startsWith('u:') || g.money >= p.harga) dijalan(g, p.rupa)
  if (moda === 'kaki') { g.needs.energy = Math.max(3, g.needs.energy - (Math.min(5, menit * 0.12)) / E.kuat(g)); return p.menit }
  if (moda.startsWith('u:')) { const s = V.state(g); s.pakai = Number(moda.slice(2)); return V.pergi(g, menit, ke) }
  if (!E.ledger(g, `ngojek:${g.counter++}`, p.nama, -p.harga)) return null
  const n = (g.ngojek ??= { kali: 0, riwayat: [] }), s = sopir ?? sopirKe(g); n.kali++; n.riwayat = [{ ke, sopir: s.nama, harga: p.harga, at: g.minutes }, ...n.riwayat].slice(0, 12); g.needs.mood = Math.min(100, g.needs.mood + (moda === 'ngojek_mobil' ? 2 : 1)); return p.menit
}
export const TIP = [0, 2000, 5000]
/** Stars for the last ride, and something extra for the driver. */
export function nilai(g: E.GameState, bintang: number, tip: number): boolean { const r = g.ngojek?.riwayat[0]; if (!r || r.bintang) return false; r.bintang = Math.max(1, Math.min(5, Math.round(bintang))); if (tip > 0 && E.ledger(g, `tip:${g.counter++}`, `Tip ${r.sopir}`, -tip)) g.needs.mood = Math.min(100, g.needs.mood + 2); return true }
