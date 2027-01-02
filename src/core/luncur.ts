/** Riding: one small model of rolling, slopes, jumping, rails and falling, for the skateboard and the roller skates, in any place. No rendering here. */
import type { Environment } from './schema'
export type Jenis = 'papan' | 'roda'
export interface Trik { id: string; nama: string; poin: number; lama: number }
type Arah = 'diam' | 'maju' | 'kiri' | 'kanan' | 'mundur'
export const TRIK: Record<Jenis, Record<Arah, Trik>> = {
  papan: { maju: { id: 'flip', nama: 'Kickflip', poin: 100, lama: 0.42 }, kiri: { id: 'heel', nama: 'Heelflip', poin: 110, lama: 0.42 }, kanan: { id: 'shove', nama: 'Shove-it', poin: 90, lama: 0.36 }, diam: { id: 'tre', nama: 'Tre flip', poin: 180, lama: 0.54 }, mundur: { id: 'grab', nama: 'Indy grab', poin: 130, lama: 0.48 } },
  roda: { maju: { id: 'grab', nama: 'Grab', poin: 90, lama: 0.4 }, kiri: { id: 'putar', nama: 'Putar kiri 360', poin: 160, lama: 0.52 }, kanan: { id: 'putar2', nama: 'Putar kanan 360', poin: 160, lama: 0.52 }, diam: { id: 'split', nama: 'Lompat split', poin: 120, lama: 0.42 }, mundur: { id: 'salto', nama: 'Salto belakang', poin: 320, lama: 0.66 } } }
