import { describe, expect, it } from 'vitest'
import { C } from '../src/core/content'
import * as Cr from '../src/core/cerita'
import * as E from '../src/core/engine'
import * as P from '../src/core/petunjuk'
import * as T from '../src/core/tugas'
const game = () => { const g = E.newGame({ name: 'Tes', handle: 'tes', look: C.looks.player_f, seed: 7 }); g.flags.class_done = 1; g.flags.first_income = 1; return g }
const langkah = C.quests.flatMap(q => q.steps.map(s => ({ q, s })))
describe('every mission leads somewhere', () => {
  it('each step has a place, a person, a screen or a scene', () => { for (const { q, s } of langkah) expect(!!(s.adegan?.length || s.app || s.mark || s.id === 'paid'), `${q.id}:${s.id}`).toBe(true) })
  it('a story step names the scene that really finishes it, and never points at a bystander', () => {
    for (const { q, s } of langkah) { const f = s.goal.type === 'flag' ? s.goal.flag : ''; if (!q.id.match(/^q_(c\d|tari)/)) continue; expect(s.adegan?.length, `${q.id}:${s.id}`).toBeGreaterThan(0); expect(s.mark, `${q.id}:${s.id}`).toBeUndefined(); for (const id of s.adegan!) { const a = Cr.adegan(id)!; expect(a, id).toBeTruthy(); const isi = JSON.stringify(a) + C.cerita.list.filter(x => x.saat === 'lanjutan' && x.id.startsWith(id.slice(0, 2))).map(x => JSON.stringify(x)).join(''); expect(f === 's_' + id || isi.includes(`"${f}"`), `${id} menyelesaikan ${f}`).toBe(true); for (const d of a.di ?? []) expect(C.environments[d]).toBeTruthy() } }
  })
  it('the promised time is the time the scene can play, whatever the hour', () => {
    for (const { q, s } of langkah) for (const id of s.adegan ?? []) { const a = Cr.adegan(id)!; for (const jam of [1, 7, 9.5, 13, 18.5, 23]) for (const lalu of [1, 7, 30]) { const g = game(); g.chapter = 10; g.minutes = 1440 * 20 + jam * 60; g.stats['cerita:at'] = g.minutes - lalu * 60; const t = P.kapan(g, a); expect(t).toBeGreaterThanOrEqual(g.minutes); const di = a.di?.[0] ?? 'gang', pas = (m: number) => Cr.cocok({ ...g, minutes: m, place: di, flags: {} }, { ...a, cond: undefined }); expect(pas(t), `${q.id} ${id} jam ${jam}`).toBe(true); if (t > g.minutes) expect(pas(t - 1)).toBe(false) } }
  })
  it('taking your mother to the cafe says where and when, and can start there', () => {
    const g = game(); g.chapter = 5; for (const f of ['s_b1_telepon', 'bab4_selesai', 'tiket', 'keluarga_datang', 's_b5_kabar', 's_b5_tiba']) g.flags[f] = 1; g.minutes = 1440 * 30 + 12 * 60; g.stats['cerita:at'] = g.minutes - 600; E.update(g); const t = T.list(g).find(x => x.id === 'misi:q_c5:kota')!; expect(t.info).toBe('Sekarang, Kopi Tepi Gang')
    const s = C.quests.find(q => q.id === 'q_c5')!.steps[2]; expect(P.siap(g, P.petunjuk(g, s))).toBe(false); g.place = 'cafe'; expect(P.siap(g, P.petunjuk(g, s))).toBe(true); g.minutes += 9 * 60; expect(T.list(g).find(x => x.id === 'misi:q_c5:kota')!.info).toBe('Besok jam 10.00, di sini')
  })
  it('the opening is on Saturday, and people are looked up in their own hours', () => { const g = game(); g.minutes = 1440 * 14 + 22 * 60; const j = P.jadwal(g, 'laras', 5)!; expect(E.DAYS[E.weekday(j.t)]).toBe('Sabtu'); expect(j.di).toBe('cafe'); expect(P.jadwal(g, 'bimo')!.t).toBeGreaterThan(g.minutes) })
})
