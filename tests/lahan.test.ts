import { expect, it } from 'vitest'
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
