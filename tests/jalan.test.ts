import { describe, expect, it } from 'vitest'
import D from '../src/content/drama.json'
import * as E from '../src/core/engine'
import { C } from '../src/core/content'
import * as P from '../src/core/perjalanan'
import * as S from '../src/core/social'
import * as T from '../src/core/temu'
const baru = () => { const g = E.newGame({ name: 'Tes', handle: 'tes', look: C.looks.player_f, seed: 7 } as Parameters<typeof E.newGame>[0]); g.level = 8; g.money = 300000; return g }
describe('perjalanan', () => {
  it('selalu bisa jalan kaki, walau uang habis', () => { const g = baru(); g.money = 0; const l = P.pilihan(g, 20); expect(l.find(p => p.moda === 'kaki')!.halang).toBeNull(); expect(l.find(p => p.moda === 'ngojek_motor')!.halang).toBeTruthy(); expect(P.jalan(g, 'kota', 20, 'ngojek_motor')).toBeNull(); expect(g.money).toBe(0) })
  it('Ngojek dibayar sekali, dinilai sekali', () => { const g = baru(), m = P.jalan(g, 'kota', 25, 'ngojek_motor')!; expect(m).toBeLessThan(25); expect(g.money).toBe(300000 - P.tarif(25, false)); expect(P.nilai(g, 5, 2000)).toBe(true); expect(P.nilai(g, 1, 5000)).toBe(false); expect(g.ngojek!.riwayat[0].bintang).toBe(5) })
  it('kendaraan sendiri dipakai langsung kalau bensinnya cukup', () => { const g = baru(); expect(P.utama(g, 20)).toBeNull(); g.garasi = { list: [{ id: 'motor_matic', n: 1, isi: 90, aus: 0, km: 0 }], pakai: 1 }; expect(P.utama(g, 20)!.rupa).toBe('motor'); g.garasi.list[0].isi = 1; expect(P.utama(g, 20)).toBeNull() })
})
describe('temu klien', () => {
  const g0 = () => { const g = baru(); g.temu = { n: 0, client: 'Rajut Senja', di: 'kota', at: g.minutes + 120 }; return g }
  it('hanya bisa di tempat dan waktunya', () => { const g = g0(); expect(T.siap(g)).toBe(false); g.place = 'kota'; expect(T.siap(g)).toBe(false); g.minutes += 90; expect(T.siap(g)).toBe(true); const r = T.jawab(g, T.soal(g.temu!).o.find(o => o.v === 2)!.i)!; expect(r.uang).toBeGreaterThan(0); expect(g.temu).toBeNull() })
  it('telat dipotong, tidak datang dibatalkan', () => { const a = g0(), b = g0(); for (const [g, l] of [[a, 0], [b, 50]] as const) { g.place = 'kota'; g.minutes = g.temu!.at + l } expect(T.jawab(b, 0)!.uang).toBeLessThan(T.jawab(a, 0)!.uang); const c = g0(); E.pass(c, 400); expect(c.temu).toBeNull() })
  it('undangan datang sendiri', () => { const g = baru(); for (let i = 0; i < 12 && !g.stats.temu_n; i++) E.pass(g, 1440); expect(g.stats.temu_n).toBeGreaterThan(0) })
})
describe('drama Nyetok', () => {
  it('dua belas akun, empat episode, tanpa kalimat kembar', () => { expect(D.length).toBe(12); const s = D.flatMap(d => d.eps.flatMap(e => e.b.map(b => b.s))); expect(new Set(s).size).toBe(s.length); for (const d of D) { expect(d.eps.length).toBe(4); expect(C.social.authors.some(a => a.id === 'dr_' + d.id)).toBe(true) } })
  it('muncul tiap hari dan semua akun kebagian dalam dua hari', () => { const g = baru(); g.minutes = 1440 * 6 + 1300; const f = S.feed(g, 'nyetok').filter(p => p.drama); expect(new Set(f.map(p => p.by)).size).toBe(12); expect(f.some(p => p.at > 1440 * 6)).toBe(true); expect(S.byAuthor(g, 'nyetok', 'dr_meong').length).toBe(4) })
})
