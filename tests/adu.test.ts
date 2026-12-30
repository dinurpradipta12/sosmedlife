import { describe, expect, it } from 'vitest'
import { C } from '../src/core/content'
import * as A from '../src/core/adu'
import * as G from '../src/core/agensi'
import * as E from '../src/core/engine'
import * as W from '../src/core/rintangan'
const game = () => { const g = E.newGame({ name: 'Tes', handle: 'tes', look: C.looks.player_f, seed: 9 }); g.chapter = 3; g.money = 3e6; for (const f of ['class_done', 'first_income']) E.setFlag(g, f); return g }
describe('mini game adu cepat', () => {
  it('nilai adil: main benar lulus, asal ketuk dan diam tidak', () => { for (const k of A.GAMES) { expect(A.tally(k, { hit: 10, total: 10, slip: 0, left: 0.5 }).quality).toBe(100); expect(A.tally(k, { hit: 7, total: 10, slip: 1, left: 0.1 }).quality).toBeGreaterThanOrEqual(60); expect(A.tally(k, { hit: 0, total: 10, slip: 0, left: 1 }).quality).toBe(0) }
    expect(A.tally('antre', { hit: 7, total: 14, slip: 7, left: 1 }).quality).toBeLessThan(60); expect(A.tally('retas', { hit: 12, total: 12, slip: 8, left: 0.5 }).quality).toBeLessThan(60); expect(A.tally('beda', { hit: 5, total: 5, slip: 4, left: 1 }).quality).toBeLessThan(60); expect(A.tally('tim', { hit: 4, total: 14, slip: 10, left: 0 }).quality).toBeLessThan(60) })
  it('isi permainan selalu bisa diselesaikan', () => { for (let s = 1; s < 200; s++) { const v = A.visits(s); expect(v.filter(x => x.foe).length).toBe(12); for (let i = 1; i < v.length; i++) expect(v[i].slot).not.toBe(v[i - 1].slot); expect(new Set(A.changes(s)).size).toBe(5)
      for (let i = 0; i < A.ROUNDS; i++) { const r = A.rhythm(s, i), n = r.shown.length; let p = 1; while (!r.shown.every((d, j) => j < p || d === r.shown[j - p])) p++; expect(r.shown[n - p]).toBe(r.next); expect(n).toBeGreaterThanOrEqual(2 * p) } }
    expect(A.bestLoad(24)).toBeGreaterThan(20); expect(C.adu.files.reduce((a, f) => a + f.s, 0)).toBeGreaterThan(24) })
  it('latihan tidak memakai waktu, cerita berlanjut sesuai nilai', () => { const g = game(), m = g.minutes, r = A.tally('pola', { hit: 7, total: 7, slip: 0, left: 1 }); A.finish(g, 'adu_pola', 'latihan', r); expect(g.minutes).toBe(m); expect(g.stats['adu:pola']).toBe(100); W.state(g).game = { id: 'adu_pola', ok: 'algo_paham', no: 'algo_bingung' }; A.finish(g, 'adu_pola', 'kasus', r); expect(g.woes!.plan!.at(-1)!.id).toBe('algo_paham') })
})
describe('agensi', () => {
  it('terkunci sebelum Bab 3 dan tanpa modal', () => { const g = game(); g.chapter = 2; expect(G.found(g, 'x')).toBe(false); g.chapter = 3; g.money = 1000; expect(G.found(g, 'x')).toBe(false) })
  it('rekrut, bagi proyek, dibayar, dan untung kalau diurus', () => {
    const g = game(); expect(G.found(g, 'Studio Tes')).toBe(true); for (const c of G.candidates(g)) G.hire(g, c.name); expect(g.agency!.staff.length).toBe(2); const m = g.money
    for (let d = 0; d < 28; d++) { for (const s of g.agency!.staff) if (!s.job) { for (const o of G.offers(g)) if (o.skill === s.skill) G.accept(g, o.uid); const j = g.agency!.jobs.find(x => !x.staff && x.skill === s.skill) ?? g.agency!.jobs.find(x => !x.staff) ?? (G.offers(g)[0] && G.accept(g, G.offers(g)[0].uid) ? g.agency!.jobs.at(-1) : undefined); if (j) G.assign(g, j.uid, s.name) } G.briefed(g, 80); if (d % 4 === 0) G.treat(g); G.newDay(((g.minutes += E.DAY), g)) }
    expect(g.stats.proyek_tim).toBeGreaterThan(6); expect(g.money).toBeGreaterThan(m); expect(g.agency!.staff.length).toBe(2); console.log('untung 4 minggu', g.money - m, g.stats.proyek_tim) })
  it('gaji telat membuat tim pergi, tanpa saldo minus', () => { const g = game(); G.found(g, 'x'); for (const c of G.candidates(g)) G.hire(g, c.name); for (let d = 0; d < 14; d++) { g.money = 0; g.minutes += E.DAY; G.newDay(g); expect(g.money).toBe(0) } expect(g.agency!.staff.length).toBe(0) })
  it('satu orang satu proyek, dan pembatalan membebaskannya', () => { const g = game(); G.found(g, 'x'); const c = G.candidates(g)[0]; G.hire(g, c.name); const [a, b] = G.offers(g); G.accept(g, a.uid); G.accept(g, b.uid); G.assign(g, a.uid, c.name); G.assign(g, b.uid, c.name); expect(g.agency!.jobs.filter(j => j.staff).length).toBe(1); G.drop(g, b.uid); expect(g.agency!.staff[0].job).toBeNull(); expect(g.agency!.jobs.length).toBe(1) })
})
