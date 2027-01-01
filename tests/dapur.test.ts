import { expect, it } from 'vitest'
import * as D from '../src/core/dapur'
import * as E from '../src/core/engine'
import { ADA } from '../src/ui/makan'
import items from '../src/content/items.json'
const fresh = () => { const g = E.newGame({ name: 'Uji', handle: 'uji', look: E.DEFAULT_LOOK }); g.money = 1e6; return g }
it('every ingredient is sold, used and drawn; every dish is drawn', () => { const jual = Object.values(D.LAPAK).flatMap(l => l.jual); for (const b of D.BAHAN) { expect(jual, b.id).toContain(b.id); expect(ADA.bahan).toContain(b.id); expect(D.RESEP.some(r => b.id in r.butuh), b.id).toBe(true) } for (const r of D.RESEP) { expect(ADA.masak).toContain(r.id); for (const k of Object.keys(r.butuh)) expect(D.bahan(k), k).toBeTruthy() } expect(new Set(jual).size).toBe(D.BAHAN.length) })
it('buys, runs out of room, and cooks only with what is there', () => {
  const g = fresh(); expect(D.bisa(g, D.resep('dadar'))).toBe(true); expect(D.masak(g, 'rendang', false)).toBe(false); const m = g.money, h = D.harga(g, 'cabai'); expect(D.beli(g, 'cabai')).toBe('ok'); expect(g.money).toBe(m - h)
  g.needs.hunger = 20; expect(D.masak(g, 'dadar', false)).toBe(true); expect(g.needs.hunger).toBeGreaterThan(50); expect(D.punya(g, 'telur')).toBe(1); expect(D.pernah(g, 'dadar')).toBe(true)
  let n = 0; while (D.beli(g, 'beras') === 'ok') n++; expect(n).toBeGreaterThan(0); expect(D.terisi(g)).toBe(D.tempat(g).muat); g.money = 0; expect(D.beli(g, 'mi')).not.toBe('ok') })
it('keeps leftovers, throws out the old, and the fridge keeps longer', () => {
  const g = fresh(); expect(D.masak(g, 'dadar', true)).toBe(true); expect(D.lihat(g).jadi).toHaveLength(1); const a = D.awet(g, 'ikan'); g.room = { ...g.room, at: { ...g.room.at, fridge_mini: Object.values(g.room.at)[0] } }; expect(D.awet(g, 'ikan')).toBeGreaterThan(a); expect(D.hangatkan(g, 'dadar')).toBe(true); expect(D.lihat(g).jadi).toHaveLength(0)
  g.minutes += 1440 * 20; D.newDay(g); expect(D.punya(g, 'bayam')).toBe(0); expect(D.punya(g, 'beras')).toBeGreaterThan(0); expect(items.some(i => i.id === 'fridge_mini')).toBe(true) })
it('puts the harvest away once', () => { const g = fresh(); g.bag = { ...g.bag, mango: 2 }; expect(D.bawaPulang(g)).toBe(2); expect(D.punya(g, 'mangga')).toBe(2); expect(D.bawaPulang(g)).toBe(0) })
