/** Things to do at Mal Nayanika: films, ice cream, a wish in the fountain, five minutes on stage, and the claw machine. */
import * as E from './engine'
import { hashRoll } from './rng'
import { menahan } from './wadai'
const clamp = (v: number) => Math.max(0, Math.min(100, v)), today = (g: E.GameState) => E.day(g.minutes)
const once = (g: E.GameState, k: string) => { const f = (g.stats['mal:' + k] ?? 0) < today(g); g.stats['mal:' + k] = today(g); return f }
export const sudah = (g: E.GameState, k: string) => (g.stats['mal:' + k] ?? 0) >= today(g)
const buy = (g: E.GameState, k: string, label: string, cost: number) => g.money >= cost && E.ledger(g, `${k}:${g.counter++}`, label, -cost)
export const TIKET = 35000
export const FILM: { id: string; name: string; note: string; mood: number; social: number; energy: number; xp: number; after: string }[] = [
  { id: 'revisi', name: 'Revisi Terakhir', note: 'Horor. File bernama final_banget_7.', mood: 16, social: 4, energy: 4, xp: 8, after: 'Pulangnya kamu mengecek nama file satu per satu.' },
  { id: 'kolom', name: 'Cinta di Kolom Komentar', note: 'Komedi romantis yang berawal dari salah balas.', mood: 24, social: 8, energy: -2, xp: 4, after: 'Kamu senyum-senyum sendiri sampai eskalator.' },
  { id: 'kos', name: 'Kos Lantai Tiga', note: 'Drama keluarga. Siapkan tisu.', mood: 18, social: 12, energy: -4, xp: 6, after: 'Kamu jadi ingin menelepon Ibu.' }]
export function nonton(g: E.GameState, id: string): boolean {
  const f = FILM.find(x => x.id === id)!; if (!buy(g, 'film', `Tiket ${f.name}`, TIKET)) return false; const k = once(g, 'film') ? 1 : 0.4; E.pass(g, 110)
  g.needs.mood = clamp(g.needs.mood + f.mood * k); g.needs.social = clamp(g.needs.social + f.social * k); g.needs.energy = clamp(g.needs.energy + f.energy); if (k === 1) E.addXp(g, f.xp); E.toast(g, f.after, 'good'); E.update(g); return true
}
export const JAJAN = { eskrim: { label: 'Es krim dua rasa', cost: 12000, mood: 9, hunger: 8, energy: 2 }, minuman: { label: 'Minuman dingin', cost: 7000, mood: 3, hunger: 3, energy: 7 }, kelapa: { label: 'Es kelapa muda', cost: 12000, mood: 8, hunger: 8, energy: 8 }, jagung: { label: 'Jagung bakar', cost: 10000, mood: 7, hunger: 20, energy: 2 } } as const
export function jajan(g: E.GameState, k: keyof typeof JAJAN): boolean { const j = JAJAN[k]; if (menahan(g)) { E.toast(g, 'Sedang puasa. Tunggu jam 18.00, ya'); return false } if (!buy(g, k, j.label, j.cost)) return false; for (const n of ['mood', 'hunger', 'energy'] as const) g.needs[n] = clamp(g.needs[n] + j[n]); E.pass(g, 5); E.update(g); return true }
const HARAP = ['Semoga revisinya cuma satu kali.', 'Semoga klien membalas sebelum Magrib.', 'Semoga invoice cair minggu ini.', 'Semoga algoritma sedang baik hati.', 'Semoga Dika lupa minta jajan.']
export function koin(g: E.GameState): boolean { if (!buy(g, 'koin', 'Koin harapan', 500)) return false; const f = once(g, 'koin'); g.needs.mood = clamp(g.needs.mood + (f ? 7 : 1)); E.pass(g, 5); E.toast(g, HARAP[Math.floor(hashRoll(g.seed, 'koin' + g.counter) * HARAP.length)], f ? 'good' : 'info'); E.update(g); return true }
/** Five minutes at the open mic. The crowd only follows you once a day. */
export function tampil(g: E.GameState): number { if (sudah(g, 'panggung')) return 0; once(g, 'panggung'); const n = 6 + Math.floor(hashRoll(g.seed, 'panggung' + today(g)) * 7) + Math.floor(g.needs.mood / 20); g.social.accounts.find(a => a.kind === 'pribadi')!.base += n; E.pass(g, 30); g.needs.energy = clamp(g.needs.energy - (8) / E.kuat(g)); g.needs.mood = clamp(g.needs.mood + 10); g.needs.social = clamp(g.needs.social + 12); E.addXp(g, 8); E.toast(g, `${n} penonton mulai mengikutimu di Lifagram`, 'good'); E.update(g); return n }
// ---------------------------------------------------------------- claw machine
export const CAPIT = 5000, KALI = 6
export const BONEKA: { id: string; name: string; icon: string; c: string }[] = [{ id: 'hantu', name: 'Boneka Hantu', icon: 'ghost', c: '#d9cdec' }, { id: 'bintang', name: 'Boneka Bintang', icon: 'star', c: '#ffe1a3' }, { id: 'hati', name: 'Boneka Hati', icon: 'heart', c: '#f6c3c0' }, { id: 'bulan', name: 'Boneka Bulan', icon: 'moon', c: '#c4d9ee' }, { id: 'matahari', name: 'Boneka Matahari', icon: 'sun', c: '#ffd9a8' }, { id: 'pohon', name: 'Boneka Pohon', icon: 'tree', c: '#cfe3c0' }]
export const punya = (g: E.GameState, id: string) => g.stats['boneka:' + id] ?? 0
export const sisa = (g: E.GameState) => KALI - (g.stats['capit:hari'] === today(g) ? g.stats['capit:n'] ?? 0 : 0)
export function bayarCapit(g: E.GameState): boolean { if (sisa(g) <= 0 || !buy(g, 'capit', 'Main mesin capit', CAPIT)) return false; const n = KALI - sisa(g); g.stats['capit:hari'] = today(g); g.stats['capit:n'] = n + 1; E.pass(g, 5); return true }
/** How far off the claw may be, as a share of the box, and still hold on. */
export const PAS = 0.045
export function dapat(g: E.GameState, id: string): boolean { const first = !punya(g, id); g.stats['boneka:' + id] = punya(g, id) + 1; g.needs.mood = clamp(g.needs.mood + (first ? 10 : 4)); if (first) { E.addXp(g, 6); if (BONEKA.every(b => punya(g, b.id))) { E.addXp(g, 30); E.toast(g, 'Koleksi boneka lengkap! Penjaga Arena Capit tepuk tangan.', 'good') } } E.update(g); return first }
