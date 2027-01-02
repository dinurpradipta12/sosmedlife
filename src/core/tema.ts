/** The mood of the town: which celebration is on, where the party is, and what gets put up for it. Set from outside; the rules only read it. */
import T from '../content/tema.json'
import type { Environment, Spot } from './schema'
export type Tema = 'tahunbaru' | 'imlek' | 'ramadan' | 'lebaran' | 'natal'
export interface Suasana { /** Decorations and small talk everywhere. */ tema: Tema | null; /** Places open to everybody while the party lasts. */ buka: string[]; /** The market is part of the month, whatever else is going on. */ pasar: boolean; tahun: number }
const NONE: Suasana = { tema: null, buka: [], pasar: false, tahun: 2027 }
let now = NONE
export const suasana = () => now
export const kunci = () => `${now.tema ?? ''}${now.pasar ? '+pasar' : ''}${now.tema ? now.tahun : ''}`
export function setSuasana(s: Suasana | null) { const was = kunci(); now = s ?? NONE; if (kunci() !== was) made.clear() }
type Extra = { placements?: Environment['placements']; spots?: Spot[]; npcSpots?: Environment['npcSpots']; buang?: string[] }
const HIAS = T.hias as unknown as Record<string, Record<string, Extra>>, made = new Map<string, Environment>()
/** A place with its decorations. The same object for as long as nothing changes. */
export function hias(place: string, env: Environment): Environment {
  const l = [now.tema && HIAS[now.tema]?.[place], now.pasar && HIAS.pasar?.[place]].filter((x): x is Extra => !!x); if (!l.length) return env; const k = place + kunci() + (env.placements.at(-1)?.prop ?? ''); let e = made.get(k)
  if (!e) { const out = new Set(l.flatMap(x => x.buang ?? [])); e = { ...env, placements: [...env.placements.filter(p => !out.has(p.prop ?? '')), ...l.flatMap(x => x.placements ?? [])], spots: [...env.spots, ...l.flatMap(x => x.spots ?? [])], npcSpots: { ...env.npcSpots, ...Object.assign({}, ...l.map(x => x.npcSpots ?? {})) } }; made.set(k, e) } return e
}
/** What neighbours say about the day. Everyone brings it up once a day. */
export const obrolan = (): string[] => (now.tema ? (T as unknown as { obrolan: Record<string, string[]> }).obrolan[now.tema] ?? [] : now.pasar ? (T as unknown as { obrolan: Record<string, string[]> }).obrolan.ramadan : [])
/** Everything the themes may put up, for the footprint check. */
export const semuaHias = () => Object.values(HIAS).flatMap(h => Object.values(h)).flatMap(x => x.placements ?? [])
