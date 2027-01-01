/** A house of one's own: buying it, paying it off, and growing it one petak at a time. A petak is a square of 2.4 by 2.4; the first six hold the open main room, the rest are the player's to fill. */
import { C } from './content'
import * as E from './engine'
import * as R from './room'
import { rule } from './segel'
import type { KosPlan, Spot } from './schema'
export type Isi = 'utama' | 'halaman' | 'taman' | 'mandi' | 'kerja' | 'keluarga' | 'anak' | 'dapur' | 'garasi' | 'baca' | 'tamu'
export interface Petak { k: Isi; /** Floor colour from the paint list, when it differs from the usual one. */ l?: string }
export interface Kredit { cara: 'bank' | 'syariah'; /** What is still owed. For syariah this includes the agreed margin. */ sisa: number; margin: number; cicil: number; kali: number; ke: number; /** Instalments missed so far. */ telat: number; geser: number; /** Day of the next instalment. */ hari: number }
export interface Rumah { id: string; cols: number; rows: number; petak: Record<string, Petak>; nilai: number; jadi: boolean; /** Day the builders are done. */ siap?: number; kredit?: Kredit; dinding: 'lis' | 'bata' | 'kayu'; lantai: KosPlan['pattern']; /** Ibu and Dika stay until this minute. */ tamu?: number }
export type House = (typeof C.kos.houses)[number]
export const S = 2.4, MAKS = { cols: 5, rows: 3 } as const
const k5 = (n: number) => Math.round(n / 5000) * 5000
// ---------------------------------------------------------------- what is for sale
export interface Jual { id: string; name: string; tag: string; desc: string; price: number; level: number; cols: number; rows: number; petak: Record<string, Isi>; jadi: boolean; bangun?: number; dinding: Rumah['dinding']; lantai: Rumah['lantai'] }
export const PASAR: Jual[] = [
  { id: 'griya', name: 'Griya Arunika', tag: 'Siap huni, pas untuk mulai', desc: 'Rumah mungil di ujung jalan Arunika. Kamar mandinya di dalam, dan ada satu petak halaman untuk dikembangkan.', price: 9800000, level: 10, cols: 4, rows: 2, petak: { '3,0': 'mandi' }, jadi: true, dinding: 'lis', lantai: 'tegel' },
  { id: 'kavling', name: 'Kavling Arunika', tag: 'Tanah kosong paling luas', desc: 'Lima belas petak tanah. Rumahnya kamu bangun sendiri, jadi bentuknya sesukamu.', price: 6400000, level: 10, cols: 5, rows: 3, petak: {}, jadi: false, bangun: 5200000, dinding: 'bata', lantai: 'semen' },
  { id: 'cluster', name: 'Cluster Nayanika', tag: 'Lega dan lengkap', desc: 'Dua belas petak dengan ruang keluarga, carport, dan taman depan. Tetangganya ramah, satpamnya lebih ramah lagi.', price: 16800000, level: 14, cols: 4, rows: 3, petak: { '3,0': 'mandi', '3,1': 'keluarga', '0,2': 'garasi', '1,2': 'taman' }, jadi: true, dinding: 'kayu', lantai: 'herring' }]
export const TENOR = [8, 16, 24] as const, DP = 0.2, BUNGA = 0.006, MARGIN: Record<number, number> = { 8: 0.04, 16: 0.07, 24: 0.1 }, BATAS = 0.4, SITA = 4
export const pasar = (id: string) => PASAR.find(p => p.id === id)!
// ---------------------------------------------------------------- rooms
export interface Ruang { k: Isi; name: string; price: number; desc: string; icon: string; luar?: boolean; banyak?: boolean; pattern: string; color: string }
export const RUANG: Ruang[] = [
  { k: 'halaman', name: 'Halaman', price: 0, desc: 'Rumput dan pagar. Kosongkan petak ini.', icon: 'daun', luar: true, banyak: true, pattern: 'rumput', color: '#a9cf7f' },
  { k: 'taman', name: 'Taman', price: 350000, desc: 'Bunga dan bangku. Bangun tidur lebih segar.', icon: 'daun', luar: true, pattern: 'rumput', color: '#9cc873' },
  { k: 'garasi', name: 'Carport', price: 600000, desc: 'Tempat kendaraan. Servis lebih murah 25%.', icon: 'mobil', luar: true, pattern: 'semen', color: '#cfc8bf' },
  { k: 'utama', name: 'Perluas ruang utama', price: 900000, desc: 'Sekat dibongkar, ruang utamamu makin luas.', icon: 'sofa', banyak: true, pattern: '', color: '' },
  { k: 'mandi', name: 'Kamar mandi', price: 750000, desc: 'Mandi kapan saja, tidur sedikit lebih pulas.', icon: 'mandi', pattern: 'tegel', color: '#bcdcd9' },
  { k: 'dapur', name: 'Dapur besar', price: 950000, desc: 'Masak besar sekali sehari. Kenyang dan senang.', icon: 'hunger', pattern: 'tegel', color: '#f0d3a2' },
  { k: 'keluarga', name: 'Ruang keluarga', price: 900000, desc: 'Sofa dan TV. Suasana hati naik tiap pagi.', icon: 'sofa', pattern: 'herring', color: '#dcae7f' },
  { k: 'kerja', name: 'Ruang kerja', price: 1200000, desc: 'Kerja 5% lebih cepat.', icon: 'task', pattern: 'papan', color: '#c99a6c' },
  { k: 'baca', name: 'Ruang baca', price: 700000, desc: 'Baca sekali sehari untuk sedikit XP.', icon: 'learn', pattern: 'papan', color: '#b98560' },
  { k: 'tamu', name: 'Kamar tamu', price: 800000, desc: 'Undang Ibu dan Dika menginap dua hari.', icon: 'heart', pattern: 'papan', color: '#dfc3a2' },
  { k: 'anak', name: 'Kamar anak', price: 900000, desc: 'Ruang kecil yang penuh rencana.', icon: 'star', pattern: 'herring', color: '#f0cdb4' }]
