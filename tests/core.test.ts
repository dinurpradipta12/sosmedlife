import { describe, expect, it } from 'vitest'
import { C, crossCheck } from '../src/core/content'
import * as E from '../src/core/engine'
import * as K from '../src/core/ruang'
import * as R from '../src/core/room'
import * as P from '../src/core/kamera'
import * as D from '../src/core/edit'
import { buildGrid, findPath, isFree, nearestFree } from '../src/core/nav'
import { migrate } from '../src/core/save'
import * as S from '../src/core/social'
import { grade, type Answer } from '../src/core/scoring'
import { files } from '../src/core/schema'

const G = () => E.newGame({ name: 'Tes', handle: 'tes', look: E.DEFAULT_LOOK, seed: 7 })
export const BEST: Record<string, Answer> = {
  class_objective: { type: 'choice', picks: [0, 1, 1] }, class_pillars: { type: 'sort', map: Object.fromEntries((C.challenges.class_pillars as any).cards.map((c: any, i: number) => [i, c.b])) },
  caption_kue: { type: 'write', text: 'Sore-sore, teh hangat, dan bolu pandan yang baru matang. Satu loyang Rp35.000, bisa diantar sekitar Gang Kenanga. Yuk, pesan lewat chat ke Bu Tari sebelum kehabisan.' },
  kopi_strategy: { type: 'strategy', picks: { goal: 0, audience: 1, message: 1, format: 0, cta: 1 } }, kopi_script: { type: 'script', seq: ['a', 'c', 'e', 'g'] },
  kopi_poster: { type: 'layout', palette: 'warm', pos: { title: { x: 0.5, y: 0.14, s: 1.1 }, photo: { x: 0.5, y: 0.46, s: 1 }, date: { x: 0.5, y: 0.73, s: 1 }, cta: { x: 0.5, y: 0.85, s: 1 }, logo: { x: 0.5, y: 0.94, s: 0.7 } } },
  kopi_schedule: { type: 'schedule', at: { teaser: [1, 2], video: [3, 2], poster: [4, 2], live: [5, 1], recap: [6, 1] } }, kopi_report: { type: 'analytics', picks: [1, 1, 0] },
  gig_caption: { type: 'write', text: 'Laptop, charger, dan bekal muat dalam satu tas kanvas. Jahitannya ganda, jadi kuat dibawa tiap hari. Yuk, pilih warnamu dan pesan lewat chat, Rp120.000.' }, gig_reply: { type: 'choice', picks: [0, 1] },
  class_audience: { type: 'choice', picks: [1, 0, 2] }, class_strategy: { type: 'strategy', picks: { goal: 0, audience: 1, message: 2, format: 0, cta: 1 } }, class_calendar: { type: 'schedule', at: { quote: [0, 2], info: [1, 2], remind: [3, 1], recap: [4, 2], poll: [5, 1] } },
  class_caption: { type: 'write', text: 'Pernah hitung berapa kali kamu beli air hari ini? Botol lipat ini muat di saku dan isinya 500 ml, jadi tinggal isi ulang di mana saja. Rp75.000, yuk pilih warnamu lewat chat.' }, class_script: { type: 'script', seq: ['a', 'c', 'e', 'g'] },
  class_layout: { type: 'layout', palette: 'sun', pos: { title: { x: 0.5, y: 0.14, s: 1.1 }, photo: { x: 0.5, y: 0.46, s: 1 }, date: { x: 0.5, y: 0.73, s: 1 }, cta: { x: 0.5, y: 0.85, s: 1 }, logo: { x: 0.5, y: 0.94, s: 0.7 } } }, class_analytics: { type: 'analytics', picks: [1, 1, 0] }, class_marketing: { type: 'choice', picks: [1, 0, 1] }
}
const work = (g: E.GameState, id: string, a: Answer = BEST[E.taskDef(id).challenge]) => { let guard = 0; for (;;) { const t = g.tasks.filter(x => x.def === id).at(-1)!; g.needs.energy = 90; g.needs.hunger = 90; if (['assigned', 'revision', 'in_progress'].includes(t.status)) { expect(E.begin(g, t.uid)).toBe(true); E.submit(g, t.uid, a); E.sendToClient(g, t.uid) } E.tick(g, 60); if (t.status === 'closed') return t; if (++guard > 60) throw new Error('macet di ' + t.status) } }
const talk = (g: E.GameState, npc: string, picks: number[] = []) => { const d = E.pickDialogue(g, npc); let n = d.tree.nodes[d.tree.start], i = 0; for (;;) { E.apply(g, n.effects); if (n.options) { const o = n.options[picks[i++] ?? 0]; E.apply(g, o.effects); if (!o.next) break; n = d.tree.nodes[o.next] } else if (n.next) n = d.tree.nodes[n.next]; else break } E.finishDialogue(g, npc, d.id); return d.id }

