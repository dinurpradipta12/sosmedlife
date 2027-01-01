/** What swims in the lake: six ranks from everyday fish to legends, each with its own size, and the neighbours who buy them. */
import { hashRoll } from './rng'
export type Kelas = 'barang' | 'biasa' | 'bagus' | 'langka' | 'emas' | 'purba' | 'legenda'
export interface Fish { id: string; name: string; kelas: Kelas; /** Price of a middling one. */ worth: number; rare: number; wild: number; /** Smallest and largest, in centimetres. */ cm: [number, number]; kata: string }
export interface Tangkapan { id: string; cm: number }
export const KELAS: Record<Kelas, { name: string; c: string; ink: string; urut: number; xp: number }> = { barang: { name: 'Bukan ikan', c: '#b9aea4', ink: '#3f3530', urut: 0, xp: 0 }, biasa: { name: 'Biasa', c: '#a9cf7f', ink: '#2f4a25', urut: 1, xp: 0 }, bagus: { name: 'Bagus', c: '#8fc3e6', ink: '#1f4560', urut: 2, xp: 0 }, langka: { name: 'Langka', c: '#c3a5ea', ink: '#43276e', urut: 3, xp: 5 }, emas: { name: 'Emas', c: '#ffcf4d', ink: '#5c3d00', urut: 4, xp: 15 }, purba: { name: 'Purba', c: '#e59a6a', ink: '#55240c', urut: 5, xp: 25 }, legenda: { name: 'Legenda', c: '#5fe0d0', ink: '#07443f', urut: 6, xp: 60 } }
export const FISH: Fish[] = [
  { id: 'sandal', name: 'Sandal jepit', kelas: 'barang', worth: 500, rare: 4, wild: 0.35, cm: [22, 28], kata: 'Sebelah kiri. Yang kanan mungkin masih jalan-jalan.' },
  { id: 'kaleng', name: 'Kaleng penyok', kelas: 'barang', worth: 500, rare: 3, wild: 0.3, cm: [9, 13], kata: 'Danaunya jadi sedikit lebih bersih.' },
  { id: 'wader', name: 'Wader', kelas: 'biasa', worth: 3500, rare: 15, wild: 0.55, cm: [5, 14], kata: 'Kecil, gesit, dan enak digoreng garing.' },
  { id: 'sepat', name: 'Sepat', kelas: 'biasa', worth: 4000, rare: 13, wild: 0.6, cm: [8, 18], kata: 'Punya dua sungut panjang yang selalu ingin tahu.' },
  { id: 'mujair', name: 'Mujair', kelas: 'biasa', worth: 5000, rare: 16, wild: 0.7, cm: [12, 28], kata: 'Penghuni danau paling setia.' },
  { id: 'nila', name: 'Nila merah', kelas: 'biasa', worth: 6500, rare: 14, wild: 0.85, cm: [15, 35], kata: 'Favorit dapur satu gang.' },
  { id: 'lele', name: 'Lele', kelas: 'bagus', worth: 9000, rare: 10, wild: 1.05, cm: [20, 60], kata: 'Kumisnya lebih rapi dari milik Pak Ujang.' },
  { id: 'patin', name: 'Patin', kelas: 'bagus', worth: 11000, rare: 8, wild: 1.1, cm: [25, 70], kata: 'Licin, perak, dan jago berbelok mendadak.' },
  { id: 'gurame', name: 'Gurame', kelas: 'bagus', worth: 14000, rare: 8, wild: 1.25, cm: [20, 55], kata: 'Pipih, lebar, dan selalu kelihatan tersinggung.' },
  { id: 'koi', name: 'Koi', kelas: 'langka', worth: 25000, rare: 2.2, wild: 1.45, cm: [25, 75], kata: 'Tidak ada dua koi yang coraknya sama.' },
  { id: 'belida', name: 'Belida', kelas: 'langka', worth: 30000, rare: 1.7, wild: 1.5, cm: [35, 95], kata: 'Punggungnya melengkung, siripnya seperti pita.' },
  { id: 'toman', name: 'Toman', kelas: 'langka', worth: 32000, rare: 1.5, wild: 1.65, cm: [40, 110], kata: 'Pemburu di balik teratai. Tarikannya bukan main.' },
  { id: 'nila_emas', name: 'Nila Emas', kelas: 'emas', worth: 85000, rare: 0.8, wild: 1.6, cm: [20, 45], kata: 'Berkilau bahkan sebelum keluar dari air.' },
  { id: 'arwana', name: 'Arwana Emas', kelas: 'emas', worth: 120000, rare: 0.5, wild: 1.75, cm: [40, 100], kata: 'Sisiknya sebesar koin, dan sama-sama membuat orang menoleh.' },
  { id: 'perisai', name: 'Ikan Perisai Purba', kelas: 'purba', worth: 220000, rare: 0.3, wild: 1.8, cm: [60, 160], kata: 'Kepalanya berlapis tulang. Ia sudah ada sebelum danau ini punya nama.' },
  { id: 'lobus', name: 'Sirip Lobus Purba', kelas: 'purba', worth: 260000, rare: 0.22, wild: 1.85, cm: [70, 180], kata: 'Berenang seperti sedang berjalan pelan di dasar danau.' },
  { id: 'naga', name: 'Naga Danau Arunika', kelas: 'legenda', worth: 750000, rare: 0.12, wild: 1.95, cm: [150, 320], kata: 'Kakek Wiryo pernah cerita. Tidak ada yang percaya, sampai hari ini.' }]
