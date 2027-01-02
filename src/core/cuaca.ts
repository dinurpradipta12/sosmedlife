/** The sky: five kinds of weather that change through the day, a forecast that keeps its word, and what rain does to someone without an umbrella. */
import { C } from './content'
import * as E from './engine'
import { hashRoll } from './rng'
import * as Z from './sehat'
export type Cuaca = 'clear' | 'panas' | 'mendung' | 'rain' | 'lebat'
export const NAMA: Record<Cuaca, { nama: string; ket: string }> = {
  clear: { nama: 'Cerah', ket: 'Enak buat jalan-jalan atau main di luar.' }, panas: { nama: 'Panas terik', ket: 'Di luar energimu lebih cepat habis. Jalan siang-siang, minumnya dibawa.' }, mendung: { nama: 'Mendung', ket: 'Adem. Tapi siapkan payung, siapa tahu.' },
  rain: { nama: 'Hujan', ket: 'Kebunmu disiram gratis. Tanpa payung, bajumu pelan-pelan basah.' }, lebat: { nama: 'Hujan lebat', ket: 'Tanpa payung kamu cepat basah kuyup dan gampang flu. Jalanan licin.' } }
/** Midnight, morning, noon, afternoon, evening: where each stretch begins. */
export const JAM = [0, 5, 11, 15, 19], WAKTU = ['Dini hari', 'Pagi', 'Siang', 'Sore', 'Malam']
const HARI: [number, Cuaca[]][] = [[20, ['clear', 'clear', 'clear', 'clear', 'clear']], [12, ['clear', 'clear', 'panas', 'clear', 'clear']], [12, ['clear', 'panas', 'panas', 'mendung', 'clear']], [12, ['clear', 'mendung', 'clear', 'mendung', 'clear']], [10, ['mendung', 'clear', 'mendung', 'rain', 'clear']], [8, ['rain', 'rain', 'mendung', 'clear', 'clear']], [7, ['clear', 'clear', 'clear', 'mendung', 'rain']], [10, ['clear', 'clear', 'mendung', 'lebat', 'rain']], [9, ['mendung', 'rain', 'lebat', 'mendung', 'clear']]]
const D = 1440, babak = (m: number) => { const h = (m % D) / 60; return h >= 19 ? 4 : h >= 15 ? 3 : h >= 11 ? 2 : h >= 5 ? 1 : 0 }
/** What the sky will do on this day, stretch by stretch. The first days are kind. */
export function hariIni(g: E.GameState, d: number): Cuaca[] { if (d <= 1) return HARI[0][1]; const all = HARI.reduce((a, [w]) => a + w, 0); let r = hashRoll(g.seed, 'langit' + d) * all; for (const [w, l] of HARI) if ((r -= w) < 0) return l; return HARI[0][1] }
export const pada = (g: E.GameState, m: number): Cuaca => { const p = g.cuaca; return p && m < p.sampai ? p.w : hariIni(g, E.day(m))[babak(m)] }
export const hujan = (g: E.GameState) => g.weather === 'rain' || g.weather === 'lebat'
/** Whether it has rained since midnight, or still does: then the garden is wet. */
export const sudahHujan = (g: E.GameState) => hujan(g) || hariIni(g, E.day(g.minutes)).slice(0, babak(g.minutes) + 1).some(w => w === 'rain' || w === 'lebat')
/** Whether it rained at all on a day that is over. */
export const pernahHujan = (g: E.GameState, d: number) => hariIni(g, d).some(w => w === 'rain' || w === 'lebat')
/** The story asks for its own weather, until the end of the day. */
export function paksa(g: E.GameState, w: string) { if (!(w in NAMA)) return; g.cuaca = { w: w as Cuaca, sampai: (Math.floor(g.minutes / D) + 1) * D }; g.weather = w }
/** The coming stretches, from now on. */
export function prakiraan(g: E.GameState, n = 7): { hari: number; waktu: string; jam: number; w: Cuaca; kini: boolean }[] { const out = []; let d = Math.floor(g.minutes / D), b = babak(g.minutes); for (let i = 0; i < n; i++) { const m = d * D + JAM[b] * 60 + 1, kini = i === 0; out.push({ hari: E.day(m), waktu: WAKTU[b], jam: JAM[b], w: kini ? (g.weather as Cuaca) : pada(g, Math.max(m, g.minutes)), kini }); if (++b > 4) { b = 0; d++ } } return out }
const luar = (g: E.GameState) => { const e = C.environments[g.place]; return !!e && !e.indoor && !g.atap }
/** An umbrella is up by itself when it rains, unless the player closed it. */
export const berpayung = (g: E.GameState) => !!g.gear?.punya.payung && g.gear.payung !== false
export const kuyup = (g: E.GameState) => (g.basah ?? 0) >= 100
const jepit = (v: number) => Math.max(0, Math.min(100, v))
/** Soaked to the skin: the mood drops, and a cold may follow. */
export function basahi(g: E.GameState, n: number) { const a = g.basah ?? 0; g.basah = Math.min(100, a + n); if (a >= 100 || g.basah < 100) return; g.needs.mood = jepit(g.needs.mood - 10); Z.ubah(g, -5); g.stats.kuyup = (g.stats.kuyup ?? 0) + 1; E.toast(g, 'Kamu basah kuyup. Cari tempat berteduh, atau pakai payung', 'warn'); if (hashRoll(g.seed, 'kuyup' + Math.floor(g.minutes / 60)) < 0.35) Z.kena(g, 'angin') }
/** Runs with the clock. */
export function step(g: E.GameState, mins: number, asleep: boolean) {
  if (g.cuaca && g.minutes >= g.cuaca.sampai) g.cuaca = undefined; const w = pada(g, g.minutes); if (w !== g.weather) { const dulu = hujan(g); g.weather = w; if (!asleep) { if (w === 'lebat') E.toast(g, berpayung(g) ? 'Hujan lebat turun. Untung ada payung' : 'Hujan lebat turun. Cari tempat berteduh'); else if (w === 'rain' && !dulu) E.toast(g, 'Mulai gerimis'); else if (dulu && !hujan(g)) E.toast(g, 'Hujannya reda') } }
  if (asleep) { g.basah = undefined; return } const di = luar(g)
  if (di && hujan(g) && !berpayung(g)) basahi(g, mins * (w === 'lebat' ? 6 : 1.4)); else if (g.basah) { g.basah = Math.max(0, g.basah - mins * (di ? 1 : 2.2)); if (!g.basah) g.basah = undefined }
  if (kuyup(g)) g.needs.mood = jepit(g.needs.mood - mins * 0.06); if (di && w === 'panas') g.needs.energy = jepit(g.needs.energy - (mins * 0.045) / E.kuat(g))
}
/** A trip through the rain. Own two wheels need a raincoat; Ngojek lends one, and a car keeps everybody dry. */
export function dijalan(g: E.GameState, rupa: string) { if (!hujan(g)) return; const aman = rupa === 'mobil' || rupa === 'penumpang' || rupa === 'dibonceng' || (rupa === 'kaki' ? berpayung(g) : !!g.gear?.punya.jas); if (!aman) basahi(g, g.weather === 'lebat' ? 100 : 45) }