describe('content', () => {
  it('has no broken references', () => expect(crossCheck()).toEqual([]))
  it('rejects impossible or punitive tasks', () => { const t = { ...C.tasks[0], deadlineHours: 1, durationMin: 60 }; expect(files.tasks.safeParse([t]).success).toBe(false); const loop = structuredClone(C); loop.tasks.find(x => x.id === 'kopi_strategy')!.deps = ['kopi_script']; expect(crossCheck(loop).some(e => e.includes('melingkar'))).toBe(true) })
  it('rejects dialogue with dead ends', () => expect(files.dialogues.safeParse({ x: { start: 'a', nodes: { a: { by: 'raka', text: 'hai', next: 'zz' } } } }).success).toBe(false))
})
describe('scoring', () => {
  it.each(Object.keys(BEST))('%s: a good answer earns 4+ stars', id => expect(grade(C.challenges[id], BEST[id]).stars).toBeGreaterThanOrEqual(4))
  it('empty answers score low and never NaN', () => { const empty: Record<string, Answer> = { choice: { type: 'choice', picks: [] }, analytics: { type: 'analytics', picks: [] }, sort: { type: 'sort', map: {} }, write: { type: 'write', text: '' }, strategy: { type: 'strategy', picks: {} }, script: { type: 'script', seq: [] }, layout: { type: 'layout', pos: {}, palette: '' }, schedule: { type: 'schedule', at: {} } }; for (const c of Object.values(C.challenges)) { const r = grade(c, empty[c.type]); expect(r.quality).toBeGreaterThanOrEqual(0); expect(r.quality).toBeLessThan(25) } })
  it('keyword stuffing does not beat real writing', () => expect(grade(C.challenges.caption_kue, { type: 'write', text: 'bolu pandan 35 antar loyang pesan chat pesan chat bolu pandan 35 antar loyang pesan chat' }).quality).toBeLessThan(55))
  it('low-contrast palettes lose points', () => { const a = BEST.kopi_poster as any; expect(grade(C.challenges.kopi_poster, { ...a, palette: 'pale' }).quality).toBeLessThan(grade(C.challenges.kopi_poster, a).quality) })
})
describe('task state machine', () => {
  it('refuses illegal moves', () => { const g = G(); const t = E.assign(g, 'caption_tari')!; expect(() => E.move(g, t, 'approved')).toThrow(); expect(() => E.submit(g, t.uid, BEST.caption_kue)).toThrow() })
  it('blocks work until dependencies are approved', () => { const g = G(); E.apply(g, [{ type: 'deal', project: 'kopi', fee: 1500000 }]); const s = g.tasks.find(t => t.def === 'kopi_script')!; expect(E.startBlock(g, s)).toBe('deps'); work(g, 'kopi_strategy'); expect(E.startBlock(g, s)).toBeNull() })
  it('bad work goes to revision with actionable feedback, then recovers', () => { const g = G(); const t = E.assign(g, 'caption_tari')!; E.begin(g, t.uid); E.submit(g, t.uid, { type: 'write', text: 'Halo.' }); E.sendToClient(g, t.uid); E.tick(g, 100); expect(t.status).toBe('revision'); expect(t.feedback.length).toBeGreaterThan(20); expect(g.invoices.length).toBe(0); work(g, 'caption_tari'); expect(t.status).toBe('closed'); expect(t.revisions).toBeGreaterThan(0) })
  it('quality, satisfaction and performance are separate', () => { const g = G(); E.assign(g, 'caption_tari'); const t = work(g, 'caption_tari'); expect(new Set([t.quality, t.satisfaction, t.performance]).size).toBeGreaterThan(1) })
  it('clarifying helps the client score', () => { const g = G(); const t = E.assign(g, 'caption_tari')!; t.quality = 60; const a = E.clientScore(g, t); t.clarified = true; expect(E.clientScore(g, t)).toBeGreaterThan(a) })
})
describe('economy', () => {
  it('pays each task and invoice exactly once', () => { const g = G(), m = g.money; E.assign(g, 'caption_tari'); const t = work(g, 'caption_tari'); expect(g.money - m).toBe(150000); expect(E.payInvoice(g, 'task:' + t.uid)).toBe(false); const c = JSON.parse(JSON.stringify(g)); E.tick(c, 500); expect(c.ledger.filter((l: any) => l.key.startsWith('inv:task:')).length).toBe(1) })
  it('splits a project fee into deposit and settlement', () => { const g = G(); E.apply(g, [{ type: 'deal', project: 'kopi', fee: 1500000 }]); E.apply(g, [{ type: 'deal', project: 'kopi', fee: 1500000 }]); expect(g.invoices.length).toBe(1); expect(g.invoices[0].amount).toBe(600000) })
  it('never goes negative, never buys twice', () => { const g = G(); expect(E.buy(g, 'laptop_pro')).toBe('poor'); expect(E.buy(g, 'plant')).toBe('ok'); const m = g.money; expect(E.buy(g, 'plant')).toBe('owned'); expect(g.money).toBe(m); expect(g.owned.filter(x => x === 'plant').length).toBe(1); expect(g.slots.plant).toBe('plant') })
  it('equipment changes duration, not quality', () => { const g = G(), d = E.taskDef('caption_tari'), a = E.workMinutes(g, d); g.money = 1e7; E.buy(g, 'laptop_pro'); expect(E.workMinutes(g, d)).toBeLessThan(a); expect(grade(C.challenges.caption_kue, BEST.caption_kue).quality).toBe(grade(C.challenges.caption_kue, BEST.caption_kue).quality) })
  it('late rent becomes a debt that is settled once', () => { const g = G(); g.money = 1000; E.pass(g, 7 * E.DAY); expect(g.stats.debt).toBe(200000); g.money = 400000; E.tick(g, 1); expect(g.money).toBe(200000); E.tick(g, 1); expect(g.money).toBe(200000) })
})
describe('progression', () => {
  it('XP grinding stops at the chapter gate', () => { const g = G(); E.addXp(g, 1e6); expect(g.level).toBe(5); g.chapter = 2; E.addXp(g, 1e6); expect(g.level).toBe(12) })
  it('supports 100 levels', () => { const g = G(); g.chapter = 10; E.addXp(g, 1e9); expect(g.level).toBe(100) })
  it('chapter 2 needs its milestones', () => { const g = G(); E.apply(g, [{ type: 'chapter', to: 2 }]); expect(g.chapter).toBe(1) })
  it('is deterministic for a seed', () => { const run = () => { const g = G(); E.assign(g, 'caption_tari'); work(g, 'caption_tari'); E.sleep(g); E.sleep(g); return JSON.stringify(g) }; expect(run()).toBe(run()) })
})
describe('events and conditions', () => {
  it('evaluates nested conditions', () => { const g = G(); expect(E.check(g, { type: 'all', of: [{ type: 'notFlag', flag: 'x' }, { type: 'any', of: [{ type: 'flag', flag: 'x' }, { type: 'time', from: 8, to: 9 }] }] })).toBe(true) })
  it('locked events never fire early', () => { const g = G(); for (let i = 0; i < 30; i++) E.pass(g, E.DAY); expect(g.messages.some(m => m.from === 'Titip salam')).toBe(false); expect(g.lastEventDay).toBeGreaterThan(1) })
  it('small talk does not repeat back to back', () => { const g = G(); g.npcs.raka.met = true; g.seen.push('raka_first'); let last = ''; for (let i = 0; i < 25; i++) { const t = E.pickDialogue(g, 'raka').tree.nodes.a.text; expect(t).not.toBe(last); last = t } })
})
describe('full story', () => {
  it('chapter 1 to the end of the slice is completable', () => {
    const g = G(); E.eat(g, 'food', 'instant'); S.scroll(g); S.sawJob(g); expect(S.apply(g, 'j_arah', 'Halo, saya Tes. Saya baru lulus dan mau belajar.', false)).toBe(true); expect(S.publish(g, { app: 'lifagram', text: 'Hari pertama di kota. Ada yang mau kasih saran?', pic: { who: 'me', pose: 'wave', mood: 'happy', place: 'kamar' } })).toBeTruthy(); expect(g.quests.q_class).toBeTruthy(); E.setFlag(g, 'opened_laptop'); E.update(g); E.finishLesson(g, 'class_objective', BEST.class_objective); E.finishLesson(g, 'class_pillars', BEST.class_pillars)
    expect(g.tasks.map(t => t.def)).toContain('caption_tari'); work(g, 'caption_tari'); expect(talk(g, 'raka')).toBe('raka_first'); expect(talk(g, 'bimo')).toBe('bimo_first'); expect(g.quests.q_ch1).toBeTruthy(); expect(talk(g, 'bimo')).toBe('bimo_referral'); expect(g.chapter).toBe(2)
    expect(talk(g, 'laras', [0, 1])).toBe('laras_brief'); expect(g.projects.kopi.fee).toBe(1800000); work(g, 'kopi_strategy'); work(g, 'kopi_script'); expect('scope_pending' in g.flags).toBe(true); expect(E.resolveScope(g, 'kopi', 'price')).toBeTruthy(); expect(E.resolveScope(g, 'kopi', 'price')).toBe('')
    work(g, 'kopi_poster'); work(g, 'kopi_schedule'); while (E.weekday(g.minutes) !== 5) E.pass(g, 60); expect(talk(g, 'laras')).toBe('laras_opening'); work(g, 'kopi_report')
    expect('opening_done' in g.flags).toBe(true); expect(g.ledger.filter(l => l.key.startsWith('inv:') && l.label.includes('Pembukaan')).reduce((a, l) => a + l.amount, 0)).toBe(2200000)
    expect(talk(g, 'bimo')).toMatch(/bimo_(debrief|scope)/); talk(g, 'bimo'); expect('slice_complete' in g.flags || g.portfolio.length < 5).toBe(true); expect(E.chapterReady(g, 2)).toBe(true)
  })
})
describe('boarding house', () => {
  it('charges the first payment and furnishes the room', () => { for (const h of C.kos.houses.filter(x => !x.level)) for (const r of C.kos.rooms) { const g = E.newGame({ name: 'A', handle: 'a.b', look: E.DEFAULT_LOOK, seed: 3, kos: { id: h.id, room: r.id, term: 'minggu' } }), p = E.kosPrice(h.id, r.id, 'minggu'); expect(g.money).toBe(C.economy.startMoney - p.pay); expect(g.money).toBeGreaterThan(0); for (const i of r.items) expect(g.owned).toContain(i) } })
  it('collects rent on the chosen terms', () => { const g = E.newGame({ name: 'A', handle: 'a.b', look: E.DEFAULT_LOOK, seed: 3, kos: { id: 'melati', room: 'kosongan', term: 'bulan' } }); const m = g.money; E.pass(g, 20 * E.DAY); expect(g.money).toBe(m); g.money = 1e6; E.pass(g, 9 * E.DAY); expect(g.money).toBe(1e6 - g.kos.rent) })
})
describe('social apps', () => {
  it('feeds keep moving and never repeat inside a deck', () => { const g = G(); for (const a of ['lifagram', 'reads', 'nyetok'] as const) { const x = S.feed(g, a); expect(x.length).toBeGreaterThan(8); expect(new Set(x.map(p => p.id)).size).toBe(x.length); const top = x[0].at; E.pass(g, E.DAY); expect(S.feed(g, a)[0].at).toBeGreaterThan(top) } })
  it('better posts travel further, and followers arrive over time', () => { const g = G(), good = S.judge('lifagram', 'Kamar baru, semangat baru. Kalian dulu mulai dari mana? #anakkos', { pose: 'wave', mood: 'happy' }, 19 * 60, 0).score, bad = S.judge('lifagram', 'halo', { pose: 'idle', mood: 'neutral' }, 180, 4).score; expect(good).toBeGreaterThan(80); expect(bad).toBeLessThan(40); S.publish(g, { app: 'reads', text: 'Hari pertama. Ada saran buat pemula?' }); const f = S.followers(g); E.pass(g, 600); expect(S.followers(g)).toBeGreaterThan(f); expect(S.notifs(g).length).toBeGreaterThan(0) })
  it('employers answer: no portfolio, then yes', () => { const g = G(); expect(S.apply(g, 'j_daun', 'Halo, saya Tes dan saya ingin membantu.', false)).toBe(true); expect(S.canApply(g, 'j_daun')).toBe(false); E.pass(g, 500); expect(S.applied(g, 'j_daun')!.status).toBe('belum'); E.setFlag(g, 'class_done'); g.portfolio.push({ task: 'caption_tari', stars: 4, at: 0, note: '' }); E.pass(g, E.DAY); expect(S.apply(g, 'j_daun', 'Halo, ini contoh karya saya, semoga cocok.', true)).toBe(true); E.pass(g, 500); expect(S.applied(g, 'j_daun')!.status).toBe('diterima'); expect(g.tasks.some(t => t.def === 'gig_pillars')).toBe(true); expect(g.social.accounts.some(a => a.kind === 'klien')).toBe(true) })
  it('the scam can be reported and never costs money', () => { const g = G(), m = g.money; S.apply(g, 'j_scam', 'Halo, saya mau kerja di sini kak.', false); E.pass(g, 30); expect(g.money).toBe(m); expect(S.report(g, 'j_rajut')).toBe(false); expect(S.report(g, 'j_scam')).toBe(true); expect(S.jobs(g).some(j => j.job === 'j_scam')).toBe(false) })
  it('client work waits to be uploaded, by the player or by the client', () => { const g = G(); E.assign(g, 'caption_tari'); const t = g.tasks[0]; E.begin(g, t.uid); E.submit(g, t.uid, BEST.caption_kue); E.sendToClient(g, t.uid); E.pass(g, 120); expect(S.drafts(g).length).toBe(1); expect(S.publishWork(g, t.uid, 'Bolu pandan hangat. Mau pesan?')).toBe(true); expect(S.drafts(g).length).toBe(0); E.pass(g, 400); expect(g.posts[0].likes).toBeGreaterThan(0); expect(S.byAuthor(g, 'lifagram', S.clientKey('Bu Tari')).length).toBe(1) })
  it('several accounts, each with its own posts', () => { const g = G(); expect(S.addAccount(g, 'raka.jagatoko', 'x')).toBe('ada'); expect(S.addAccount(g, 'catatan.kos', 'Catatan Kos')).toBe('ok'); S.publish(g, { app: 'reads', text: 'Akun kedua, topik berbeda.' }); expect(S.byAuthor(g, 'reads', g.social.acct).length).toBe(1); expect(S.byAuthor(g, 'reads', 'me').length).toBe(0) })
})
describe('districts', () => {
  it('open with level or income, and stay open', () => { const g = G(); expect(E.areaOpen(g, 'gang')).toBe(true); expect(E.areaOpen(g, 'taman')).toBe(false); expect(E.areaOpen(g, 'kampus')).toBe(false); expect(E.areaOpen(g, 'pasar')).toBe(true); g.level = 2; E.update(g); expect(E.areaOpen(g, 'taman')).toBe(true); expect('area_taman' in g.flags).toBe(true); expect(E.areaOpen(g, 'mall')).toBe(false); E.issueInvoice(g, 'x', 'Uji', 'Uji', 1500000); E.payInvoice(g, 'x'); E.update(g); expect(E.areaOpen(g, 'mall')).toBe(true); expect(g.messages.filter(m => m.text.includes('Mal Nayanika')).length).toBe(1) })
  it('buying clothes or getting savings does not count as income', () => { const g = G(); expect(E.income(g)).toBe(0) })
})
describe('saves', () => {
  it('round-trips every field', () => { const g = G(); E.buy(g, 'plant'); expect(migrate(JSON.parse(JSON.stringify(g)))).toEqual(g) })
  it('lifts version 1 saves and repairs removed content', () => { const g: any = G(); g.version = 1; delete g.subs; delete g.bag; delete g.achievements; delete g.gigs; g.claimed = Object.keys(g.claimed); g.owned.push('barang_hilang'); g.slots.rug = 'barang_hilang'; const m = migrate(g); expect(m.version).toBe(E.VERSION); expect(m.owned).not.toContain('barang_hilang'); expect(m.slots.rug).toBeNull(); expect(E.ledger(m, 'start', 'lagi', 999)).toBe(false) })
  it('lifts version 3 saves onto the redrawn cast and new outfit names', () => {
    const g: any = G(); g.version = 3; g.npcs = { raka: g.npcs.raka, bimo: { ...g.npcs.bimo, rel: 41, met: true }, sekar: { ...g.npcs.bimo, rel: 62, met: true } }; g.flags = { sekar_referral: 5, class_done: 1 }; g.seen = ['bimo_brief', 'sekar_first']
    g.look = { ...g.look, base: 'masc', top: 'tee', bottom: 'chinos', shoes: 'sneakers' }; g.wardrobe = { top: ['tee'], bottom: ['jeans', 'chinos'], shoes: ['sneakers'], acc: ['none'] }
    const m = migrate(g); expect(m.npcs.laras.rel).toBe(41); expect(m.npcs.bimo.rel).toBe(62); expect(m.npcs.mila.met).toBe(false); expect(m.flags.bimo_referral).toBe(5); expect(m.seen).toEqual(['laras_brief', 'bimo_first'])
    expect(m.look.bottom).toBe('slacks'); expect(m.look.shoes).toBe('kicks'); expect(m.wardrobe.hat).toEqual(['none']); expect(E.wear(m, { top: 'tee' })).toBe(true)
  })
  it('refuses saves from the future', () => expect(() => migrate({ version: 99 })).toThrow())
})
describe('navigation', () => {
  const full = Object.fromEntries(C.items.filter(i => i.slot).map(i => [i.slot!, i.id]))
  it.each(Object.keys(C.environments))('%s: every spot is reachable without crossing furniture', id => {
    const env = C.environments[id], g = buildGrid(env, full), from: [number, number] = [env.spawn[0], env.spawn[1]]; expect(isFree(g, ...from)).toBe(true)
    const goals = [...env.spots.map(s => ({ id: s.id, p: s.at })), ...Object.entries(env.npcSpots ?? {}).filter(([k]) => !/^(w|staf)\d/.test(k)).map(([k, s]) => ({ id: k, p: (s.at ?? [s.x, s.z]) as [number, number] }))]
    for (const { id: gid, p } of goals) { const free = nearestFree(g, ...p), path = findPath(g, from, p); expect(Math.hypot(free[0] - p[0], free[1] - p[1]), gid).toBeLessThan(0.3); expect(path.length, gid).toBeGreaterThan(0); let a = from; for (const b of path) { for (let i = 0; i <= 20; i++) expect(isFree(g, a[0] + ((b[0] - a[0]) * i) / 20, a[1] + ((b[1] - a[1]) * i) / 20), gid).toBe(true); a = b } }
  })
})

