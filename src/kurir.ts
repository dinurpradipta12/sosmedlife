/** Delivering parcels on foot around the alley. Lives only while it lasts; nothing is saved until it is done. */
import { create } from 'zustand'
import { play } from './audio'
import * as E from './core/engine'
import { selesai, TUJUAN } from './core/sampingan'
import { useStore } from './store'
export const LAMA = 110, PAKET = 5
interface K { stops: number[]; done: number; left: number; hasil: { n: number; pay: number } | null }
export const useKurir = create<K>(() => ({ stops: [], done: 0, left: 0, hasil: null }))
const set = useKurir.setState, get = useKurir.getState
export function mulai() { const all = TUJUAN.map((_, i) => i), stops: number[] = []; let last = -1; while (stops.length < PAKET) { const far = all.filter(i => !stops.includes(i) && (last < 0 || Math.hypot(TUJUAN[i].x - TUJUAN[last].x, TUJUAN[i].z - TUJUAN[last].z) > 5)), pick = far.length ? far : all.filter(i => !stops.includes(i)); last = pick[Math.floor(Math.random() * pick.length)]; stops.push(last) } set({ stops, done: 0, left: LAMA, hasil: null }); play('open') }
export const target = () => { const s = get(); return s.stops.length && !s.hasil ? TUJUAN[s.stops[s.done]] ?? null : null }
export function akhiri(pay = true) { const s = get(); if (!s.stops.length || s.hasil) return; const n = s.done + (s.done === PAKET ? Math.floor(s.left / 22) : 0); let got = 0; if (pay && s.done) useStore.getState().mut(g => { got = selesai(g, 'antar', n) }); set(pay ? { hasil: { n: s.done, pay: got } } : { stops: [] }); play(got ? 'coin' : 'close') }
export const tutup = () => set({ stops: [], hasil: null })
/** Called every frame while a round is on. */
export function langkah(dt: number, x: number, z: number, place: string) {
  const s = get(); if (!s.stops.length || s.hasil) return; if (place !== 'gang') { akhiri(); return } const left = s.left - dt; if (left <= 0) { set({ left: 0 }); akhiri(); return } if (Math.ceil(left) !== Math.ceil(s.left)) set({ left }); else s.left = left
  const t = target()!; if (Math.hypot(t.x - x, t.z - z) < 1.15) { const done = s.done + 1; play('good'); set({ done }); if (done >= PAKET) akhiri(); else useStore.getState().mut(g => E.toast(g, `Paket ${done} sampai. Berikutnya: ${TUJUAN[s.stops[done]].name}`, 'good')) }
}
