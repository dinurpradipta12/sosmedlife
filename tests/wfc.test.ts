import { expect, it } from 'vitest'
import { C } from '../src/core/content'
import * as E from '../src/core/engine'
import { KAFE } from '../src/core/kafe'
import { cafe, nameCafe } from '../src/core/nama'
import { buildGrid, findPath, isFree } from '../src/core/nav'
import * as F from '../src/core/wfc'
import S from '../src/content/sponsor.json'
import { bingkai } from '../src/render/meja'
const fresh = () => E.newGame({ name: 'Tes', handle: 'tes', look: E.DEFAULT_LOOK })
it('tiap kafe punya kursi kerja, menu, dan slot sponsor, dan semua kursinya bisa didatangi', () => {
  for (const [p, k] of Object.entries(KAFE)) { const e = C.environments[p], g = buildGrid(e, {}), seats = e.spots.filter(s => s.actions.includes('wfc')); expect(seats.length, p).toBeGreaterThanOrEqual(3); expect(e.name).toBe(k.own); expect(C.economy[p as 'cafe'].length, p).toBeGreaterThan(1); expect(S.slots.find(s => s.id === k.slot)).toMatchObject({ kind: 'kafe', place: p }); expect(C.rintangan.quota.wifi).toContain(p)
    for (const s of e.spots) { expect(isFree(g, ...s.at), `${p}/${s.id}`).toBe(true); const w = findPath(g, [e.spawn[0], e.spawn[1]], s.at), q = w.at(-1) ?? s.at; expect(Math.hypot(q[0] - s.at[0], q[1] - s.at[1]), `${p}/${s.id}`).toBeLessThan(0.4) } }
})
it('sesi WFC memberi bonus kecil, ada batas harian, dan pesanan membuat tugas lebih cepat', () => {
  const g = fresh(); g.place = 'kafe_kota'; g.money = 100000; const d = C.tasks[0], biasa = E.workMinutes(g, d); F.mulai(g); expect(E.workMinutes(g, d)).toBeLessThanOrEqual(biasa); const from = g.minutes; expect(F.minum(g, 'kafe_kota', 'latte')).toBe(true); expect(E.workMinutes(g, d)).toBeLessThan(biasa); E.pass(g, 100); const xp = g.xp, r = F.selesai(g, from); expect(r.xp).toBe(10); expect(g.xp === xp + 10 || g.level > 1).toBe(true); expect(g.stats.wfc).toBe(0); expect(E.workMinutes(g, d)).toBe(biasa)
  expect(F.selesai(g, from).xp).toBe(0); F.mulai(g); g.stats[`wfc:${E.day(g.minutes)}`] = F.BATAS; expect(F.selesai(g, g.minutes - 200).xp).toBe(0)
})
it('nama sponsor hanya mengganti kafe yang disponsori', () => { nameCafe('Uji Coba', 'kafe_taman'); expect(C.environments.kafe_taman.name).toBe('Uji Coba'); expect(C.environments.kafe_kota.name).toBe('Loteng Kerja'); expect(cafe('kafe_taman')).toBe('Uji Coba'); nameCafe('Dua', 'cafe'); expect(C.environments.kafe_taman.name).toBe('Uji Coba'); nameCafe(null, 'kafe_taman'); nameCafe(null); expect(C.environments.kafe_taman.name).toBe('Kopi Rimbun'); expect(C.environments.cafe.name).toBe('Kopi Tepi Gang') })
it('layar laptop muat di semua ukuran', () => { for (const [W, H] of [[1104, 510], [1440, 900], [1024, 768], [907, 510]]) for (const s of ['santai', 'dekat'] as const) { const r = bingkai(s, W, H); expect(r.x).toBeGreaterThan(20); expect(r.y).toBeGreaterThan(8); expect(r.y + r.h).toBeLessThan(H); expect(r.w / r.h).toBeCloseTo(1.6) } })
