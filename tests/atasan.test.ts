import { describe, expect, it } from 'vitest'
import * as B from '../src/core/atasan'
import { C, crossCheck } from '../src/core/content'
import * as E from '../src/core/engine'
import { dialogue } from '../src/core/schema'
const hired = () => { const g = E.newGame({ name: 'Tes', handle: 'tes', look: C.looks.player_f }); E.setFlag(g, 'first_income'); g.minutes = 10 * 60; E.apply(g, C.dialogues.dinur_first.nodes.f.effects); return g }
/** Walks an agenda picking the best or the worst answers. */
const play = (g: E.GameState, best: boolean) => { const a = B.waiting(g)!, t = E.pickDialogue(g, 'dinur').tree; let n = t.nodes[t.start], i = 0; while (n && i++ < 40) { E.apply(g, n.effects); if (n.end) break; if (n.options) { const v = (o: (typeof n.options)[number]) => { const e = o.effects?.find(e => e.type === 'boss'); return e?.type === 'boss' ? e.add ?? 0 : 0 }, o = n === t.nodes[t.start] ? n.options[0] : [...n.options].sort((x, y) => (best ? v(y) - v(x) : v(x) - v(y)))[0]; E.apply(g, o.effects); n = t.nodes[o.next!] } else n = t.nodes[n.next!] } E.finishDialogue(g, 'dinur', 'agenda'); return a }
describe('Dinur', () => {
  it('konten valid dan semua dialog agenda utuh', () => { expect(crossCheck()).toEqual([]); const g = hired(); for (const a of C.atasan.agenda) expect(dialogue.safeParse(B.talk(g, a)).success, a.id).toBe(true) })
  it('langsung memberi agenda setelah direkrut, dan hanya sekali direkrut', () => { const g = hired(); expect(B.waiting(g)).toBeTruthy(); expect(g.messages.at(-1)!.from).toBe('Dinur'); const c = g.boss!.count; B.act(g, 'hire'); expect(g.boss!.count).toBe(c) })
  it('jawaban bagus dibayar lebih besar daripada jawaban buruk', () => {
    const run = (best: boolean) => { const g = hired(); g.boss!.id = 't_roti'; const m = g.money, r = g.reputation; play(g, best); return [g.money - m, g.reputation - r] }; const [a, ra] = run(true), [b, rb] = run(false); expect(a).toBe(250000); expect(b).toBeLessThan(a); expect(ra).toBeGreaterThan(rb) })
  it('semua jenis agenda muncul dalam tiga minggu, gaji masuk, tidak pernah berulang berturut-turut', () => {
    const g = hired(), seen: string[] = []; for (let d = 0; d < 21; d++) { g.needs.energy = g.needs.hunger = 90; g.minutes = Math.floor(g.minutes / E.DAY) * E.DAY + 600; for (let i = 0; i < 3 && B.waiting(g); i++) { seen.push(play(g, true).id); for (const t of g.tasks) t.status = 'closed' } E.pass(g, E.DAY) }
    expect(new Set(seen.map(id => B.agenda(id)!.kind)).size).toBe(4); expect(seen.length).toBeGreaterThan(14); for (let i = 1; i < seen.length; i++) expect(seen[i]).not.toBe(seen[i - 1]); expect(g.ledger.filter(l => l.key.startsWith('wage:')).length).toBeGreaterThanOrEqual(2) })
  it('menolak itu aman, mengabaikan sedikit mengurangi hubungan', () => { const g = hired(), r = g.npcs.dinur.rel; B.act(g, 'skip'); expect(B.waiting(g)).toBeNull(); E.pass(g, E.DAY); expect(g.npcs.dinur.rel).toBe(r); E.pass(g, E.DAY); expect(g.npcs.dinur.rel).toBeLessThan(r) })
  it('tugas titipan Dinur tidak masuk papan loker', () => { const g = hired(); for (let d = 0; d < 10; d++) { expect(E.gigsToday(g).some(id => id.startsWith('d_'))).toBe(false); E.pass(g, E.DAY) } })
})
it('simpanan lama mendapat Dinur, dan jawaban terbaik tidak selalu di urutan pertama', async () => {
  const { migrate } = await import('../src/core/save'); const old = E.newGame({ name: 'Lama', handle: 'lama', look: C.looks.player_m }) as any; delete old.npcs.dinur; const g = migrate(old); expect(g.npcs.dinur.met).toBe(false)
  E.apply(g, [{ type: 'boss', do: 'hire' }]); const at = [0, 0, 0]; for (const a of C.atasan.agenda) for (const [id, n] of Object.entries(B.talk(g, a).nodes)) if (id[0] === 'q') at[n.options!.findIndex(o => o.effects!.some(e => e.type === 'boss' && e.add === 1))]++; for (const n of at) expect(n).toBeGreaterThan(4)
})
