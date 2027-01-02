/** The agency's own office: which building it is, who sits where, and what the boss can do by being there. */
import * as A from './agensi'
import { C } from './content'
import * as E from './engine'
import type { Environment } from './schema'
/** A table in a cafe is not an office yet. */
export const punya = (g: E.GameState) => (g.agency?.office ?? 0) >= 1
export const nama = (g: E.GameState) => g.agency?.name ?? 'Ruko'
const besar = (g: E.GameState) => (g.agency?.office ?? 1) >= 2
export const layout = (g: E.GameState) => C.environments[besar(g) ? 'kantorku2' : 'kantorku']
/** What the picture depends on. */
export const sidik = (g: E.GameState) => (g.place === 'kantorku' ? `${g.agency?.office}|${nama(g)}|${g.agency?.staff.map(s => s.name).join()}` : g.place === 'kota' ? `${g.agency?.office ?? 0}|${g.agency?.name ?? ''}` : '')
let simpan: { k: string; e: Environment } | null = null
/** The room with the team's names on their desks. The same object until the team changes. */
export function env(g: E.GameState): Environment {
  const k = sidik({ ...g, place: 'kantorku' } as E.GameState); if (simpan?.k === k) return simpan.e; const l = layout(g), staf = g.agency?.staff ?? []
  const e = { ...l, house: besar(g) ? 'kantor2' : 'kantor1', spots: l.spots.map(s => { const m = /^tim(\d)$/.exec(s.id), t = m && staf[+m[1]]; return m ? { ...s, label: t ? t.name : 'Meja kosong' } : s }) } as Environment; simpan = { k, e }; return e
}
let kotaSimpan: { dari: Environment; k: number; e: Environment } | null = null
export function kota(g: E.GameState, dari: Environment): Environment { const k = g.agency?.office ?? 0; if (k < 2) return dari; if (kotaSimpan?.dari === dari && kotaSimpan.k === k) return kotaSimpan.e; const e = { ...dari, placements: dari.placements.map(p => (p.prop === 'kt_ruko' ? { ...p, prop: 'kt_kantor' } : p)) }; kotaSimpan = { dari, k, e }; return e }
export const staf = (g: E.GameState, spot: string) => g.agency?.staff[Number(spot.slice(3))]
/** At their desks: office hours, Sundays off. */
export const masuk = (g: E.GameState) => A.buka(g)
export const soal = (g: E.GameState, name: string) => g.agency?.meja?.find(m => m.staff === name && m.kind !== 'rapat')
/** The brand waiting on the sofa, if any. */
export const tamu = (g: E.GameState) => (masuk(g) ? g.agency?.meja?.find(m => m.kind === 'rapat') : undefined)
export function keterangan(g: E.GameState, spot: string): string { const s = staf(g, spot); if (!s) return 'Meja kosong'; if (!masuk(g)) return `${s.name}, sudah pulang`; const j = g.agency!.jobs.find(x => x.uid === s.job); return j ? `${s.name}, ${j.t.toLowerCase()} ${Math.round((1 - j.left / j.units) * 100)}%` : `${s.name}, belum ada tugas` }
const jepit = (v: number) => Math.max(0, Math.min(100, v)), sekali = (g: E.GameState, k: string) => { const q = `ktr:${k}:${E.day(g.minutes)}`; if (g.claimed[q]) return false; g.claimed[q] = true; return true }
export const sudah = (g: E.GameState, k: string) => !!g.claimed[`ktr:${k}:${E.day(g.minutes)}`]
/** Walking in while the team is at work: once a day it does them good. */
export function datang(g: E.GameState) { const a = g.agency; if (!a) return; if (!masuk(g)) { E.toast(g, a.staff.length ? (E.weekday(g.minutes) === 6 ? 'Hari Minggu, timmu libur' : 'Kantor sepi. Timmu masuk jam 9 sampai 17') : 'Kantormu masih kosong. Rekrut orang pertamamu'); return } if (a.staff.length && sekali(g, 'datang')) { for (const s of a.staff) s.mood = jepit(s.mood + 3); E.toast(g, 'Timmu senang kamu datang. Kerja mereka 15% lebih cepat selama kamu di sini', 'good') } }
/** A good word at somebody's desk, once a day each. */
export function semangati(g: E.GameState, name: string): boolean { const s = g.agency?.staff.find(x => x.name === name); if (!s || !masuk(g) || !sekali(g, 'puji:' + name)) return false; s.mood = jepit(s.mood + 7); g.needs.social = jepit(g.needs.social + 3); E.addXp(g, 2); E.pass(g, 5); E.update(g); return true }
export function kopi(g: E.GameState): boolean { if (!sekali(g, 'kopi')) return false; g.needs.energy = jepit(g.needs.energy + 10); g.needs.mood = jepit(g.needs.mood + 4); E.pass(g, 10); E.update(g); return true }
