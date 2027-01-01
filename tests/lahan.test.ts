import { afterEach, describe, expect, it } from 'vitest'
import { C, PROPS } from '../src/core/content'
import * as E from '../src/core/engine'
import * as L from '../src/core/lahan'
import { findPath, isFree } from '../src/core/nav'
const baru = () => { const g = E.newGame({ name: 'Tes', handle: 'tes', look: C.looks.player_f, seed: 7 } as Parameters<typeof E.newGame>[0]); g.level = 8; g.money = 2000000; return g }
it('semua barang punya model dan ukuran', () => { for (const b of L.BARANG) expect(PROPS[b.prop], b.id).toBeTruthy(); expect(new Set(L.BARANG.map(b => b.id)).size).toBe(L.BARANG.length) })
it('taruh, geser, putar, simpan, tanpa menggandakan barang', () => {
  const g = baru(), k = L.taruh(g, 'meja', [0, 0], 0)!; expect(k).toBeTruthy(); expect(L.taruh(g, 'meja', [3, 0], 0)).toBeNull(); expect(L.pindah(g, k, { b: 'meja', x: 3.02, z: 1.01, r: 88 })).toBe(true); expect(g.lahan!.at[k]).toEqual({ b: 'meja', x: 3, z: 1, r: 90 }); expect(L.pindah(g, k, { b: 'meja', x: 40, z: 0, r: 0 })).toBe(false); expect(L.simpan(g, k)).toBe(true); expect(L.simpan(g, k)).toBe(false); expect(g.lahan!.tas.meja).toBe(1)
})
it('barang tidak saling menembus dan jalan masuk tetap terbuka', () => {
  const g = baru(); for (const b of L.BARANG) { L.beli(g, b.id); L.taruh(g, b.id, [0, 0], 0) } const at = Object.values(g.lahan!.at); expect(at.length).toBeGreaterThan(12)
  for (const [i, a] of at.entries()) for (const b of at.slice(i + 1)) { if (L.datar(a.b) || L.datar(b.b)) continue; const p = L.kotak(a.b, a), q = L.kotak(b.b, b); expect(p[0] < q[2] - 0.011 && p[2] > q[0] + 0.011 && p[1] < q[3] - 0.011 && p[3] > q[1] + 0.011, `${a.b} ${b.b}`).toBe(false) }
  expect(isFree(L.grid(g), ...C.environments.lahan.spots[0].at)).toBe(true)
})
it('dari gang ke lahan ada jalannya', () => { const e = C.environments.gang, s = e.spots.find(x => x.id === 'kelahan')!; return import('../src/core/nav').then(({ buildGrid }) => { const p = findPath(buildGrid(e, {}), [0, 7.5], s.at); expect(Math.hypot(p.at(-1)![0] - s.at[0], p.at(-1)![1] - s.at[1])).toBeLessThan(0.3) }) })
it('tanaman tumbuh hanya kalau disiram, dan hasilnya laku sampai batas harian', () => {
  const g = baru(); L.state(g); expect(L.tanam(g, 'tomat', 2, 2)).toBe(true); expect(L.tanam(g, 'tomat', 2.1, 2)).toBe(false); const besok = () => { g.minutes += E.DAY; L.newDay(g) }; besok(); expect(g.lahan!.kebun[0].tahap).toBe(0)
  for (let i = 0; i < 3; i++) { expect(L.siram(g, 2, 2)).toBe(1); besok() } const n = g.lahan!.kebun[0].n; expect(g.lahan!.kebun[0].tahap).toBe(3); expect(L.petik(g, n)?.id).toBe('tomat'); expect(g.lahan!.kebun[0].tahap).toBe(1); expect(L.petik(g, n)).toBeNull()
  g.lahan!.panen = { stroberi: 30 }; const u = g.money; L.jualPanen(g); L.jualPanen(g); expect(g.money - u).toBeLessThanOrEqual(L.CAP); expect(g.lahan!.panen.stroberi).toBe(25)
})
it('memakai barang berulang tidak memberi XP terus', () => { const g = baru(), x = g.xp; L.pakai(g, 'musik'); const a = g.xp; L.pakai(g, 'musik'); expect(a).toBeGreaterThan(x); expect(g.xp).toBe(a) })
// @ts-expect-error plain JavaScript
import { petak } from '../worker/lahan.js'
describe('berkunjung ke lahan teman', () => {
  const buat = () => { const g = E.newGame({ name: 'Uji Coba', handle: 'uji', look: C.looks.player_f, seed: 5 } as never); g.place = 'lahan'; g.lahan = { at: { 'meja:1': { b: 'meja', x: 2, z: 1, r: 90 } }, tas: { kursi: 1 }, bibit: { tomat: 2 }, kebun: [{ n: 4, j: 'tomat', x: -1, z: 1, tahap: 1, siram: 0 }], panen: { tomat: 3 } }; return g }
  afterEach(() => L.bertamu(null))
  it('tata letak utuh lewat server, tanpa isi tas', () => { const g = buat(), s = petak(JSON.parse(JSON.stringify(L.salin(g))))!, t = L.terima(s, 3); expect(t.at).toEqual(g.lahan!.at); expect(t.kebun).toEqual(g.lahan!.kebun); expect(JSON.stringify(s)).not.toContain('tas'); expect(t.panen).toEqual({}) })
  it('isi aneh dibuang', () => { expect(petak({ at: 'x' })).toBeNull(); const s = petak({ at: [['<b>', 1, 0, 0, 0], ['meja', 1, 999, NaN, 33], ['naga', 2, 0, 0, 0]], kebun: [['tomat', 1, 0, 0, 9, 1]] })!; expect(s.at).toEqual([['meja', 1, 11, 0, 0], ['naga', 2, 0, 0, 0]]); expect(Object.keys(L.terima(s, 1).at)).toEqual(['meja:1']); expect(L.terima(null, 1).at).toEqual({}) })
  it('tamu tidak bisa memindah, mengambil, atau memetik', () => { const g = buat(), punya = JSON.stringify(g.lahan); L.bertamu({ code: 'AAAABBBB', name: 'Sari', lahan: L.terima(L.salin(buat()), 1) }); expect(L.pindah(g, 'meja:1', { b: 'meja', x: 4, z: 1, r: 0 })).toBe(false); expect(L.simpan(g, 'meja:1')).toBe(false); expect(L.taruh(g, 'kursi', [0, 0], 0)).toBeNull(); expect(L.petik(g, 4)).toBeNull(); expect(L.tanam(g, 'tomat', 3, 3)).toBe(false); expect(JSON.stringify(g.lahan)).toBe(punya) })
  it('menyiram kebun teman: hadiah sekali sehari, kebun sendiri tidak berubah', () => { const g = buat(); g.needs.mood = 40; L.bertamu({ code: 'AAAABBBB', name: 'Sari', lahan: L.terima(L.salin(buat()), 1) }); expect(L.siramTeman(g)).toBe(true); expect(L.lihat(g).kebun[0].siram).toBe(E.day(g.minutes)); expect(g.lahan!.kebun[0].siram).toBe(0); const m = g.needs.mood; expect(L.siramTeman(g)).toBe(false); expect(g.needs.mood).toBeLessThanOrEqual(m); L.bertamu(null); L.disiram(g, 'Sari'); expect(g.lahan!.kebun[0].siram).toBe(E.day(g.minutes)) })
  it('di luar lahan selalu melihat milik sendiri', () => { const g = buat(); L.bertamu({ code: 'AAAABBBB', name: 'Sari', lahan: L.terima(null, 1) }); g.place = 'gang'; expect(L.lihat(g)).toBe(g.lahan) })
})
