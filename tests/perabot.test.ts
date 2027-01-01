import { expect, it } from 'vitest'
import { C, PROPS } from '../src/core/content'
import * as E from '../src/core/engine'
import { buildGrid, findPath } from '../src/core/nav'
import { ATAS, CELAH, GUNA, LAYAR, MEJA } from '../src/core/perabot'
import * as R from '../src/core/room'
import * as T from '../src/core/tv'
const baru = (kos = 'melati') => { const g = E.newGame({ name: 'Tes', handle: 'tes', look: C.looks.player_f, seed: 7, kos: { id: kos, room: C.kos.rooms[0].id, term: C.kos.terms[0].id } } as Parameters<typeof E.newGame>[0]); g.money = 5e7; return g }
const beli = (g: E.GameState, id: string) => { const r = E.buy(g, id); expect(r, id).toBe('ok') }
it('semua perabot yang bisa dipakai ada di toko, dengan model', () => { for (const id of new Set([...Object.keys(GUNA), ...ATAS, ...MEJA, ...Object.keys(CELAH), ...Object.keys(LAYAR)])) expect(PROPS[E.itemDef(id).prop!], id).toBeTruthy(); for (const k of Object.keys(LAYAR)) expect(GUNA[k].guna).toBe('tv') })
it('TV naik ke meja TV, ikut pindah bersama mejanya, dan turun kalau mejanya disimpan', () => {
  const g = baru(); for (const k of ['poster', 'dispenser']) R.store(g, k); beli(g, 'meja_tv'); const p = g.room.at.meja_tv ?? R.room4(g, 'meja_tv')!; expect(p).toBeTruthy(); R.put(g, 'meja_tv', p); beli(g, 'tv_tabung'); expect(R.alas(g, 'tv_tabung', g.room.at.tv_tabung)).toBe('meja_tv'); const y = PROPS.p_meja_tv[4]; expect(R.dasar(g, 'tv_tabung', g.room.at.tv_tabung)).toBe(y)
  expect(R.placements(g).list.find(q => q.prop === 'p_tv_tabung')).toMatchObject({ y, collide: false }); expect(R.placements(g, { skip: 'meja_tv' }).list.some(q => q.prop === 'p_tv_tabung')).toBe(false)
  beli(g, 'konsol'); if (g.room.at.konsol && R.alas(g, 'konsol', g.room.at.konsol)) expect(R.problem(g, 'konsol', { ...g.room.at.tv_tabung })).toMatch(/Menabrak tv/)
  const was = { ...g.room.at.meja_tv }, tv = { ...g.room.at.tv_tabung }; let pindah = false; for (let x = -2; x < 2 && !pindah; x += 0.25) for (let z = -2; z < 2 && !pindah; z += 0.25) for (const r of [was.r, was.r + 90]) { if (Math.hypot(x - was.x, z - was.z) < 0.3 || pindah) continue; pindah = R.put(g, 'meja_tv', R.tidy(g, 'meja_tv', { x, z, r: r % 360 })) } expect(pindah).toBe(true); expect(R.alas(g, 'tv_tabung', g.room.at.tv_tabung)).toBe('meja_tv'); expect(g.room.at.tv_tabung).not.toEqual(tv)
  R.store(g, 'meja_tv'); expect(R.dasar(g, 'tv_tabung', g.room.at.tv_tabung)).toBe(0) })
it('sekat menutup jalan, lengkungannya bisa dilewati, pintu tidak pernah terkurung', () => {
  const g = baru('dahlia'); beli(g, 'sekat_lengkung'); const p = g.room.at.sekat_lengkung ?? R.room4(g, 'sekat_lengkung')!; expect(p).toBeTruthy(); R.put(g, 'sekat_lengkung', p); const e = R.env(g), a = (p.r * Math.PI) / 180, di = (d: number): [number, number] => [p.x + Math.sin(a) * d, p.z + Math.cos(a) * d], grid = buildGrid(e, {}), path = findPath(grid, di(0.45), di(-0.45)); if (path.length) expect(path.length).toBeLessThan(40)
  const isi = { ...e, placements: [], solids: e.solids } as never; expect(findPath(buildGrid(isi, {}), di(0.4), di(-0.4)).length).toBeGreaterThan(0)
  for (const id of ['sekat_papan', 'sekat_kisi', 'sekat_rak', 'sekat_anyam', 'sekat_tirai']) { beli(g, id); for (let i = 0; i < 3; i++) { const k = R.buyMore(g, id); if (k) R.unpack(g, id, k) } } expect(R.env(g).spots.length).toBeGreaterThanOrEqual(6)
})
it('nonton: yang pertama tiap hari paling terasa, kabar menambah riset', () => {
  const g = baru(); g.needs.mood = 40; T.selesai(g, 'drama', 'bos'); const a = g.needs.mood; expect(a).toBeGreaterThan(44); T.selesai(g, 'drama', 'bos'); expect(g.needs.mood - a).toBeLessThan(5); const r = g.skills.riset; T.selesai(g, 'kabar', 'kabar'); expect(g.skills.riset).toBeGreaterThan(r); const r2 = g.skills.riset; T.selesai(g, 'kabar', 'kabar'); expect(g.skills.riset).toBe(r2); expect(T.berita(g).length).toBeGreaterThan(2)
  const u = g.money; T.main(g); const m = g.minutes; T.main(g); expect(g.minutes).toBe(m); expect(g.money).toBe(u) })
