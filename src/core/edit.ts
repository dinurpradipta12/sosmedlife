/** Editing work on the laptop: what clients ask for, and whether an edit answers it. */
import { C } from './content'
import * as E from './engine'
import * as K from './kamera'
export type Ratio = '1:1' | '4:5' | '9:16' | '16:9'
export interface Tone { bri: number; con: number; sat: number; warm: number }
export interface PhotoEdit extends Tone { ratio: Ratio; zoom: number; x: number; y: number; flip: boolean; text: string; at: 'atas' | 'tengah' | 'bawah'; ink: string }
export const LOOKS: Record<string, { name: string } & Tone> = { asli: { name: 'Asli', bri: 0, con: 0, sat: 0, warm: 0 }, cerah: { name: 'Cerah', bri: 14, con: 6, sat: 10, warm: 2 }, hangat: { name: 'Hangat', bri: 4, con: 4, sat: 8, warm: 22 }, sejuk: { name: 'Sejuk', bri: 4, con: 4, sat: -4, warm: -22 }, film: { name: 'Film', bri: 4, con: -14, sat: -26, warm: 16 }, hitam: { name: 'Hitam putih', bri: 2, con: 14, sat: -100, warm: 0 } }
export const blank = (): PhotoEdit => ({ bri: 0, con: 0, sat: 0, warm: 0, ratio: '1:1', zoom: 1, x: 0, y: 0, flip: false, text: '', at: 'bawah', ink: '#ffffff' })
/** One piece on the timeline. `a` and `b` are the first and last frame used. */
export interface Clip { uid: number; shot: string; kind: 'foto' | 'video'; a: number; b: number; place: string }
export interface VideoEdit { clips: Clip[]; title: string; at: 'atas' | 'tengah' | 'bawah'; fade: boolean; look: string }
export const FPS = 8
export const secs = (v: VideoEdit) => v.clips.reduce((n, c) => n + (c.b - c.a + 1), 0) / FPS
type Job = (typeof C.edits.photo)[number] | (typeof C.edits.video)[number]
export const isDone = (g: E.GameState, id: string) => id in (g.briefs ?? {})
export const jobs = (g: E.GameState, kind: 'photo' | 'video'): Job[] => ('class_done' in g.flags ? (C.edits[kind] as Job[]).filter(j => !isDone(g, j.id)).slice(0, 2) : [])
export const tone = (e: Tone, base?: Partial<Tone>): Tone => ({ bri: e.bri + (base?.bri ?? 0), con: e.con + (base?.con ?? 0), sat: e.sat + (base?.sat ?? 0), warm: e.warm + (base?.warm ?? 0) })
export function checkPhoto(j: (typeof C.edits.photo)[number], e: PhotoEdit): { t: string; ok: boolean }[] { const v = tone(e, j.base); return j.checks.map(c => ({ t: c.t, ok: c.k ? v[c.k] >= c.min! && v[c.k] <= c.max! : c.ratio ? e.ratio === c.ratio : e.text.trim().length >= 3 && e.text.toLowerCase().includes(c.text ?? '') })) }
export function checkVideo(j: (typeof C.edits.video)[number], v: VideoEdit): { t: string; ok: boolean }[] { const s = secs(v); return j.checks.map(c => ({ t: c.t, ok: c.clips ? new Set(v.clips.map(x => x.shot)).size >= c.clips : c.secs ? s >= c.secs[0] - 0.13 && s <= c.secs[1] + 0.13 : c.title ? v.title.trim().length >= 3 : c.fade ? v.fade : c.look ? v.look === c.look : v.clips.some(x => x.place === c.place) })) }
/** A finished edit goes into the album like any other picture. */
export function file(g: E.GameState, id: string, o: { kind: 'foto' | 'video'; from: K.Shot[]; secs?: number }): { shot: K.Shot; gone: string[] } { const subs = [...new Map(o.from.flatMap(s => s.subs).map(s => [s.key, s])).values()], best = Math.max(50, ...o.from.map(s => s.score)), r = K.keep(g, { id, kind: o.kind, subs, secs: o.secs }); r.shot.score = Math.min(100, best + 6); r.shot.edited = true; if (o.from[0]) { r.shot.place = o.from[0].place; r.shot.light = o.from[0].light } return r }
export function deliver(g: E.GameState, id: string, shot: string, ok: boolean): number {
  const kind = C.edits.photo.some(j => j.id === id) ? 'photo' : 'video', j = jobs(g, kind).find(x => x.id === id); if (!j || !ok || g.needs.energy < 4) return 0
  g.briefs = { ...g.briefs, [id]: { shot, at: g.minutes, by: j.by, kind: kind === 'photo' ? 'foto' : 'video', caption: j.caption } }; E.ledger(g, 'edit:' + id, `Pesanan edit: ${j.title}`, j.pay); E.addXp(g, kind === 'photo' ? 18 : 28); E.addSkill(g, 'desain', kind === 'photo' ? 12 : 18); const n = C.social.authors.find(a => a.id === j.by)?.npc; if (n) E.addRel(g, n, 3); g.needs.energy -= 4 / E.kuat(g); g.social.rev++; E.setFlag(g, 'brief_done'); E.pass(g, 30); E.toast(g, `${j.title}: ${E.rupiah(j.pay)} masuk`, 'good'); E.update(g); return j.pay
}
