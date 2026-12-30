import fs from 'node:fs'
import { it } from 'vitest'
import * as E from '../src/core/engine'
import { C } from '../src/core/content'
it.runIf(!!process.env.MK)('mid-game state', () => {
  const g = E.newGame({ name: 'Kirana', handle: 'kirana.konten', look: { ...E.DEFAULT_LOOK, hijab: 'segiempat', top: 'tunic' }, seed: 7 }); E.eat(g, 'food', 'instant'); for (const f of ['scrolled', 'saw_job', 'applied_job', 'first_post']) E.setFlag(g, f); E.setFlag(g, 'opened_laptop'); E.update(g)
  E.finishLesson(g, 'class_objective', { type: 'choice', picks: [0, 1, 1] }); E.finishLesson(g, 'class_pillars', { type: 'sort', map: Object.fromEntries((C.challenges.class_pillars as any).cards.map((c: any, i: number) => [i, c.b])) })
  E.begin(g, 'caption_tari'); E.submit(g, 'caption_tari', { type: 'write', text: 'Sore-sore, teh hangat, dan bolu pandan yang baru matang. Satu loyang Rp35.000, bisa diantar sekitar Gang Kenanga. Yuk, pesan lewat chat ke Bu Tari.' }); E.sendToClient(g, 'caption_tari'); E.pass(g, 120); E.update(g)
  for (const id of ['raka_first', 'bimo_first', 'bimo_referral', 'laras_brief']) { g.seen.push(id); const n = id.split('_')[0]; g.npcs[n].met = true } E.setFlag(g, 'asked_goal'); E.update(g); E.setFlag(g, 'bimo_referral'); E.update(g); E.apply(g, [{ type: 'deal', project: 'kopi', fee: 1800000 }]); E.setFlag(g, 'kopi_deal'); E.update(g); g.place = 'cafe'; fs.writeFileSync(process.env.MK!, JSON.stringify(g))
})
