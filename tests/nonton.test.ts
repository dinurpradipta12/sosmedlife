import { expect, it } from 'vitest'
import { C } from '../src/core/content'
import * as E from '../src/core/engine'
import * as N from '../src/core/nonton'
import { CERITA, lama } from '../src/ui/film'
const G = () => { const g = E.newGame({ name: 'Tes', handle: 'tes', look: E.DEFAULT_LOOK }); g.needs.mood = 30; return g }
it('tiap film punya adegan, dan film kedua di hari yang sama lebih kecil efeknya', () => {
  for (const f of N.FILM) { expect(CERITA[f.id].length).toBeGreaterThan(4); expect(lama(f.id)).toBeLessThan(60) } const g = G(), m = g.minutes; N.selesai(g, 'kucing', true); const naik = g.needs.mood - 30; expect(g.minutes - m).toBeGreaterThanOrEqual(N.MENIT); expect(naik).toBeGreaterThan(12); const a = g.needs.mood; N.selesai(g, 'laut', false); expect(g.needs.mood - a).toBeLessThan(naik / 2)
})
it('laptop tamu kafe menghadap pemiliknya', () => { for (const k of ['kafe_kota', 'kafe_taman', 'kafe_pantai']) { const e = C.environments[k], tamu = Object.values(e.npcSpots ?? {}).filter(q => (q as { sit?: boolean }).sit); for (const l of e.placements.filter(p => p.prop === 'laptop_tamu')) { const q = tamu.map(t => ({ t, d: Math.hypot(t.x - l.x, t.z - l.z) })).sort((a, b) => a.d - b.d)[0].t, r = (l.r * Math.PI) / 180; expect(Math.sin(r) * (q.x - l.x) + Math.cos(r) * (q.z - l.z), k).toBeGreaterThan(0.3) } } })
