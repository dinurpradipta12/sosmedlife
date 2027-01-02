/** Things for going outside: umbrella, raincoat, skateboard, roller skates, and what protects when it goes wrong. Plus the day's challenges at the skatepark. */
import * as E from './engine'
import { hashRoll } from './rng'
import * as Z from './sehat'
import type { Jenis, Kejadian } from './luncur'
export type Alat = 'payung' | 'jas' | 'papan' | 'roda' | 'helm' | 'deker'
export interface Gear { punya: Partial<Record<Alat, string>>; /** Put away by hand. */ payung?: boolean; helm?: boolean; deker?: boolean; pakai?: Jenis; rekor: number; total: number; trik: Record<string, number>; hari: { d: number; n: Record<string, number>; beres: string[] } }
export const WARNA = ['#e5735a', '#f2c14e', '#6fa3cf', '#7fb35a', '#b58ac9', '#f0a0ac', '#4c4658']
export const ALAT: { id: Alat; nama: string; harga: number; ket: string }[] = [
  { id: 'payung', nama: 'Payung', harga: 35000, ket: 'Terbuka sendiri waktu hujan' }, { id: 'jas', nama: 'Jas hujan', harga: 55000, ket: 'Dipakai otomatis saat naik motor atau sepeda' }, { id: 'papan', nama: 'Skateboard', harga: 185000, ket: 'Paling kencang, triknya paling banyak' },
  { id: 'roda', nama: 'Sepatu roda', harga: 240000, ket: 'Belok lebih lincah, bisa salto' }, { id: 'helm', nama: 'Helm', harga: 90000, ket: 'Jatuh tidak terlalu sakit' }, { id: 'deker', nama: 'Pelindung lutut dan siku', harga: 65000, ket: 'Lebih cepat bangun setelah jatuh' }]
