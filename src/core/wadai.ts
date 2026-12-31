/** Ramadan in town: the wadai market from the Banjar people of South Kalimantan, and fasting for whoever wants to. */
import * as E from './engine'
import { suasana } from './tema'
export interface Wadai { id: string; name: string; cost: number; hunger: number; mood: number; energy?: number; cerita: string }
export const WADAI: Wadai[] = [
  { id: 'bingka', name: 'Bingka kentang', cost: 12000, hunger: 18, mood: 10, cerita: 'Kentang, telur, dan santan yang dipanggang sampai pinggirnya kecokelatan. Bentuknya seperti bunga.' },
  { id: 'lam', name: 'Kue lam', cost: 15000, hunger: 16, mood: 11, cerita: 'Kue lapis panggang. Satu lapis harus matang dulu sebelum lapis berikutnya dituang.' },
  { id: 'cincin', name: 'Wadai cincin', cost: 5000, hunger: 12, mood: 6, cerita: 'Tepung dan gula merah yang digoreng. Berlubang seperti cincin, manisnya pelan.' },
  { id: 'tatak', name: 'Amparan tatak', cost: 10000, hunger: 16, mood: 10, cerita: 'Pisang dan santan yang lembut. Namanya dari cara membuatnya: dihampar, lalu ditatak alias dipotong.' },
  { id: 'sarimuka', name: 'Sarimuka', cost: 7000, hunger: 16, mood: 8, cerita: 'Ketan gurih di bawah, lapisan pandan manis di atas.' },
  { id: 'pais', name: 'Pais pisang', cost: 5000, hunger: 14, mood: 7, cerita: 'Pisang dan tepung dibungkus daun pisang, lalu dikukus. Wanginya duluan yang sampai.' },
  { id: 'hintalu', name: 'Hintalu karuang', cost: 8000, hunger: 14, mood: 9, energy: 3, cerita: 'Bola ketan kecil dalam kuah santan dan gula merah. Hintalu artinya telur, karena bentuknya bulat mungil.' },
  { id: 'eskelapa', name: 'Es kelapa gula merah', cost: 8000, hunger: 6, mood: 9, energy: 8, cerita: 'Paling cepat habis lima menit sebelum bedug.' },
  { id: 'untuk', name: 'Untuk-untuk', cost: 4000, hunger: 14, mood: 7, cerita: 'Roti goreng bulat dengan isi manis. Enak selagi hangat.' },
  { id: 'ipau', name: 'Wadai ipau', cost: 14000, hunger: 28, mood: 9, cerita: 'Lapisan tipis yang gurih dengan siraman santan kental. Ada yang menjulukinya lasagna Kalimantan.' },
  { id: 'kararaban', name: 'Kararaban', cost: 7000, hunger: 14, mood: 8, cerita: 'Kue lembut dengan santan dan gula merah, langganan meja buka puasa orang Banjar.' }]
export const LAPAK: Record<string, { nama: string; sapa: string; jual: string[] }> = {
  lapak1: { nama: 'Acil Imah', sapa: 'Wadainya, Ding! Hanyar masak, masih hangat.', jual: ['bingka', 'lam', 'cincin'] }, lapak2: { nama: 'Acil Galuh', sapa: 'Gasan babuka kah, Ding? Pilih haja.', jual: ['tatak', 'sarimuka', 'pais'] },
  lapak3: { nama: 'Amang Udin', sapa: 'Nang dingin ada, nang manis ada!', jual: ['hintalu', 'eskelapa'] }, lapak4: { nama: 'Acil Siti', sapa: 'Nyaman banar ini, Ding. Coba satu dulu.', jual: ['untuk', 'ipau', 'kararaban'] } }
export const BUKA = 15, TUTUP = 21, MAGRIB = 18, IMSAK = 4.5
export const buka = (g: E.GameState) => E.hour(g.minutes) >= BUKA && E.hour(g.minutes) < TUTUP
/** Joining the fast is a choice, asked once and changeable at any time. */
export const ikut = (g: E.GameState): boolean | null => (g.stats.puasa === undefined ? null : g.stats.puasa === 1)
export const pilih = (g: E.GameState, ya: boolean) => { g.stats.puasa = ya ? 1 : 0 }
export const menahan = (g: E.GameState) => suasana().pasar && g.stats.puasa === 1 && E.hour(g.minutes) >= IMSAK && E.hour(g.minutes) < MAGRIB
export const sudah = (g: E.GameState, id: string) => (g.stats['wadai:' + id] ?? 0) > 0
export const bekal = (g: E.GameState) => WADAI.filter(w => (g.stats['bekal:' + w.id] ?? 0) > 0)
const clamp = (v: number) => Math.max(0, Math.min(100, v))
function makan(g: E.GameState, w: Wadai) {
  const first = !sudah(g, w.id); g.stats['wadai:' + w.id] = (g.stats['wadai:' + w.id] ?? 0) + 1; g.needs.hunger = clamp(g.needs.hunger + w.hunger); g.needs.mood = clamp(g.needs.mood + w.mood); g.needs.energy = clamp(g.needs.energy + (w.energy ?? 0))
  if (first && WADAI.every(x => sudah(g, x.id))) { E.addXp(g, 40); E.reward(g, { key: 'badge:wadai', kind: 'badge', icon: 'trophy', label: 'Pencapaian', name: 'Pencicip Wadai', note: 'Semua wadai di pasar sudah kamu coba' }) }
}
/** While fasting the cake goes into the bag for later; otherwise it is eaten on the spot. */
export function beli(g: E.GameState, id: string): 'makan' | 'simpan' | null {
  const w = WADAI.find(x => x.id === id); if (!w || !suasana().pasar || !buka(g) || g.money < w.cost || !E.ledger(g, `wadai:${g.counter++}`, w.name, -w.cost)) return null; const hold = menahan(g)
  if (hold) { g.stats['bekal:' + id] = (g.stats['bekal:' + id] ?? 0) + 1; E.toast(g, `${w.name} disimpan untuk berbuka`, 'good') } else makan(g, w); E.pass(g, 5); E.update(g); return hold ? 'simpan' : 'makan'
}
/** Sunset: whatever was saved is shared out, and breaking the fast lifts the mood either way. Called for every stretch of time that passes. */
export function step(g: E.GameState, before: number) {
  if (g.stats.puasa !== 1) return; const d = E.day(g.minutes), h = (g.minutes - (d - 1) * E.DAY) / 60, h0 = (before - (d - 1) * E.DAY) / 60; if (!(h0 < MAGRIB && h >= MAGRIB)) return; const l = bekal(g); if (!suasana().pasar) { for (const w of l) delete g.stats['bekal:' + w.id]; return }
  if ((g.stats['buka:hari'] ?? 0) >= d) return; g.stats['buka:hari'] = d; for (const w of l.slice(0, 3)) { g.stats['bekal:' + w.id]--; if (!g.stats['bekal:' + w.id]) delete g.stats['bekal:' + w.id]; makan(g, w) }
  g.needs.mood = clamp(g.needs.mood + 8); g.needs.social = clamp(g.needs.social + 5); E.addXp(g, 6); E.toast(g, l.length ? `Waktunya berbuka dengan ${l.slice(0, 3).map(w => w.name.toLowerCase()).join(' dan ')}` : 'Waktunya berbuka. Makan dulu, ya', 'good')
}
