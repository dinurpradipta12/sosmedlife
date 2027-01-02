/** The world's own sound: decides once a second what can be heard from where the player stands. */
import { layer, near, pet, thunder, type Loop } from './audio'
import { isKafe } from './core/kafe'
import { gelap } from './acara'
import { hujan } from './core/cuaca'
import * as E from './core/engine'
import * as A from './core/pet'
import { useStore } from './store'
/** While sleeping the picture runs on its own clock; see ui/Tidur. */
export const night = { hour: null as number | null }
const OUT = ['gang', 'taman', 'kota', 'pantai', 'bukit', 'pasar', 'skatepark'], ALL: Loop[] = ['hujan', 'burung', 'jangkrik', 'angin', 'air', 'kota', 'kafe', 'petir']
const mix = (): Partial<Record<Loop, [number, number?]>> => {
  const s = useStore.getState(), g = s.g; if (s.screen === 'menu' || !g) return { burung: [0.28], angin: [0.12] }; if (s.screen !== 'game') return { angin: [0.12] }; const ch = s.challenge?.id ?? ''; if (ch === 'mimpi_buruk') return { angin: [0.55, 900] }; if (ch === 'mimpi_indah') return { angin: [0.2] }; if (ch === 'aksi_mancing') return { air: [0.55], burung: [0.4], angin: [0.15] }; if (ch === 'aksi_balap') return { angin: [0.6], burung: [0.25] }; if (ch === 'aksi_tangkap') return { burung: [0.35] }
  const h = night.hour ?? (gelap(g.place) ? 21 : E.hour(g.minutes)), p = g.place, out = OUT.includes(p), wall = out ? 1 : 0.42, cut = out ? 16000 : 1500, m: Partial<Record<Loop, [number, number?]>> = {}, day = Math.max(0, Math.min(1, h < 12 ? (h - 5) / 1.2 : (18.2 - h) / 1.2)), rain = hujan(g), dim = s.challenge || s.panel === 'computer' ? 0.6 : 1, add = (k: Loop, v: number, c?: number) => { if (v > 0.01) m[k] = [v * dim, c] }
  if (rain) { add('hujan', (out ? 0.95 : 0.6) * (g.weather === 'lebat' ? 1 : 0.62), out ? 16000 : p === 'mall' ? 900 : 2600); add('petir', (g.weather === 'lebat' ? 0.5 : 0.18) * wall, out ? 9000 : 700) } if (p !== 'mall') { add('burung', day * (rain ? 0.08 : 0.5) * wall, out ? 16000 : 5200); add('jangkrik', (1 - day) * (rain ? 0.1 : 0.42) * wall, out ? 16000 : 4600) } if (isKafe(p)) add('kafe', 0.5); if (p === 'kafe_pantai') add('air', 0.3, 2600); if (p === 'mall') add('kafe', 0.62); if (p === 'taman') add('air', 0.32); if (p === 'pantai') add('air', 0.62); if (p === 'kota') add('kota', 0.5); if (p === 'gang') add('kota', 0.12, 1800); if (p === 'room') add('kota', 0.1, cut); if (out) add('angin', p === 'bukit' ? 0.34 : p === 'taman' || p === 'pantai' ? 0.2 : 0.12); return m
}
let crow = 0, wait = 9, boom = 14
export function startAmbience() {
  setInterval(() => {
    const m = document.hidden ? {} : mix(); for (const k of ALL) { const v = m[k]; layer(k, v?.[0] ?? 0, v?.[1]) } const s = useStore.getState(), g = s.g; if (document.hidden || !g || s.screen !== 'game' || s.challenge) return; const h = night.hour ?? E.hour(g.minutes), day = E.day(g.minutes)
    if (g.weather === 'lebat' && --boom < 0) { boom = 14 + Math.random() * 34; thunder(OUT.includes(g.place) ? 0.8 : 0.5) }
    if (h > 5.1 && h < 6.6 && crow !== day && ['room', 'gang'].includes(g.place)) { crow = day; near('ayam', g.place === 'room' ? 0.45 : 0.7); near('ayam', 0.22, 0.9, 3.1) }
    // animals nearby speak up now and then, never while someone is talking
    if (s.talk || night.hour !== null || --wait > 0) return; wait = 16 + Math.random() * 26; const l = A.list(g).filter(p => g.place === 'room' || p.id === g.pets?.out); if (g.place === 'gang' && Math.random() < 0.45) near('meong2', 0.4, 1.05); else if (g.place === 'petshop') pet(['kelinci', 'anjing', 'kucing', 'hamster', 'burung'][Math.floor(Math.random() * 5)], 'panggil', 0.5); else if (l.length) pet(l[Math.floor(Math.random() * l.length)].kind, 'panggil', 0.5)
  }, 1000)
}
