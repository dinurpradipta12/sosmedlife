/** Town events the owner plans: what, where, from when until when, and at what minute the fireworks start. Times are written as wall-clock time in WITA. */
import A from '../src/content/acara.json'
import { tidy } from './filter.js'
const JENIS = new Map(A.jenis.map(j => [j.id, j])), TEMPAT = new Map(A.tempat.map(t => [t.id, t])), WHEN = /^20\d\d-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])T([01]\d|2[0-3]):[0-5]\d$/, HOUR = 36e5
export const wita = s => Date.parse(s + ':00+08:00')
/** The event as it may be stored, or a sentence saying what is wrong. */
export function shapeAcara(d) {
  if (!d || typeof d !== 'object') return 'Data tidak terbaca'; const j = JENIS.get(d.jenis); if (!j) return 'Pilih jenis acaranya dulu'; const t = TEMPAT.get(d.tempat); if (!t) return 'Pilih tempatnya dulu'
  const nama = tidy(d.nama, 40); if (!nama) return 'Nama acara belum diisi'; const undangan = tidy(d.undangan, 220); if (!undangan) return 'Isi undangan belum ditulis'
  if (!WHEN.test(d.mulai) || !WHEN.test(d.selesai) || !Number.isFinite(wita(d.mulai)) || !Number.isFinite(wita(d.selesai))) return 'Waktu mulai dan selesai belum lengkap'; const a = wita(d.mulai), b = wita(d.selesai); if (b <= a) return 'Waktu selesai harus sesudah waktu mulai'; if (b - a > 45 * 24 * HOUR) return 'Acara paling lama 45 hari'
  if (j.id === 'ramadan' && t.id !== 'pantai') return 'Pasar Wadai hanya bisa di Pantai Arunika'
  let api = '', menit = 0; if (d.api) { if (!t.luar) return 'Kembang api hanya bisa di tempat terbuka'; if (!WHEN.test(d.api) || !Number.isFinite(wita(d.api))) return 'Jam kembang api belum benar'; menit = Math.max(1, Math.min(10, Math.round(Number(d.menit)) || 5)); if (wita(d.api) < a || wita(d.api) + menit * 6e4 > b) return 'Kembang api harus mulai dan selesai di antara waktu acara'; api = d.api }
  return { jenis: j.id, nama, tempat: t.id, mulai: d.mulai, selesai: d.selesai, api, menit, undangan, suasana: d.suasana !== false, malam: d.malam === true, zona: d.zona === 'setempat' ? 'setempat' : 'wita', on: d.on !== false }
}
/** Known events that must go on even when storage is unavailable. Past ones simply stop showing. */
export const CADANGAN = [{ id: 'tahunbaru7', on: true, jenis: "tahunbaru", nama: 'Malam Tahun Baru', tempat: 'pantai', mulai: '2026-12-31T23:55', selesai: '2027-01-01T01:00', api: '2027-01-01T00:00', menit: 10, undangan: "Ayo kumpul di {tempat} dan sambut tahun {tahun} bareng-bareng. Kembang apinya dimulai jam {jam}!", suasana: true, malam: false, zona: 'setempat' }]
/** Two parties cannot share one place. The month-long market is the exception: a celebration may take place around it. */
export const bentrok = (a, others) => others.find(o => o.on && o.tempat === a.tempat && (o.jenis === 'ramadan') === (a.jenis === 'ramadan') && wita(o.mulai) < wita(a.selesai) && wita(o.selesai) > wita(a.mulai))
/** What players may know: running now or within two weeks, with a day of slack for other time zones. */
export const tampak = (list, now = Date.now()) => list.filter(a => a.on && wita(a.selesai) > now - 14 * HOUR && wita(a.mulai) < now + 15 * 24 * HOUR).map(({ on: _o, ...a }) => a)
