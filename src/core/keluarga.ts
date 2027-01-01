/** Love and family, entirely optional. The stories live in cerita/keluarga.txt; this keeps track of where a relationship stands, what a shared week costs, and who is home when. */
import { C } from './content'
import * as E from './engine'
import * as U from './rumah'
import * as W from './rintangan'
export type Siapa = 'kirana' | 'satria'
export interface Keluarga { siapa: Siapa; tahap: 'pacar' | 'tunangan' | 'nikah'; sejak: number; /** Minute of the last real moment together. */ temu: number; /** The wedding: where and on which day. */ pesta?: { di: 'taman' | 'pantai'; hari: number }; nikah?: number; /** Day the child arrives or arrived. */ anak?: { hari: number; cara: 'lahir' | 'adopsi'; ada?: boolean } }
export const SIAPA: Siapa[] = ['kirana', 'satria'], ANAK = 'senja', nama = (id: string) => C.npcs.find(n => n.id === id)!.name
export const CINCIN = 1200000, PESTA = { taman: { name: 'Sederhana di Taman Danau', price: 1500000, note: 'Tikar, lampu kecil, dan orang-orang terdekat' }, pantai: { name: 'Meriah di Pantai Arunika', price: 5500000, note: 'Musik, meja panjang, dan satu gang diundang' } } as const
const dekat = (g: E.GameState, id: string) => g.npcs[id]?.rel ?? 0, pulang = (g: E.GameState) => U.serumah(g)
export const ada = (g: E.GameState) => !!g.keluarga?.anak?.ada
/** Follows the choices made in the stories. */
export function step(g: E.GameState) {
  const k = g.keluarga
  if (!k) { const s = SIAPA.find(x => `pacar_${x}` in g.flags); if (s) { g.keluarga = { siapa: s, tahap: 'pacar', sejak: E.day(g.minutes), temu: g.minutes }; E.reward(g, { key: 'keluarga', kind: 'badge', icon: 'heart', label: 'Jadian', name: nama(s), note: 'Lihat aplikasi Keluarga di ponsel' }) } return }
  if (k.pesta && k.tahap === 'tunangan') { const ok = g.place === k.pesta.di && E.day(g.minutes) === k.pesta.hari; const w = W.state(g), h = E.hour(g.minutes); if (ok && h >= 8 && h < 18 && !w.ask && !w.game && !('sah' in g.flags)) w.ask = 'nikah_' + k.siapa }
  if (k.tahap === 'tunangan' && 'sah' in g.flags) { k.tahap = 'nikah'; k.nikah = E.day(g.minutes); k.temu = g.minutes; E.reward(g, { key: 'nikah', kind: 'badge', icon: 'cincin', label: 'Menikah', name: nama(k.siapa), note: pulang(g) ? `${nama(k.siapa)} pindah ke rumahmu` : 'Kalian tinggal serumah begitu kamu punya rumah sendiri' }) }
  if (k.tahap === 'nikah' && !k.anak && ('anak_lahir' in g.flags || 'anak_adopsi' in g.flags)) { const cara = 'anak_lahir' in g.flags ? 'lahir' : 'adopsi'; k.anak = { hari: E.day(g.minutes) + (cara === 'lahir' ? 9 : 5), cara } }
}
/** A talk or a shared story counts as time together. */
export function bertemu(g: E.GameState, npc: string) { if (g.keluarga?.siapa === npc) g.keluarga.temu = g.minutes }
// ---------------------------------------------------------------- what the player can start
export type Ajak = 'makan' | 'hadiah' | 'main'
export const AJAK: Record<Ajak, { name: string; note: string; price: number; icon: string }> = { makan: { name: 'Makan malam berdua', note: 'Jam 16 sampai 21, 90 menit', price: 70000, icon: 'hunger' }, hadiah: { name: 'Beri hadiah kecil', note: 'Bunga, buku, atau martabak. Tiap 2 hari', price: 40000, icon: 'heart' }, main: { name: 'Main bareng Senja', note: 'Sekali sehari, 45 menit', price: 0, icon: 'star' } }
export function bisa(g: E.GameState, a: Ajak): string | null {
  const k = g.keluarga, d = E.day(g.minutes), h = E.hour(g.minutes); if (!k) return 'Belum ada yang diajak'
  if (a === 'makan' && (h < 16 || h >= 21)) return 'Restorannya enak kalau sore, jam 16 sampai 21'; if (a === 'main' && !('anak_besar' in g.flags)) return 'Senja masih terlalu kecil'; if (a === 'main' && (!pulang(g) || g.place !== 'room' || h < 13 || h >= 20)) return 'Senja di rumah jam 13 sampai 20'
  if (a === 'hadiah' ? d < (g.stats.hadiah ?? -9) + 2 : g.claimed[`ajak:${a}:${d}`]) return a === 'hadiah' ? 'Beri jeda dua hari, biar tetap kejutan' : 'Hari ini sudah'; return g.money < AJAK[a].price ? 'Saldo kurang' : null
}
export function ajak(g: E.GameState, a: Ajak): boolean {
  if (bisa(g, a)) return false; const k = g.keluarga!, d = E.day(g.minutes), up = (n: string, v: number) => { g.needs[n] = Math.min(100, g.needs[n] + v) }; if (AJAK[a].price && !E.ledger(g, `ajak:${a}:${d}`, AJAK[a].name, -AJAK[a].price)) return false
  g.claimed[`ajak:${a}:${d}`] = true; if (a === 'makan') { up('hunger', 40); up('mood', 14); up('social', 18); E.addRel(g, k.siapa, 5); E.pass(g, 90) } else if (a === 'hadiah') { g.stats.hadiah = d; up('mood', 5); E.addRel(g, k.siapa, 4); E.message(g, nama(k.siapa), 'Ini buat aku? Hari ini bukan hari apa-apa, lho. Justru itu aku suka.') } else { up('mood', 12); up('social', 12); E.addRel(g, ANAK, 4); E.pass(g, 45) }
  if (a !== 'main') k.temu = g.minutes; E.update(g); return true
}
export const bisaLamar = (g: E.GameState): string | null => { const k = g.keluarga; return !k || k.tahap !== 'pacar' || 'tunangan' in g.flags ? 'Belum waktunya' : dekat(g, k.siapa) < 72 ? `Kedekatan ${Math.round(dekat(g, k.siapa))} dari 72` : E.day(g.minutes) < k.sejak + 7 ? 'Jalani dulu, paling tidak seminggu' : !('kenal_keluarga_' + k.siapa in g.flags) ? 'Temui dulu keluarganya lewat obrolan kalian' : g.money < CINCIN ? `Cincinnya ${E.rupiah(CINCIN)}` : null }
/** Buys the ring; the question itself is asked in a scene. */
export function lamar(g: E.GameState): boolean { if (bisaLamar(g) || !E.ledger(g, 'cincin', 'Cincin', -CINCIN)) return false; W.state(g).ask = 'lamar_' + g.keluarga!.siapa; E.update(g); return true }
export function siapkan(g: E.GameState, di: 'taman' | 'pantai'): boolean { const k = g.keluarga; if (!k || !('tunangan' in g.flags) || k.pesta || !E.ledger(g, 'pesta', `Pernikahan, ${PESTA[di].name.toLowerCase()}`, -PESTA[di].price)) return false; k.tahap = 'tunangan'; k.pesta = { di, hari: E.day(g.minutes) + 3 }; E.message(g, nama(k.siapa), `Tiga hari lagi, di ${C.environments[di].name}, jam 9 sampai 17. Jangan telat. Serius.`); E.update(g); return true }
export const bisaAnak = (g: E.GameState): string | null => { const k = g.keluarga; return k?.tahap !== 'nikah' ? 'Belum menikah' : k.anak ? 'Sudah' : !pulang(g) ? 'Kalian butuh rumah sendiri dulu' : !U.punya(g, 'anak') ? 'Siapkan kamar anak lewat Renovasi' : E.day(g.minutes) < (k.nikah ?? 0) + 5 ? 'Nikmati dulu hari-hari pertama berdua' : null }
export function bicara(g: E.GameState): boolean { if (bisaAnak(g)) return false; W.state(g).ask = 'anak_' + g.keluarga!.siapa; E.update(g); return true }
/** Ends it, kindly. Only before the wedding. */
export function putus(g: E.GameState): boolean { const k = g.keluarga; if (!k || k.tahap === 'nikah' || k.pesta) return false; delete g.flags['pacar_' + k.siapa]; delete g.flags.punya_pacar; delete g.flags.tunangan; E.setFlag(g, 'mantan_' + k.siapa); g.npcs[k.siapa].rel = Math.min(g.npcs[k.siapa].rel, 30); g.needs.mood = Math.max(10, g.needs.mood - 12); g.keluarga = undefined; E.message(g, nama(k.siapa), 'Terima kasih sudah jujur. Aku butuh waktu sebentar, tapi kita tetap tetangga, ya.'); E.update(g); return true }
// ---------------------------------------------------------------- days together
export function newDay(g: E.GameState) {
  const k = g.keluarga; if (!k) return; const d = E.day(g.minutes), P = nama(k.siapa)
  if (k.pesta && k.tahap === 'tunangan') { if (d === k.pesta.hari) E.message(g, P, `Hari ini! Aku sudah di ${C.environments[k.pesta.di].name}. Ibumu juga. Ibumu dari jam enam.`); else if (d > k.pesta.hari) { k.pesta.hari = d + 1; E.addRel(g, k.siapa, -8); E.message(g, P, 'Kamu nggak datang. Aku bilang ke semua orang ada urusan mendadak. Besok lusa kita coba lagi. Datang, ya.') } }
  const jauh = (g.minutes - k.temu) / E.DAY; if (jauh >= 4 && Math.floor(jauh) % 2 === 0) { E.addRel(g, k.siapa, -3); E.message(g, P, k.tahap === 'nikah' ? 'Kita serumah, tapi rasanya aku ketemu laptopmu lebih sering daripada kamu.' : 'Masih hidup? Aku kangen. Sudah berapa hari ini.') }
  if (k.tahap === 'nikah') {
    if (pulang(g)) g.needs.mood = Math.min(100, g.needs.mood + 3)
    if ((d - (k.nikah ?? d)) % 7 === 0 && d > (k.nikah ?? d)) { const n = pulang(g) ? 1 : 0.5; E.ledger(g, `keluarga:masuk:${d}`, `Bagian ${P} untuk rumah`, Math.round(260000 * n), P); E.ledger(g, `keluarga:belanja:${d}`, ada(g) ? 'Belanja mingguan dan kebutuhan Senja' : 'Belanja mingguan berdua', -(ada(g) ? 290000 : 170000)) }
    const a = k.anak; if (a && !a.ada && d >= a.hari) { a.ada = true; E.setFlag(g, 'senja_datang'); if (a.cara === 'adopsi') E.setFlag(g, 'anak_besar'); E.reward(g, { key: 'anak', kind: 'badge', icon: 'star', label: 'Selamat datang', name: 'Senja', note: 'Keluarga kecilmu bertambah satu' }); E.message(g, 'Ibu', 'Cucu Ibu! Dika sekarang minta dipanggil Om. Umurnya dua belas.') }
    if (a?.ada && a.cara === 'lahir' && !('anak_besar' in g.flags) && d >= a.hari + 10) { E.setFlag(g, 'anak_besar'); E.message(g, P, 'Kamu lihat? Senja lari. Kemarin masih tidur di boks. Kok cepat sekali, ya.') }
  }
}
// ---------------------------------------------------------------- who is where
type Slot = { from: number; to: number; place: string | null; spot?: string; act: string }
const di = (place: string | null, spot?: string, act = 'idle'): Slot => ({ from: 0, to: 24, place, ...(spot ? { spot } : {}), act })
/** Where family members are when life together changes their day. Undefined leaves the ordinary schedule in charge. */
export function jadwal(g: E.GameState, id: string): Slot | undefined {
  const k = g.keluarga, h = E.hour(g.minutes), rumah = pulang(g), tamu = (id === 'ibu' || id === 'dika') && rumah && (g.rumah?.tamu ?? 0) > g.minutes
  if (k?.pesta && k.tahap === 'tunangan' && E.day(g.minutes) === k.pesta.hari && h >= 8 && h < 18) { const i = [k.siapa, 'ibu', 'dika', 'raka', 'laras'].indexOf(id); if (i >= 0) return di(k.pesta.di, (k.pesta.di === 'taman' ? ['lane2', 'lane1', 'play1', 'bush', 'bench1'] : ['v8', 'v1', 'v2', 'v3', 'v5'])[i]) }
  if (tamu) return h >= 6 && h < 21 ? di('room', id === 'ibu' ? 'tamu1' : 'tamu2', id === 'dika' && h > 14 ? 'phone' : 'idle') : di(null)
  if (id === ANAK) { if (!ada(g) || !('anak_besar' in g.flags) || !rumah) return di(null); return h >= 6 && h < 7.5 ? di('room', 'anak') : h >= 13 && h < 15.5 ? di('room', 'anak') : h >= 15.5 && h < 17 ? di('gang', 'play1') : h >= 17 && h < 20 ? di('room', 'anak') : di(null) }
  if (k?.tahap === 'nikah' && id === k.siapa && rumah) { const libur = E.weekday(g.minutes) >= 5; if (h >= 5.5 && h < 8) return di('room', 'pasangan'); if (libur && h >= 8 && h < 15) return di('room', 'pasangan'); if (h >= 17 && h < 22) return di('room', 'pasangan', h > 20 ? 'phone' : 'idle'); if (h >= 22 || h < 5.5) return di(null) }
}
