import { describe, expect, it } from 'vitest'
import { C } from '../src/core/content'
import * as E from '../src/core/engine'
import * as M from '../src/core/surel'
import * as N from '../src/core/rencana'
const game = () => { const g = E.newGame({ name: 'Tes', handle: 'tes', look: C.looks.player_f, seed: 4 }); for (const f of ['class_done', 'first_income']) E.setFlag(g, f); return g }
const days = (g: E.GameState, n: number) => { for (let i = 0; i < n; i++) { g.money = 1e6; E.pass(g, E.DAY) } }
describe('email', () => {
  it('klien menulis hampir tiap hari dan bergantian', () => { const g = game(), seen = new Set<string>(); for (let i = 0; i < 60; i++) { days(g, 1); for (const m of g.mail!.box) seen.add(m.def) } expect(seen.size).toBeGreaterThan(9); expect(g.mail!.box.length).toBeLessThanOrEqual(24) })
  it('dibalas sekali saja, lalu jawabannya datang; yang lewat dua hari tertutup', () => {
    const g = game(); E.pass(g, 600); g.mail = { read: {}, day: 1, box: [{ id: 'm1.0', def: 'harga', at: 600 }, { id: 'm1.1', def: 'komplain', at: 600 }] }; const m = g.money; expect(M.waiting(g)).toBe(2); expect(M.reply(g, 'm1.0', 0)).toBe(true); expect(g.money).toBe(m + 140000); expect(M.reply(g, 'm1.0', 0)).toBe(false); expect(g.money).toBe(m + 140000)
    expect(M.letters(g).some(l => l.id === 'm1.0r')).toBe(false); E.pass(g, 30); expect(M.letters(g).some(l => l.id === 'm1.0r')).toBe(true); E.pass(g, M.LIVE); expect(M.reply(g, 'm1.1', 0)).toBe(false) })
  it('pekerjaan dan pembayaran masuk sebagai email', () => { const g = game(); g.mail = { read: {}, day: 1, box: [{ id: 'm1.0', def: 'gig_bazar', at: 1 }] }; M.reply(g, 'm1.0', 0); expect(g.tasks.at(-1)?.def).toBe('gig_poster'); const l = M.letters(g).find(x => x.id === 't:gig_poster')!; expect(l.body).toContain('Rp175.000'); const n = M.unread(g); M.read(g, l.id); expect(M.unread(g)).toBe(n - 1); M.readAll(g); expect(M.unread(g)).toBe(0) })
})
describe('rencana konten', () => {
  const plan = (day: number, slot: number, pillar: N.Pillar) => ({ day, slot, app: 'reads' as const, acct: 'me', pillar, text: 'Ceritakan hari ini. Menurutmu bagaimana?' })
  it('tayang sendiri tepat waktu tanpa kuota, juga saat tidur', () => { const g = game(); g.quota = 0; g.social.accounts.push({ id: 'k_x', handle: 'x', name: 'X', bio: '', kind: 'klien', base: 10 }); expect(N.save(g, plan(1, 0, 'Edukasi'))).toBe(false); expect(N.save(g, { ...plan(1, 2, 'Edukasi'), acct: 'k_x' })).toBe(true); expect(N.save(g, plan(1, 2, 'Hiburan'))).toBe(true); expect(g.plan!.length).toBe(1); N.save(g, { ...plan(2, 0, 'Edukasi'), acct: 'k_x' }); g.minutes = 18 * 60; E.pass(g, 14 * 60 + 30, true); expect(g.plan!.every(p => p.post)).toBe(true); expect(g.social.posts.map(p => p.acct)).toEqual(['me', 'k_x']); expect(g.social.acct).toBe('me'); expect(g.social.posts[0].at).toBe(19 * 60); N.remove(g, g.plan![0].id); expect(g.plan!.length).toBe(2) })
  it('minggu yang konsisten dan beragam mendapat bonus', () => { const run = (ps: N.Pillar[]) => { const g = game(); ps.forEach((p, i) => N.save(g, plan(2 + i, 1, p))); const s = g.skills.strategi; days(g, 7); return g.skills.strategi - s }; expect(run(['Edukasi', 'Hiburan', 'Promosi', 'Komunitas', 'Edukasi']) - run(['Promosi', 'Promosi', 'Promosi', 'Promosi', 'Promosi'])).toBe(14) })
  it('catatan sendiri bisa digeser dan dihapus', () => { const g = game(); expect(N.add(g, '  ')).toBe(false); N.add(g, 'Beli kopi'); const id = g.todo![0].id; N.shift(g, id, 1); N.shift(g, id, 1); N.shift(g, id, 1); expect(g.todo![0].col).toBe(2); N.drop(g, id); expect(g.todo).toEqual([]) })
})
