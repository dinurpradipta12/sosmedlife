/** Moving house: what is on offer, what it costs today, and the move itself. */
import { C } from './content'
import * as E from './engine'
import * as R from './room'
import { rule } from './segel'
import * as Z from './sehat'
import type { Cond } from './schema'
export type { Cond }
const k5 = (n: number) => Math.round(n / 5000) * 5000
export interface Offer { id: string; here: boolean; level: number; open: boolean; week: number; pay: number; days: number; deposit: number; back: number; haul: number; total: number; why: string | null }
/** The movers count what stands in the room and what waits in storage. */
export const pieces = (g: E.GameState) => 4 + g.owned.filter(R.decorItem).length + Object.values(g.room.more).reduce((a, n) => a + n, 0)
export function offer(g: E.GameState, id: string, term = 'minggu'): Offer {
  const h = C.kos.houses.find(x => x.id === id)!, p = E.kosPrice(id, 'standar', term), here = g.kos.id === id, level = h.level ?? 1, open = g.level >= level, deposit = p.week, back = g.kos.deposit ?? 0, haul = k5(40000 + pieces(g) * 5000), total = p.pay + deposit + haul - back
  const why = here ? 'Kamu tinggal di sini' : !open ? `Terbuka di level ${level}` : (g.stats.debt ?? 0) > 0 ? 'Lunasi dulu tunggakan sewamu' : g.money < total ? `Kurang ${E.rupiah(total - g.money)}` : null
  return { id, here, level, open, week: p.week, pay: p.pay, days: p.days, deposit, back, haul, total, why }
}
/** Pays, packs, and sets everything up in the new room. Returns how many pieces had to stay in storage, or null when the deal is off. */
export function move(g: E.GameState, id: string, term = 'minggu'): number | null {
  const o = offer(g, id, term); if (o.why) return null; const h = C.kos.houses.find(x => x.id === id)!, was = E.kosHouse(g), today = E.day(g.minutes), n = g.counter++
  if (o.back) { rule(g, () => { g.money += o.back }); g.ledger.push({ key: `deposit_balik:${n}`, label: `Deposit ${was.name} kembali`, amount: o.back, at: g.minutes }) }
  E.ledger(g, `pindah_deposit:${n}`, `Deposit ${h.name}`, -o.deposit); E.ledger(g, `pindah_sewa:${n}`, `Sewa pertama ${h.name}`, -o.pay); E.ledger(g, `pindah_angkut:${n}`, 'Ongkos angkut barang', -o.haul)
  // rent already paid ahead for the old place says nothing about the new one
  for (const k of Object.keys(g.claimed)) if (k.startsWith('$rent:') && +k.slice(6) > today) delete g.claimed[k]
  g.kos = { id, room: 'standar', rent: o.pay, every: o.days, from: today, deposit: o.deposit }; const wait = R.arrange(g, false); g.stats.pindah = (g.stats.pindah ?? 0) + 1
  E.pass(g, 150); g.place = 'room'; g.needs.mood = Math.min(100, g.needs.mood + (h.rent > was.rent ? 14 : 2)); g.needs.energy = Math.max(5, g.needs.energy - (10) / E.kuat(g)); E.reward(g, { key: 'pindah', kind: 'badge', icon: 'home', label: 'Pindah selesai', name: h.name, note: wait ? `${wait} barang menunggu di gudang Tata kamar` : 'Semua barang sudah ditata' }); E.message(g, h.mom.name, h.after); E.update(g); return wait
}
/** Half an hour in a hammock: real rest, about half as good as a nap in bed. */
export function rehat(g: E.GameState) { const k = `santai:jaring:${E.day(g.minutes)}`, first = !g.claimed[k]; g.claimed[k] = true; E.pass(g, 30); g.needs.mood = Math.min(100, g.needs.mood + (first ? 10 : 3)); g.needs.energy = Math.max(g.needs.energy, Math.min(Z.maks(g), g.needs.energy + 7)); E.toast(g, first ? 'Badan enteng, energi dan suasana hati naik' : 'Energi naik sedikit', 'good'); E.update(g) }
/** A quiet moment on the terrace, the balcony or up in the loft. It helps most the first time each day. */
export function relax(g: E.GameState, where: string) { const k = `santai:${where}:${E.day(g.minutes)}`, first = !g.claimed[k]; g.claimed[k] = true; E.pass(g, 20); g.needs.mood = Math.min(100, g.needs.mood + (first ? 10 : 3)); g.needs.energy = Math.min(100, g.needs.energy + (first ? 4 : 1)); if (first) E.toast(g, where === 'mandi' ? 'Segar! Suasana hati naik' : 'Pikiran lebih enteng, suasana hati naik', 'good'); E.update(g) }
