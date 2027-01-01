import { describe, expect, it } from 'vitest'
import * as R from '../src/core/balap'
import * as E from '../src/core/engine'
import * as H from '../src/core/hiburan'
import * as I from '../src/core/ikan'
import * as L from '../src/core/pancing'
import * as A from '../src/core/pet'
import * as T from '../src/core/tangkap'
const fresh = () => { const g = E.newGame({ name: 'Tes', handle: 'tes', look: E.DEFAULT_LOOK }); g.money = 2e6; return g }
/** Looks ahead like a careful player. `skill` 0 never reacts. */
const ride = (seed: number, skill: boolean) => { const r = R.race(seed); for (let i = 0; i < 60 * 120 && !r.me.done; i++) { if (skill && r.wait <= 0) { const b = r.me, near = r.things.filter(o => !o.hit && o.s > b.s && o.s < b.s + 9), bad = near.filter(o => o.kind !== 'teh'); if (bad.some(o => o.lane === b.lane)) { const ok = [-1, 0, 1].filter(l => !bad.some(o => o.lane === l)).sort((p, q) => Math.abs(p - b.lane) - Math.abs(q - b.lane)); if (ok.length) R.steer(r, ok[0] > b.lane ? 1 : -1) } else { const tea = near.find(o => o.kind === 'teh'); if (tea && tea.lane !== b.lane && !bad.length) R.steer(r, tea.lane > b.lane ? 1 : -1) } } R.step(r, 1 / 60) } return r }
describe('balap', () => {
  const seeds = [...Array(40)].map((_, i) => i * 7919 + 3)
  it('leaves a lane open in every row', () => { for (const s of seeds) { const by = new Map<number, number>(); for (const o of R.track(s)) if (o.kind !== 'teh') by.set(o.s, (by.get(o.s) ?? 0) + 1); expect(Math.max(...by.values())).toBeLessThan(3) } })
  it('rewards dodging: careful riders usually win, idle ones do not', () => { const a = seeds.map(s => R.place(ride(s, true))), b = seeds.map(s => R.place(ride(s, false))), avg = (l: number[]) => l.reduce((x, y) => x + y) / l.length; expect(avg(a)).toBeLessThan(1.9); expect(avg(b)).toBeGreaterThan(3); expect(b.filter(p => p === 1).length).toBeLessThan(4) })
  it('lasts about 40 seconds', () => { const t = ride(5, true).me.done; expect(t).toBeGreaterThan(30); expect(t).toBeLessThan(60) })
})
describe('mancing', () => {
  const fishing = (seed: number, how: 'pandai' | 'tahan' | 'diam') => { const l = L.start(seed); let i = 0; while (!L.over(l) && i++ < 60 * 200) { if (l.at === 'gigit' && l.left < 1.2 && how !== 'diam') L.tap(l); L.step(l, 1 / 60, how === 'tahan' || (how === 'pandai' && !l.lawan)) } return { l, i } }, avg = (how: 'pandai' | 'tahan' | 'diam') => { let n = 0; for (let s = 1; s < 21; s++) { const a = fishing(s, how); n += a.l.got.length; expect(a.i).toBeLessThan(60 * 140) } return n / 20 }
  it('letting go while the fish fights nearly always lands it, just holding still catches some, and doing nothing catches none', () => { const a = avg('pandai'), b = avg('tahan'); expect(a).toBeGreaterThan(6); expect(a).toBeLessThan(16); expect(b).toBeGreaterThan(1.5); expect(b).toBeLessThan(a - 1); expect(avg('diam')).toBe(0) })
})
describe('tangkap', () => { it('chasing treats scores well, standing still does not', () => { const run = (move: boolean) => { const c = T.start(9); while (c.t < T.SECS) { if (move) { const f = c.items.filter(i => i.kind !== 'sabun').sort((a, b) => a.y - b.y)[0]; if (f) c.to = f.x } T.step(c, 1 / 60) } return c.score }; expect(run(true)).toBeGreaterThan(30); expect(run(false)).toBeLessThan(run(true) / 2) }) })
describe('hiburan', () => {
  it('pays the race prize once a day and only for a real visit', () => { const g = fresh(), m = g.money; expect(H.finish(g, 'balap', false, { score: 40, place: 1 }).money).toBe(0); expect(g.money).toBe(m); expect(H.finish(g, 'balap', true, { score: 39, place: 1 })).toEqual({ money: 50000, record: true }); expect(H.finish(g, 'balap', true, { score: 45, place: 1 })).toEqual({ money: 0, record: false }) })
  it('caps what fish can earn in a day', () => { const g = fresh(); g.minutes = 600; let sum = 0; for (let i = 0; i < 4; i++) { g.minutes = 600; sum += H.finish(g, 'mancing', true, { score: 4, ikan: Array(4).fill({ id: 'gurame', cm: 55 }) }).money } expect(sum).toBe(H.CAP) })
})
describe('peliharaan', () => {
  it('the shop opens at level 7 and stays open', () => { const g = fresh(); expect(A.adopt(g, 'kucing', 'oren', 'Mochi')).toBe('level'); g.level = 7; E.update(g); expect(A.canVisit(g)).toBe(true); expect('petshop' in g.flags).toBe(true); expect(A.adopt(g, 'kucing', 'oren', 'Mochi')).toBe('ok'); expect(A.walking(g)?.name).toBe('Mochi'); expect(g.money).toBe(2e6 - A.kind('kucing').price) })
  it('needs money and room', () => { const g = fresh(); g.level = 7; g.money = 0; expect(A.adopt(g, 'anjing', 'x', '')).toBe('kurang'); g.money = 9e6; for (let i = 0; i < A.MAX; i++) expect(A.adopt(g, 'hamster', 'x', '')).toBe('ok'); expect(A.adopt(g, 'hamster', 'x', '')).toBe('penuh') })
  it('hungry pets sulk but never go below zero', () => { const g = fresh(); g.level = 7; A.adopt(g, 'anjing', 'x', 'Bo'); for (let i = 0; i < 9; i++) A.newDay(g); const p = A.list(g)[0]; expect(p.food).toBe(0); expect(p.love).toBe(0); expect(A.feed(g, p.id)).toBe(true); expect(p.food).toBe(45) })
})
describe('level', () => {
  it('needs about twice the old effort for level 7', () => { let n = 0; for (let l = 1; l < 7; l++) n += E.xpFor(l); expect(n).toBeGreaterThan(1400); expect(n).toBeLessThan(1800) })
  it('slows down after a full day of learning', () => { const g = fresh(); g.level = 30; const room = E.xpRoom(g), x = g.xp; E.addXp(g, room); expect(g.xp - x).toBe(room); E.addXp(g, 30); expect(g.xp - x).toBe(room + 10) })
})
describe('uang masuk', () => {
  it('announces every payment once with its sender, never expenses or the starting money', () => {
    const g = fresh(), cash = () => (g.rewards ?? []).filter(r => r.kind === 'uang'); expect(cash()).toEqual([]); E.issueInvoice(g, 'x', 'Poster', 'Bu Tari', 90000); E.payInvoice(g, 'x'); E.payInvoice(g, 'x'); E.ledger(g, 'jajan', 'Teh', -5000)
    expect(cash()).toHaveLength(1); expect(cash()[0]).toMatchObject({ amount: 90000, label: 'Dari Bu Tari', note: 'Poster' }); expect(E.takeRewards(g).some(r => r.kind === 'uang')).toBe(true); expect(g.rewards).toEqual([])
  })
})

