/** Television at home. Nothing to pay, something to watch, and only the first of each kind a day counts in full. */
import D from '../content/drama.json'
import * as E from './engine'
import * as N from './nonton'
import * as R from './room'
import { guna } from './perabot'
export type Saluran = 'film' | 'drama' | 'kabar' | 'musik'
export const SALURAN: { id: Saluran; no: number; name: string; note: string }[] = [
  { id: 'film', no: 1, name: 'Bioskop Arunika', note: 'Empat film pendek' }, { id: 'drama', no: 2, name: 'Nayanika Drama', note: 'Dua belas serial' }, { id: 'kabar', no: 3, name: 'Kabar Bahari', note: 'Cuaca dan kabar kota hari ini' }, { id: 'musik', no: 4, name: 'Joget Gang', note: 'Musik tanpa henti' }]
export interface Acara { id: string; name: string; note: string }
export const acara = (s: Saluran): Acara[] => s === 'film' ? N.FILM.map(f => ({ id: f.id, name: f.name, note: f.jenis })) : s === 'drama' ? D.map(d => ({ id: d.id, name: d.judul, note: `${d.eps.length} episode` })) : s === 'kabar' ? [{ id: 'kabar', name: 'Kabar hari ini', note: 'Cuaca dan kota' }] : [{ id: 'musik', name: 'Joget bareng Oyen', note: 'Tanpa iklan' }]
/** Which television in the room is the one to watch from here: the nearest. */
export function tvDekat(g: E.GameState, x: number, z: number): string | null { let b: [number, string] | null = null; for (const [k, p] of Object.entries(g.room.at)) { if (R.FIXED[k] || guna(R.itemOf(k)) !== 'tv') continue; const d = Math.hypot(p.x - x, p.z - z); if (!b || d < b[0]) b = [d, k] } return b?.[1] ?? null }
const CUACA: Record<string, [string, string]> = { clear: ['Cerah sepanjang hari', 'Jemuran aman. Jangan lupa minum.'], rain: ['Hujan di seluruh kota', 'Bawa payung, dan tanamanmu tidak perlu disiram.'], lebat: ['Hujan lebat, jalanan licin', 'Kalau tidak perlu keluar, di rumah saja. Kalau perlu, payungnya jangan ketinggalan.'], panas: ['Panas terik sampai sore', 'Es teh laris manis. Jangan lupa minum air putih juga.'], mendung: ['Langit mendung', 'Jemuran diangkat dulu, daripada menyesal.'] }
const WARGA = [['Kucing gang mencuri ikan lagi', 'Saksi mata menyebut pelakunya oranye dan tidak menyesal.'], ['Antrean Kopi Tepi Gang mengular', 'Ternyata semua orang cuma mau WiFi-nya.'], ['Lomba tanaman hias dimulai', 'Juri minta peserta berhenti berbisik ke monsteranya.'], ['Sepeda hilang sudah ketemu', 'Pemiliknya lupa parkir di depan warung sendiri.'], ['Harga cabai turun', 'Ibu-ibu gang tersenyum, sambal kembali pedas.'], ['Warga mengeluh suara karaoke', 'Yang mengeluh kemudian ikut menyanyi.'], ['Mercusuar Arunika dicat ulang', 'Warnanya tetap sama, tapi sekarang lebih yakin.']]
const TIPS = [['Jam ramai hari ini', 'Banyak orang membuka HP sekitar jam tujuh malam.'], ['Video pendek makin dicari', 'Tiga detik pertama menentukan semuanya.'], ['Balas komentar lebih awal', 'Jam pertama setelah tayang paling terasa.'], ['Foto dekat jendela', 'Cahaya gratis, hasilnya tidak murahan.']]
/** Today's bulletin, made from what is really going on. */
export function berita(g: E.GameState): { j: string; i: string }[] { const d = E.day(g.minutes), w = CUACA[g.weather] ?? CUACA.clear, a = WARGA[d % WARGA.length], t = TIPS[d % TIPS.length], sewa = g.kos.due ? Math.ceil((g.kos.due - g.minutes) / E.DAY) : 0; return [{ j: w[0], i: w[1] }, { j: a[0], i: a[1] }, ...(sewa > 0 ? [{ j: 'Pengingat untuk anak kos', i: `Tunggakan sewa ditunggu ${sewa} hari lagi.` }] : []), { j: t[0], i: t[1] }] }
export const KARTU = 6
/** A programme watched to the end. */
export function selesai(g: E.GameState, s: Saluran, id: string) {
  if (s === 'film') { N.selesai(g, id, false); return } if (s === 'musik') return; const k = `tv:${s}:${E.day(g.minutes)}`, baru = !g.claimed[k]; g.claimed[k] = true; const up = (n: 'mood' | 'social', v: number) => { g.needs[n] = Math.min(100, g.needs[n] + v) }
  if (s === 'drama') { E.pass(g, 20); up('mood', baru ? 9 : 3); if (baru) { up('social', 2); E.addXp(g, 2) } E.toast(g, baru ? 'Empat episode habis tanpa terasa' : 'Satu serial lagi selesai', 'good') }
  else { E.pass(g, 10); if (baru) { E.addSkill(g, 'riset', 5); E.addXp(g, 2); E.toast(g, 'Kamu jadi tahu kabar kota hari ini. Riset +5', 'good') } }
  E.update(g)
}
/** Sitting down with the controller: costs half an hour, pays back in mood once a day. */
export function main(g: E.GameState) { const k = `konsol:${E.day(g.minutes)}`; if (g.claimed[k]) return; g.claimed[k] = true; E.pass(g, 30); g.needs.mood = Math.min(100, g.needs.mood + 9); g.needs.energy = Math.max(3, g.needs.energy - (2) / E.kuat(g)); E.addXp(g, 2); E.update(g) }
/** Small pleasures of the other things, once a day each. */
export function kecil(g: E.GameState, k: 'lagu' | 'gitar' | 'ikan') { const c = `perabot:${k}:${E.day(g.minutes)}`; if (g.claimed[c]) return; g.claimed[c] = true; g.needs.mood = Math.min(100, g.needs.mood + { lagu: 3, gitar: 6, ikan: 4 }[k]); E.toast(g, { lagu: 'Kamar jadi terasa hidup', gitar: 'Tetangga sebelah ikut bersenandung', ikan: 'Ikannya berebut makan' }[k], 'good'); E.update(g) }