export interface Kejadian { k: 'lompat' | 'darat' | 'mendarat' | 'rel' | 'terbang' | 'jatuh' | 'bentur' | 'kombo' | 'dorong'; nama?: string; poin?: number; n?: number }
export interface Rel { a: [number, number]; b: [number, number]; y: number }
export interface Arena { H: (x: number, z: number) => number; bebas: (x: number, z: number) => boolean; rel: Rel[]; /** 1 on dry ground, less when wet. */ cengkeram: number }
export interface Luncur {
  x: number; z: number; y: number; /** Speed along the ground. */ u: number; dir: number; /** Which way the rider looks, easing after the direction. */ rot: number; udara: boolean; vx: number; vz: number; vy: number; lamaUdara: number; pipa: boolean; s: number; /** How hard it leans into the turn. */ miring: number
  trik: { t: Trik; k: number } | null; rel: { r: Rel; t: number; v: number; lama: number } | null; jatuh: number; dorong: number; input: number; mendarat: number
  kombo: { nama: string[]; poin: number; sisa: number }; skor: number; kejadian: Kejadian[]
}
export const baru = (x: number, z: number, rot: number, y = 0): Luncur => ({ x, z, y, u: 0, dir: rot, rot, udara: false, vx: 0, vz: 0, vy: 0, lamaUdara: 0, pipa: false, s: 0, miring: 0, trik: null, rel: null, jatuh: 0, dorong: 0, input: 0, mendarat: 0, kombo: { nama: [], poin: 0, sisa: 0 }, skor: 0, kejadian: [] })
const G = 7.2, GU = 8.2, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), cl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export const MAKS: Record<Jenis, number> = { papan: 5.3, roda: 4.9 }
/** Points land in the running combo; the same trick twice is worth half. */
function nilai(s: Luncur, nama: string, poin: number) { const k = s.kombo; k.poin += Math.round(poin * (k.nama.includes(nama) ? 0.5 : 1)); k.nama.push(nama); k.sisa = 1.7 }
export const kali = (s: Luncur) => Math.max(1, new Set(s.kombo.nama).size)
function terbang(s: Luncur, vx: number, vz: number, vy: number, pipa = false) { s.udara = true; s.vx = vx; s.vz = vz; s.vy = vy; s.lamaUdara = 0; s.pipa = pipa; s.trik = null }
function jatuhlah(s: Luncur, waktu: number) { s.jatuh = waktu; s.trik = null; s.rel = null; s.udara = false; s.u = Math.min(s.u, 2.4); s.kombo = { nama: [], poin: 0, sisa: 0 }; s.kejadian.push({ k: 'jatuh' }) }
const lereng = (w: Arena, x: number, z: number, a: number, e = 0.05) => (w.H(x + Math.sin(a) * e, z + Math.cos(a) * e) - w.H(x, z)) / e
/** `ix`/`iz` is where the stick points in the world, `lama` how long a fall takes. */
export function langkah(s: Luncur, j: Jenis, i: { ix: number; iz: number; lompat: boolean; trik: boolean }, w: Arena, dt: number, lama = 1.7) {
  s.kejadian = []; for (let sisa = Math.min(dt, 0.1), n = 0; sisa > 1e-5; n++) { const h = Math.min(sisa, 0.0125); sisa -= h; maju(s, j, { ...i, lompat: i.lompat && !n, trik: i.trik && !n }, w, h, lama) }
}
function maju(s: Luncur, j: Jenis, i: { ix: number; iz: number; lompat: boolean; trik: boolean }, w: Arena, dt: number, lama: number) {
  const mag = Math.min(1, Math.hypot(i.ix, i.iz)), ingin = mag > 0.15 ? Math.atan2(i.ix, i.iz) : null; s.input = mag; s.mendarat = Math.max(0, s.mendarat - dt * 4)
  if (s.jatuh > 0) { s.jatuh -= dt; s.u = Math.max(0, s.u - 4 * dt); const nx = s.x + Math.sin(s.dir) * s.u * dt, nz = s.z + Math.cos(s.dir) * s.u * dt; if (w.bebas(nx, nz) && Math.abs(w.H(nx, nz) - s.y) < 0.1) { s.x = nx; s.z = nz } else s.u = 0; s.y = Math.max(w.H(s.x, s.z), s.y - 5 * dt); return }
  if (s.rel) { relkan(s, i, dt); return }
  if (s.udara) { udara(s, j, i, ingin, w, dt, lama); return }
  // ---- rolling
  const a = s.dir, sl = cl(-lereng(w, s.x, s.z, a + Math.PI, 0.03), -2.4, 2.4), sisi = cl((w.H(s.x + Math.cos(a) * 0.05, s.z - Math.sin(a) * 0.05) - w.H(s.x - Math.cos(a) * 0.05, s.z + Math.sin(a) * 0.05)) / 0.1, -2.4, 2.4), datar = Math.abs(sl) < 0.3 && Math.abs(sisi) < 0.3, cos = 1 / Math.sqrt(1 + sl * sl), dulu = s.dir; s.s = sl
  if (s.kombo.nama.length && (s.kombo.sisa -= dt) <= 0) { const n = kali(s), p = s.kombo.poin * n; s.skor += p; s.kejadian.push({ k: 'kombo', poin: p, n }); s.kombo = { nama: [], poin: 0, sisa: 0 } }
  s.u -= G * sl * cos * dt
  if (ingin !== null) { const d = wrap(ingin - s.dir); if (s.u < 0.7 && datar) s.dir += d * Math.min(1, dt * 10); else if (Math.abs(d) > 2.3 && datar) { s.u = Math.max(0, s.u - 7 * w.cengkeram * dt) } else s.dir += cl(d, -1, 1) * (j === 'roda' ? 4.8 : 3.7) * (1.2 - 0.45 * Math.min(1, s.u / MAKS[j])) * (datar ? 1 : 0.55) * w.cengkeram * dt * (Math.abs(d) < 0.25 ? 2 : 1)
    if (datar && Math.abs(d) < 2.3 && s.u < MAKS[j] * mag) { s.u += (s.u < 2 ? 5 : 3.1) * dt; s.dorong += dt; if (s.dorong > (j === 'papan' ? 0.85 : 0.6)) { s.dorong = 0; s.kejadian.push({ k: 'dorong' }) } } else if (s.dorong > 0) s.dorong = Math.min(0.85, s.dorong + dt) }
  else { s.dorong = 0; if (datar) s.u = Math.max(0, s.u - (0.55 + (s.u < 1 ? 1.2 : 0)) * dt) }
  s.u -= 0.012 * s.u * Math.abs(s.u) * dt; if (Math.abs(sisi) > 0.05) s.dir -= cl((G * sisi) / (1 + sisi * sisi) / Math.max(0.9, s.u), -5, 5) * dt
  if (s.u < 0) { s.u = -s.u; s.dir = wrap(s.dir + Math.PI) } s.u = Math.min(s.u, 8)
  const belok = wrap(s.dir - dulu) / Math.max(dt, 1e-4); s.miring += (cl(belok * s.u * 0.022, -0.42, 0.42) - s.miring) * Math.min(1, dt * 9); s.rot += wrap(s.dir - s.rot) * Math.min(1, dt * 11)
  if (i.lompat) { const v = s.u * cos, curam = sl > 0.9; s.kejadian.push({ k: 'lompat' }); terbang(s, Math.sin(s.dir) * v * (curam ? 0.5 : 1), Math.cos(s.dir) * v * (curam ? 0.5 : 1), Math.max(0, v * sl) + 3.15, curam); return }
  if (s.u < 0.01) { s.y = w.H(s.x, s.z); return }
  const h = s.u * cos * dt, nx = s.x + Math.sin(s.dir) * h, nz = s.z + Math.cos(s.dir) * h, vy = s.u * sl * cos
  if (!w.bebas(nx, nz) || w.H(nx, nz) - s.y > Math.max(0.12, sl * h + 0.07)) { bentur(s, w, h, lama); return }
  const s2 = cl(lereng(w, nx, nz, s.dir, 0.012), -2.4, 2.4), vy2 = (s.u * s2) / Math.sqrt(1 + s2 * s2)
  if (w.H(nx, nz) < s.y - 0.1 + Math.min(0, sl * h * 1.5) || (vy > 0.7 && vy - vy2 > 1)) {
    const v = s.u * cos; if (sl > 1.15 && vy > 0.7) { // off the lip: nearly straight up, and back down the same slope
      const gx = (w.H(s.x + 0.05, s.z) - w.H(s.x - 0.05, s.z)) / 0.1, gz = (w.H(s.x, s.z + 0.05) - w.H(s.x, s.z - 0.05)) / 0.1, l = Math.hypot(gx, gz) || 1, nX = -gx / l, nZ = -gz / l, tx = -nZ, tz = nX, t = (Math.sin(s.dir) * tx + Math.cos(s.dir) * tz) * v; terbang(s, tx * t * 0.8 + nX * 0.4, tz * t * 0.8 + nZ * 0.4, vy * 1.06, true); return }
    terbang(s, Math.sin(s.dir) * v, Math.cos(s.dir) * v, Math.max(0, vy)); return }
  s.x = nx; s.z = nz; s.y = w.H(nx, nz)
}
function bentur(s: Luncur, w: Arena, h: number, lama: number) {
  if (s.u > 4.4) { jatuhlah(s, lama); s.u = 0; return } if (s.u > 1.5) s.kejadian.push({ k: 'bentur' }); const X = s.x + Math.sin(s.dir) * h, Z = s.z + Math.cos(s.dir) * h, ok = (x: number, z: number) => w.bebas(x, z) && w.H(x, z) - s.y < 0.12
  if (ok(X, s.z) && Math.abs(Math.sin(s.dir)) > 0.25) { s.dir = Math.sin(s.dir) > 0 ? Math.PI / 2 : -Math.PI / 2; s.u *= 0.7; s.x = X } else if (ok(s.x, Z) && Math.abs(Math.cos(s.dir)) > 0.25) { s.dir = Math.cos(s.dir) > 0 ? 0 : Math.PI; s.u *= 0.7; s.z = Z } else { s.u *= 0.15; if (s.u < 0.2) s.u = 0 } s.y = w.H(s.x, s.z)
}
function udara(s: Luncur, j: Jenis, i: { ix: number; iz: number; trik: boolean }, ingin: number | null, w: Arena, dt: number, lama: number) {
  s.lamaUdara += dt; s.vy -= GU * dt; s.miring *= 1 - Math.min(1, dt * 4); if (!s.pipa) { s.vx += i.ix * 1.4 * dt; s.vz += i.iz * 1.4 * dt }
  if (i.trik && !s.trik) { const d = ingin === null ? 0 : wrap(ingin - s.dir), a: Arah = ingin === null ? 'diam' : Math.abs(d) < 0.8 ? 'maju' : Math.abs(d) > 2.35 ? 'mundur' : d > 0 ? 'kiri' : 'kanan'; s.trik = { t: TRIK[j][a], k: 0 } }
  if (s.trik && s.trik.k < 1) { s.trik.k = Math.min(1, s.trik.k + dt / s.trik.t.lama); if (s.trik.k >= 1) { nilai(s, s.trik.t.nama, s.trik.t.poin); s.kejadian.push({ k: 'darat', nama: s.trik.t.nama, poin: s.trik.t.poin }) } } else if (s.trik && i.trik) s.trik = null
  const nx = s.x + s.vx * dt, nz = s.z + s.vz * dt, ny = s.y + s.vy * dt; if (!w.bebas(nx, nz) || w.H(nx, nz) - ny > 0.3) { s.vx *= -0.15; s.vz *= -0.15 } else { s.x = nx; s.z = nz } s.y = ny
  if (s.pipa) { const gx = w.H(s.x + 0.05, s.z) - w.H(s.x - 0.05, s.z), gz = w.H(s.x, s.z + 0.05) - w.H(s.x, s.z - 0.05); if (Math.hypot(gx, gz) > 0.05) s.rot += wrap(Math.atan2(-gx, -gz) - s.rot) * Math.min(1, dt * 5) } else if (Math.hypot(s.vx, s.vz) > 0.5) s.rot += wrap(Math.atan2(s.vx, s.vz) - s.rot) * Math.min(1, dt * 8)
  // a rail close under the wheels catches them
  if (s.vy < 0.6) for (const r of w.rel) { const dx = r.b[0] - r.a[0], dz = r.b[1] - r.a[1], l = Math.hypot(dx, dz), t = ((s.x - r.a[0]) * dx + (s.z - r.a[1]) * dz) / l, px = r.a[0] + (dx / l) * t, pz = r.a[1] + (dz / l) * t; if (t < 0.05 || t > l - 0.05 || Math.hypot(s.x - px, s.z - pz) > 0.38 || s.y > r.y + 0.22 || s.y < r.y - 0.12) continue
    const v = (s.vx * dx + s.vz * dz) / l; if (s.trik && s.trik.k < 0.8) break; s.rel = { r, t, v: Math.sign(v || 1) * Math.max(2.1, Math.abs(v)), lama: 0 }; s.udara = false; s.trik = null; s.x = px; s.z = pz; s.y = r.y; nilai(s, j === 'papan' ? 'Grind' : 'Seluncur rel', 80); s.kejadian.push({ k: 'rel' }); return }
  const tanah = w.H(s.x, s.z); if (s.y > tanah) return; s.udara = false; s.y = tanah; const jatuhnya = -s.vy
  if ((s.trik && s.trik.k < 0.78) || jatuhnya > 7.6) { s.u = Math.hypot(s.vx, s.vz); jatuhlah(s, lama); return }
  const vh = Math.hypot(s.vx, s.vz); if (vh > 0.3) s.dir = Math.atan2(s.vx, s.vz); if (s.pipa) { const gx = w.H(s.x + 0.05, s.z) - w.H(s.x - 0.05, s.z), gz = w.H(s.x, s.z + 0.05) - w.H(s.x, s.z - 0.05); if (Math.hypot(gx, gz) > 0.03) s.dir = Math.atan2(-gx + s.vx * 0.05, -gz + s.vz * 0.05) }
  const sl = cl(lereng(w, s.x, s.z, s.dir), -2.4, 2.4); s.u = cl((vh + s.vy * sl) / Math.sqrt(1 + sl * sl), 0, 8); s.mendarat = 1; if (s.pipa && s.lamaUdara > 0.3) { nilai(s, 'Terbang', 60 + Math.round(s.lamaUdara * 120)); s.kejadian.push({ k: 'terbang' }) } s.trik = null; s.kejadian.push({ k: 'mendarat' }); if (s.kombo.nama.length) s.kombo.sisa = 1.7
}
function relkan(s: Luncur, i: { lompat: boolean }, dt: number) {
  const q = s.rel!, dx = q.r.b[0] - q.r.a[0], dz = q.r.b[1] - q.r.a[1], l = Math.hypot(dx, dz), ux = dx / l, uz = dz / l; q.t += q.v * dt; q.lama += dt; q.v -= Math.sign(q.v) * 0.3 * dt; s.kombo.poin += 110 * dt; s.kombo.sisa = 1.7; s.x = q.r.a[0] + ux * q.t; s.z = q.r.a[1] + uz * q.t; s.y = q.r.y; s.dir = Math.atan2(ux * q.v, uz * q.v); s.rot += wrap(s.dir - s.rot) * Math.min(1, dt * 12); s.miring = Math.sin(q.lama * 7) * 0.07
  const habis = q.t <= 0 || q.t >= l; if (habis || i.lompat) { s.kombo.poin = Math.round(s.kombo.poin); s.rel = null; if (i.lompat) s.kejadian.push({ k: 'lompat' }); terbang(s, ux * q.v, uz * q.v, i.lompat ? 3 : 0.7) }
}
// ------------------------------------------------------------ the shapes in the skatepark, in the same numbers the models are built from
const busur = (d: number, h: number, L: number) => { const R = (L * L + h * h) / (2 * h); return R - Math.sqrt(Math.max(0, R * R - d * d)) }
export const PIPA = { w: 5, h: 1.15, L: 1.9, geladak: 1.2 }, KOTAK = { w: 3, h: 0.6, naik: 1.9, atas: 2.2 }, KICKER = { w: 2, h: 0.55, L: 1.7 }, REL = { L: 3.8, y: 0.4 }, LEDGE = { L: 3, w: 0.56, h: 0.34 }, MANGKUK = { dasar: 1.7, bibir: 3.5, tepi: 4.15, luar: 5.7, h: 1.05 }
const BENTUK: Record<string, (x: number, z: number) => number> = {
  sk_pipa: (x, z) => { if (Math.abs(x) > PIPA.w / 2 || z > PIPA.L || z < -PIPA.geladak) return 0; return z <= 0 ? PIPA.h : busur(PIPA.L - z, PIPA.h, PIPA.L) },
  sk_kotak: (x, z) => { const a = Math.abs(z), K = KOTAK; if (Math.abs(x) > K.w / 2 || a > K.atas / 2 + K.naik) return 0; return a <= K.atas / 2 ? K.h : K.h * (1 - (a - K.atas / 2) / K.naik) },
  sk_kicker: (x, z) => { const K = KICKER; return Math.abs(x) > K.w / 2 || Math.abs(z) > K.L / 2 ? 0 : (K.h * (K.L / 2 - z)) / K.L },
  sk_ledge: (x, z) => (Math.abs(x) <= LEDGE.L / 2 && Math.abs(z) <= LEDGE.w / 2 ? LEDGE.h : 0),
  sk_mangkuk: (x, z) => { const r = Math.hypot(x, z), M = MANGKUK; if (r >= M.luar || r <= M.dasar) return 0; if (r <= M.bibir) return busur(r - M.dasar, M.h, M.bibir - M.dasar); return r <= M.tepi ? M.h : M.h * (1 - (r - M.tepi) / (M.luar - M.tepi)) } }
