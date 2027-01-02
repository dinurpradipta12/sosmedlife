import { expect, it } from 'vitest'
import { C } from '../src/core/content'
import * as E from '../src/core/engine'
import * as R from '../src/core/room'
import { migrate } from '../src/core/save'
it('a dining table from before it had chairs is moved or stored once', () => {
  for (const kos of ['melati', 'kenanga', 'anggrek', 'cempaka', 'dahlia']) {
    const g = E.newGame({ name: 'Tes', handle: 'tes', look: C.looks.player_f, seed: 7 }); g.kos = { ...g.kos, id: kos }; R.arrange(g, false); g.owned.push('meja_makan'); const d = g.room.at.bed; g.room.at.meja_makan = { x: d.x + 0.2, z: d.z, r: 0 }
    const s = migrate(JSON.parse(JSON.stringify(g))), t = s.room.at.meja_makan; if (t) expect(R.problem(s, 'meja_makan', t)).toBeNull(); expect(s.owned).toContain('meja_makan'); expect(migrate(JSON.parse(JSON.stringify(s))).room.at.meja_makan).toEqual(t)
  }
})