export const ruang = (k: Isi) => RUANG.find(r => r.k === k)!
export const DINDING = [['lis', 'Lis kayu', 0], ['bata', 'Bata tepi', 450000], ['kayu', 'Panel kayu', 700000]] as const
export const LANTAI = [['semen', 'Semen', 0], ['papan', 'Papan kayu', 400000], ['tegel', 'Tegel motif', 450000], ['herring', 'Kayu herringbone', 650000], ['terazo', 'Terazo', 750000]] as const
/** Column 0 is the east side, where the front door is; row 0 is the north side. */
export const inti = (c: number, r: number) => c < 3 && r < 2
export const isiOf = (h: Pick<Rumah, 'petak'>, c: number, r: number): Isi => inti(c, r) ? 'utama' : h.petak[`${c},${r}`]?.k ?? 'halaman'
export const punya = (g: E.GameState, k: Isi) => !!g.rumah?.jadi && Object.values(g.rumah.petak).some(p => p.k === k)
export const serumah = (g: E.GameState) => g.kos.id === 'rumah' && !!g.rumah?.jadi
// ---------------------------------------------------------------- the floor plan
type Bagian = [prop: string, x: number, z: number, r?: number, flat?: boolean]
/** Each room as seen with its back wall to the north. Nothing stands in the middle of a side, where a doorway may be. */
const ISI: Partial<Record<Isi, { tata: Bagian[]; spot?: [label: string, act: string, x: number, z: number] }>> = {
  mandi: { tata: [['r_kloset', -0.72, -0.84], ['r_wastafel', 0, -1.0], ['r_shower', 0.76, -0.8]], spot: ['Kamar mandi', 'mandi', 0, -0.2] },
  dapur: { tata: [['r_dapur', -0.28, -0.88], ['f_fridge', 0.84, -0.86]], spot: ['Dapur besar', 'masak', -0.28, -0.1] },
  keluarga: { tata: [['rug_batik', 0, 0.2, 0, true], ['f_sofa', 0, -0.72], ['r_tv', 0.84, 0.9, 200]], spot: ['Ruang keluarga', 'nonton', 0, 0.05] },
  kerja: { tata: [['desk_wide', -0.28, -0.84], ['f_archshelf', 0.72, -0.98], ['monstera', -0.9, 0.9]], spot: ['Ruang kerja', 'rencana', -0.28, 0] },
  baca: { tata: [['f_archshelf', -0.62, -0.98], ['f_archshelf', 0.34, -0.98], ['f_beanbag', 0.76, 0.76, 210]], spot: ['Ruang baca', 'baca', -0.1, -0.1] },
  tamu: { tata: [['bed', 0, -0.62, 90], ['pot_plants', -0.84, 0.92]], spot: ['Kamar tamu', 'undang', 0, 0.3] },
  anak: { tata: [['rug', 0, 0.1, 0, true], ['r_ranjang', -0.42, -0.72, 90], ['r_mainan', 0.74, -0.86]], spot: ['Kamar anak', 'anak', 0.1, 0.1] },
  garasi: { tata: [['r_rak_alat', 0, -1.04]], spot: ['Carport', 'garasi', 0, 0.75] },
  taman: { tata: [['bench_wood', 0, -0.8], ['tulips', 0.9, 0.9], ['hydrangea', -0.9, 0.9]], spot: ['Taman rumah', 'santai', 0, 0.05] }
}
/** Every model a room may bring, for the footprint check. */
export const PROP_RUMAH = () => [...new Set(Object.values(ISI).flatMap(t => t!.tata.map(q => q[0])))]
const DIR = { n: [0, -1, 0], w: [1, 0, 90], s: [0, 1, 180], e: [-1, 0, -90] } as const
type Arah = keyof typeof DIR
const luar = (k: Isi) => k === 'halaman' || k === 'taman' || k === 'garasi', grup = (k: Isi) => (luar(k) ? 'luar' : k)
export interface Denah { plan: KosPlan; spots: Spot[] }
/** Turns the petak into walls, doorways, floors, furniture and things to do. */
export function denah(h: Rumah, o: { kendaraan?: string | null; bayi?: boolean } = {}): KosPlan {
  const W = h.cols * S, D = h.rows * S, cx = (c: number) => W / 2 - (c + 0.5) * S, cz = (r: number) => -D / 2 + (r + 0.5) * S, at = (c: number, r: number) => isiOf(h, c, r), key = (c: number, r: number) => c * 10 + r, ok = (c: number, r: number) => c >= 0 && r >= 0 && c < h.cols && r < h.rows
  // doorways: one way into every room, found by walking outwards from the main room. A carport is only walked through when there is no other way
  const buka = new Set<string>(), seen = new Set<number>(), side = (c: number, r: number, d: Arah) => { const [dc, dr] = DIR[d], a = key(c, r), b = key(c + dc, r + dr); return a < b ? `${a}-${b}` : `${b}-${a}` }
  for (const last of [false, true]) { const q: [number, number][] = last ? [...Array(h.cols * h.rows)].map((_, i) => [i % h.cols, Math.floor(i / h.cols)] as [number, number]).filter(([c, r]) => seen.has(key(c, r))) : [[0, 1]]; if (!last) seen.add(key(0, 1))
    // everything joined to the same open space first, then through one doorway at a time
    while (q.length) { const [c, r] = q.shift()!; if (!last && at(c, r) === 'garasi') continue; for (const same of [true, false]) for (const d of ['n', 'e', 's', 'w'] as Arah[]) { const [dc, dr] = DIR[d], c2 = c + dc, r2 = r + dr; if (!ok(c2, r2) || seen.has(key(c2, r2)) || (grup(at(c2, r2)) === grup(at(c, r))) !== same) continue; seen.add(key(c2, r2)); if (same) q.unshift([c2, r2]); else { buka.add(side(c, r, d)); q.push([c2, r2]) } } } }
  const sekat: NonNullable<KosPlan['petak']>['sekat'] = [], wall = (ax: 'x' | 'z', p: number, m: number, open: boolean) => { if (!open) sekat.push({ ax, at: p, a: m - S / 2, b: m + S / 2 }); else sekat.push({ ax, at: p, a: m - S / 2, b: m - 0.5 }, { ax, at: p, a: m + 0.5, b: m + S / 2 }) }
  for (let c = 0; c < h.cols; c++) for (let r = 0; r < h.rows; r++) { if (ok(c + 1, r) && grup(at(c, r)) !== grup(at(c + 1, r))) wall('x', W / 2 - (c + 1) * S, cz(r), buka.has(side(c, r, 'w'))); if (ok(c, r + 1) && grup(at(c, r)) !== grup(at(c, r + 1))) wall('z', -D / 2 + (r + 1) * S, cx(c), buka.has(side(c, r, 's'))) }
  const pagar: NonNullable<KosPlan['petak']>['pagar'] = [], rooms: NonNullable<KosPlan['petak']>['rooms'] = [], extra: KosPlan['extra'] = [], spots: Spot[] = [], windows: KosPlan['windows'] = [['n', W / 2 - 3.72, 1.42], ['n', W / 2 - 5.25, 1.42], ['e', -D / 2 + 1.2, 1.42]], n3 = (v: number) => Math.round(v * 1000) / 1000
  for (let c = 0; c < h.cols; c++) for (let r = 0; r < h.rows; r++) {
    const k = at(c, r), x = cx(c), z = cz(r); if (luar(k)) { if (r === 0) pagar.push({ side: 'n', a: x - S / 2, b: x + S / 2 }); if (r === h.rows - 1) pagar.push({ side: 's', a: x - S / 2, b: x + S / 2 }); if (c === 0) pagar.push({ side: 'e', a: z - S / 2, b: z + S / 2 }); if (c === h.cols - 1) pagar.push({ side: 'w', a: z - S / 2, b: z + S / 2 }) } else if (!inti(c, r)) { if (r === 0) windows.push(['n', x, 1.42]); if (c === 0) windows.push(['e', z, 1.42]) }
    if (k === 'utama') continue; const m = ruang(k), l = h.petak[`${c},${r}`]?.l, col = l ? C.decor.floors.find(f => f.id === l)?.color : undefined; rooms.push({ rect: [x - S / 2, z - S / 2, x + S / 2, z + S / 2], kind: k, name: m.name, pattern: m.pattern, color: col ?? m.color })
    const t = ISI[k]; if (!t) continue
    const back = (['n', 'w', 's', 'e'] as Arah[]).find(d => { const [dc, dr] = DIR[d]; return !ok(c + dc, r + dr) || (grup(at(c + dc, r + dr)) !== grup(k) && !buka.has(side(c, r, d))) }) ?? (['n', 'w', 's', 'e'] as Arah[]).find(d => !buka.has(side(c, r, d))) ?? 'n', a = DIR[back][2], co = Math.round(Math.cos((a * Math.PI) / 180)), si = Math.round(Math.sin((a * Math.PI) / 180)), go = (lx: number, lz: number) => [n3(x + lx * co + lz * si), n3(z - lx * si + lz * co)] as const
    const mobil = o.kendaraan && /^mobil/.test(o.kendaraan), tata: Bagian[] = k === 'garasi' ? [...(mobil ? [] : t.tata), ...(o.kendaraan ? [[o.kendaraan, 0, mobil ? -0.52 : -0.5] as Bagian] : [])] : k === 'anak' && o.bayi ? t.tata.map(q => (q[0] === 'r_ranjang' ? ['r_boks', q[1], q[2], 90] as Bagian : q)) : t.tata
    for (const [prop, lx, lz, rr = 0, flat] of tata) { const [px, pz] = go(lx, lz); extra.push({ prop, x: px, z: pz, r: rr + a, ...(flat ? { collide: false } : {}) }) }
    if (t.spot) { const [label, act, lx, lz] = t.spot, [sx, sz] = go(lx, lz), [hx, hz] = go(k === 'garasi' ? 0 : lx, -0.75), flip = a % 180 !== 0; spots.push({ id: 'r_' + k, label, hit: [hx, 0.6, hz, flip ? 0.9 : 1.5, 1.2, flip ? 1.5 : 0.9], at: [sx, sz], face: 180 + a, actions: [act] }) }
  }
  const E0 = W / 2, N0 = -D / 2, x = (v: number) => n3(E0 - v), z = (v: number) => n3(N0 + v)
  return { size: [W, D], yaw: -32, floor: '#d8a877', pattern: h.lantai, walls: h.dinding, next: false, door: ['e', z(3.6)], windows, place: { bed: [x(5.25), z(1.06), 0], desk: [x(3.72), z(0.33), 0], wardrobe: [x(2.4), z(0.27), 0], shelf: [x(1.5), z(0.16), 0], kitchen: [x(0.28), z(1.2), -90], dispenser: [x(0.2), z(2.1), -90], poster: ['n', x(2.4), 1.72] }, extra, spots, petak: { rooms, sekat, pagar } }
}
const sigOf = (h: Rumah, v: string | null, b: boolean) => JSON.stringify([h.cols, h.rows, h.petak, h.dinding, h.lantai, v, b])
let memo: { k: string; h: House } | null = null
/** The player's own house in the same shape as a boarding house, so every rule for rooms works here too. */
export function house(g: E.GameState): House {
  const h = g.rumah!, u = g.garasi?.list.find(x => x.n === g.garasi!.pakai), v = u ? PROP[u.id] ?? null : null, bayi = !!g.keluarga?.anak && !('anak_besar' in g.flags), k = sigOf(h, v, bayi); if (memo?.k === k) return memo.h
  const has = (q: Isi) => Object.values(h.petak).some(p => p.k === q), p = pasar(h.id)
  const hh = { id: 'rumah', name: 'Rumahku', tag: p.name, desc: p.desc, rent: 0, mom: { name: 'Bu Laksmi', look: 'rt_laksmi', voice: 300 }, wall: '#f4e6cf', house: 'player_house', pros: [], cons: [], effect: { sleep: 0.1 + (has('mandi') ? 0.03 : 0), speed: 0.06 + (has('kerja') ? 0.05 : 0), mood: 5 + (has('taman') ? 2 : 0) + (has('keluarga') ? 2 : 0) }, greet: 'Selamat datang di Arunika! Saya Bu Laksmi, ketua RT di sini. Akhirnya rumah ini ada yang punya.', after: 'Ronda malam Jumat, arisan minggu pertama. Selebihnya, nikmati rumahmu sendiri.', plan: denah(h, { kendaraan: v, bayi }) } as House
  memo = { k, h: hh }; return hh
}
/** A short name for this exact layout: rooms and backdrops are kept per layout. */
export const kunci = (g: E.GameState) => { const k = (house(g), memo!.k); let a = 7; for (let i = 0; i < k.length; i++) a = (Math.imul(a, 31) + k.charCodeAt(i)) | 0; return 'rumah:' + (a >>> 0).toString(36) }
/** The model that stands in the carport. */
export const PROP: Record<string, string> = { sepeda: 'sepeda_ku', motor_tua: 'motor_tua', motor_matic: 'motor_matic', mobil_kecil: 'mobil_kecil', mobil_keluarga: 'mobil_keluarga' }
// ---------------------------------------------------------------- money
/** Average income per week over the last two weeks: work only, not sales or presents. */
export function penghasilan(g: E.GameState): number { const from = g.minutes - 14 * E.DAY, weeks = Math.max(1, Math.min(2, g.minutes / E.DAY / 7)); return Math.round(g.ledger.reduce((a, l) => a + (l.amount > 0 && l.at >= from && !/^(start|sell:|deposit|modal|ibu|jual|rumah|owe|sita)/.test(l.key) ? l.amount : 0), 0) / weeks) }
export interface Tawaran { dp: number; cicil: number; total: number; pokok: number; margin: number; butuh: number; why: string | null }
export function tawaran(g: E.GameState, id: string, cara: 'tunai' | 'bank' | 'syariah', n: number): Tawaran {
  const p = pasar(id), umum = g.rumah ? 'Kamu sudah punya rumah. Jual dulu yang lama' : g.level < p.level ? `Terbuka di level ${p.level}` : (g.stats.debt ?? 0) > 0 ? 'Lunasi dulu tunggakan sewa kos' : null
  if (cara === 'tunai') return { dp: p.price, cicil: 0, total: p.price, pokok: 0, margin: 0, butuh: 0, why: umum ?? (g.money < p.price ? `Kurang ${E.rupiah(p.price - g.money)}` : null) }
  const dp = k5(p.price * DP), pokok = p.price - dp, margin = cara === 'syariah' ? k5(pokok * MARGIN[n]) : 0, cicil = cara === 'syariah' ? Math.ceil((pokok + margin) / n / 1000) * 1000 : Math.ceil((pokok * BUNGA) / (1 - (1 + BUNGA) ** -n) / 1000) * 1000, butuh = Math.ceil(cicil / BATAS / 5000) * 5000, inc = penghasilan(g)
  return { dp, cicil, total: cara === 'syariah' ? dp + pokok + margin : dp + cicil * n, pokok, margin, butuh, why: umum ?? (inc < butuh ? `Butuh penghasilan ${E.rupiah(butuh)} per minggu, kamu ${E.rupiah(inc)}` : g.money < dp ? `DP kurang ${E.rupiah(dp - g.money)}` : null) }
}
export function beli(g: E.GameState, id: string, cara: 'tunai' | 'bank' | 'syariah', n: number): boolean {
  const t = tawaran(g, id, cara, n), p = pasar(id); if (t.why || !E.ledger(g, `rumah:${g.counter++}`, cara === 'tunai' ? p.name : `DP ${p.name}`, -t.dp)) return false
  g.rumah = { id, cols: p.cols, rows: p.rows, petak: Object.fromEntries(Object.entries(p.petak).map(([k, v]) => [k, { k: v }])), nilai: p.price, jadi: p.jadi, dinding: p.dinding, lantai: p.lantai, ...(cara === 'tunai' ? {} : { kredit: { cara, sisa: t.pokok + t.margin, margin: t.margin, cicil: t.cicil, kali: n, ke: 0, telat: 0, geser: 0, hari: E.day(g.minutes) + 7 } }) }
  E.setFlag(g, 'punya_rumah'); g.needs.mood = Math.min(100, g.needs.mood + 20); E.reward(g, { key: 'rumah', kind: 'badge', icon: 'kunci', label: p.jadi ? 'Kunci rumah sendiri' : 'Tanah milik sendiri', name: p.name, note: p.jadi ? 'Pindahannya dari aplikasi Properti' : 'Bangun rumahnya dari aplikasi Properti' }); E.message(g, 'Ibu', p.jadi ? 'Rumah? RUMAH? Ibu harus duduk dulu. Dika, sini, baca ini!' : 'Tanah itu dijaga, ya. Patoknya difoto semua. Ibu bangga sekali.'); E.update(g); return true
}
export function bangun(g: E.GameState): boolean { const h = g.rumah, p = h && pasar(h.id); if (!h || h.jadi || h.siap || !p?.bangun || !E.ledger(g, `rumah_bangun:${g.counter++}`, 'Bangun rumah', -p.bangun)) return false; h.siap = E.day(g.minutes) + 3; h.nilai += p.bangun; h.petak['3,0'] = { k: 'mandi' }; E.message(g, 'Mandor Galang', 'Siap, Bos. Fondasi besok, tiga hari lagi kuncinya saya antar.'); E.update(g); return true }
/** What leaving the loan early costs. Bank: what is left. Syariah: the rest of the price, with part of the margin given back. */
export const lunas = (k: Kredit) => k.cara === 'bank' ? k.sisa : Math.max(0, k.sisa - k5(k.margin * (Math.max(0, k.kali - k.ke) / k.kali) * 0.4))
function setor(g: E.GameState): boolean {
  const h = g.rumah!, k = h.kredit!, bunga = k.cara === 'bank' ? Math.round(k.sisa * BUNGA) : 0, n = Math.min(k.cicil, k.sisa + bunga); if (!E.ledger(g, `cicilan:${g.counter++}`, k.cara === 'bank' ? 'Cicilan KPR' : 'Cicilan KPR syariah', -n)) return false
  k.sisa = Math.max(0, k.sisa + bunga - n); k.ke++; if (k.sisa <= 0) tutup(g); return true
}
function tutup(g: E.GameState) { delete g.rumah!.kredit; E.setFlag(g, 'kpr_lunas'); E.reward(g, { key: 'lunas', kind: 'badge', icon: 'kunci', label: 'Lunas!', name: 'Rumah ini milikmu sepenuhnya', note: 'Sertifikatnya sudah di tanganmu' }) }
/** Pays one missed instalment. */
export function susul(g: E.GameState): boolean { const k = g.rumah?.kredit; if (!k || k.telat < 1 || !setor(g)) return false; if (g.rumah?.kredit) g.rumah.kredit.telat--; E.update(g); return true }
export function pelunasan(g: E.GameState): boolean { const k = g.rumah?.kredit; if (!k || !E.ledger(g, `cicilan:${g.counter++}`, 'Pelunasan rumah', -lunas(k))) return false; tutup(g); E.update(g); return true }
/** Asking for relief: a missed instalment moves to the end of the loan. Twice per loan, and only when something is overdue. */
export function keringanan(g: E.GameState): boolean { const k = g.rumah?.kredit; if (!k || k.telat < 1 || k.geser >= 2) return false; k.geser++; k.telat--; E.message(g, k.cara === 'bank' ? 'Bank Nayanika' : 'Bank Nayanika Syariah', 'Permohonan keringananmu disetujui. Satu cicilan dipindah ke belakang.'); E.update(g); return true }
export function newDay(g: E.GameState) {
  const h = g.rumah; if (!h) return; const d = E.day(g.minutes), k = h.kredit
  if (h.siap && !h.jadi && d >= h.siap) { h.jadi = true; h.siap = undefined; E.reward(g, { key: 'rumah_jadi', kind: 'badge', icon: 'kunci', label: 'Rumahmu selesai', name: pasar(h.id).name, note: 'Pindahannya dari aplikasi Properti' }); E.message(g, 'Mandor Galang', 'Beres, Bos! Catnya masih bau sedikit, jendelanya dibuka dulu.') }
  if (!k) return; const bank = k.cara === 'bank' ? 'Bank Nayanika' : 'Bank Nayanika Syariah'
  if (k.telat > 0 && g.money >= k.cicil + 50000 && setor(g)) { if (!h.kredit) return; k.telat--; E.toast(g, 'Tunggakan satu cicilan rumah terbayar') }
  if (d === k.hari - 1 && g.money < k.cicil) E.message(g, bank, `Besok cicilan ${E.rupiah(k.cicil)} jatuh tempo. Saldomu belum cukup.`)
  if (d < k.hari) return; k.hari += 7; if (setor(g)) return
  k.telat++; if (k.cara === 'bank') k.sisa += k5(k.cicil * 0.05)
  if (k.telat >= SITA) { sita(g); return }
  E.message(g, bank, k.telat === 1 ? `Cicilan minggu ini belum masuk.${k.cara === 'bank' ? ' Ada denda 5%.' : ' Tidak ada denda, tapi tetap dicatat.'} Kalau berat, ajukan keringanan dari aplikasi Properti.` : `Sudah ${k.telat} cicilan menunggak. Di cicilan ke-${SITA}, rumahnya kami lelang. Ayo cari jalan keluar bareng.`)
}
/** The last resort after four missed instalments. Nobody goes home to the village for it: the rest of the value comes back and the cheapest room is waiting. */
function sita(g: E.GameState) {
  const h = g.rumah!, back = Math.max(0, k5(h.nilai * 0.8 - h.kredit!.sisa)), here = g.kos.id === 'rumah'; g.rumah = undefined; delete g.flags.punya_rumah
  if (back) { rule(g, () => { g.money += back }); g.ledger.push({ key: `sita:${g.counter++}`, label: 'Sisa hasil lelang rumah', amount: back, at: g.minutes }) }
  if (here) { const deal = E.kosPrice('melati', 'standar', 'minggu'); g.kos = { id: 'melati', room: 'standar', rent: deal.pay, every: deal.days, from: E.day(g.minutes) }; R.arrange(g, false); if (g.place === 'room') g.place = 'gang' }
  g.needs.mood = Math.max(8, g.needs.mood - 25); E.message(g, 'Bank Nayanika', `Rumahnya sudah dilelang.${back ? ` Sisa hasilnya ${E.rupiah(back)} masuk ke saldomu.` : ''}`); E.message(g, 'Ibu', 'Rumah bisa dicari lagi, Nak. Kamu cuma satu. Makan dulu, baru mikir.')
}
export const jualan = (g: E.GameState) => k5(g.rumah!.nilai * 0.92 - (g.rumah!.kredit ? lunas(g.rumah!.kredit) : 0))
export function lepas(g: E.GameState): number | null { if (!g.rumah || g.kos.id === 'rumah' || g.rumah.siap) return null; const n = jualan(g); if (n < 0) return null; E.ledger(g, `jual_rumah:${g.counter++}`, `Jual ${pasar(g.rumah.id).name}`, n); g.rumah = undefined; delete g.flags.punya_rumah; E.update(g); return n }
// ---------------------------------------------------------------- moving in
export const angkut = (g: E.GameState, n: number) => k5(40000 + n * 5000)
export function tempati(g: E.GameState, pieces: number): number | null {
  if (!g.rumah?.jadi || g.kos.id === 'rumah' || (g.stats.debt ?? 0) > 0) return null; const was = E.kosHouse(g), n = g.counter++, back = g.kos.deposit ?? 0, today = E.day(g.minutes); if (!E.ledger(g, `pindah_angkut:${n}`, 'Ongkos angkut barang', -angkut(g, pieces))) return null
  if (back) { rule(g, () => { g.money += back }); g.ledger.push({ key: `deposit_balik:${n}`, label: `Deposit ${was.name} kembali`, amount: back, at: g.minutes }) }
  for (const k of Object.keys(g.claimed)) if (k.startsWith('$rent:') && +k.slice(6) > today) delete g.claimed[k]
  g.kos = { id: 'rumah', room: 'standar', rent: 0, every: 7, from: today }; const wait = R.arrange(g, false); g.stats.pindah = (g.stats.pindah ?? 0) + 1; E.pass(g, 150); g.place = 'room'; if (g.garasi) g.garasi.di = 'room'; g.needs.mood = Math.min(100, g.needs.mood + 20)
  const first = !('rumah_ditempati' in g.flags); E.setFlag(g, 'rumah_ditempati'); if (first) g.rumah.tamu = g.minutes + 2 * E.DAY
  E.reward(g, { key: 'pindah', kind: 'badge', icon: 'home', label: 'Pindah selesai', name: 'Rumahku', note: wait ? `${wait} barang menunggu di gudang Tata kamar` : first ? 'Ibu dan Dika menginap dua hari' : 'Semua barang sudah ditata' }); E.update(g); return wait
}
/** Put out of the boarding house while there is a home of one's own: the boxes simply go there. */
export function mengungsi(g: E.GameState) { const was = E.kosHouse(g).name, bayar = Math.min(g.money, g.stats.debt ?? 0); if (bayar) E.ledger(g, `debt:${g.counter++}`, `Sisa sewa ${was}`, -bayar); g.stats.debt = 0; g.kos = { id: 'rumah', room: 'standar', rent: 0, every: 7, from: E.day(g.minutes) }; R.arrange(g, false); if (g.place === 'room') g.place = 'gang'; E.setFlag(g, 'rumah_ditempati'); E.toast(g, `Batas bayar ${was} lewat. Barangmu diangkut ke rumahmu sendiri`, 'warn'); E.update(g) }
// ---------------------------------------------------------------- renovation
/** Everything stays where it was on the map of the house, also when the plot grows on the far side. */
function geser(g: E.GameState, dx: number, dz: number) { if (g.kos.id !== 'rumah') return; for (const p of Object.values(g.room.at)) { p.x += p.wall === 'w' ? -dx : p.wall === 'e' ? dx : dx; p.z += p.wall === 's' ? -dz : dz } }
const ulang = (g: E.GameState) => (g.kos.id === 'rumah' ? R.arrange(g) : 0)
/** Tries a change; takes it back when it would leave a room nobody can walk to. */
function coba(g: E.GameState, f: (h: Rumah) => void): string | null { const was = g.rumah!, next: Rumah = { ...was, petak: { ...was.petak } }; f(next); g.rumah = next; const why = R.buntu(house(g)); if (why) g.rumah = was; return why }
export const hargaLahan = (h: Rumah, arah: 'cols' | 'rows') => (arah === 'cols' ? h.rows : h.cols) * 600000
export function tambahLahan(g: E.GameState, arah: 'cols' | 'rows'): boolean { const h = g.rumah; if (!h?.jadi || h[arah] >= MAKS[arah]) return false; const c = hargaLahan(h, arah); if (!E.ledger(g, `rumah_lahan:${g.counter++}`, `Beli ${arah === 'cols' ? h.rows : h.cols} petak tanah`, -c)) return false; g.rumah = { ...h, [arah]: h[arah] + 1, nilai: h.nilai + c }; geser(g, arah === 'cols' ? S / 2 : 0, arah === 'rows' ? -S / 2 : 0); ulang(g); E.update(g); return true }
export function halang(g: E.GameState, c: number, r: number, k: Isi): string | null { const h = g.rumah; if (!h?.jadi) return 'Rumahnya belum jadi'; if (inti(c, r)) return 'Ini ruang utama'; const now = isiOf(h, c, r), m = ruang(k); if (now === k) return 'Sudah terpasang di sini'; if (!m.banyak && punya(g, k)) return 'Sudah ada di petak lain'; if (now === 'anak' && g.keluarga?.anak) return 'Kamar ini dipakai Senja'; return g.money < m.price ? `Kurang ${E.rupiah(m.price - g.money)}` : null }
/** Builds a room on one petak. Returns a reason when it cannot be done. */
export function renovasi(g: E.GameState, c: number, r: number, k: Isi): string | null {
  const no = halang(g, c, r, k); if (no) return no; const m = ruang(k), was = g.rumah!, why = coba(g, h => { if (k === 'halaman') delete h.petak[`${c},${r}`]; else h.petak[`${c},${r}`] = { k } }); if (why) return why
  if (m.price && !E.ledger(g, `renovasi:${g.counter++}`, m.name, -m.price)) { g.rumah = was; return 'Saldo kurang' } g.rumah!.nilai += Math.round(m.price * 0.7); const wait = ulang(g); E.pass(g, 60); g.stats.renovasi = (g.stats.renovasi ?? 0) + 1; if (m.price) E.reward(g, { key: 'renovasi', kind: 'badge', icon: m.icon, label: 'Renovasi selesai', name: m.name, note: wait ? `${wait} barang pindah ke gudang` : m.desc }); E.update(g); return null
}
export function lantai(g: E.GameState, c: number, r: number, id: string): boolean { const p = C.decor.floors.find(f => f.id === id)!, h = g.rumah!, k = `${c},${r}`, q = h.petak[k]; if (!q || q.l === id || !E.ledger(g, `renovasi:${g.counter++}`, `Lantai ${p.name}`, -Math.max(20000, k5(p.price / 2)))) return false; g.rumah = { ...h, petak: { ...h.petak, [k]: { ...q, l: id } } }; E.update(g); return true }
export function gaya(g: E.GameState, part: 'dinding' | 'lantai', id: string): boolean { const h = g.rumah!, p = (part === 'dinding' ? DINDING : LANTAI).find(x => x[0] === id)!, had = `gaya:${part}:${id}`; if (h[part] === id) return false; if (p[2] && !g.claimed[had]) { if (!E.ledger(g, `renovasi:${g.counter++}`, p[1], -p[2])) return false; g.claimed[had] = true } g.claimed[`gaya:${part}:${h[part]}`] = true; g.rumah = { ...h, [part]: id }; E.update(g); return true }
// ---------------------------------------------------------------- what the rooms are for
/** Each room has one good moment a day. */
export function pakai(g: E.GameState, act: string): boolean {
  const k = `ruang:${act}:${E.day(g.minutes)}`, first = !g.claimed[k], up = (n: string, v: number) => { g.needs[n] = Math.min(100, g.needs[n] + v) }
  if (act === 'masak') { if (!first || !E.ledger(g, `masak:${E.day(g.minutes)}`, 'Belanja masak besar', -25000)) return false; up('hunger', 50); up('mood', 7); E.pass(g, 45) }
  else if (act === 'undang') { if (!g.rumah || g.minutes < (g.stats.undang ?? -1e9) + 14 * E.DAY) return false; g.rumah.tamu = g.minutes + 2 * E.DAY; g.stats.undang = g.minutes; E.message(g, 'Ibu', 'Ibu berangkat besok pagi? Jangan. Sekarang saja. Dika sudah pakai sepatu.') }
  else { up('mood', first ? 9 : 3); if (act === 'nonton') up('energy', first ? 5 : 1); if (first && (act === 'baca' || act === 'rencana')) E.addXp(g, 8); E.pass(g, act === 'nonton' ? 45 : 30) }
  g.claimed[k] = true; E.update(g); return true
}
