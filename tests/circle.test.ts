import { expect, it } from 'vitest'
// @ts-expect-error plain JS shared with the server
import { giliran, JEDA, jatah, SAHUT, SEPI, topik } from '../worker/circle.js'
// @ts-expect-error same
import { refuse } from '../worker/filter.js'
import C from '../src/content/circle.json'
import { C as G } from '../src/core/content'
const now = Date.UTC(2027, 0, 5, 4), npc = (at: number, s: string) => ({ npc: 'maya', code: null, s, at }), orang = (code: string, at: number, s = 'halo') => ({ npc: null, code, s, at })
it('warga membuka topik saat sepi, pelan-pelan, paling banyak empat kalimat sehari', () => { const log: ReturnType<typeof npc>[] = []; let t = now, n = 0; for (let i = 0; i < 60; i++) { const l = giliran(t, log); if (l) { n++; log.push(npc(t, l.s)) } t += 60e3 } expect(n).toBe(4); expect(log[1].at - log[0].at).toBeGreaterThanOrEqual(JEDA); expect(giliran(t + 10 * 60e3, log)).toBeNull(); expect(giliran(now + 864e5, log)?.s).toBe(topik(now + 864e5)[1][1]) })
it('warga diam selama pemain mengobrol, dan diam total kalau sudah ramai', () => { expect(giliran(now, [orang('A', now - 60e3)])).toBeNull(); expect(giliran(now, [orang('A', now - SEPI - 1)])).not.toBeNull(); expect(jatah(5)).toBe(0); expect(giliran(now, ['A', 'B', 'C', 'D', 'E'].map((c, i) => orang(c, now - SEPI - 9000 + i)))).toBeNull(); const tiga = ['A', 'B', 'C'].map((c, i) => orang(c, now - SEPI - 9000 + i)), satu = giliran(now, tiga); expect(satu).not.toBeNull(); expect(giliran(now + 3600e3, [...tiga, npc(now, satu.s)])).toBeNull() })
it('pertanyaan yang tidak dijawab siapa pun ditanggapi sekali saja', () => { const q = orang('A', now, 'Kenapa jangkauan akunku turun ya?'); expect(giliran(now + SAHUT - 1, [q])).toBeNull(); const j = giliran(now + SAHUT, [q]); expect(j.s).toContain('sepuluh konten terakhir'); expect(giliran(now + SAHUT * 2, [q, npc(now + SAHUT, j.s)])).toBeNull(); expect(giliran(now + SAHUT, [orang('B', now - 60e3), q])).toBeNull() })
it('semua kalimat warga rapi dan tokohnya ada', () => { const all = [...C.topik.flatMap(t => t.slice(1) as string[][]), ...C.umum, ...C.sahut.map(s => [s[1], s[2]])]; for (const [who, s] of all) { expect(G.npcs.some(n => n.id === who), who).toBe(true); expect(refuse(s), s).toBeNull(); expect(s.length).toBeLessThanOrEqual(240) } expect(new Set(all.map(a => a[1])).size).toBe(all.length) })
