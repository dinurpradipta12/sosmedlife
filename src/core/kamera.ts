/** The phone camera: what a picture shows, how good it is, and who will pay for it. Pictures themselves live outside the save. */
import { C } from './content'
import * as E from './engine'
import { hashRoll } from './rng'
export type Light = 'pagi' | 'siang' | 'sore' | 'malam'
/** `key` is npc:id, spot:id, prop:id or me. Size is height against the frame, x and y run from -1 to 1. */
export interface Subject { key: string; name: string; size: number; x: number; y: number }
export interface Shot { id: string; kind: 'foto' | 'video'; at: number; place: string; light: Light; subs: Subject[]; score: number; tips: string[]; secs?: number; edited?: boolean }
export interface Brief { id: string; by: string; title: string; ask: string; kind: 'foto' | 'video'; place: string; subject: string; pay: number; caption: string; light?: Light; secs?: number; also?: string; me?: boolean; daily?: boolean }
export const lightAt = (minutes: number): Light => { const h = E.hour(minutes); return h < 5.5 || h >= 18.7 ? 'malam' : h < 9 ? 'pagi' : h >= 16 ? 'sore' : 'siang' }
export const LIGHT: Record<Light, string> = { pagi: 'cahaya pagi', siang: 'cahaya siang', sore: 'cahaya sore', malam: 'malam hari' }
/** Composition in plain terms: is there a subject, is it big enough, is it well placed, is the light kind. */
export function rate(subs: Subject[], light: Light, kind: Shot['kind'], secs = 0): { score: number; tips: string[] } {
  const tips: string[] = [], s = subs[0]; let n = 12
  if (!s) tips.push('Belum ada subjek yang jelas. Arahkan ke orang atau benda.'); else { n += 22; if (s.size < 0.2) tips.push(`${s.name} terlalu kecil. Mendekat atau perbesar.`); else if (s.size > 1.25) { n += 8; tips.push('Terlalu dekat, bagian tepinya terpotong.') } else n += 22; const third = Math.min(Math.abs(Math.abs(s.x) - 0.33), Math.abs(s.x)); if (third < 0.17 && Math.abs(s.y) < 0.6) n += 18; else tips.push('Taruh subjek di tengah atau di garis sepertiga.') }
  if (light === 'sore' || light === 'pagi') n += 12; else if (light === 'siang') n += 8; else { n += 3; tips.push('Gelap. Cari lampu, atau tunggu pagi dan sore.') }
  if (subs.length > 5) tips.push('Terlalu ramai. Pilih satu cerita saja.'); else n += 8; if (kind === 'video' && secs < 4) { n -= 10; tips.push('Videonya terlalu pendek untuk bercerita.') }
  return { score: Math.max(5, Math.min(100, n)), tips: tips.slice(0, 2) }
}
export const MAX = 48
/** Files a new picture. Returns the ids of old ones that fell out of the album, so their pixels can go too. */
export function keep(g: E.GameState, o: { id: string; kind: Shot['kind']; subs: Subject[]; secs?: number }): { shot: Shot; gone: string[] } {
  const light = lightAt(g.minutes), r = rate(o.subs, light, o.kind, o.secs), shot: Shot = { ...o, subs: o.subs.slice(0, 6), at: g.minutes, place: g.place, light, ...r }; (g.album ??= []).unshift(shot); const gone: string[] = []
  while (g.album.length > MAX) { let i = g.album.length - 1; while (i > 0 && inUse(g, g.album[i].id)) i--; if (i < 1) break; gone.push(g.album.splice(i, 1)[0].id) }
  E.setFlag(g, o.kind === 'foto' ? 'took_photo' : 'took_video'); const k = `foto:${E.day(g.minutes)}`; if ((g.stats[k] ?? 0) < 4) { for (const x of Object.keys(g.stats)) if (x.startsWith('foto:') && x !== k) delete g.stats[x]; g.stats[k] = (g.stats[k] ?? 0) + 1; E.addSkill(g, 'desain', shot.score >= 60 ? 3 : 1) } E.pass(g, o.kind === 'foto' ? 2 : 5); E.update(g); return { shot, gone }
}
export const inUse = (g: E.GameState, id: string) => g.social.posts.some(p => p.pic?.shot === id) || Object.values(g.briefs ?? {}).some(b => b.shot === id)
export function toss(g: E.GameState, id: string): boolean { if (inUse(g, id) || !g.album) return false; g.album = g.album.filter(s => s.id !== id); return true }
const nameOf = (key: string) => { const [k, id] = key.split(':'); return k === 'npc' ? C.npcs.find(n => n.id === id)?.name ?? id : k === 'spot' ? Object.values(C.environments).flatMap(e => e.spots).find(s => s.id === id)?.label ?? id : C.briefs.names[id] ?? id }
/** Today's small challenge: one thing somewhere you can already go. */
export function daily(g: E.GameState): Brief { const d = E.day(g.minutes), open = C.briefs.daily.filter(x => reachable(g, x.place)), x = open[Math.floor(hashRoll(g.seed, 'foto' + d) * open.length)]; return { id: `hari${d}`, by: 'nadia', title: x.title, ask: `Tantangan foto hari ini: ${x.title.toLowerCase()} di ${C.environments[x.place].name}.`, kind: 'foto', place: x.place, subject: x.subject, pay: C.briefs.dailyPay, caption: `Pemenang tantangan foto hari ini: ${x.title.toLowerCase()}.`, daily: true } }
const reachable = (g: E.GameState, place: string) => E.areaOpen(g, E.areaOf(place))
/** Missions that come from outside the story: sponsors put theirs here. */
export const guests: { list: () => Brief[] } = { list: () => [] }
export const all = (g: E.GameState): Brief[] => [daily(g), ...guests.list(), ...(C.briefs.list as Brief[])]
export const isDone = (g: E.GameState, id: string) => id in (g.briefs ?? {})
/** Open briefs: a handful at a time, in order, only where the player can go. */
export const open = (g: E.GameState): Brief[] => { const [d, ...rest] = all(g); return [...(isDone(g, d.id) ? [] : [d]), ...rest.filter(b => !isDone(g, b.id) && reachable(g, b.place)).slice(0, 4)] }
export const waiting = (g: E.GameState) => (C.briefs.list as Brief[]).filter(b => !isDone(g, b.id) && !reachable(g, b.place)).length
/** Everything a brief asks for, ticked off against one picture. */
export function checks(b: Brief, s: Shot | null): { t: string; ok: boolean }[] {
  const has = (key: string, min: number) => !!s?.subs.some(x => x.key === key && x.size >= min)
  return [{ t: b.kind === 'foto' ? 'Foto' : `Video ${b.secs ?? 4} detik`, ok: !!s && s.kind === b.kind && (b.kind === 'foto' || (s.secs ?? 0) >= (b.secs ?? 4) - 0.4) }, { t: `Di ${C.environments[b.place].name}`, ok: s?.place === b.place }, { t: `${nameOf(b.subject)} terlihat jelas`, ok: has(b.subject, 0.14) }, ...(b.also ? [{ t: `${nameOf(b.also)} ikut masuk`, ok: has(b.also, 0.1) }] : []), ...(b.me ? [{ t: 'Wajahmu ikut masuk', ok: has('me', 0.2) }] : []), ...(b.light ? [{ t: `Saat ${LIGHT[b.light]}`, ok: s?.light === b.light }] : [])]
}
export const fits = (b: Brief, s: Shot) => checks(b, s).every(c => c.ok)
/** Hand a picture in. Better framing earns a tip on top of the fee. */
export function submit(g: E.GameState, id: string, shot: string): number {
  const b = open(g).find(x => x.id === id), s = g.album?.find(x => x.id === shot); if (!b || !s || !fits(b, s) || inUse(g, shot)) return 0
  const pay = Math.round((b.pay * (s.score >= 80 ? 1.25 : 1)) / 1000) * 1000; g.briefs = { ...g.briefs, [id]: { shot, at: g.minutes, by: b.by, kind: b.kind, caption: b.caption } }; E.ledger(g, 'brief:' + id, `Misi konten: ${b.title}`, pay); E.addXp(g, b.daily ? 8 : 16); E.addSkill(g, 'desain', b.daily ? 4 : 8); const n = C.social.authors.find(a => a.id === b.by)?.npc; if (n) E.addRel(g, n, 3); E.setFlag(g, 'brief_done'); g.social.rev++; E.toast(g, `${b.title}: ${E.rupiah(pay)} masuk`, 'good'); E.update(g); return pay
}
export const shotOf = (g: E.GameState, id: string) => g.album?.find(s => s.id === id)
