import { describe, expect, it } from 'vitest'
import { C } from '../src/core/content'
import * as E from '../src/core/engine'
import * as K from '../src/core/cerita'
import * as W from '../src/core/rintangan'
import * as X from '../src/core/kasus'
const G = () => { const g = E.newGame({ name: 'Nara', handle: 'nara', look: C.looks.player_f as never }); for (const f of ['class_done', 'first_income', 'opening_done', 'kopi_deal', 'kerja_dinur']) g.flags[f] = 1; g.quests = {}; g.chapter = 1; return g }
const wajah = new Set([...Object.keys(C.looks), ...C.npcs.map(n => n.id), 'player'])
/** Plays a conversation to its end, choosing with `pick`. */
const main = (g: E.GameState, tree: { start: string; nodes: Record<string, any> }, pick: (n: number) => number) => { let id: string | undefined = tree.start, k = 0; const said: string[] = []; while (id) { const n: any = tree.nodes[id]; expect(k++, 'berputar').toBeLessThan(60); said.push(n.text); E.apply(g, n.effects); const o = n.options?.filter((x: any) => !x.require || E.check(g, x.require)); if (o) { expect(o.length).toBeGreaterThan(0); const c = o[pick(o.length) % o.length]; E.apply(g, c.effects); id = c.next } else id = n.next } return said }
/** Lives through the story: goes wherever it might continue, at every hour. */
function jalani(pick: (n: number) => number, kualitas: () => number) {
  const g = G(), urut: string[] = []
  for (let i = 0; i < 9000 && !('cerita_tamat' in g.flags); i++) {
    const w = W.state(g); w.next = 1e9; g.needs.energy = 80; g.stats.debt = 0; g.kos.due = undefined
    if (w.game) { X.played(g, kualitas()); }
    g.place = ['room', 'gang', 'cafe', 'pantai', 'taman'][i % 5]; g.minutes += 40; if (i % 50 === 49 && g.chapter < 10) g.chapter++
    W.tick(g); if (w.ask) { const id = w.ask; urut.push(id); main(g, W.talk(g, id), pick); W.done(g) } E.update(g)
  }
  return { g, urut }
}
describe('cerita', () => {
  it('semua tokoh punya wajah, dan semua warga serta tantangan ada', () => { for (const s of [...C.cerita.list, ...C.cerita.warga]) for (const [k, n] of Object.entries(s.nodes)) { for (const by of [n.by, ...(n.alih ?? []).map(a => a.ganti.by)]) expect(wajah.has(by), `${s.id}/${k}: ${by}`).toBe(true); for (const e of n.effects ?? []) if (e.type === 'game') { expect(C.challenges[e.id], e.id).toBeTruthy(); expect(K.adegan(e.ok)?.saat).toBe('lanjutan'); expect(K.adegan(e.no)?.saat).toBe('lanjutan') } } })
  it('tanda yang ditunggu selalu bisa didapat', () => {
    const buat = new Set(['first_income', 'class_done', 'opening_done', 'kopi_deal', 'kerja_dinur', 'pernah_berobat', 'langsung', 'mantan_kirana', 'mantan_satria', 'rumah_ditempati', 'senja_datang', 'anak_besar']), pakai: string[] = [], fx = (l?: any[]) => l?.forEach(e => e.type === 'flag' && buat.add(e.flag)), cond = (c: any, s: string) => { if (!c) return; if (c.of) c.of.forEach((x: any) => cond(x, s)); else if (c.flag) pakai.push(c.flag + ' di ' + s) }
    for (const s of [...C.cerita.list, ...C.cerita.warga]) { buat.add('s_' + s.id); cond(s.cond, s.id); for (const n of Object.values(s.nodes)) { fx(n.effects); n.alih?.forEach(a => { cond(a.cond, s.id); fx(a.ganti.effects) }); n.options?.forEach(o => { fx(o.effects); cond(o.require, s.id) }) } }
    for (const q of C.quests.filter(q => /^q_(c\d|tari)/.test(q.id))) for (const s of q.steps) cond(s.goal, q.id); for (const c of C.chapters) for (const m of c.milestones) if ((m.cond as any).flag?.startsWith('bab') || (m.cond as any).flag?.startsWith('s_')) cond(m.cond, 'bab ' + c.id); expect(pakai.filter(p => !buat.has(p.split(' ')[0]))).toEqual([])
  })
  it('selalu bisa ditamatkan, apa pun pilihannya', () => { const lihat = new Set<string>(); for (let r = 0; r < 24; r++) { let a = r * 7919 + 1; const roll = () => (a = (a * 48271) % 2147483647); const { g, urut } = jalani(n => (r < 4 ? r : roll()) % n, () => (r % 2 ? 90 : 20)); expect('cerita_tamat' in g.flags, `putaran ${r}: berhenti di ${urut.at(-1)}`).toBe(true); expect(new Set(urut).size).toBe(urut.length); urut.forEach(u => lihat.add(u)); for (const q of C.quests.filter(q => /^q_c\d/.test(q.id))) expect(g.quests[q.id]?.done, q.id).toBe(true); expect('tari_libur' in g.flags).toBe(false) } const utama = C.cerita.list.filter(s => (!s.saat || s.saat === 'lanjutan') && !/^(rumah_|lamar_|nikah_|anak_|senja_)/.test(s.id)).map(s => s.id); expect(utama.filter(u => !lihat.has(u))).toEqual([]) })
  it('pilihan lama diingat', () => { const say = (f: string) => { const g = G(); g.flags[f] = 1; return main(g, W.talk(g, 'b3_tumbang'), () => 0).join(' ') }; expect(say('raka_ditolong')).toContain('begadang buat posterku'); expect(say('raka_ditolak')).toContain('masih agak kesal'); expect(say('lain')).toContain('Kenapa nggak bilang') })
  it('Rangga, Ibu, dan Dika hanya ada saat waktunya', () => { const g = G(); g.minutes = E.DAY + 8 * 60; expect(E.npcAt(g, 'ibu').place).toBeNull(); g.flags.keluarga_datang = 1; expect(E.npcAt(g, 'ibu').place).toBe('gang'); g.flags.keluarga_pulang = 1; expect(E.npcAt(g, 'ibu').place).toBeNull(); expect(E.npcAt(g, 'tari').place).toBe('gang'); g.flags.tari_libur = 1; expect(E.npcAt(g, 'tari').place).toBeNull() })
  it('cerita warga terbuka seiring kedekatan', () => { for (const id of ['raka', 'laras', 'tari', 'bimo', 'dinur']) { const g = G(); g.npcs[id].met = true; Object.assign(g.flags, { rangga_tidur: 1 }); g.seen.push('raka_first', 'bimo_first', 'laras_early', 'dinur_early', 'dinur_first', 'laras_opening'); g.npcs[id].rel = 70; const l: string[] = []; for (let i = 0; i < 14; i++) { const t = E.pickDialogue(g, id); if (t.id.startsWith('s_')) l.push(t.id); main(g, t.tree as never, () => 0); E.finishDialogue(g, id, t.id); g.boss && (g.boss.id = null) } expect(l, id).toEqual([1, 2, 3].map(n => `s_${id}_c${n}`)) } })
  it('merantau lagi tidak memutus cerita', () => { const g = G(); W.state(g).game = { id: 'cerita_sistem', ok: 'b3_sistem_ok', no: 'b3_sistem_no' }; X.comeback(g); expect(g.woes!.game?.id).toBe('cerita_sistem') })
  it('momen tenang muncul di kursi pantai saat malam', () => { const g = G(); g.place = 'pantai'; g.minutes = E.DAY + 19 * 60; expect(K.momen(g, 'kursi')).toBe(true); expect(g.woes!.ask).toBe('t_kursi1') })
})
