/** A plot of land of one's own behind the alley: put things down, push them about, use them, and grow a garden. */
import { sudahHujan } from './cuaca'
import { C, PROPS } from './content'
import * as E from './engine'
import { buildGrid, footprint, type Grid, type P2 } from './nav'
import type { Environment } from './schema'
export type Guna = 'duduk' | 'rebah' | 'ayun' | 'musik' | 'unggun' | 'baca' | 'olahraga' | 'bintang' | 'air' | 'main' | 'ngopi'
export interface Barang { id: string; prop: string; name: string; price: number; kel: 'santai' | 'main' | 'hias' | 'pagar' | 'pohon'; guna?: Guna; /** Where you sit or lie, in the thing's own space: x, z, and height for lying down. */ duduk?: [number, number, number?]; /** Light enough to carry. */ ringan?: boolean; trunk?: number; kembali?: boolean }
export const BARANG: Barang[] = [
  { id: 'kursi', prop: 'l_kursi', name: 'Kursi kayu', price: 35000, kel: 'santai', guna: 'duduk', duduk: [0, 0.02], ringan: true }, { id: 'meja', prop: 'l_meja', name: 'Meja papan', price: 60000, kel: 'santai' },
  { id: 'bangku', prop: 'bench_wood', name: 'Bangku taman', price: 75000, kel: 'santai', guna: 'duduk', duduk: [0, 0.02] }, { id: 'sofa', prop: 'l_sofa', name: 'Sofa kayu gelondong', price: 140000, kel: 'santai', guna: 'duduk', duduk: [0, 0.06] },
  { id: 'hammock', prop: 'hammock', name: 'Tempat tidur gantung', price: 160000, kel: 'santai', guna: 'rebah', duduk: [0, 0, 0.32] }, { id: 'tikar', prop: 'tikar', name: 'Tikar piknik', price: 30000, kel: 'santai', guna: 'rebah', duduk: [0, 0, -0.33] },
  { id: 'ayunan', prop: 'swing', name: 'Ayunan', price: 180000, kel: 'santai', guna: 'ayun', duduk: [0, 0.05] }, { id: 'tenda', prop: 'tenda', name: 'Tenda kemah', price: 190000, kel: 'hias' },
  { id: 'piano', prop: 'l_piano', name: 'Piano tegak', price: 450000, kel: 'main', guna: 'musik' }, { id: 'gitar', prop: 'l_gitar', name: 'Gitar di tunggul', price: 120000, kel: 'main', guna: 'musik' },
  { id: 'rak', prop: 'l_rak', name: 'Rak buku luar', price: 130000, kel: 'main', guna: 'baca' }, { id: 'unggun', prop: 'api_unggun', name: 'Api unggun', price: 70000, kel: 'main', guna: 'unggun' },
  { id: 'teropong', prop: 'teropong', name: 'Teropong bintang', price: 260000, kel: 'main', guna: 'bintang' }, { id: 'barbel', prop: 'l_barbel', name: 'Barbel dan matras', price: 90000, kel: 'main', guna: 'olahraga' },
  { id: 'kolam', prop: 'l_kolam', name: 'Kolam plastik', price: 110000, kel: 'main', guna: 'air' }, { id: 'bola', prop: 'bola_pantai', name: 'Bola', price: 15000, kel: 'main', guna: 'main', ringan: true }, { id: 'kopi', prop: 'l_kopi', name: 'Meja seduh kopi', price: 150000, kel: 'main', guna: 'ngopi' },
  { id: 'pagar', prop: 'l_pagar', name: 'Pagar gelondong', price: 12000, kel: 'pagar', ringan: true }, { id: 'pagar_putih', prop: 'fence_wood', name: 'Pagar panjang', price: 18000, kel: 'pagar' }, { id: 'semak', prop: 'hedge_planter', name: 'Semak kotak', price: 40000, kel: 'pagar' }, { id: 'batu', prop: 'l_pijakan', name: 'Batu pijakan', price: 8000, kel: 'pagar', ringan: true },
  { id: 'lampu', prop: 'lamp_lantern', name: 'Lampu lentera', price: 65000, kel: 'hias' }, { id: 'lampu_bulat', prop: 'lamp_globe', name: 'Lampu bulat', price: 60000, kel: 'hias' }, { id: 'tong', prop: 'l_tong', name: 'Tong besi', price: 25000, kel: 'hias', ringan: true }, { id: 'kotakpos', prop: 'mailbox_red', name: 'Kotak pos', price: 45000, kel: 'hias', ringan: true }, { id: 'kelinci', prop: 'topiary_bunny', name: 'Semak kelinci', price: 95000, kel: 'hias' }, { id: 'pot', prop: 'hydrangea', name: 'Pot hortensia', price: 35000, kel: 'hias', ringan: true }, { id: 'payung', prop: 'payung_pantai', name: 'Payung dan kursi pantai', price: 120000, kel: 'hias' }, { id: 'airmancur', prop: 'fountain', name: 'Air mancur', price: 600000, kel: 'hias' },
  { id: 'apel', prop: 'tree_apple', name: 'Pohon apel', price: 85000, kel: 'pohon', trunk: 0.34 }, { id: 'sakura', prop: 'tree_pink', name: 'Pohon bunga merah muda', price: 90000, kel: 'pohon', trunk: 0.34 }, { id: 'rindang', prop: 'tree_green', name: 'Pohon rindang', price: 70000, kel: 'pohon', trunk: 0.34 }, { id: 'cemara', prop: 'tree_pine', name: 'Cemara', price: 70000, kel: 'pohon', trunk: 0.3 }, { id: 'palem', prop: 'palm', name: 'Palem', price: 75000, kel: 'pohon', trunk: 0.22 }]
