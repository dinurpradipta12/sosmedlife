/** Now and then a client would rather talk in person: a place, an hour, and the trip there is yours to plan. */
import { C } from './content'
import * as E from './engine'
import { hashRoll, shuffled } from './rng'
export interface Temu { n: number; client: string; di: string; /** Minute of the appointment. */ at: number; datang?: number }
export const AWAL = 60, AKHIR = 90
/** Places a meeting can be held, all reached by road from home. */
const TEMPAT = ['kota', 'taman', 'mall', 'pantai']
interface O { t: string; v: 0 | 1 | 2; r: string }
const SOAL: { t: string; o: O[] }[] = [
  { t: '"Anak saya bilang harus joget. Saya harus joget?"', o: [{ t: 'Tidak wajib. Kita cari yang Kakak nyaman lakukan di depan kamera', v: 2, r: 'Bahunya langsung turun. Katanya, dari semalam dia latihan dan pinggangnya protes.' }, { t: 'Boleh dicoba satu kali', v: 1, r: 'Dia berdiri dan mencoba. Meja sebelah bertepuk tangan, entah kenapa.' }, { t: 'Harus, kalau mau laku', v: 0, r: 'Dia menatap lututnya lama sekali.' }] },
  { t: '"Pesaing saya postingnya sepuluh kali sehari. Kita sebelas?"', o: [{ t: 'Tiga kali seminggu, tapi tiap postingan punya tujuan', v: 2, r: 'Dia menghitung dengan jari, lalu tersenyum. "Berarti saya masih sempat jualan."' }, { t: 'Kita samakan dulu, lihat hasilnya', v: 1, r: 'Dia setuju, tapi matanya sudah lelah duluan.' }, { t: 'Dua belas saja sekalian', v: 0, r: 'Dia mencatat angka dua belas, lalu mencoretnya pelan-pelan.' }] },
  { t: '"Fotonya gelap, tapi produknya enak. Yang penting rasanya, kan?"', o: [{ t: 'Rasa membuat orang kembali, foto membuat mereka datang', v: 2, r: 'Dia diam sebentar, lalu menulis kalimat itu di struk kopi.' }, { t: 'Nanti saya bantu cerahkan', v: 1, r: 'Dia senang. Besoknya ia mengirim tiga puluh foto gelap lagi.' }, { t: 'Iya, orang juga tahu sendiri', v: 0, r: 'Kalian berdua mengangguk. Pembelinya tetap belum datang.' }] },
  { t: '"Komentar jahat ini saya balas dengan pantun, boleh?"', o: [{ t: 'Jawab masalahnya dulu, pantunnya belakangan', v: 2, r: 'Dia mengetik permintaan maaf yang jujur. Pelanggannya membalas dengan hati.' }, { t: 'Biarkan saja', v: 1, r: 'Aman untuk hari ini. Komentarnya masih nongkrong di paling atas.' }, { t: 'Boleh, yang pedas', v: 0, r: 'Pantunnya rapi. Tangkapan layarnya lebih cepat menyebar.' }] },
  { t: '"Saya mau akunnya kelihatan mahal, tapi harga saya murah."', o: [{ t: 'Kita buat kelihatan rapi dan jujur, bukan mahal', v: 2, r: '"Rapi dan jujur," ulangnya. "Itu malah mirip ibu saya."' }, { t: 'Pakai warna hitam dan emas', v: 1, r: 'Kelihatan mahal. Pelanggan lama bertanya apa harganya naik.' }, { t: 'Harganya dinaikkan saja', v: 0, r: 'Dia tertawa, lalu berhenti, lalu melihat menunya lagi.' }] }]
export const soal = (t: Temu) => { const q = SOAL[t.n % SOAL.length]; return { t: q.t, o: shuffled(q.o.map((x, i) => ({ ...x, i })), t.n, 'temu' + t.n) } }
/** Each morning there may be an invitation for that same day. */
export function newDay(g: E.GameState) {
  if (g.temu || g.level < 4) return; const d = E.day(g.minutes), last = g.stats.temu_hari ?? 0; if (d - last < 2 || hashRoll(g.seed + d * 7919, 'temu') > 0.55) return
  const n = g.stats.temu_n ?? 0, buka = TEMPAT.filter(p => E.areaOpen(g, p)); if (!buka.length) return; g.stats.temu_n = n + 1; g.stats.temu_hari = d
  const jam = 11 + Math.floor(hashRoll(g.seed + n * 7919, 'jam') * 6), di = buka[Math.floor(hashRoll(g.seed + n * 7919, 'di') * buka.length)], client = C.agensi.clients[Math.floor(hashRoll(g.seed + n * 7919, 'siapa') * C.agensi.clients.length)]
  g.temu = { n, client, di, at: (d - 1) * E.DAY + jam * 60 }; E.message(g, client, `Halo, bisa ketemu sebentar hari ini? Jam ${E.clock(g.temu.at)} di ${C.environments[di].name}. Lebih enak ngobrol langsung.`)
}
export function step(g: E.GameState) { const t = g.temu; if (!t || g.minutes <= t.at + AKHIR) return; g.temu = null; g.needs.mood = Math.max(3, g.needs.mood - 4); E.message(g, t.client, 'Saya sudah pulang duluan, ya. Lain kali kabari kalau tidak jadi.') }
/** Near enough in place and time to sit down together. */
export const siap = (g: E.GameState) => !!g.temu && E.areaOf(g.place) === g.temu.di && g.minutes >= g.temu.at - AWAL
export const telat = (g: E.GameState, t: Temu) => Math.max(0, Math.round((t.datang ?? g.minutes) - t.at))
export function duduk(g: E.GameState) { const t = g.temu; if (!t || !siap(g)) return; t.datang ??= g.minutes }
export function jawab(g: E.GameState, i: number): { r: string; uang: number; telat: number; v: number } | null {
  const t = g.temu; if (!t || !siap(g)) return null; const o = soal(t).o.find(x => x.i === i)!, l = telat(g, t), k = l > 45 ? 0.5 : l > 15 ? 0.75 : 1, uang = Math.round(((30000 + g.level * 5000) * [0.4, 0.8, 1.2][o.v] * k) / 5000) * 5000
  E.ledger(g, `temu:${t.n}`, `Konsultasi ${t.client}`, uang); E.addXp(g, [4, 10, 16][o.v]); E.addSkill(g, 'komunikasi', [2, 5, 10][o.v]); if (o.v === 2 && l <= 15) g.reputation++; g.temu = null; g.stats.temu_jadi = (g.stats.temu_jadi ?? 0) + 1; g.needs.energy = Math.max(3, g.needs.energy - (4) / E.kuat(g)); E.pass(g, 30); E.update(g); return { r: o.r, uang, telat: l, v: o.v }
}