export const bentuk = (prop?: string) => !!prop && (prop in BENTUK || prop === 'sk_rel')
/** The ground and the rails of a place, from what stands in it. */
export function medan(env: Pick<Environment, 'placements'>): { H: (x: number, z: number) => number; rel: Rel[] } {
  const l = env.placements.filter(p => p.prop && p.prop in BENTUK).map(p => ({ f: BENTUK[p.prop!], x: p.x, z: p.z, c: Math.cos((p.r * Math.PI) / 180), s: Math.sin((p.r * Math.PI) / 180) })), rel: Rel[] = []
  for (const p of env.placements) { const k = p.prop === 'sk_rel' ? [REL.L / 2, REL.y] : p.prop === 'sk_ledge' ? [LEDGE.L / 2, LEDGE.h] : null; if (!k) continue; const a = (p.r * Math.PI) / 180, ux = Math.cos(a) * k[0], uz = -Math.sin(a) * k[0]; rel.push({ a: [p.x - ux, p.z - uz], b: [p.x + ux, p.z + uz], y: k[1] }) }
  return { H: l.length ? (x, z) => { let h = 0; for (const q of l) { const dx = x - q.x, dz = z - q.z; if (dx * dx + dz * dz > 40) continue; const v = q.f(dx * q.c - dz * q.s, dx * q.s + dz * q.c); if (v > h) h = v } return h } : () => 0, rel }
}