describe('ikan', () => {
  it('ukuran dan kelas menentukan harga, dari yang kecil sampai legenda', () => { for (const f of I.FISH) { const a = I.harga({ id: f.id, cm: f.cm[0] }), b = I.harga({ id: f.id, cm: f.cm[1] }); if (f.kelas !== 'barang') expect(b).toBeGreaterThan(a) } const avg = (k: string) => { const l = I.FISH.filter(f => f.kelas === k); return l.reduce((a, f) => a + f.worth, 0) / l.length }, o = ['barang', 'biasa', 'bagus', 'langka', 'emas', 'purba', 'legenda'].map(avg); for (let i = 1; i < o.length; i++) expect(o[i]).toBeGreaterThan(o[i - 1] * 1.5) })
  it('semua jenis bisa muncul, yang langka jarang, dan hilang saat danau sudah ramai', () => { const n: Record<string, number> = {}, N = 60000; for (let i = 0; i < N; i++) { const f = I.bite(7, i), cm = I.ukur(f, 7, i); expect(cm).toBeGreaterThanOrEqual(f.cm[0]); expect(cm).toBeLessThanOrEqual(f.cm[1]); n[f.kelas] = (n[f.kelas] ?? 0) + 1; expect(I.KELAS[I.bite(7, i, true).kelas].urut).toBeLessThan(3) } expect(n.biasa / N).toBeGreaterThan(0.5); expect(n.langka / N).toBeLessThan(0.08); expect(n.emas / N).toBeLessThan(0.02); expect(n.purba).toBeLessThan(n.emas); expect(n.legenda).toBeGreaterThan(20); expect(n.legenda).toBeLessThan(n.purba) })
  it('ikan langka tetap laku di atas batas harian, dan tercatat di koleksi', () => { const g = fresh(); g.minutes = 600; H.finish(g, 'mancing', true, { score: 9, ikan: Array(9).fill({ id: 'gurame', cm: 55 }) }); g.minutes = 600; const r = H.finish(g, 'mancing', true, { score: 1, ikan: [{ id: 'naga', cm: 200 }, { id: 'nila', cm: 20 }] }); expect(r.money).toBe(I.harga({ id: 'naga', cm: 200 })); expect(r.laku![1].uang).toBe(0); expect(g.stats['ikan_cm:naga']).toBe(200); g.minutes = 600; H.finish(g, 'mancing', true, { score: 0, ikan: [] }); g.minutes = 600; expect(H.sepi(g)).toBe(true); g.minutes += E.DAY; expect(H.sepi(g)).toBe(false) })
  it('uang mancing sehari wajar', () => { let sum = 0, hari = 400; for (let d = 0; d < hari; d++) { let cap = H.CAP; for (let s = 0; s < 5; s++) for (let i = 0; i < 9; i++) { const f = I.bite(d * 97 + s, i, s >= H.RAMAI), t = { id: f.id, cm: I.ukur(f, d * 97 + s, i) }, u = I.harga(t); if (I.urut(f.id) >= 3) sum += u; else { const x = Math.min(u, cap); cap -= x; sum += x } } } console.log('rata mancing 5 kali sehari', sum / hari); expect(sum / hari).toBeLessThan(260000); expect(sum / hari).toBeGreaterThan(90000) })
})
