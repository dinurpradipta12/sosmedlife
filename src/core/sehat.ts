/** Health: what skipped meals, short nights and long days do to a body, how it heals, what care costs, and insurance that pays part of it back. A game, not medical advice. */
import * as E from './engine'
import { hashRoll } from './rng'
import { menahan } from './wadai'
import * as X from './kasus'
export type Sakit = 'maag' | 'angin' | 'leher' | 'lelah' | 'tipes'
export type Layanan = 'poli' | 'igd' | 'cek' | 'inap'
export type Dokumen = 'kwitansi' | 'resume' | 'kartu' | 'selfie' | 'struk' | 'chat'
export interface Kondisi { id: Sakit; at: number; /** Hours of recovery left. */ sisa: number; obat?: number; dokter?: boolean }
export interface Kwitansi { id: number; at: number; apa: Layanan; sakit: Sakit[]; total: number; tanggung: number; /** Before the waiting period, or without a policy. */ tolak?: string; klaim?: 'proses' | 'kembali' | 'cair'; cair?: number; uang?: number }
export interface Polis { paket: Paket; sejak: number; sampai: number }
export interface Sehat { nilai: number; sakit: Kondisi[]; asam: number; capek: number; layar: number; begadang: number; hari: { lapar: number; kerja: number; tidur: number; makan: number; gerak: number }; aman: Partial<Record<Sakit, number>>; terakhir: number; pingsan: number; riwayat: number[]; nota: Kwitansi[]; polis?: Polis; utang: number; n: number }
export const PENYAKIT: Record<Sakit, { nama: string; jam: number; lambat: number; lelah: number; maks: number; obat: number; ikon: string; terasa: string; sebab: string; pulih: string }> = {
  maag: { nama: 'Maag', jam: 36, lambat: 1.15, lelah: 1.1, maks: 100, obat: 45000, ikon: 'hunger', terasa: 'Perut perih dan mual', sebab: 'Terlalu lama membiarkan perut kosong, apalagi ditambah kopi', pulih: 'Makan teratur, porsi kecil dulu, kurangi kopi' },
  angin: { nama: 'Flu', jam: 30, lambat: 1.1, lelah: 1.25, maks: 85, obat: 30000, ikon: 'mood', terasa: 'Hidung mampet, badan meriang', sebab: 'Tertular saat daya tahan tubuh sedang turun', pulih: 'Tidur cukup, minum hangat, istirahat' },
  leher: { nama: 'Nyeri leher dan mata lelah', jam: 24, lambat: 1.2, lelah: 1, maks: 100, obat: 35000, ikon: 'gig', terasa: 'Leher kaku, mata pedas', sebab: 'Terlalu lama di depan laptop tanpa jeda', pulih: 'Kurangi jam kerja, peregangan, atau jogging' },
  lelah: { nama: 'Kelelahan', jam: 40, lambat: 1.25, lelah: 1.35, maks: 70, obat: 40000, ikon: 'energy', terasa: 'Lemas walaupun sudah duduk seharian', sebab: 'Kurang tidur berhari-hari dan kerja tanpa henti', pulih: 'Tidur sampai pagi, kerja maksimal 8 jam sehari' },
  tipes: { nama: 'Tipes', jam: 96, lambat: 1.5, lelah: 1.5, maks: 45, obat: 150000, ikon: 'sakit', terasa: 'Demam naik turun beberapa hari', sebab: 'Kuman dari makanan atau minuman yang kurang bersih, lebih gampang kena saat badan lemah', pulih: 'Harus ke dokter. Obatnya dihabiskan, banyak istirahat' }
}
export const BIAYA: Record<Layanan, { nama: string; harga: number; menit: number; note: string }> = {
  poli: { nama: 'Poli umum', harga: 60000, menit: 90, note: 'Antre dulu, sekitar satu setengah jam' }, igd: { nama: 'IGD', harga: 175000, menit: 45, note: 'Langsung ditangani, untuk yang darurat' }, cek: { nama: 'Cek kesehatan', harga: 120000, menit: 60, note: 'Tahu risikonya sebelum sakit, sekali seminggu' }, inap: { nama: 'Rawat inap 2 malam', harga: 900000, menit: 0, note: 'Dijaga perawat sampai membaik' }
}
export type Paket = 'dasar' | 'plus'
export const PAKET: Record<Paket, { nama: string; premi: number; tanggung: number; batas: number; langsung: boolean; note: string }> = {
  dasar: { nama: 'Sehat Dasar', premi: 20000, tanggung: 0.7, batas: 1000000, langsung: false, note: 'Bayar dulu, lalu klaim 70 persennya' },
  plus: { nama: 'Sehat Plus', premi: 55000, tanggung: 1, batas: 4000000, langsung: true, note: 'Tunjukkan kartu, langsung ditanggung penuh' }
}
export const LEVEL = 5, TUNGGU = 3, BERLAKU = 14, BENAR: Dokumen[] = ['kwitansi', 'resume', 'kartu']
export const DOKUMEN: Record<Dokumen, string> = { kwitansi: 'Kwitansi asli rumah sakit', resume: 'Resume medis dari dokter', kartu: 'Kartu peserta dan KTP', selfie: 'Foto selfie di ranjang', struk: 'Struk bubur ayam', chat: 'Screenshot chat "cepat sembuh"' }
const jepit = (v: number) => Math.max(0, Math.min(100, v)), /* literal: this file loads before the engine is ready */ D = 1440, kosong = () => ({ lapar: 0, kerja: 0, tidur: 0, makan: 0, gerak: 0 })
export const of = (g: E.GameState): Sehat => (g.sehat ??= { nilai: 82, sakit: [], asam: 0, capek: 0, layar: 0, begadang: 0, hari: kosong(), aman: {}, terakhir: -1e9, pingsan: -1e9, riwayat: [82], nota: [], utang: 0, n: 0 })
export const ubah = (g: E.GameState, n: number) => { const s = of(g); s.nilai = jepit(s.nilai + n) }
export const punya = (g: E.GameState, id: Sakit) => of(g).sakit.find(k => k.id === id)
export const status = (n: number) => (n >= 75 ? 'Bugar' : n >= 55 ? 'Cukup sehat' : n >= 35 ? 'Mulai drop' : n >= 15 ? 'Lemah' : 'Gawat')
/** How much slower work goes, and how much faster energy drains. */
export const lambat = (g: E.GameState) => (g.sehat?.sakit ?? []).reduce((k, x) => k * (x.obat && x.obat > g.minutes ? 1 + (PENYAKIT[x.id].lambat - 1) / 2 : PENYAKIT[x.id].lambat), 1)
const boros = (g: E.GameState) => (g.sehat?.sakit ?? []).reduce((k, x) => k * PENYAKIT[x.id].lelah, 1)
export const maks = (g: E.GameState) => Math.min(100, ...(g.sehat?.sakit ?? []).map(x => PENYAKIT[x.id].maks))
/** Falling ill. One at a time, never the same thing again right after, unless the story says so. */
export function kena(g: E.GameState, id: Sakit, paksa = false): boolean {
  const s = of(g); if (punya(g, id) || (!paksa && (!('first_income' in g.flags) || (s.aman[id] ?? 0) > g.minutes || g.minutes - s.terakhir < 30 * 60))) return false
  s.sakit.push({ id, at: g.minutes, sisa: PENYAKIT[id].jam }); s.terakhir = g.minutes; s.nilai = jepit(s.nilai - 6); g.stats['sakit:' + id] = (g.stats['sakit:' + id] ?? 0) + 1; if (id === 'maag') s.asam = 0; if (id === 'leher') s.layar = 0; if (id === 'lelah') { s.capek = 0; s.begadang = 0 }
  if (!paksa) X.plan(g, 'sk_' + id, 0); return true
}
function sembuh(g: E.GameState, id: Sakit) { const s = of(g); s.sakit = s.sakit.filter(k => k.id !== id); s.aman[id] = g.minutes + 4 * D; s.nilai = jepit(s.nilai + 5); E.toast(g, `${PENYAKIT[id].nama} sudah sembuh`, 'good') }
/** Runs along with the clock, in steps of at most a quarter of an hour. */
export function step(g: E.GameState, mins: number, asleep: boolean) {
  const s = of(g), n = g.needs, puasa = menahan(g)
  if (asleep) { s.hari.tidur += mins; s.layar = Math.max(0, s.layar - mins * 1.3); s.capek = Math.max(0, s.capek - mins * 2) } else {
    if (n.hunger < 20 && !puasa) { s.hari.lapar += mins; s.asam += mins } else s.asam = Math.max(0, s.asam - mins * 0.7)
    s.capek = n.energy < 10 ? s.capek + mins : Math.max(0, s.capek - mins); if (s.sakit.length) { n.energy = jepit(n.energy - (2.4 * (boros(g) - 1) * mins) / 60 / E.kuat(g)); n.energy = Math.min(n.energy, maks(g)) }
  }
  for (const k of [...s.sakit]) {
    if (k.id === 'tipes' && !k.dokter) { s.nilai = jepit(s.nilai - (mins / 60) * 0.35); continue }
    const macet = (k.id === 'maag' && n.hunger < 20 && !puasa) || ((k.id === 'lelah' || k.id === 'leher') && s.hari.kerja > 480); if (!macet) k.sisa -= (mins / 60) * (asleep ? 1.8 : 1) * ((k.obat ?? 0) > g.minutes ? 2 : 1); if (k.sisa <= 0) sembuh(g, k.id)
  }
  if (s.asam >= 300) kena(g, 'maag'); if (s.capek >= 300) kena(g, 'lelah'); if (s.layar >= 660) kena(g, 'leher')
  for (const k of s.nota) if (k.klaim === 'proses' && g.minutes >= (k.cair ?? 0)) { k.klaim = 'cair'; E.ledger(g, 'klaim' + k.id, 'Klaim asuransi Arunika Sehat', k.uang ?? 0); E.message(g, 'Mbak Tika', `Klaimmu disetujui, ${E.rupiah(k.uang ?? 0)} sudah masuk ke dompet. Semoga cepat pulih, ya.`) }
}
/** The night's reckoning: yesterday counts, one bad day alone never makes anyone ill. */
export function newDay(g: E.GameState) {
  const s = of(g), h = s.hari, d = E.day(g.minutes); s.hari = kosong(); if (d > 2) {
    let v = 4; if (h.lapar > 180) v -= 6; if (h.lapar > 420) v -= 5; if (h.kerja > 480) v -= 4; if (h.kerja > 660) v -= 6; if (h.tidur < 300) { v -= 8; s.begadang++ } else s.begadang = 0; if (h.makan >= 2) v += 3; if (h.gerak) v += 3; if (s.sakit.length) v -= 3
    s.nilai = jepit(s.nilai + v); if (s.begadang >= 3) kena(g, 'lelah'); const r = hashRoll(g.seed, 'sehat' + d); if (s.nilai < 30 && r < 0.3) kena(g, 'tipes'); else if (s.nilai < 55 && r < 0.45) kena(g, 'angin')
  }
  s.riwayat = [...s.riwayat, Math.round(s.nilai)].slice(-14); const p = s.polis
  if (p && g.minutes >= p.sampai) { const k = PAKET[p.paket]; if (E.ledger(g, `premi:${d}`, `Premi ${k.nama}`, -k.premi)) p.sampai += 7 * D; else { s.polis = undefined; E.message(g, 'Mbak Tika', 'Premi minggu ini belum masuk, jadi perlindunganmu berhenti dulu. Kalau daftar lagi, masa tunggunya mulai dari awal.') } }
  if (s.utang > 0 && d % 7 === 0) E.message(g, 'RS Naya Medika', `Pengingat ramah: cicilan berobatmu masih ${E.rupiah(s.utang)}. Bisa dibayar sedikit-sedikit lewat aplikasi Sehat.`)
}
/** The body has had enough: found on the floor, taken in, billed later if need be. */
export const gawat = (g: E.GameState) => { const s = g.sehat; return !!s && 'first_income' in g.flags && g.minutes - s.pingsan > 6 * D && (s.nilai <= 6 || !!s.sakit.find(k => k.id === 'tipes' && !k.dokter && g.minutes - k.at > 60 * 60)) }
export function tick(g: E.GameState): boolean { if (!gawat(g) || g.place === 'bersama') return false; of(g).pingsan = g.minutes; X.plan(g, 'sk_pingsan', 0); return true }
export const kerja = (g: E.GameState, mins: number) => { const s = of(g); s.hari.kerja += mins; s.layar += mins }
export const gerak = (g: E.GameState) => { const s = of(g); s.hari.gerak++; s.layar = Math.max(0, s.layar - 200); const k = punya(g, 'leher'); if (k) k.sisa -= 6 }
/** Eating, drinking coffee on an empty stomach, or taking something from the shop. */
export function makan(g: E.GameState, f: { id: string; hunger: number; energy?: number; obat?: string; sehat?: number }, sebelum: number) {
  const s = of(g); if (f.obat) { const k = punya(g, f.obat as Sakit); if (k) { k.obat = g.minutes + D; E.toast(g, `${PENYAKIT[k.id].nama} mulai mereda`, 'good') } else E.toast(g, 'Disimpan di laci. Kamu sedang tidak butuh') }
  if (f.hunger >= 28) s.hari.makan++; if (f.sehat) s.nilai = jepit(s.nilai + f.sehat); if (/kop|latte|dingin/.test(f.id) && sebelum < 30) { s.asam += 90; E.toast(g, 'Kopi di perut kosong. Lambungmu protes', 'warn') }
}
// ---------------------------------------------------------------- the hospital
export const nota = (g: E.GameState, l: Layanan) => { const s = of(g), obat = l === 'cek' ? [] : s.sakit.filter(k => !k.dokter).map(k => [`Obat ${PENYAKIT[k.id].nama.toLowerCase()}`, PENYAKIT[k.id].obat] as [string, number]), baris: [string, number][] = [[BIAYA[l].nama, BIAYA[l].harga], ...obat]; return { baris, total: baris.reduce((a, b) => a + b[1], 0) } }
export const perluInap = (g: E.GameState) => { const s = of(g); return s.nilai < 25 || s.sakit.some(k => k.id === 'tipes' && !k.dokter) }
export const terpakai = (g: E.GameState) => of(g).nota.filter(k => (k.klaim === 'cair' || k.klaim === 'proses') && g.minutes - k.at < 30 * D).reduce((a, k) => a + (k.uang ?? 0), 0)
/** What the policy would pay for this visit, or why not. */
export function tanggungan(g: E.GameState, l: Layanan, total: number): { uang: number; tolak?: string } {
  const s = of(g), p = s.polis; if (!p) return { uang: 0, tolak: 'Belum punya asuransi' }; const aktif = p.sejak + TUNGGU * D
  if (l === 'cek') return { uang: 0, tolak: 'Cek kesehatan tidak ditanggung' }; if (g.minutes < aktif) return { uang: 0, tolak: `Masih masa tunggu, aktif ${Math.ceil((aktif - g.minutes) / D)} hari lagi` }; if (s.sakit.some(k => !k.dokter && k.at < aktif)) return { uang: 0, tolak: 'Sakitnya mulai sebelum asuransi aktif' }
  const uang = Math.max(0, Math.min(Math.round((total * PAKET[p.paket].tanggung) / 1000) * 1000, PAKET[p.paket].batas - terpakai(g))); return uang ? { uang } : { uang: 0, tolak: 'Batas bulan ini sudah habis' }
}
export const bolehCek = (g: E.GameState) => !g.claimed['cek:' + Math.floor(E.day(g.minutes) / 7)]
export type Cara = 'tunai' | 'kartu' | 'cicil'
export const bisa = (g: E.GameState, l: Layanan, c: Cara): string | null => { const { total } = nota(g, l), s = of(g); return l === 'cek' && !bolehCek(g) ? 'Minggu ini sudah cek' : c === 'tunai' ? (g.money < total ? 'Saldo kurang' : null) : c === 'cicil' ? (s.utang > 0 ? 'Lunasi cicilan lama dulu' : l === 'cek' ? 'Hanya untuk berobat' : null) : !s.polis || !PAKET[s.polis.paket].langsung ? 'Khusus Sehat Plus' : tanggungan(g, l, total).tolak ?? (g.money < total - tanggungan(g, l, total).uang ? 'Saldo kurang untuk sisanya' : null) }
/** One visit: paid, treated, written down. Work waits, thanks to the doctor's note. */
export function berobat(g: E.GameState, l: Layanan, c: Cara): Kwitansi | null {
  if (bisa(g, l, c)) return null; const s = of(g), { total } = nota(g, l), t = tanggungan(g, l, total), id = ++s.n, langsung = c === 'kartu' ? t.uang : 0, baru = s.sakit.filter(k => !k.dokter).map(k => k.id)
  if (c === 'cicil') s.utang += total; else if (total - langsung > 0 && !E.ledger(g, 'rs' + id, `${BIAYA[l].nama} RS Naya Medika`, langsung - total)) return null
  const k: Kwitansi = { id, at: g.minutes, apa: l, sakit: baru, total, tanggung: t.uang, ...(t.tolak ? { tolak: t.tolak } : {}), ...(langsung ? { klaim: 'cair' as const, uang: langsung } : {}) }; s.nota = [...s.nota, k].slice(-20)
  if (l === 'cek') { g.claimed['cek:' + Math.floor(E.day(g.minutes) / 7)] = true; E.pass(g, BIAYA.cek.menit); s.nilai = jepit(s.nilai + 4); E.update(g); return k }
  for (const q of s.sakit) if (!q.dokter) { q.dokter = true; q.obat = g.minutes + 5 * D; q.sisa *= 0.6 }
  const jam = l === 'inap' ? 72 : 24; if (baru.length) for (const x of g.tasks) if (['assigned', 'in_progress', 'revision', 'internal_review'].includes(x.status)) x.deadline += jam * 60
  if (l === 'inap') { const h = E.hour(g.minutes); E.pass(g, Math.round((24 - h + 24 + 9) * 60), true); Object.assign(g.needs, { energy: maks(g) * 0.95, hunger: 82 }); g.needs.mood = jepit(g.needs.mood + 6); s.nilai = Math.max(s.nilai, 62); s.hari.makan = 3; for (const q of s.sakit) q.sisa = Math.min(q.sisa, 14) } else { E.pass(g, BIAYA[l].menit); s.nilai = jepit(s.nilai + (l === 'igd' ? 10 : 7)) }
  if (baru.length) E.toast(g, `Surat sakit terkirim: semua tenggat mundur ${jam} jam`, 'good'); E.setFlag(g, 'pernah_berobat'); E.update(g); return k
}
/** Carried in unconscious: emergency care first, money afterwards. */
export function pingsan(g: E.GameState) { const s = of(g); g.place = 'rs'; s.pingsan = g.minutes; const l: Layanan = 'inap'; for (const c of ['kartu', 'tunai', 'cicil'] as Cara[]) if (!bisa(g, l, c)) { berobat(g, l, c); return } s.utang += nota(g, l).total; for (const q of s.sakit) { q.dokter = true; q.obat = g.minutes + 5 * D; q.sisa = Math.min(q.sisa, 14) } s.nilai = 62; E.pass(g, 33 * 60, true); Object.assign(g.needs, { energy: maks(g) * 0.9, hunger: 80 }); E.update(g) }
export const cicil = (g: E.GameState, n: number): boolean => { const s = of(g), x = Math.min(n, s.utang, g.money); if (x <= 0 || !E.ledger(g, 'cicilrs' + ++s.n, 'Cicilan RS Naya Medika', -x)) return false; s.utang -= x; if (!s.utang) E.toast(g, 'Cicilan rumah sakit lunas', 'good'); return true }
// ---------------------------------------------------------------- insurance
export const bolehAsuransi = (g: E.GameState) => g.level >= LEVEL
export function daftar(g: E.GameState, p: Paket): boolean { const s = of(g); if (!bolehAsuransi(g) || s.polis?.paket === p || !E.ledger(g, `premi:${p}:${++s.n}`, `Premi ${PAKET[p].nama}`, -PAKET[p].premi)) return false; const lama = s.polis; s.polis = { paket: p, sejak: lama ? lama.sejak : g.minutes, sampai: g.minutes + 7 * D }; if (!lama) E.message(g, 'Mbak Tika', `Selamat datang di Arunika Sehat! Perlindunganmu aktif ${TUNGGU} hari lagi. Simpan semua kwitansi, ya, itu yang nanti dipakai klaim.`); return true }
export const berhenti = (g: E.GameState) => { of(g).polis = undefined }
export const alasanKlaim = (g: E.GameState, k: Kwitansi): string | null => (k.klaim === 'cair' || k.klaim === 'proses' ? 'Sudah diklaim' : k.tolak ?? (!of(g).polis ? 'Asuransi sudah berhenti' : g.minutes - k.at > BERLAKU * D ? `Lewat ${BERLAKU} hari` : null))
/** Hand in the papers. The right three are paid out a day later; anything missing or odd comes back. */
export function klaim(g: E.GameState, id: number, d: Dokumen[]): 'proses' | 'kembali' | null {
  const k = of(g).nota.find(x => x.id === id); if (!k || alasanKlaim(g, k)) return null; const ok = d.length === BENAR.length && BENAR.every(x => d.includes(x)), sisa = PAKET[of(g).polis!.paket].batas - terpakai(g)
  if (!ok) { k.klaim = 'kembali'; return 'kembali' } k.uang = Math.min(k.tanggung, sisa); k.klaim = 'proses'; k.cair = g.minutes + D; E.setFlag(g, 'pernah_klaim'); E.addSkill(g, 'komunikasi', 4); return 'proses'
}