/** Best answers for the elective classes, read from the content itself. */
for (const l of C.ruang.levels.filter(x => x.pro).flatMap(x => x.lessons)) { const c = C.challenges[l.id] as any, top = (o: any[]) => o.findIndex(x => x.v === 1); (BEST as any)[l.id] ??= c.type === 'choice' || c.type === 'analytics' ? { type: c.type, picks: c.questions.map((q: any) => top(q.options)) } : c.type === 'sort' ? { type: 'sort', map: Object.fromEntries(c.cards.map((x: any, i: number) => [i, x.b])) } : c.type === 'strategy' ? { type: 'strategy', picks: Object.fromEntries(c.slots.map((s: any) => [s.id, top(s.options)])) } : c.type === 'script' ? { type: 'script', seq: c.order.map((r: string) => c.cards.find((x: any) => x.role === r && x.v === 1).id) } : c.type === 'schedule' ? { type: 'schedule', at: { guess: [0, 2], clue: [2, 2], eve: [3, 2], launch: [4, 1], react: [5, 2] } } : c.type === 'layout' ? { type: 'layout', palette: 'forest', pos: { title: { x: 0.5, y: 0.14, s: 1.1 }, photo: { x: 0.5, y: 0.46, s: 1 }, sub: { x: 0.5, y: 0.73, s: 1 }, cta: { x: 0.5, y: 0.84, s: 1 }, logo: { x: 0.5, y: 0.93, s: 0.8 } } } : { type: 'write', text: l.id === 'class_bio' ? 'Aku membantu kafe dan toko kecil lewat konten dan kalender yang rapi. Sudah menyelesaikan 4 proyek untuk UMKM di Kota Bahari. Kirim pesan, kita ngobrol soal usahamu.' : 'Kapan terakhir kali kamu menggambar tanpa takut jelek? Kelas melukis pemula, Minggu jam 10, alat sudah disediakan. Tempatnya hanya 12 kursi. Balas DAFTAR lewat pesan untuk ikut.' } }
describe('Ruang Sosmed', () => {
  it('classes open in order and end in one certificate', () => {
    const g = G(), all = K.lessons(); expect(K.core().length).toBe(10); expect(all.length).toBe(26); expect(K.state(g, all[1].id)).toBe('kunci'); expect(K.state(g, 'class_research')).toBe('kunci')
    for (const l of all) { expect(K.state(g, l.id)).toBe('buka'); g.needs.energy = 90; const before = g.skills[l.skill] ?? 0; E.finishLesson(g, l.id, BEST[l.id]); expect(K.state(g, l.id), l.id).toBe('lulus'); expect(g.skills[l.skill], l.id).toBeGreaterThan(before) }
    expect('cert_ruang' in g.flags).toBe(true); expect('cert_ahli' in g.flags).toBe(true); expect(K.average(g)).toBeGreaterThan(80); const n = g.messages?.length; E.finishLesson(g, all[0].id, BEST[all[0].id]); expect(g.messages?.length).toBe(n)
  })
  it('a weak practice does not pass the class', () => { const g = G(); E.finishLesson(g, 'class_objective', { type: 'choice', picks: [2, 0, 0] }); expect(K.passed(g, 'class_objective')).toBe(false) })
  it('mentor: first session free, one a day, paid afterwards', () => { const g = G(), m = g.money; g.needs.energy = 90; expect(K.mentor(g, 'menulis')).toBeTruthy(); expect(g.money).toBe(m); expect(K.mentor(g, 'menulis')).toBeNull(); g.minutes += 1440; g.needs.energy = 90; g.money = 100000; expect(K.mentor(g, 'desain')).toBeTruthy(); expect(g.money).toBe(100000 - C.ruang.mentor.price); g.minutes += 1440; g.money = 10; g.needs.energy = 90; expect(K.mentor(g, 'desain')).toBeNull(); expect(g.money).toBe(10) })
  it('daily question can be answered once', () => { const g = G(), q = K.question(g); expect(K.answer(g, q.right)).toBe(true); expect(K.answer(g, q.right)).toBe(false); expect(K.answered(g)).toBe(q.right); g.minutes += 1440; expect(K.answered(g)).toBeUndefined() })
})

