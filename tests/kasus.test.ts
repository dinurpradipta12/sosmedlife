import { describe, expect, it } from 'vitest'
import { C } from '../src/core/content'
import * as E from '../src/core/engine'
import * as W from '../src/core/rintangan'
import * as X from '../src/core/kasus'
import * as G from '../src/core/agensi'
import * as T from '../src/core/target'
import * as S from '../src/core/social'
import { migrate } from '../src/core/save'
import { hashRoll } from '../src/core/rng'
const game = (seed = 5) => { const g = E.newGame({ name: 'Tes', handle: 'tes.aja', look: C.looks.player_f, seed }); for (const f of ['class_done', 'kerja_dinur', 'first_income']) E.setFlag(g, f); for (const t of ['caption_tari', 'gig_reply']) g.portfolio.push({ task: t, stars: 3, at: 0, note: '' }); return g }
const fresh = (g: E.GameState) => { for (const k of Object.keys(g.needs)) g.needs[k] = 80 }
/** Plays the waiting scene, choosing by `pick`, and any mini-game that follows. */
function play(g: E.GameState, pick: (n: number) => number, q: number, said: string[] = []) {
  const id = g.woes!.ask!, d = W.talk(g, id); let at: string | undefined = d.start
  for (let i = 0; at && i < 12; i++) { const n: (typeof d.nodes)[string] = d.nodes[at]; said.push(n.text); E.apply(g, n.effects); if (n.options) { const ok = n.options.filter(o => !o.require || E.check(g, o.require)); expect(ok.length).toBeGreaterThan(0); const o = ok[pick(ok.length) % ok.length]; said.push(o.t); E.apply(g, o.effects); at = o.next } else at = n.next }
  E.finishDialogue(g, undefined, 'woe'); W.done(g); if (g.woes!.game) X.played(g, q); return id
}
describe('masalah panjang', () => {
  it('berjalan tanpa akhir, dengan nama dan jumlah berganti, tanpa teks bocor', () => {
    const seen = new Set<string>(), said: string[] = []
    for (let seed = 1; seed <= 30; seed++) { const g = game(seed); E.setFlag(g, 'first_post'); let k = 0, late = 0; const team = () => { if (seed % 2 || g.agency) return; g.chapter = 3; g.money = 5e6; G.found(g, 'Tes'); G.upgrade(g); for (const c of G.candidates(g)) G.hire(g, c.name) }; for (let i = 0; i < 90 * 96; i++) { fresh(g); if (i % 96 === 0) { team(); if (g.agency) { for (const c of G.candidates(g)) G.hire(g, c.name); for (const o of G.offers(g)) G.accept(g, o.uid); for (const j of g.agency.jobs) { const free = g.agency.staff.find(x => !x.job); if (!j.staff && free) G.assign(g, j.uid, free.name) } } } if (i % 96 === 0) g.money = seed % 3 ? 2e6 : 3e4; if (g.over) { X.comeback(g); expect(g.over).toBeUndefined() } E.tick(g, 15); if (g.woes?.ask) { seen.add(play(g, n => Math.floor(hashRoll(seed, 'p' + k++) * n), (k * 37 + seed * 13) % 100, said)); if (i > 80 * 96) late++ } expect(g.money).toBeGreaterThanOrEqual(0) } expect(late).toBeGreaterThan(3); expect(g.stats.kasus).toBeGreaterThan(4) }
    expect(C.rintangan.list.map(w => w.id).filter(x => !seen.has(x))).toEqual([]); expect(said.filter(t => /[{}]|NaN|undefined/.test(t.replaceAll('{name}', '')))).toEqual([])
    const asks = said.filter(t => t.includes('Aku lagi kepepet')); expect(new Set(asks).size).toBeGreaterThan(3)
  }, 60000)
  it('sewa menunggak: diperingatkan, lalu diusir dan game over; bisa merantau lagi', () => {
    const g = game(); g.money = 1000; E.pass(g, 7 * E.DAY); expect(g.stats.debt).toBe(200000); expect(X.daysLeft(g)).toBe(5); const seen: string[] = []
    for (let i = 0; i < 9 * 96 && !g.over; i++) { fresh(g); E.tick(g, 15); if (g.woes?.ask) { if (W.def(g.woes.ask)!.arc === 'sewa') { seen.push(g.woes.ask); g.woes.ask = null } else W.done(g) } g.money = 1000 }
    expect(seen).toEqual(['sewa_telat', 'sewa_akhir']); expect(g.over?.days).toBe(13); const m = g.minutes; E.tick(g, 60); expect(g.minutes).toBe(m)
    g.skills.menulis = 99; const back = migrate(JSON.parse(JSON.stringify(g))); X.comeback(back); expect(back.over).toBeUndefined(); expect(back.stats.debt).toBe(0); expect(back.kos.id).toBe('melati'); expect(back.skills.menulis).toBe(99); expect(E.weekday(back.minutes)).toBe(0); expect(back.money).toBeGreaterThan(250000); E.tick(back, 60); expect(back.over).toBeUndefined() })
  it('sewa bisa dibayar awal, dicicil, dan ditolong Ibu', () => {
    const g = game(); E.pass(g, 5 * E.DAY); const m = g.money; expect(X.pay(g, 'bayar')).toBe(true); expect(g.money).toBe(m - 200000); E.pass(g, 3 * E.DAY); expect(g.money).toBe(m - 200000); expect(g.stats.debt ?? 0).toBe(0)
    g.money = 0; E.pass(g, 6 * E.DAY); expect(g.stats.debt).toBe(200000); g.money = 100000; const d = X.daysLeft(g); expect(X.pay(g, 'separuh')).toBe(true); expect(g.stats.debt).toBe(100000); expect(X.daysLeft(g)).toBe(d + 2); expect(X.pay(g, 'ibu')).toBe(true); expect(g.stats.debt).toBe(0); expect(g.money).toBe(0); expect(X.daysLeft(g)).toBe(99) })
  it('viral muncul di beranda, mengurangi loker, dan reda setelah klarifikasi', () => {
    const g = game(); g.minutes += 3 * E.DAY; W.state(g).ask = 'pinjam_viral'; X.apply(g, { type: 'viral', id: 'pinjam' }); const p = S.feed(g, 'reads').find(x => x.tag === 'viral')!; expect(['dimas', 'putri', 'reza']).toContain(p.by); g.minutes += 600; expect(S.likes(g, p)).toBeGreaterThan(500); expect(S.comments(g, p).length).toBeGreaterThan(3); expect(E.gigsToday(g).length).toBeLessThan(2); X.calm(g); expect(S.feed(g, 'reads').some(x => x.tag === 'viral')).toBe(false); expect(X.spreading(g)).toBe(false) })
  it('mini-game bisa dimenangkan dan kalah menentukan cabang', () => {
    for (const id of ['kasus_bukti', 'kasus_uang', 'kasus_mikro', 'kasus_tolak', 'kasus_tagih', 'kasus_klarifikasi']) { const ch = C.challenges[id], g = game(); W.state(g).game = { id, ok: 'viral_reda', no: 'viral_ramai' }
      const a = ch.type === 'sort' ? { type: 'sort' as const, map: Object.fromEntries(ch.cards.map((c, i) => [i, c.b])) } : ch.type === 'choice' ? { type: 'choice' as const, picks: ch.questions.map(q => q.options.findIndex(o => o.v === 1)) } : { type: 'write' as const, text: 'Aku paham ada yang kecewa soal ini. Faktanya, kesepakatan awal kami tertulis di chat. Aku akan menghubungi beliau hari ini supaya semuanya selesai baik-baik.' }
      expect(E.finishCase(g, id, a).quality, id).toBeGreaterThanOrEqual(85); expect(g.woes!.plan![0].id).toBe('viral_reda'); W.state(g).game = { id, ok: 'viral_reda', no: 'viral_ramai' }; X.played(g, 0); expect(g.woes!.plan![1].id).toBe('viral_ramai') } })
})
describe('tanpa tamat', () => {
  it('target berganti tiap minggu dan bab terus berlanjut sampai 10', () => {
    const g = game(); E.tick(g, 1); expect(T.list(g).length).toBe(3); const w = g.goals!.week; g.stats.closed = 9; g.stats.unggah = 9; g.stats.woes = 9; g.stats.boss_wfc = 9; g.reputation += 20; E.ledger(g, 'fx9', 'x', 9e5); E.update(g); expect(T.list(g).every(t => t.done)).toBe(true); expect(g.stats.target).toBe(3)
    E.pass(g, 7 * E.DAY); E.update(g); expect(g.goals!.week).toBe(w + 1); expect(T.list(g).some(t => t.done)).toBe(false)
    g.chapter = 2; for (const f of ['opening_done', 'slice_complete', 'cert_ruang', 'agensi']) E.setFlag(g, f); g.portfolio.push(g.portfolio[0]); E.update(g); expect(g.chapter).toBe(3); Object.assign(g.stats, { closed: 99, kasus: 99, woes: 99, unggah: 99, target: 99, boss_pitching: 99, boss_present: 99, proyek_tim: 99 }); g.reputation = 999; E.update(g); expect(g.chapter).toBe(3); for (const f of ['bab3_selesai', 'bab4_selesai', 'bab5_selesai', 's_b6_revisi', 's_b7_dinur', 's_b8_angka', 's_b9_sinta']) E.setFlag(g, f); E.update(g); expect(g.chapter).toBe(10); E.pass(g, 30 * E.DAY); E.update(g); expect(T.list(g).length).toBe(3) })
})
