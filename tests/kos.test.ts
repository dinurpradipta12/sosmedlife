import { describe, expect, it } from 'vitest'
import { C } from '../src/core/content'
import * as E from '../src/core/engine'
import * as R from '../src/core/room'
import { migrate } from '../src/core/save'
const G = (id = 'kenanga') => { const g = E.newGame({ name: 'A', handle: 'a.b', look: E.DEFAULT_LOOK, seed: 3, kos: { id: 'melati', room: 'lengkap', term: 'minggu' } }); g.kos = { ...g.kos, id }; R.arrange(g, false); return g }
describe('kamar tiap kos', () => {
  for (const h of C.kos.houses) it(h.name + ': semua muat dan bisa didatangi', () => {
    const g = G(h.id), bad = Object.keys(g.room.at).map(k => [k, R.problem(g, k, g.room.at[k])]).filter(x => x[1]); expect(bad).toEqual([])
    const ids = R.env(g).spots.map(s => s.id); for (const s of ['desk', 'bed', 'kitchen', 'wardrobe', 'shelf', 'door', ...h.plan.spots.map(x => x.id)]) expect(ids).toContain(s); expect(Object.keys(g.room.at)).toEqual(expect.arrayContaining(['fan', 'plant', 'lamp_floor']))
  })
  it('bentuknya tidak ada yang sama', () => { const s = C.kos.houses.map(h => [h.plan.size.join('x'), h.plan.pattern, h.plan.walls]); for (const i of [0, 1, 2]) expect(new Set(s.map(x => x[i])).size).toBe(s.length) })
  it('simpanan lama ditata ulang tanpa kehilangan barang', () => { for (const h of C.kos.houses) { const g = G('kenanga'); g.owned.push('sofa'); R.unpack(g, 'sofa'); delete g.room.plan; g.kos.id = h.id; const m = migrate(JSON.parse(JSON.stringify(g))); expect(m.room.plan).toBe(h.id); expect(m.owned).toContain('sofa'); for (const k of Object.keys(m.room.at)) expect(R.problem(m, k, m.room.at[k]), h.id + ' ' + k).toBeNull() } })
})
