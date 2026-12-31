import { afterEach, describe, expect, it } from 'vitest'
import { C } from '../src/core/content'
import * as E from '../src/core/engine'
import { buildGrid, findPath } from '../src/core/nav'
import { hias, setSuasana, type Tema } from '../src/core/tema'
import * as W from '../src/core/wadai'
// @ts-expect-error plain JavaScript, runs on the server
import { bentrok, shapeAcara, tampak } from '../worker/acara.js'
const baru = (h = 16) => { const g = E.newGame({ name: 'Uji', handle: 'uji', look: E.DEFAULT_LOOK }); g.minutes = E.DAY * 3 + h * 60; g.money = 200000; return g }, ramadan = () => setSuasana({ tema: 'ramadan', buka: ['pantai'], pasar: true, tahun: 2027 })
afterEach(() => setSuasana(null))
describe('pasar wadai', () => {
  it('hanya buka jam 15 sampai 21, dan hanya saat Ramadan', () => { expect(W.beli(baru(), 'bingka')).toBeNull(); ramadan(); expect(W.beli(baru(14), 'bingka')).toBeNull(); expect(W.beli(baru(21.2), 'bingka')).toBeNull(); expect(W.beli(baru(), 'bingka')).toBe('makan') })
  it('yang puasa menyimpan dulu, lalu berbuka jam 18', () => { ramadan(); const g = baru(16); W.pilih(g, true); expect(E.eat(g, 'cafe', 'roti')).toBe(false); expect(W.beli(g, 'tatak')).toBe('simpan'); const h = g.needs.hunger; E.pass(g, 60); expect(g.stats['bekal:tatak']).toBe(1); expect(g.needs.hunger).toBeLessThan(h); E.pass(g, 60); expect(g.stats['bekal:tatak']).toBeUndefined(); expect(W.sudah(g, 'tatak')).toBe(true); expect(E.eat(g, 'cafe', 'roti')).toBe(true) })
  it('tidak puasa tidak mengubah apa pun', () => { ramadan(); const g = baru(12); W.pilih(g, false); expect(E.eat(g, 'cafe', 'roti')).toBe(true) })
  it('mencicip semua wadai memberi pencapaian sekali saja', () => { ramadan(); const g = baru(15.1); for (const w of W.WADAI) W.beli(g, w.id); expect(g.rewards!.filter(r => r.key === 'badge:wadai').length).toBe(1); W.beli(g, 'bingka'); expect(g.rewards!.filter(r => r.key === 'badge:wadai').length).toBe(1) })
  it('semua wadai dijual di salah satu lapak', () => { const l = Object.values(W.LAPAK).flatMap(x => x.jual); expect([...l].sort()).toEqual(W.WADAI.map(w => w.id).sort()) })
})
describe('acara dan dekorasi', () => {
  it('dekorasi tidak pernah menutup jalan ke tempat mana pun', () => {
    for (const tema of ['tahunbaru', 'imlek', 'ramadan', 'lebaran', 'natal', null] as (Tema | null)[]) for (const pasar of tema === 'ramadan' || !tema ? [true] : [false]) { setSuasana({ tema, buka: [], pasar, tahun: 2027 }); for (const [id, base] of Object.entries(C.environments)) { const e = hias(id, base); if (e === base) continue; const g = buildGrid(e, {}); for (const s of [...e.spots.map(s => [s.id, ...s.at] as const), ...Object.entries(e.npcSpots ?? {}).filter(([k, q]) => !q.sit && !/^[sw]\d/.test(k) && base.npcSpots?.[k] !== undefined).map(([k, q]) => [k, q.x, q.z] as const)]) { const p = findPath(g, [e.spawn[0], e.spawn[1]], [s[1], s[2]]), q = p.at(-1); expect(q, `${tema} ${id} ${s[0]}`).toBeTruthy(); expect(Math.hypot(q![0] - s[1], q![1] - s[2]), `${tema} ${id} ${s[0]}`).toBeLessThan(0.45) } } }
  }, 60000)
  it('server menolak jadwal yang mustahil', () => { const ok = { jenis: 'imlek', nama: 'Imlek', tempat: 'kota', mulai: '2027-02-05T18:00', selesai: '2027-02-07T21:00', api: '2027-02-06T20:00', menit: 5, undangan: 'Ayo' }; expect(typeof shapeAcara(ok)).toBe('object'); for (const o of [{ api: '2027-02-09T20:00' }, { tempat: 'mall' }, { selesai: '2027-02-05T17:00' }, { jenis: 'ramadan' }, { mulai: '2027-02-31T9' }]) expect(typeof shapeAcara({ ...ok, ...o }), JSON.stringify(o)).toBe('string') })
  it('dua pesta tidak berebut tempat, pasar sebulan boleh berdampingan', () => { const a = shapeAcara({ jenis: 'ramadan', nama: 'Pasar', tempat: 'pantai', mulai: '2027-02-08T00:00', selesai: '2027-03-09T23:59', undangan: 'x' }) as never, b = shapeAcara({ jenis: 'bebas', nama: 'Pesta', tempat: 'pantai', mulai: '2027-02-10T19:00', selesai: '2027-02-10T22:00', undangan: 'x' }) as never; expect(bentrok(b, [a])).toBeUndefined(); expect(bentrok(b, [b])).toBeTruthy(); const now = Date.parse('2027-02-01T00:00:00Z'); expect(tampak([a, b], now).length).toBe(2); expect(tampak([a, b], now - 30 * 864e5).length).toBe(0) })
})