export const alat = (id: Alat) => ALAT.find(a => a.id === id)!
const baru = (): Gear => ({ punya: {}, rekor: 0, total: 0, trik: {}, hari: { d: 0, n: {}, beres: [] } })
export const state = (g: E.GameState): Gear => (g.gear ??= baru())
export const lihat = (g: E.GameState): Gear => g.gear ?? baru()
export const punya = (g: E.GameState, id: Alat) => !!g.gear?.punya[id]
export function beli(g: E.GameState, id: Alat, warna = WARNA[0]): boolean { const a = alat(id); if (punya(g, id) || g.money < a.harga || !E.ledger(g, `gear:${id}`, a.nama, -a.harga)) return false; const s = state(g); g.gear = { ...s, punya: { ...s.punya, [id]: warna }, ...(id === 'papan' || id === 'roda' ? { pakai: id } : {}) }; E.toast(g, `${a.nama} jadi milikmu`, 'good'); E.update(g); return true }
export function warnai(g: E.GameState, id: Alat, c: string) { if (punya(g, id)) { const s = state(g); g.gear = { ...s, punya: { ...s.punya, [id]: c } } } }
/** Umbrella, helmet and pads can be left off; of the two rides one is taken along. */
export const dipakai = (g: E.GameState, id: Alat) => { const s = lihat(g); return !!s.punya[id] && (id === 'papan' || id === 'roda' ? jenis(g) === id : id === 'jas' ? true : s[id] !== false) }
export function ganti(g: E.GameState, id: Alat) { const s = state(g); if (!s.punya[id]) return; g.gear = id === 'papan' || id === 'roda' ? { ...s, pakai: id } : id === 'jas' ? s : { ...s, [id]: s[id] === false } }
export const jenis = (g: E.GameState): Jenis | null => { const s = lihat(g); return s.pakai && s.punya[s.pakai] ? s.pakai : s.punya.papan ? 'papan' : s.punya.roda ? 'roda' : null }
// ------------------------------------------------------------ what riding does to a body
const jepit = (v: number) => Math.max(0, Math.min(100, v)), hariIni = (g: E.GameState) => { const s = state(g), d = E.day(g.minutes); if (s.hari.d !== d) g.gear = { ...s, hari: { d, n: {}, beres: [] } }; return g.gear! }
const tambah = (g: E.GameState, k: string, n: number) => { const s = hariIni(g); g.gear = { ...s, hari: { ...s.hari, n: { ...s.hari.n, [k]: (s.hari.n[k] ?? 0) + n } } } }, paling = (g: E.GameState, k: string, n: number) => { const s = hariIni(g); if (n > (s.hari.n[k] ?? 0)) g.gear = { ...s, hari: { ...s.hari, n: { ...s.hari.n, [k]: n } } } }
/** Another few seconds on wheels. Fun wears off after a while, exercise counts once. */
export function meluncur(g: E.GameState, detik: number) { const a = hariIni(g).hari.n.detik ?? 0; tambah(g, 'detik', detik); g.needs.energy = jepit(g.needs.energy - (detik * 0.05) / E.kuat(g)); if (a < 240) g.needs.mood = jepit(g.needs.mood + detik * 0.07); if (a < 45 && a + detik >= 45) Z.gerak(g) }
export const lama = (g: E.GameState) => (dipakai(g, 'deker') ? 1.1 : 1.7)
export function jatuh(g: E.GameState) { const h = dipakai(g, 'helm'), d = dipakai(g, 'deker'), n = hariIni(g).hari.n.jatuh ?? 0; tambah(g, 'jatuh', 1); g.needs.mood = jepit(g.needs.mood - 1); if (n < 6) { Z.ubah(g, -(h ? 0.5 : 3) * (d ? 0.5 : 1)); g.needs.energy = jepit(g.needs.energy - ((h ? 0.5 : 2)) / E.kuat(g)) } if (n === 0) E.toast(g, h ? 'Jatuh, tapi helmnya menyelamatkanmu' : 'Aduh. Helm ada di toko Raka, lho', h ? 'info' : 'warn') }
// ------------------------------------------------------------ challenges
export interface Tantangan { id: string; t: string; k: string; butuh: number }
const KOLAM: Tantangan[] = [{ id: 'kombo3', t: 'Kombo 3 trik berbeda', k: 'kombo', butuh: 3 }, { id: 'kombo4', t: 'Kombo 4 trik berbeda', k: 'kombo', butuh: 4 }, { id: 'rel', t: 'Meluncur di rel 3 kali', k: 'rel', butuh: 3 }, { id: 'terbang', t: 'Terbang dari bibir ramp 4 kali', k: 'terbang', butuh: 4 }, { id: 'skor1', t: 'Satu kombo 600 poin', k: 'sekali', butuh: 600 }, { id: 'skor2', t: 'Sesi 75 detik, 2.000 poin', k: 'sesi', butuh: 2000 }, { id: 'trik8', t: 'Daratkan 8 trik', k: 'trik', butuh: 8 }, { id: 'detik', t: 'Meluncur selama 2 menit', k: 'detik', butuh: 120 }]
/** Three a day, never two of the same kind. */
export function tantangan(g: E.GameState): (Tantangan & { ada: number; beres: boolean })[] { const d = E.day(g.minutes), h = lihat(g).hari, kini = h.d === d, l = [...KOLAM].sort((a, b) => hashRoll(g.seed + d * 31, a.id) - hashRoll(g.seed + d * 31, b.id)), out: Tantangan[] = []; for (const t of l) if (out.length < 3 && !out.some(x => x.k === t.k)) out.push(t); return out.map(t => ({ ...t, ada: Math.min(t.butuh, Math.floor(kini ? h.n[t.k] ?? 0 : 0)), beres: kini && h.beres.includes(t.id) })) }
/** Something happened on the board. Counts only in the skatepark. */
export function catat(g: E.GameState, l: Kejadian[]) {
  if (g.place !== 'skatepark') return
  for (const e of l) { if (e.k === 'darat') { const s = state(g); g.gear = { ...s, trik: { ...s.trik, [e.nama!]: (s.trik[e.nama!] ?? 0) + 1 } }; if (!s.trik[e.nama!]) { E.addXp(g, 2); E.toast(g, `Trik baru: ${e.nama}`, 'good') } tambah(g, 'trik', 1) } if (e.k === 'rel') tambah(g, 'rel', 1); if (e.k === 'terbang') tambah(g, 'terbang', 1); if (e.k === 'kombo') { paling(g, 'kombo', e.n!); paling(g, 'sekali', e.poin!) } }
  cek(g)
}
function cek(g: E.GameState) { for (const t of tantangan(g)) if (!t.beres && t.ada >= t.butuh) { const s = state(g); g.gear = { ...s, hari: { ...s.hari, beres: [...s.hari.beres, t.id] } }; E.addXp(g, 6); g.needs.mood = jepit(g.needs.mood + 4); E.ledger(g, `skate:${t.id}:${s.hari.d}`, 'Hadiah tantangan skatepark', 10000); E.toast(g, `Tantangan beres: ${t.t}`, 'good'); if (s.hari.beres.length === 2) { g.stats.skate_lengkap = (g.stats.skate_lengkap ?? 0) + 1; if (g.stats.skate_lengkap === 1) E.reward(g, { key: 'badge:skate', kind: 'badge', icon: 'trophy', label: 'Pencapaian', name: 'Anak Skatepark', note: 'Tiga tantangan dalam sehari' }) } E.update(g) } }
/** The end of a timed run. */
export function sesi(g: E.GameState, skor: number): { rekor: boolean } { paling(g, 'sesi', skor); const s = state(g), rekor = skor > s.rekor; g.gear = { ...s, rekor: Math.max(s.rekor, skor), total: s.total + 1 }; g.needs.social = jepit(g.needs.social + 4); if (rekor && skor > 0) E.addXp(g, 4); cek(g); E.update(g); return { rekor: rekor && skor > 0 } }
