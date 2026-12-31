import { describe, expect, it } from 'vitest'
import * as E from '../src/core/engine'
import { mend, stamp, watch } from '../src/core/segel'
// @ts-expect-error plain JS shared with the worker
import { plausible } from '../worker/periksa.js'
const G = () => watch(E.newGame({ name: 'A', handle: 'a.b', look: E.DEFAULT_LOOK, seed: 3 }))
describe('segel', () => {
  it('mengembalikan angka yang diubah dari luar', () => { const g = G(), m = g.money; g.level = 50; g.money = 9e9; g.xp = 1e6; g.chapter = 9; expect(mend(g)).toBe(true); expect([g.level, g.money, g.xp, g.chapter]).toEqual([1, m, 0, 1]) })
  it('angka palsu tidak ikut lolos lewat aturan yang sah', () => { const g = G(), m = g.money; g.money = 9e9; E.ledger(g, 'uji', 'Uji', 5000); expect(g.money).toBe(m + 5000); g.level = 40; E.addXp(g, 30); expect(g.level).toBe(1); expect(g.xp).toBe(30); expect(mend(g)).toBe(false) })
  it('cap simpanan berubah kalau isinya diubah', () => { const g = G(), a = stamp(5, g); expect(stamp(5, JSON.parse(JSON.stringify(g)))).toBe(a); g.level = 9; expect(stamp(5, g)).not.toBe(a) })
})
describe('pemeriksaan server', () => {
  it('menerima permainan wajar', () => { const g = G(); expect(plausible(g)).toBe(true); for (const [level, chapter, day] of [[5, 1, 3], [8, 2, 8], [12, 2, 10], [22, 3, 25], [40, 5, 60], [100, 10, 260]]) expect(plausible({ ...g, level, chapter, minutes: day * 1440 }), `${level} hari ${day}`).toBe(true) })
  it('menolak yang mustahil', () => { const g = G(), bad = (o: object) => expect(plausible({ ...g, ...o }), JSON.stringify(o)).toBe(false); bad({ level: 50 }); bad({ level: 50, chapter: 6 }); bad({ level: 100, chapter: 10, minutes: 8 * 1440 }); bad({ level: 1.5 }); bad({ level: -3 }); bad({ money: 9e12 }); bad({ money: null }); bad({ xp: 1e6 }); bad({ chapter: 99 }) })
})
