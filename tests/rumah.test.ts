import { describe, expect, it } from 'vitest'
import { C } from '../src/core/content'
import * as E from '../src/core/engine'
import * as F from '../src/core/keluarga'
import * as V from '../src/core/kendaraan'
import * as H from '../src/core/pindah'
import * as R from '../src/core/room'
import * as U from '../src/core/rumah'
import * as W from '../src/core/rintangan'
import * as X from '../src/core/kasus'
import { migrate } from '../src/core/save'
const G = (money = 5e7, level = 20) => { const g = E.newGame({ name: 'A', handle: 'a.b', look: E.DEFAULT_LOOK, seed: 3, kos: { id: 'melati', room: 'lengkap', term: 'minggu' } }); g.money = money; g.level = level; g.minutes = 20 * E.DAY + 9 * 60; return g }
const huni = (id = 'griya') => { const g = G(); expect(U.beli(g, id, 'tunai', 0)).toBe(true); if (!g.rumah!.jadi) { U.bangun(g); g.rumah!.jadi = true; g.rumah!.siap = undefined } expect(U.tempati(g, H.pieces(g))).not.toBeNull(); return g }
const sehat = (g: E.GameState) => { const bad = Object.keys(g.room.at).map(k => [k, R.problem(g, k, g.room.at[k])]).filter(x => x[1]); expect(bad).toEqual([]); const ids = R.env(g).spots.map(s => s.id); for (const s of ['desk', 'bed', 'kitchen', 'wardrobe', 'shelf', 'door', ...U.house(g).plan.spots.map(x => x.id)]) expect(ids).toContain(s) }
describe('rumah sendiri', () => {
  it('tiap rumah yang dijual bisa ditempati dan semua barang muat', () => { for (const p of U.PASAR) { const g = huni(p.id); expect(g.kos.rent).toBe(0); sehat(g); expect(E.rentDay(g, E.day(g.minutes) + 7)).toBe(false) } })
  it('susunan petak apa pun tetap bisa dimasuki', () => {
    let a = 11; const roll = (n: number) => (a = (a * 48271) % 2147483647) % n, kinds = U.RUANG.map(r => r.k)
    for (let t = 0; t < 40; t++) { const g = huni(['griya', 'kavling', 'cluster'][t % 3]); while (roll(3) && (U.tambahLahan(g, roll(2) ? 'cols' : 'rows') || roll(2)));
      for (let i = 0; i < 9; i++) { const h = g.rumah!, c = roll(h.cols), r = roll(h.rows), no = U.renovasi(g, c, r, kinds[roll(kinds.length)]); if (no) expect(no).not.toMatch(/Saldo/) } sehat(g) }
  }, 120000)
  it('semua ruangan muat sekaligus di lahan terbesar', () => { const g = huni('kavling'), l = (['dapur', 'keluarga', 'garasi', 'kerja', 'baca', 'tamu', 'anak', 'taman'] as U.Isi[]), cells = ['3,1', '3,2', '0,2', '4,0', '4,1', '4,2', '2,2', '1,2']; l.forEach((k, i) => { const [c, r] = cells[i].split(',').map(Number); expect(U.renovasi(g, c, r, k), k).toBeNull() }); V.beli(g, 'mobil_keluarga'); sehat(g); expect(E.kosHouse(g).effect.speed).toBeCloseTo(0.11) })
  it('menambah lahan tidak menggeser perabot dari tempatnya', () => { const g = huni(), b = { ...g.room.at.bed }, w = R.sizeOf(g)[0]; U.tambahLahan(g, 'rows'); expect(g.room.at.bed.x).toBeCloseTo(b.x); expect(g.room.at.bed.z).toBeCloseTo(b.z - 1.2); expect(R.sizeOf(g)[0]).toBe(w) })
  it('KPR lunas tepat waktu, tidak pernah minus, dan syariah sesuai harga akad', () => { for (const cara of ['bank', 'syariah'] as const) for (const n of U.TENOR) { const g = G(); g.ledger.push({ key: 'inv:x', label: '', amount: 9e6, at: g.minutes }); const t = U.tawaran(g, 'griya', cara, n), was = g.money; expect(U.beli(g, 'griya', cara, n)).toBe(true); let k = 0; while (g.rumah!.kredit && k++ < 40) { g.minutes = (g.rumah!.kredit.hari - 1) * E.DAY + 5; U.newDay(g) } expect(k).toBe(n); const bayar = was - g.money; expect(Math.abs(bayar - t.total)).toBeLessThan(n * 1000 + 1000) } })
  it('penghasilan dan DP diperiksa', () => { const g = G(3e6); expect(U.tawaran(g, 'griya', 'bank', 16).why).toContain('penghasilan'); expect(U.beli(g, 'griya', 'bank', 16)).toBe(false); expect(g.money).toBe(3e6) })
  it('menunggak: denda, keringanan, lalu lelang tanpa game over', () => {
    const g = G(); g.ledger.push({ key: 'inv:x', label: '', amount: 9e6, at: g.minutes }); U.beli(g, 'griya', 'bank', 16); U.tempati(g, 5); const lewat = () => { g.money = 1000; g.minutes = (g.rumah!.kredit!.hari - 1) * E.DAY + 5; U.newDay(g) }
    const s = g.rumah!.kredit!.sisa; lewat(); expect(g.rumah!.kredit!.telat).toBe(1); expect(g.rumah!.kredit!.sisa).toBeGreaterThan(s); expect(U.keringanan(g)).toBe(true); expect(g.rumah!.kredit!.telat).toBe(0); for (let i = 0; i < 4; i++) lewat()
    expect(g.rumah).toBeUndefined(); expect(g.kos.id).toBe('melati'); expect(g.over).toBeUndefined(); expect(g.money).toBeGreaterThanOrEqual(0); expect(Object.keys(g.room.at).every(k => !R.problem(g, k, g.room.at[k]))).toBe(true)
  })
  it('simpanan rumah terbaca lagi, dan telat sewa kos berujung ke rumah sendiri', () => { const g = huni('cluster'), m = migrate(JSON.parse(JSON.stringify(g))); expect(m.kos.id).toBe('rumah'); sehat(m); g.kos = { id: 'melati', room: 'standar', rent: 130000, every: 7, due: 1 }; R.arrange(g, false); g.stats.debt = 1e5; X.evict(g); expect(g.over).toBeUndefined(); expect(g.kos.id).toBe('rumah') })
})
describe('kendaraan', () => {
  it('lebih cepat, menghabiskan bensin, dan kembali ke angkot saat kosong', () => { const g = G(); expect(V.tempuh(g, 30).menit).toBe(30); expect(V.beli(g, 'motor_matic')).toBe(true); expect(V.tempuh(g, 30).menit).toBe(15); let n = 0; while (!V.tempuh(g, 30).habis) { V.pergi(g, 30, 'kota'); n++ } expect(n).toBeGreaterThan(15); expect(V.pergi(g, 30, 'kota')).toBe(30); expect(V.isi(g, g.garasi!.list[0].n)).toBe(true); expect(V.aktif(g)!.isi).toBe(100); expect(V.servis(g, g.garasi!.list[0].n)).toBe(true); expect(V.jual(g, g.garasi!.list[0].n)).toBeGreaterThan(1e6); expect(V.aktif(g)).toBeNull() })
  it('mobil butuh rumah', () => { const g = G(); expect(V.halang(g, 'mobil_kecil')).toContain('rumah'); const h = huni(); expect(V.halang(h, 'mobil_kecil')).toBeNull() })
})
describe('keluarga', () => {
  const main = (g: E.GameState, id: string, pick = 0) => { const t = W.talk(g, id); let n: string | undefined = t.start; while (n) { const x: any = t.nodes[n]; E.apply(g, x.effects ?? []); if (x.options) { const o = x.options[Math.min(pick, x.options.length - 1)]; E.apply(g, o.effects ?? []); n = o.next } else n = x.end ? undefined : x.next } W.done(g); E.update(g) }
  for (const s of F.SIAPA) for (const pick of [0, 1]) it(`${s}: dari kenalan sampai punya anak (${pick ? 'adopsi' : 'lahir'})`, () => {
    const g = huni('kavling'); g.npcs[s].rel = 100; const obrol = () => { const d = E.pickDialogue(g, s), t = d.tree; let n: string | undefined = t.start; while (n) { const x: any = t.nodes[n]; E.apply(g, x.effects ?? []); if (x.options) { E.apply(g, x.options[0].effects ?? []); n = x.options[0].next } else n = x.end ? undefined : x.next } E.finishDialogue(g, s, d.id) }
    for (let i = 0; i < 8; i++) { obrol(); g.npcs[s].rel = 100 } expect(g.keluarga?.siapa).toBe(s); expect(F.bisaLamar(g)).toContain('seminggu'); g.minutes += 7 * E.DAY; expect(F.bisaLamar(g)).toBeNull(); F.lamar(g); main(g, 'lamar_' + s); expect('tunangan' in g.flags).toBe(true)
    expect(F.siapkan(g, 'pantai')).toBe(true); g.minutes = (g.keluarga!.pesta!.hari - 1) * E.DAY + 10 * 60; expect(E.npcAt(g, 'ibu').place).toBe('pantai'); W.state(g).ask = null; W.state(g).game = null; g.place = 'pantai'; F.step(g); expect(W.state(g).ask).toBe('nikah_' + s); main(g, 'nikah_' + s); expect(g.keluarga!.tahap).toBe('nikah')
    g.minutes = (E.day(g.minutes) + 6) * E.DAY + 18 * 60; expect(E.npcAt(g, s).place).toBe('room'); expect(F.bisaAnak(g)).toContain('kamar anak'); U.renovasi(g, 3, 1, 'anak'); expect(F.bisaAnak(g)).toBeNull(); main(g, 'anak_' + s, pick); const a = g.keluarga!.anak!; expect(a.cara).toBe(pick ? 'adopsi' : 'lahir')
    g.minutes = (a.hari - 1) * E.DAY + 60; F.newDay(g); expect(F.ada(g)).toBe(true); expect(U.house(g).plan.extra.some(p => p.prop === 'r_boks')).toBe(!pick); g.minutes = (a.hari + 11) * E.DAY + 60; F.newDay(g); g.minutes += 17 * 60; expect(E.npcAt(g, 'senja').place).toBe('room'); sehat(g); expect(g.money).toBeGreaterThan(0)
  })
  it('bisa diakhiri sebelum menikah, dan tidak pernah dipaksa', () => { const g = G(); E.setFlag(g, 'pacar_kirana'); E.setFlag(g, 'punya_pacar'); F.step(g); expect(F.putus(g)).toBe(true); expect(g.keluarga).toBeUndefined(); const h = G(); h.minutes += 60 * E.DAY; E.update(h); expect(h.keluarga).toBeUndefined() })
  it('tempat duduk semua tokoh ada', () => { for (const id of ['taman', 'pantai']) for (const s of id === 'taman' ? ['lane2', 'lane1', 'play1', 'bush', 'bench1'] : ['v8', 'v1', 'v2', 'v3', 'v5']) expect(C.environments[id].npcSpots![s]).toBeTruthy() })
})
