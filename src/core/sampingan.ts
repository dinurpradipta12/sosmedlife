/** Odd jobs to get by: short shifts paid the same day. Two a day at most, so real work stays the better deal. */
import * as E from './engine'
import * as Z from './sehat'
export type Kerja = 'toko' | 'kafe' | 'antar'
export interface Barang { id: string; name: string }
export const KERJA: Record<Kerja, { title: string; boss: string; place: string; icon: string; intro: string; how: string; mins: number; energy: number; hunger: number; min: number; max: number; per: number; level: number; goods: Barang[] }> = {
  toko: { title: 'Jaga toko Raka', boss: 'Raka', place: 'gang', icon: 'shop', intro: 'Raka mau makan siang. Kamu yang melayani pembeli.', how: 'Lihat pesanan pembeli, ketuk barangnya di rak sampai lengkap. Jangan salah ambil.', mins: 120, energy: 14, hunger: 10, min: 25000, max: 65000, per: 4000, level: 1, goods: [{ id: 'telur', name: 'Telur' }, { id: 'roti', name: 'Roti' }, { id: 'sabun', name: 'Sabun' }, { id: 'susu', name: 'Susu' }, { id: 'permen', name: 'Permen' }, { id: 'senter', name: 'Senter' }] },
  kafe: { title: 'Bantu barista', boss: 'Kak Laras', place: 'cafe', icon: 'hunger', intro: 'Kafe penuh, Kak Laras kewalahan. Kamu yang menyiapkan pesanan.', how: 'Ketuk isi pesanan satu per satu sampai lengkap sebelum pelanggannya pergi.', mins: 150, energy: 18, hunger: 10, min: 35000, max: 85000, per: 5000, level: 3, goods: [{ id: 'kopi', name: 'Kopi' }, { id: 'teh', name: 'Teh' }, { id: 'jus', name: 'Jus' }, { id: 'kue', name: 'Kue' }, { id: 'roti', name: 'Roti' }, { id: 'donat', name: 'Donat' }] },
  antar: { title: 'Antar paket', boss: 'Raka', place: 'gang', icon: 'bike', intro: 'Lima paket untuk warga gang. Kaki kuat, dompet selamat.', how: 'Jalan ke tujuan yang bertanda di peta kecil. Makin cepat, makin besar tipnya.', mins: 60, energy: 12, hunger: 9, min: 30000, max: 70000, per: 6000, level: 1, goods: [] }
}
export const PER_HARI = 2
export const jatah = (g: E.GameState) => PER_HARI - (g.stats[`shift:${E.day(g.minutes)}`] ?? 0)
export function alasan(g: E.GameState, k: Kerja): string | null { const j = KERJA[k], h = E.hour(g.minutes); return g.level < j.level ? `Mulai level ${j.level}` : jatah(g) <= 0 ? 'Jatah hari ini sudah habis' : h < 7 || h >= 21 ? 'Buka jam 7 sampai 21' : E.tenaga(g) < j.energy + 4 ? 'Energimu kurang' : null }
export const upah = (k: Kerja, n: number) => { const j = KERJA[k]; return n <= 0 ? 0 : Math.min(j.max, j.min + j.per * n) }
/** `n` is customers served or parcels delivered (plus speed for parcels). Returns the pay. */
export function selesai(g: E.GameState, k: Kerja, n: number): number {
  if (alasan(g, k)) return 0; const j = KERJA[k], d = `shift:${E.day(g.minutes)}`, had = g.stats[d] ?? 0, pay = upah(k, n); for (const x of Object.keys(g.stats)) if (x.startsWith('shift:') && x !== d) delete g.stats[x]; g.stats[d] = had + 1
  E.pass(g, j.mins); Z.of(g).hari.kerja += j.mins; g.needs.energy = Math.max(0, g.needs.energy - (j.energy) / E.kuat(g)); g.needs.hunger = Math.max(0, g.needs.hunger - j.hunger); g.needs.social = Math.min(100, g.needs.social + 6); if (pay) E.ledger(g, 'shift' + g.counter++, `Upah ${j.title.toLowerCase()}`, pay); if (n > 0) E.addXp(g, 5); E.update(g); return pay
}
/** Doors and stalls in the alley that parcels go to. */
export const TUJUAN: { name: string; x: number; z: number }[] = [{ name: 'rumah ujung barat', x: -16.4, z: -5.9 }, { name: 'rumah ujung timur', x: 15, z: -6.8 }, { name: 'rumah oranye', x: -15.9, z: 4.6 }, { name: 'toko sebelah halte', x: 15.7, z: 5.6 }, { name: 'rak buku warga', x: -4.6, z: 7.4 }, { name: 'kios kopi', x: 4.9, z: 7.4 }, { name: 'kafe', x: 4.9, z: -6.1 }, { name: 'air mancur', x: 0, z: 0.7 }]
