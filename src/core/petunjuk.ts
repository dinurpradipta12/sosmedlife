/** Where to go, when, and for whom: turns a mission step into directions that are true at this moment. Story steps wait for a scene, so their place and hours come from the scene itself. */
import * as B from './atasan'
import { cocok, adegan as cari } from './cerita'
import { C } from './content'
import * as E from './engine'
import type { Scene } from './schema'
type Step = (typeof C.quests)[number]['steps'][number]
export interface Petunjuk { /** Places where it can happen. Empty: anywhere. */ di: string[]; /** Who to talk to. */ orang?: string; adegan?: Scene; /** The first moment it can happen, in game minutes. */ mulai: number; kini: boolean; /** Opens this screen instead of a place. */ app?: string; laptop?: boolean; spot?: string; /** Something else has to be finished first. */ halang?: boolean }
/** The first minute from now on when this scene can play, if nothing else is missing. */
export function kapan(g: E.GameState, s: Scene): number {
  const t = Math.max(g.minutes, Math.ceil((g.stats['cerita:at'] ?? -1e9) + (s.jeda ?? 8) * 60)), hari = Math.floor(t / E.DAY) * E.DAY, h = (t - hari) / 60
  return h < s.from ? hari + s.from * 60 : h >= s.to ? hari + E.DAY + s.from * 60 : t
}
/** When somebody is next about, and where. */
export function jadwal(g: E.GameState, npc: string, hari?: number): { t: number; di: string } | null {
  for (let t = g.minutes, i = 0; i < 24 * 2 * 8; i++) { if (hari === undefined || E.weekday(t) === hari) { const di = E.npcAt({ ...g, minutes: t }, npc).place; if (di) return { t, di } } t = (Math.floor(t / 30) + 1) * 30 }
  return null
}
export function petunjuk(g: E.GameState, step: Step): Petunjuk {
  const now = g.minutes
  if (step.adegan) {
    const s = step.adegan.map(cari).filter((x): x is Scene => !!x), pas = s.find(x => !x.cond || E.check(g, x.cond)), a = pas ?? s[0], mulai = kapan(g, a)
    return { di: a.di ?? [], adegan: a, mulai, halang: !pas, kini: !!pas && mulai <= now }
  }
  if (step.app) return { di: [], mulai: now, kini: true, app: step.app }
  const [k, a, b] = (step.mark ?? '').split(':')
  if (k === 'npc') { if (step.id === 'first' && a === 'dinur' && !B.waiting(g)) return { di: [], orang: a, mulai: now, kini: false, halang: true }; const j = jadwal(g, a, step.hari); return { di: j ? [j.di] : [], orang: a, mulai: j?.t ?? now + E.DAY, kini: !!j && j.t <= now } }
  if (k === 'spot') return b === 'desk' ? { di: [], mulai: now, kini: true, laptop: true } : { di: [a], spot: b, mulai: now, kini: true }
  return { di: [], mulai: now, kini: false }
}
export const nama = (di: string) => (di === 'room' ? 'Kamarmu' : C.environments[di]?.name ?? di)
export const waktu = (g: E.GameState, t: number) => { const d = Math.floor(t / E.DAY) - Math.floor(g.minutes / E.DAY), j = `jam ${E.clock(t)}`; return t <= g.minutes ? 'Sekarang' : d === 0 ? `Hari ini ${j}` : d === 1 ? `Besok ${j}` : `${E.DAYS[E.weekday(t)]} ${j}` }
/** One short line for the list. */
export function singkat(g: E.GameState, p: Petunjuk): string {
  if (p.app || p.laptop) return p.laptop ? 'Di laptop' : 'Di HP'; if (p.halang) return 'Belum waktunya'; const di = p.di.includes(g.place) ? 'di sini' : p.di.length ? p.di.map(nama).join(' atau ') : ''; if (!p.kini && p.mulai <= g.minutes) return 'Tunggu kabar'
  return [waktu(g, p.mulai), di].filter(Boolean).join(', ')
}
/** What the arrow in the world points at: the first mission that can be done right now. */
export function tanda(g: E.GameState): { npc?: string; di?: string; spot?: string } | null {
  for (const { step } of E.activeQuest(g)) { if (!step) continue; const p = petunjuk(g, step); if (!p.kini || p.app) continue; if (p.laptop) return { di: 'room', spot: 'desk' }; if (p.orang) return { npc: p.orang }; if (!p.di.length || p.di.includes(g.place) && !p.spot) continue; return { di: p.di.includes(g.place) ? g.place : p.di[0], spot: p.spot } }
  return null
}
/** The scene this step waits for can start here and now. */
export const siap = (g: E.GameState, p: Petunjuk) => !!p.adegan && !p.halang && cocok(g, p.adegan)
