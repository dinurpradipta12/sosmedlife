/** Films to stream on the laptop. Cheaper than the cinema, so the effect is smaller and only the first one a day counts in full. */
import * as E from './engine'
import * as W from './rintangan'
export interface Film { id: string; name: string; jenis: string; note: string; mood: number; social: number; energy: number; after: string }
export const FILM: Film[] = [
  { id: 'kucing', name: 'Oren dan Ikan Terakhir', jenis: 'Kartun', note: 'Seekor kucing, satu ikan, dan nenek yang selalu tahu.', mood: 14, social: 2, energy: 2, after: 'Kamu jadi ingin mengelus Oyen.' },
  { id: 'berkas', name: 'Final Banget 7', jenis: 'Horor komedi', note: 'File revisi yang tidak mau dihapus.', mood: 11, social: 2, energy: 3, after: 'Kamu mengganti nama tiga file sebelum tidur.' },
  { id: 'hujan', name: 'Payung Berdua', jenis: 'Romantis', note: 'Dua orang asing dan satu halte.', mood: 13, social: 6, energy: 0, after: 'Hujan jadi terdengar lebih merdu.' },
  { id: 'laut', name: 'Tetangga di Bawah Laut', jenis: 'Dokumenter', note: 'Tenang, biru, dan sedikit lucu.', mood: 10, social: 1, energy: 6, after: 'Kepalamu terasa lebih ringan.' }]
export const MENIT = 45, KUOTA = 6
export const penuh = (g: E.GameState) => g.stats['film:hari'] !== E.day(g.minutes)
export const bisa = (g: E.GameState) => W.online(g)
export const mulai = (g: E.GameState) => W.spend(g, KUOTA)
export function selesai(g: E.GameState, id: string, makan: boolean) {
  const f = FILM.find(x => x.id === id)!, k = penuh(g) ? 1 : 0.35, first = !g.stats['film:' + id], c = (v: number) => Math.max(0, Math.min(100, v)); g.stats['film:hari'] = E.day(g.minutes); g.stats['film:' + id] = 1; E.pass(g, MENIT)
  g.needs.mood = c(g.needs.mood + f.mood * k + (makan ? 4 : 0)); g.needs.social = c(g.needs.social + f.social * k); g.needs.energy = c(g.needs.energy + f.energy * k); if (first) E.addXp(g, 4); E.toast(g, makan ? 'Makan sambil nonton memang paling pas. ' + f.after : f.after, 'good'); E.update(g)
}