export const KEL: [Barang['kel'], string][] = [['santai', 'Bersantai'], ['main', 'Kegiatan'], ['pagar', 'Pagar'], ['hias', 'Hiasan'], ['pohon', 'Pohon']]
export const barang = (id: string) => BARANG.find(b => b.id === id)!
export interface Jenis { id: string; name: string; bibit: number; /** What a harvest brings in. 0 for flowers you keep. */ jual: number; warna: string; bentuk: 'tulip' | 'matahari' | 'lavender' | 'tomat' | 'cabai' | 'stroberi' }
export const TANAMAN: Jenis[] = [
  { id: 'tulip_merah', name: 'Tulip merah', bibit: 2000, jual: 3000, warna: '#e5533f', bentuk: 'tulip' }, { id: 'tulip_kuning', name: 'Tulip kuning', bibit: 2000, jual: 3000, warna: '#f6c33c', bentuk: 'tulip' }, { id: 'tulip_putih', name: 'Tulip putih', bibit: 2000, jual: 3000, warna: '#fff4e2', bentuk: 'tulip' },
  { id: 'matahari', name: 'Bunga matahari', bibit: 3000, jual: 5000, warna: '#f8b92e', bentuk: 'matahari' }, { id: 'lavender', name: 'Lavender', bibit: 3000, jual: 5000, warna: '#a88bd6', bentuk: 'lavender' },
  { id: 'tomat', name: 'Tomat', bibit: 4000, jual: 6000, warna: '#e84e3c', bentuk: 'tomat' }, { id: 'cabai', name: 'Cabai', bibit: 4000, jual: 7000, warna: '#d8352a', bentuk: 'cabai' }, { id: 'stroberi', name: 'Stroberi', bibit: 5000, jual: 8000, warna: '#ec4a5e', bentuk: 'stroberi' }]