export const ikan = (id: string) => FISH.find(f => f.id === id)!
export const urut = (id: string) => KELAS[ikan(id).kelas].urut
/** `sepi` keeps the rare ones away: the lake needs a night's rest after a few visits. */
export function bite(seed: number, n: number, sepi = false): Fish { const l = sepi ? FISH.filter(f => KELAS[f.kelas].urut < 3) : FISH; let r = hashRoll(seed + n * 7919, 'ikan') * l.reduce((a, f) => a + f.rare, 0); return l.find(f => (r -= f.rare) < 0) ?? FISH[4] }
/** Mostly small ones; a really big one is a story to tell. */
export const ukur = (f: Fish, seed: number, n: number) => Math.round(f.cm[0] + (f.cm[1] - f.cm[0]) * hashRoll(seed + n * 7919, 'cm') ** 1.7)
const k = (f: Fish, cm: number) => Math.max(0, Math.min(1, (cm - f.cm[0]) / (f.cm[1] - f.cm[0])))
export const besar = (t: Tangkapan) => k(ikan(t.id), t.cm)
export const sebut = (t: Tangkapan) => { const v = besar(t); return v < 0.25 ? 'Kecil' : v < 0.55 ? 'Sedang' : v < 0.85 ? 'Besar' : 'Jumbo' }
export const harga = (t: Tangkapan) => { const f = ikan(t.id); return f.kelas === 'barang' ? f.worth : Math.max(500, Math.round((f.worth * (0.7 + 0.9 * besar(t))) / 500) * 500) }
const WARGA: Record<Kelas, string[]> = { barang: ['Pak Ujang'], biasa: ['Nenek Asih', 'Bu Tari', 'Kakek Wiryo', 'Raka'], bagus: ['Bu Tari', 'Kak Laras', 'Pak Ujang', 'Nenek Asih'], langka: ['Kak Laras', 'Pak Hendra', 'Kak Deya'], emas: ['Kak Deya', 'Pak Hendra'], purba: ['Pak Hendra', 'Kakek Wiryo'], legenda: ['Warga satu gang, patungan'] }
/** Which neighbour takes it home. */
export const pembeli = (t: Tangkapan, n: number) => { const l = WARGA[ikan(t.id).kelas]; return l[(t.cm + n) % l.length] }