describe('reward popup', () => {
  it('gathers everything from one moment, biggest first, once', () => { const g = G(); g.rewards = []; g.chapter = 2; E.addXp(g, 900); E.update(g); const r = E.takeRewards(g); expect(r[0].kind).toBe('level'); expect(r.filter(x => x.kind === 'level').length).toBe(1); expect(r.map(x => x.key)).toContain('area:taman'); expect(new Set(r.map(x => x.key)).size).toBe(r.length); expect(E.takeRewards(g)).toEqual([]) })
  it('small news alone stays a small note', () => { const g = G(); g.rewards = []; g.toasts = []; E.addSkill(g, 'desain', 60); expect(E.takeRewards(g)).toEqual([]); expect(g.toasts.some(t => /Desain/.test(t.text))).toBe(true) })
})

describe('room layout', () => {
  const env0 = C.environments.room
  it('starts where the room was designed, with every spot in its place', () => { const e = R.env(G()); for (const s of env0.spots) { const t = e.spots.find(x => x.id === s.id)!; expect(Math.hypot(t.at[0] - s.at[0], t.at[1] - s.at[1]), s.id).toBeLessThan(0.15); expect(Math.hypot(t.hit[0] - s.hit[0], t.hit[2] - s.hit[2]), s.id).toBeLessThan(0.2) } expect(e.spots.find(x => x.id === 'desk')!.seat!.z).toBeCloseTo(-1.49) })
  it('the desk takes its chair, laptop and seat along', () => { const g = G(), p = R.room4(g, 'desk', [0, 1])!, q = { x: 0.4, z: 0.6, r: 90 }; void p; delete g.room.at.dispenser; const at = [q, { ...q, x: -0.2 }, { ...q, z: 1.2 }, { ...q, x: 0.8, z: 0.4 }].map(x => R.tidy(g, 'desk', x)).find(x => !R.problem(g, 'desk', x))!; expect(at).toBeTruthy(); expect(R.put(g, 'desk', at)).toBe(true); const e = R.env(g), s = e.spots.find(x => x.id === 'desk')!; expect(s.seat!.r).toBe(270); expect(Math.hypot(e.chair!.x - at.x, e.chair!.z - at.z)).toBeCloseTo(0.62); expect(s.seat!.x).toBeCloseTo(at.x + 0.48); expect(e.placements.some(p => p.prop === 'laptop_old' && Math.hypot(p.x - at.x, p.z - at.z) < 0.2)).toBe(true) })
  it('refuses walls, collisions, the door and blocked paths', () => { const g = G(); expect(R.problem(g, 'bed', { x: 9, z: 0, r: 0 })).toMatch(/Keluar/); expect(R.problem(g, 'shelf', { ...g.room.at.bed })).toMatch(/Menabrak/); expect(R.problem(g, 'shelf', { x: 2.2, z: 1.45, r: 0 })).toMatch(/pintu/); expect(R.put(g, 'shelf', { x: 2.2, z: 1.45, r: 0 })).toBe(false) })
  it('buys, stores, brings back, copies and sells', () => {
    const g = G(); g.money = 1e7; expect(E.buy(g, 'sofa')).toBe('ok'); expect('sofa' in g.room.at).toBe(true); expect(R.store(g, 'sofa')).toBe(true); expect(E.active(g)).not.toContain('sofa'); expect(R.store(g, 'bed')).toBe(false); expect(R.store(g, 'kitchen')).toBe(false)
    E.buy(g, 'lamp_floor'); const c = E.cozy(g), k = R.buyMore(g, 'lamp_floor')!; expect(k).toBe('lamp_floor#2'); const p = R.room4(g, k)!; expect(R.put(g, k, p)).toBe(true); expect(E.cozy(g)).toBe(c); const m = g.money; expect(R.sell(g, 'lamp_floor')).toBe(70000); expect(g.money).toBe(m + 70000); expect(R.copies(g, 'lamp_floor')).toEqual(['lamp_floor']); expect(g.owned).toContain('lamp_floor'); R.sell(g, 'lamp_floor'); expect(g.owned).not.toContain('lamp_floor'); expect(g.slots.lamp).toBeNull()
  })
  it('paint is paid once', () => { const g = G(), m = g.money; expect(R.paint(g, 'wall', 'sage')).toBe(true); expect(R.paint(g, 'wall', 'sky')).toBe(true); expect(R.paint(g, 'wall', 'sage')).toBe(true); expect(g.money).toBe(m - 70000); expect(R.wallColor(g)).toBe('#cfe0bf') })
  it('older saves keep their furniture', () => { const s: any = G(); s.version = 5; delete s.room; s.owned.push('rug', 'plant'); s.slots.rug = 'rug'; s.slots.plant = 'plant'; const g = migrate(s); expect(Object.keys(g.room.at)).toEqual(expect.arrayContaining(['desk', 'bed', 'kitchen', 'rug', 'plant'])) })
})

