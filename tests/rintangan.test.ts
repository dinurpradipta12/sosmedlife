import { describe, expect, it } from 'vitest'
import { C } from '../src/core/content'
import * as E from '../src/core/engine'
import * as W from '../src/core/rintangan'
const game = () => { const g = E.newGame({ name: 'Tes', handle: 'tes', look: C.looks.player_f }); E.setFlag(g, 'class_done'); E.setFlag(g, 'kerja_dinur'); g.portfolio.push({ task: 'caption_tari', stars: 3, at: 0, note: '' }); g.needs.energy = 90; return g }
describe('rintangan', () => {
  it('semua muncul dalam tiga minggu, tidak berurutan sama, dan tidak saat tidur', () => {
    const g = game(), seen: string[] = []; for (let i = 0; i < 21 * 96; i++) { g.needs.energy = g.needs.hunger = 80; E.tick(g, 15); if (g.woes?.ask) { seen.push(g.woes.ask); W.done(g) } }
    expect(new Set(seen)).toEqual(new Set(C.rintangan.list.map(w => w.id))); expect(seen.length).toBeLessThan(40); for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1])
    const s = game(); s.minutes = 22 * 60; E.sleep(s); expect(s.woes?.ask ?? null).toBeNull() })
  it('kuota habis menutup media sosial di kamar, tapi WiFi kafe tetap jalan', () => {
    const g = game(); W.spend(g, 100); expect(W.online(g)).toBe(false); g.place = 'cafe'; expect(W.online(g)).toBe(true); g.place = 'room'; g.money = 0; expect(W.buy(g, 'hemat')).toBe(false); expect(W.ask(g)).toBe(true); expect(W.ask(g)).toBe(false); expect(W.online(g)).toBe(true); g.money = 50000; expect(W.buy(g, 'penuh')).toBe(true); expect(W.quota(g)).toBe(100) })
  it('WiFi lemot memperlambat kerja lalu hilang sendiri', () => { const g = game(), d = E.taskDef('caption_tari'), a = E.workMinutes(g, d); W.start(g, 'wifi', 4); expect(E.workMinutes(g, d)).toBeGreaterThan(a); g.minutes += 300; expect(E.workMinutes(g, d)).toBe(a) })
})
