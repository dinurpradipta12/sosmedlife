import { describe, expect, it } from 'vitest'
import { C } from '../src/core/content'
import * as E from '../src/core/engine'
import * as K from '../src/core/sampingan'
import * as O from '../src/core/obrol'
import * as B from '../src/core/bareng'
import { buildGrid, findPath, heightAt, isFree, laneAt } from '../src/core/nav'
// @ts-expect-error plain JS shared with the worker
import { HALVES } from '../worker/tempat.js'
const G = (seed = 7) => { const g = E.newGame({ name: 'Tes', handle: 'tes', look: C.looks.player_f as never, seed } as never); g.flags.opening_done = 1; g.needs.energy = 90; return g }
describe('obrolan Whensapp', () => {
  it('semua lanjutan, kontak, dan wajah ada', () => { for (const s of O.SCENES) { expect(O.KONTAK.some(k => k.id === s.who), s.id).toBe(true); expect(s.opts.length).toBeGreaterThan(0); for (const o of [...s.opts, ...(s.diam ? [s.diam] : [])]) { if (o.next) expect(O.scene(o.next[0]), s.id).toBeTruthy(); if (o.uang) expect(s.n?.length || s.rantai, s.id).toBeTruthy() } if (s.lines.flat().some(l => l.includes('{uang}'))) expect(s.n?.length || s.who === 'reno', s.id).toBeTruthy() } for (const k of O.KONTAK) if (k.look) expect(C.looks[k.look] ?? C.npcs.find(n => n.id === k.look), k.id).toBeTruthy() })
  it('adek yang tidak dikasih uang mengadu ke Ibu', () => { const g = G(); O.wa(g).q.push({ s: 'adek_jajan', at: g.minutes, n: 20000 }); g.minutes = 9 * 60 + E.DAY; O.step(g); const c = g.wa!.chats.adek; expect(c.ask?.s).toBe('adek_jajan'); const money = g.money; O.jawab(g, 'adek', 2); expect(g.money).toBe(money); g.minutes += 80; O.step(g); expect(g.wa!.chats.ibu.ask?.s).toBe('ngadu') })
  it('mendiamkan adek juga berujung ke Ibu', () => { const g = G(); O.wa(g).q.push({ s: 'adek_jajan', at: g.minutes, n: 20000 }); g.minutes = 9 * 60 + E.DAY; O.step(g); g.minutes += 6 * 60; O.step(g); g.minutes += 60; O.step(g); expect(g.wa!.chats.ibu.ask?.s).toBe('ngadu') })
  it('penipu tidak pernah mengambil lebih dari sepertiga, dan uang tidak pernah minus', () => { for (const money of [0, 20000, 900000]) { const g = G(); E.apply(g, [{ type: 'money', add: money - g.money, label: 'x' }] as never); O.wa(g).q.push({ s: 'tipu_kode', at: g.minutes, n: 200000 }); g.minutes = 9 * 60 + E.DAY; O.step(g); O.jawab(g, 'tipu', 0); expect(g.money).toBeGreaterThanOrEqual(Math.floor(money * 0.66)) } })
  it('tiga puluh hari berjalan wajar', () => { let n = 0, who = new Set<string>(); const g = G(3); for (let i = 0; i < 30 * 96; i++) { g.minutes += 15; const was = g.wa?.rev; O.step(g); if (g.wa?.rev !== was) n++; for (const [id, c] of Object.entries(g.wa?.chats ?? {})) if (c.ask) { who.add(id); const s = O.scene(c.ask.s)!; for (let k = 0; k < s.opts.length; k++) if (O.jawab(g, id, (k + i) % s.opts.length)) break } expect(g.money).toBeGreaterThanOrEqual(0) } expect(who.size).toBeGreaterThan(4); expect(n).toBeGreaterThan(25); expect(n).toBeLessThan(160); expect(JSON.stringify(g.wa).length).toBeLessThan(60000) })
})
describe('kerja sampingan', () => {
  it('dibayar sesuai hasil, dua kali sehari', () => { const g = G(); g.minutes = 10 * 60; const m = g.money, p = K.selesai(g, 'toko', 5); expect(p).toBe(45000); expect(g.money).toBe(m + p); g.needs.energy = 90; expect(K.selesai(g, 'antar', 3)).toBeGreaterThan(0); g.needs.energy = 90; expect(K.selesai(g, 'toko', 5)).toBe(0); expect(K.upah('kafe', 99)).toBe(K.KERJA.kafe.max) })
  it('semua tujuan paket bisa didatangi', () => { const g = buildGrid(C.environments.gang, {}); for (const t of K.TUJUAN) { const p = findPath(g, [-5.95, -5.2], [t.x, t.z]).at(-1)!; expect(p, t.name).toBeTruthy(); expect(Math.hypot(p[0] - t.x, p[1] - t.z), t.name).toBeLessThan(0.9); expect(isFree(g, ...p)).toBe(true) } })
})
it('ukuran tempat di server sama dengan di game', () => { for (const [k, [x, z]] of Object.entries(HALVES as Record<string, number[]>)) { expect([k, C.environments[k].size[0] / 2, C.environments[k].size[1] / 2]).toEqual([k, x, z]) } for (const a of Object.values(B.AJAK)) expect(a.place in HALVES).toBe(true) })

it('mal: naik dan turun lewat eskalator yang benar', () => {
  const e = C.environments.mall, g = buildGrid(e, {}), walk = (a: [number, number], b: [number, number]) => { const p = [a, ...findPath(g, a, b)], hit = new Set<number>(); for (let i = 1; i < p.length; i++) for (let k = 0; k <= 60; k++) { const l = laneAt(e, p[i - 1][0] + ((p[i][0] - p[i - 1][0]) * k) / 60, p[i - 1][1] + ((p[i][1] - p[i - 1][1]) * k) / 60); if (l) hit.add(l.dir) } return [...hit] }
  expect(walk([0, 8], [6, -8.4])).toEqual([-1]); expect(walk([6, -8.4], [0, 8])).toEqual([1]); expect(heightAt(e, 5, -8)).toBe(3); expect(heightAt(e, 5, 4)).toBe(0); const m = heightAt(e, -0.72, -0.5); expect(m).toBeGreaterThan(1); expect(m).toBeLessThan(2.2)
})

it('mal: bioskop, panggung, dan mesin capit', async () => {
  const L = await import('../src/core/mal'), g = G(); g.minutes = 11 * 60; const m = g.money, t = g.minutes; g.needs.mood = 40; expect(L.nonton(g, 'kolom')).toBe(true); expect(g.money).toBe(m - L.TIKET); expect(g.minutes).toBe(t + 110); expect(g.needs.mood).toBeGreaterThan(50)
  const f = g.social.accounts[0].base; expect(L.tampil(g)).toBeGreaterThan(5); expect(L.tampil(g)).toBe(0); expect(g.social.accounts[0].base).toBeGreaterThan(f)
  let n = 0; while (L.bayarCapit(g)) n++; expect(n).toBe(L.KALI); for (const b of L.BONEKA) expect(L.dapat(g, b.id)).toBe(true); expect(L.dapat(g, 'hantu')).toBe(false); g.money = 0; expect(L.koin(g)).toBe(false); expect(L.nonton(g, 'kos')).toBe(false)
})