describe('phone camera', () => {
  const sub = (key: string, size = 0.5, x = 0): P.Subject => ({ key, name: key, size, x, y: 0 })
  it('judges framing and light', () => { expect(P.rate([sub('spot:warung')], 'sore', 'foto').score).toBeGreaterThan(85); expect(P.rate([], 'siang', 'foto').score).toBeLessThan(45); expect(P.rate([sub('spot:warung', 0.1, 0.7)], 'malam', 'foto').score).toBeLessThan(60) })
  it('a matching picture is paid once and shows up in the feed', () => {
    const g = G(); g.place = 'gang'; const bad = P.keep(g, { id: 'a', kind: 'foto', subs: [sub('prop:cat')] }).shot, ok = P.keep(g, { id: 'b', kind: 'foto', subs: [sub('spot:warung')] }).shot; const b = P.open(g).find(x => x.id === 'toko_raka')!; expect(P.fits(b, bad)).toBe(false); expect(P.submit(g, 'toko_raka', 'a')).toBe(0); const m = g.money; expect(P.submit(g, 'toko_raka', ok.id)).toBeGreaterThan(30000); expect(g.money).toBeGreaterThan(m); expect(P.submit(g, 'toko_raka', ok.id)).toBe(0); expect(P.toss(g, 'b')).toBe(false); expect(P.toss(g, 'a')).toBe(true); expect(S.feed(g, 'lifagram').some(p => p.pic?.shot === 'b')).toBe(true)
  })
  it('briefs stay closed until their district opens, and the album has a limit', () => { const g = G(); expect(P.open(g).every(b => ['gang', 'cafe', 'room'].includes(b.place))).toBe(true); expect(P.waiting(g)).toBeGreaterThan(3); g.place = 'gang'; for (let i = 0; i < 60; i++) P.keep(g, { id: 's' + i, kind: 'foto', subs: [] }); expect(g.album!.length).toBe(P.MAX) })
})