export const tanaman = (id: string) => TANAMAN.find(t => t.id === id)!
export interface Taruh { b: string; x: number; z: number; r: number }
export interface Kebun { n: number; j: string; x: number; z: number; /** 0 sprout, 1 leaves, 2 bud, 3 ready. */ tahap: number; /** Day it was last watered. */ siram: number }
export interface Lahan { at: Record<string, Taruh>; tas: Record<string, number>; bibit: Record<string, number>; kebun: Kebun[]; panen: Record<string, number> }
export const PETAK = 30, CAP = 40000, MAKS = 70
const baru = (): Lahan => ({ at: {}, tas: { kursi: 1, meja: 1, pagar: 6 }, bibit: { tulip_merah: 3, tulip_kuning: 3, tomat: 2 }, kebun: [], panen: {} })
export const state = (g: E.GameState): Lahan => (g.lahan ??= baru())
/** A friend's plot while standing on it. Lives outside the save: nothing here is the player's own. */
export interface Kunjungan { code: string; name: string; lahan: Lahan }
let kunjungan: Kunjungan | null = null
export const bertamu = (k: Kunjungan | null) => { kunjungan = k }
export const tamu = (g: E.GameState): Kunjungan | null => (g.place === 'lahan' ? kunjungan : null)
/** What lies here now: one's own plot, or the friend's while visiting. Changes always go through `state`, which is only ever one's own. */
/** One's own, wherever one is, without making it exist. */
export const milik = (g: E.GameState): Lahan => g.lahan ?? baru()
export const lihat = (g: E.GameState): Lahan => tamu(g)?.lahan ?? g.lahan ?? baru()
/** The layout as it goes to the server: nothing but what stands where, and which plants are thirsty. */
export type Salinan = { at: [string, number, number, number, number][]; kebun: [string, number, number, number, number, 0 | 1][] }
export const salin = (g: E.GameState): Salinan | null => g.lahan ? { at: Object.entries(g.lahan.at).slice(0, MAKS).map(([k, t]) => [t.b, +k.split(':')[1] || 0, t.x, t.z, t.r]), kebun: g.lahan.kebun.slice(0, PETAK).map(p => [p.j, p.n, p.x, p.z, p.tahap, p.tahap < 3 && p.siram < E.day(g.minutes) ? 1 : 0]) } : null
export const salinSig = (g: E.GameState) => JSON.stringify([g.lahan?.at, g.lahan?.kebun, E.day(g.minutes)])
/** And back again. Whatever this version does not know is left out. */
export function terima(s: unknown, hari: number): Lahan {
  const d = s as Salinan, n = (v: unknown, m: number) => typeof v === 'number' && Math.abs(v) <= m, at: Lahan['at'] = {}, kebun: Kebun[] = []
  for (const t of Array.isArray(d?.at) ? d.at.slice(0, MAKS) : []) if (Array.isArray(t) && barang(t[0]) && n(t[2], 11) && n(t[3], 7.5)) at[`${t[0]}:${t[1]}`] = rapi({ b: t[0], x: t[2], z: t[3], r: +t[4] || 0 })
  for (const t of Array.isArray(d?.kebun) ? d.kebun.slice(0, PETAK) : []) if (Array.isArray(t) && tanaman(t[0]) && n(t[2], 11) && n(t[3], 7.5) && !kebun.some(p => p.n === t[1])) kebun.push({ j: t[0], n: t[1], x: t[2], z: t[3], tahap: Math.max(0, Math.min(3, Math.round(+t[4] || 0))), siram: t[5] ? 0 : hari })
  return { at, kebun, tas: {}, bibit: {}, panen: {} }
}
/** A guest waters the whole garden in one go. True the first time today, which is also when it does the guest good. */
export function siramTeman(g: E.GameState): boolean { const k = tamu(g); if (!k) return false; const d = E.day(g.minutes), c = `siram_teman:${k.code}:${d}`; k.lahan = { ...k.lahan, kebun: k.lahan.kebun.map(p => (p.tahap < 3 ? { ...p, siram: d } : p)) }; E.pass(g, 5); const baru1 = !g.claimed[c]; g.claimed[c] = true; if (baru1) { g.needs.mood = Math.min(100, g.needs.mood + 6); g.needs.social = Math.min(100, g.needs.social + 8); E.addXp(g, 5) } E.toast(g, `Seluruh kebun ${k.name} sudah kamu siram`, 'good'); E.update(g); return baru1 }
/** And what the owner finds: wet soil. */
export function disiram(g: E.GameState, siapa: string) { const L = g.lahan; if (!L?.kebun.length) return; const d = E.day(g.minutes); g.lahan = { ...L, kebun: L.kebun.map(p => (p.tahap < 3 ? { ...p, siram: d } : p)) }; E.toast(g, `${siapa} menyiram seluruh kebunmu`, 'good') }
export const sig = (g: E.GameState) => JSON.stringify([tamu(g)?.code, lihat(g).at, lihat(g).kebun, E.day(g.minutes)])
const dasar = () => C.environments.lahan
/** The place as it stands now. Own things carry `lepas`, so the scenery leaves drawing them to the plot. */
let memo: { s: string; e: Environment } | null = null
export function env(g: E.GameState, tanpa?: string): Environment { const at = lihat(g).at, k0 = tamu(g), s = (k0 ? k0.code + k0.name : '') + JSON.stringify(at) + (tanpa ?? ''); if (memo?.s === s) return memo.e; const e = { ...dasar(), ...(k0 ? { name: `Lahan ${k0.name}` } : {}), placements: [...dasar().placements, ...Object.entries(at).filter(([k]) => k !== tanpa).map(([, t]) => tempat(t))] }; memo = { s, e }; return e }
const tempat = (t: Taruh) => { const b = barang(t.b); return { prop: b.prop, x: t.x, z: t.z, r: t.r, lepas: true, ...(b.trunk ? { trunk: b.trunk } : {}), ...(datar(t.b) ? { collide: false } : {}) } as Environment['placements'][number] }
export const datar = (id: string) => id === 'tikar' || id === 'batu'
export const grid = (g: E.GameState, tanpa?: string): Grid => buildGrid(env(g, tanpa), {})
/** The box a thing covers, edges along the axes: turns are always quarter turns. */
export function kotak(id: string, t: { x: number; z: number; r: number }): [number, number, number, number] { const b = barang(id); if (b.trunk) return [t.x - 0.45, t.z - 0.45, t.x + 0.45, t.z + 0.45]; const [cx, cz, hx, hz] = footprint(b.prop, t.x, t.z, t.r), s = Math.abs(Math.round(Math.sin((t.r * Math.PI) / 180))); return s ? [cx - hz, cz - hx, cx + hz, cz + hx] : [cx - hx, cz - hz, cx + hx, cz + hz] }
const kena = (a: number[], b: number[], m = 0.01) => a[0] < b[2] - m && a[2] > b[0] + m && a[1] < b[3] - m && a[3] > b[1] + m
const bundar = (v: number) => Math.round(v * 20) / 20
export const rapi = (t: Taruh): Taruh => ({ ...t, x: bundar(t.x), z: bundar(t.z), r: ((Math.round(t.r / 90) * 90) % 360 + 360) % 360 })
/** Why it cannot stand there, or null. */
export function halang(g: E.GameState, key: string, t: Taruh): string | null {
  const [W, D] = dasar().size, k = kotak(t.b, t), L = lihat(g); if (k[0] < -W / 2 + 0.1 || k[2] > W / 2 - 0.1 || k[1] < -D / 2 + 0.1 || k[3] > D / 2 - 0.1) return 'Sudah di batas lahan'
  const s = dasar().spots.find(x => x.exit)!; if (kena(k, [s.at[0] - 0.9, s.at[1] - 0.8, s.at[0] + 0.9, s.at[1] + 0.8])) return 'Menghalangi jalan masuk'
  for (const p of dasar().placements) { if (p.collide === false || !p.prop) continue; const [cx, cz, hx, hz, a] = footprint(p.prop, p.x, p.z, p.r, p.trunk), q = Math.abs(Math.sin(a)) > 0.7; if (kena(k, q ? [cx - hz, cz - hx, cx + hz, cz + hx] : [cx - hx, cz - hz, cx + hx, cz + hz])) return 'Terhalang' }
  for (const [n, o] of Object.entries(L.at)) if (n !== key && !datar(o.b) && !datar(t.b) && kena(k, kotak(o.b, o))) return `Terhalang ${barang(o.b).name.toLowerCase()}`
  if (!datar(t.b) || t.b === 'batu') for (const p of L.kebun) if (kena(k, [p.x - 0.2, p.z - 0.2, p.x + 0.2, p.z + 0.2])) return 'Ada tanaman di situ'
  return null
}
export function pindah(g: E.GameState, key: string, t: Taruh): boolean { const q = rapi(t); if (tamu(g) || !(key in state(g).at) || halang(g, key, q)) return false; g.lahan = { ...state(g), at: { ...state(g).at, [key]: q } }; return true }
/** Out of the bag and onto the ground near this point, turned to face the player. */
export function taruh(g: E.GameState, id: string, dekat: P2, arah: number): string | null {
  const L = state(g); if (tamu(g) || !(L.tas[id] > 0) || Object.keys(L.at).length >= MAKS) return null; const key = `${id}:${g.counter}`, r = Math.round(arah / 90) * 90
  for (let ring = 0; ring <= 12; ring++) for (let a = 0; a < (ring ? 16 : 1); a++) { const t = rapi({ b: id, x: dekat[0] + Math.sin(a * 0.3927) * ring * 0.25, z: dekat[1] + Math.cos(a * 0.3927) * ring * 0.25, r }); if (halang(g, key, t)) continue; g.counter++; g.lahan = { ...L, tas: { ...L.tas, [id]: L.tas[id] - 1 }, at: { ...L.at, [key]: t } }; return key } return null
}
export function simpan(g: E.GameState, key: string): boolean { const L = state(g), t = L.at[key]; if (!t || tamu(g)) return false; const at = { ...L.at }; delete at[key]; g.lahan = { ...L, at, tas: { ...L.tas, [t.b]: (L.tas[t.b] ?? 0) + 1 } }; return true }
export function beli(g: E.GameState, id: string): boolean { const b = barang(id); if (!b || !E.ledger(g, `lahan:${id}:${g.counter++}`, b.name, -b.price)) return false; const L = state(g); g.lahan = { ...L, tas: { ...L.tas, [id]: (L.tas[id] ?? 0) + 1 } }; return true }
export function beliBibit(g: E.GameState, id: string, n = 1): boolean { const t = tanaman(id); if (!t || !E.ledger(g, `bibit:${id}:${g.counter++}`, `Bibit ${t.name.toLowerCase()}`, -t.bibit * n)) return false; const L = state(g); g.lahan = { ...L, bibit: { ...L.bibit, [id]: (L.bibit[id] ?? 0) + n } }; return true }
export const jualHarga = (id: string) => Math.round((barang(id).price * 0.5) / 1000) * 1000
export function jual(g: E.GameState, id: string): boolean { const L = state(g); if (!(L.tas[id] > 0)) return false; g.lahan = { ...L, tas: { ...L.tas, [id]: L.tas[id] - 1 } }; E.ledger(g, `jual_lahan:${id}:${g.counter++}`, `Jual ${barang(id).name}`, jualHarga(id)); return true }
// ------------------------------------------------------------ the garden
export const bisaGali = (g: E.GameState, x: number, z: number): string | null => { const L = lihat(g), q = [x - 0.2, z - 0.2, x + 0.2, z + 0.2], [W, D] = dasar().size; if (L.kebun.length >= PETAK) return `Kebunmu sudah penuh, ${PETAK} tanaman`; if (Math.abs(x) > W / 2 - 0.5 || Math.abs(z) > D / 2 - 0.5) return 'Terlalu di pinggir'; if (L.kebun.some(p => Math.hypot(p.x - x, p.z - z) < 0.44)) return 'Terlalu dekat tanaman lain'; if (Object.values(L.at).some(t => kena(q, kotak(t.b, t)))) return 'Terhalang barang'; for (const p of dasar().placements) if (p.prop && p.collide !== false) { const [cx, cz, hx, hz] = footprint(p.prop, p.x, p.z, p.r, p.trunk), m = Math.max(hx, hz); if (Math.hypot(cx - x, cz - z) < Math.min(m, 0.5) + 0.2) return 'Terhalang' } const s = dasar().spots.find(k => k.exit)!; return Math.hypot(s.at[0] - x, s.at[1] - z) < 0.9 ? 'Ini jalan masuk' : null }
/** Plants line up by themselves, so a row is a row. */
export const baris = (x: number, z: number): P2 => [Math.round(x / 0.5) * 0.5, Math.round(z / 0.5) * 0.5]
export function tanam(g: E.GameState, id: string, x: number, z: number): boolean { const L = state(g); if (tamu(g) || !(L.bibit[id] > 0) || bisaGali(g, x, z)) return false; g.lahan = { ...L, bibit: { ...L.bibit, [id]: L.bibit[id] - 1 }, kebun: [...L.kebun, { n: g.counter++, j: id, x, z, tahap: 0, siram: 0 }] }; g.needs.energy = Math.max(3, g.needs.energy - (0.6) / E.kuat(g)); E.pass(g, 4); g.stats.tanam = (g.stats.tanam ?? 0) + 1; return true }
export const haus = (g: E.GameState, p: Kebun) => p.tahap < 3 && p.siram < E.day(g.minutes) && !sudahHujan(g)
/** Everything within reach gets water at once. */
export function siram(g: E.GameState, x: number, z: number): number { if (tamu(g)) return 0; const L = state(g), d = E.day(g.minutes); let n = 0; const kebun = L.kebun.map(p => (Math.hypot(p.x - x, p.z - z) < 1.25 && haus(g, p) ? (n++, { ...p, siram: d }) : p)); if (n) { g.lahan = { ...L, kebun }; E.pass(g, 2) } return n }
export function petik(g: E.GameState, n: number): Jenis | null {
  const L = state(g), p = L.kebun.find(q => q.n === n); if (!p || p.tahap < 3 || tamu(g)) return null; const t = tanaman(p.j), buah = ['tomat', 'cabai', 'stroberi'].includes(t.bentuk); g.lahan = { ...L, kebun: buah ? L.kebun.map(q => (q === p ? { ...q, tahap: 1, siram: 0 } : q)) : L.kebun.filter(q => q !== p), panen: { ...L.panen, [t.id]: (L.panen[t.id] ?? 0) + 1 } }; g.stats.petik = (g.stats.petik ?? 0) + 1; E.pass(g, 2); return t
}
export const nilaiPanen = (g: E.GameState) => Object.entries(lihat(g).panen).reduce((s, [k, n]) => s + tanaman(k).jual * n, 0)
/** Sold to the neighbours, up to what they can use in a day. The rest stays in the basket. */
export function jualPanen(g: E.GameState): number { const L = state(g), k = `panen:${E.day(g.minutes)}`, sudah = g.stats.panen_hari === E.day(g.minutes) ? g.stats.panen_laku ?? 0 : 0; let w = 0; const panen = { ...L.panen }; for (const id of Object.keys(panen)) while (panen[id] > 0 && sudah + w + tanaman(id).jual <= CAP) { panen[id]--; w += tanaman(id).jual } if (!w) return 0; g.lahan = { ...L, panen }; g.stats.panen_hari = E.day(g.minutes); g.stats.panen_laku = sudah + w; E.ledger(g, `${k}:${g.counter++}`, 'Hasil kebun', w); return w }
export function cabut(g: E.GameState, n: number) { const L = state(g); g.lahan = { ...L, kebun: L.kebun.filter(p => p.n !== n) } }
/** Overnight: whatever had water yesterday, from the can or from the rain, grows one step. Nothing ever dies. */
export function newDay(g: E.GameState, hujan = false) { if (!('kabar_lahan' in g.flags) && E.day(g.minutes) >= 2) { E.setFlag(g, 'kabar_lahan'); E.message(g, E.kosHouse(g).mom.name, 'Di ujung gang ada lahan kosong punya keluarga. Pakai saja, daripada cuma ditumbuhi rumput. Lihat di aplikasi Lahanku, ya.') } const L = g.lahan; if (!L?.kebun.length) return; const kemarin = E.day(g.minutes) - 1; g.lahan = { ...L, kebun: L.kebun.map(p => (p.tahap < 3 && (hujan || p.siram >= kemarin) ? { ...p, tahap: p.tahap + 1 } : p)) } }
// ------------------------------------------------------------ using things
const HASIL: Record<Guna, { menit: number; mood?: number; energy?: number; social?: number; skill?: [string, number]; kata: string }> = {
  duduk: { menit: 10, mood: 4, energy: 3, kata: 'Duduk di lahan sendiri rasanya beda' }, rebah: { menit: 20, mood: 6, energy: 8, kata: 'Badan jadi enteng' }, ayun: { menit: 10, mood: 8, kata: 'Ayunan tidak mengenal umur' }, musik: { menit: 15, mood: 9, kata: 'Satu lagu, dua tetangga ikut bersenandung' }, unggun: { menit: 20, mood: 7, energy: 3, kata: 'Hangat. Jagungnya belum ada, tapi hangat' }, baca: { menit: 25, mood: 3, skill: ['menulis', 5], kata: 'Dapat satu kalimat bagus buat caption' },
  olahraga: { menit: 20, mood: 4, energy: -6, kata: 'Keringatan, tapi puas' }, bintang: { menit: 15, mood: 10, kata: 'Langit sedang ramai malam ini' }, air: { menit: 15, mood: 8, kata: 'Basah sampai lutut, bahagia sampai telinga' }, main: { menit: 5, mood: 4, energy: -1, kata: 'Bolanya hampir masuk kebun tetangga' }, ngopi: { menit: 10, mood: 4, energy: 7, kata: 'Kopi seduhan sendiri, pahitnya pas' } }
export function pakai(g: E.GameState, guna: Guna) { const h = HASIL[guna], k = `pakai:${guna}:${E.day(g.minutes)}`, baru1 = !g.claimed[k], f = baru1 ? 1 : 0.35; g.claimed[k] = true; E.pass(g, h.menit); for (const q of ['mood', 'energy', 'social'] as const) if (h[q]) g.needs[q] = Math.max(3, Math.min(100, g.needs[q] + h[q]! * (h[q]! > 0 ? f : 1))); if (baru1) { if (h.skill) E.addSkill(g, h.skill[0], h.skill[1]); E.addXp(g, 3); E.toast(g, h.kata, 'good') } E.update(g) }
/** One wish a night. */
export function harapan(g: E.GameState): boolean { const k = `harapan:${E.day(g.minutes)}`; if (g.claimed[k]) return false; g.claimed[k] = true; g.needs.mood = Math.min(100, g.needs.mood + 8); E.addXp(g, 5); E.toast(g, 'Harapanmu sudah dititipkan ke bintang', 'good'); return true }
export const malam = (g: E.GameState) => E.hour(g.minutes) >= 19 || E.hour(g.minutes) < 4.5
export const tinggi = (id: string) => PROPS[barang(id).prop][4]