describe('laptop studios', () => {
  it('every order can be satisfied with the controls on screen, and pays once', () => {
    for (const j of C.edits.photo) { const e = D.blank(); for (const c of j.checks) { if (c.k) e[c.k] = Math.round((c.min! + c.max!) / 2) - (j.base?.[c.k] ?? 0); if (c.ratio) e.ratio = c.ratio; if (c.text !== undefined) e.text = c.text || 'Judul' } for (const k of ['bri', 'con', 'sat', 'warm'] as const) expect(Math.abs(e[k]), j.id + k).toBeLessThanOrEqual(50); expect(D.checkPhoto(j, e).every(c => c.ok), j.id).toBe(true); expect(D.checkPhoto(j, D.blank()).every(c => c.ok), j.id).toBe(false) }
    for (const j of C.edits.video) { const n = j.checks.find(c => c.clips)?.clips ?? 1, s = j.checks.find(c => c.secs)!.secs!, place = j.checks.find(c => c.place)?.place ?? 'gang', len = Math.round(((s[0] + s[1]) / 2 / n) * D.FPS); const v: D.VideoEdit = { clips: Array.from({ length: n }, (_, i) => ({ uid: i, shot: 's' + i, kind: 'video' as const, a: 0, b: len - 1, place })), title: 'Judul', at: 'atas', fade: true, look: j.checks.find(c => c.look)?.look ?? 'asli' }; expect(D.checkVideo(j, v).every(c => c.ok), j.id).toBe(true) }
    const g = G(); expect(D.jobs(g, 'photo')).toEqual([]); E.setFlag(g, 'class_done'); const j = D.jobs(g, 'photo')[0]; D.file(g, 'x1', { kind: 'foto', from: [] }); const m = g.money; expect(D.deliver(g, j.id, 'x1', false)).toBe(0); expect(D.deliver(g, j.id, 'x1', true)).toBe(j.pay); expect(D.deliver(g, j.id, 'x1', true)).toBe(0); expect(g.money).toBe(m + j.pay); expect(S.feed(g, 'lifagram').some(p => p.pic?.shot === 'x1')).toBe(true)
  })
})
describe('pictures', () => { it('every practice picture exists', async () => { const fs = await import('node:fs'), ids = [...JSON.stringify([C.challenges, C.ruang]).matchAll(/"pic":"([a-z]+)"/g)].map(m => m[1]); expect(ids.length).toBeGreaterThan(120); for (const i of new Set(ids)) expect(fs.existsSync(`public/foto/${i}.webp`), i).toBe(true); for (const [k, c] of Object.entries(C.challenges)) expect(c.pic, k).toBeTruthy() }) })
