/** A shared place, client side: who else is here, what they do, what they say. Leaves the moment the player does. */
import { create } from 'zustand'
import { look as lookZ } from './core/schema'
import type { Look } from './core/schema'
import { C } from './core/content'
import { stage } from './render/stage'
import { useStore } from './store'
export interface Person { id: string; name: string; look: Look; x: number; z: number; r: number; a: string; npc?: boolean; /** Whensapp code. */ code?: string }
export interface Said { t: string; at: number; emote?: boolean }
type State = 'off' | 'join' | 'on' | 'full' | 'gone' | 'barred'
interface Room { /** Which place this is about, and which copy of it. */ place: string; n: number; state: State; me: string; people: Record<string, Person>; said: Record<string, Said>; muted: Record<string, true>; note: string; quiet: boolean }
export const useRoom = create<Room>(() => ({ place: '', n: 0, state: 'off', me: '', people: {}, said: {}, muted: {}, note: '', quiet: false }))
const set = useRoom.setState, get = useRoom.getState
let ws: WebSocket | null = null, want = false, tries = 0, retry: ReturnType<typeof setTimeout> | undefined, beat: ReturnType<typeof setInterval> | undefined, noteT: ReturnType<typeof setTimeout> | undefined, last = { x: 9, z: 9, r: 0, a: '' }, lastAt = 0
const KEY = 'jp:ruang', WHY: Record<string, string> = { kasar: 'Pesanmu belum terkirim. Pakai kata yang lebih enak dibaca, ya.', pribadi: 'Jangan bagikan link, nomor HP, atau akun di sini.', cepat: 'Pelan-pelan, tunggu sebentar sebelum kirim lagi.', ulang: 'Pesan yang sama sudah terkirim.' }
/** A random number made on this device, so a report can point at someone without knowing who they are. */
export const device = () => { try { const had = localStorage.getItem(KEY); if (had && /^[a-f0-9]{24}$/.test(had)) return had; const id = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''); localStorage.setItem(KEY, id); return id } catch { return [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join('') } }
const say = (t: string) => { set({ note: t }); clearTimeout(noteT); noteT = setTimeout(() => set({ note: '' }), 4200) }
const send = (m: unknown) => { if (ws?.readyState === 1) ws.send(JSON.stringify(m)) }
const person = (p: Person): Person => { const l = lookZ.safeParse(p.look); return { ...p, name: String(p.name).slice(0, 18), look: l.success ? l.data : (C.looks.player_f as Look) } }
export function speak(id: string, s: Said) { set(o => ({ said: { ...o.said, [id]: s } })) }
/** Another key: this device now belongs to a different player, or to nobody. */
export function adopt(id: string | null) { try { if (id) localStorage.setItem(KEY, id); else localStorage.removeItem(KEY) } catch { /* only this visit */ } }
/** Only works where the game's own server is; anywhere else the room simply stays with its residents. */
export const served = () => self === top && /^https?:$/.test(location.protocol) && !document.querySelector('meta[name="jp-models"][content="json"]')
/** Ends up in the same copy of a place as a friend who is already there. */
let prefer: (place: string) => number = () => 0; export const setPrefer = (f: typeof prefer) => { prefer = f }
/** Whose plot this is about, when the place is a plot. */
let tuan = ''
export function join(place = get().place || 'bersama', code?: string) {
  if (code) tuan = code
  want = true; if (ws && get().place !== place) { const s = ws; ws = null; s.close(1000); set({ people: {}, said: {}, n: 0 }) } set({ place }); if (ws || !useStore.getState().g) return; if (!served()) { set({ state: 'gone' }); return } set({ state: 'join' }); clearTimeout(retry); const g = useStore.getState().g!, s = (ws = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/bersama?d=${device()}&t=${place}&n=${prefer(place)}${place === 'lahan' ? '&c=' + tuan : ''}`)); let ok = false
  s.onopen = () => { const p = stage?.player.pos; send({ t: 'hi', name: g.name.split(' ')[0], look: g.look, x: p?.x ?? 0, z: p?.z ?? 0, r: stage?.player.rot ?? 0 }); clearInterval(beat); beat = setInterval(() => { if (ws?.readyState === 1) ws.send('ping') }, 30000) }
  s.onmessage = e => {
    if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data) } catch { return } const o = get()
    if (m.t === 'all') { ok = true; tries = 0; last.a = ''; set({ state: 'on', me: m.me, n: m.n ?? 0, people: Object.fromEntries((m.list as Person[]).map(p => [p.id, person(p)])) }) }
    else if (m.t === 'in') set({ people: { ...o.people, [m.p.id]: person(m.p) } }); else if (m.t === 'out') { const people = { ...o.people }; delete people[m.id]; set({ people }) }
    else if (m.t === 'm' && o.people[m.id]) { const p = o.people[m.id]; Object.assign(p, { x: m.x, z: m.z, r: m.r, a: m.a }) } // read every frame, no need to redraw the page
    else if (m.t === 'c' && !o.muted[m.id]) speak(m.id === o.me ? 'me' : m.id, { t: String(m.s), at: Date.now() }); else if (m.t === 'e' && !o.muted[m.id]) stage?.crowd.emote(m.id, m.e); else if (m.t === 'kursi') stage?.yieldSeat(); else if (m.t === 'no') say(WHY[m.why] ?? 'Pesanmu belum terkirim.')
  }
  s.onclose = e => { clearInterval(beat); if (ws !== s) return; ws = null; if (!want) return; set({ people: {}, n: 0 }); if (e.code === 4003) { set({ state: 'barred' }); return } if (e.code === 4004) { want = false; set({ state: 'off' }); return } if (!ok && ++tries > 2) { set({ state: 'gone' }); return } set({ state: 'join' }); retry = setTimeout(() => want && join(), Math.min(15000, 1500 * 2 ** tries)) }
}
export function leave() { want = false; tries = 0; clearTimeout(retry); clearInterval(beat); const s = ws; ws = null; s?.close(1000); set({ place: '', n: 0, state: 'off', people: {}, said: {}, me: '', note: '' }) }
/** Move to the copy of this place where a friend is. */
export function rejoin() { const s = ws; ws = null; s?.close(1000); set({ people: {}, said: {}, n: 0 }); join() }
export const again = () => { tries = 0; join() }
export function chat(t: string) { const s = t.trim(); if (s) send({ t: 'c', s }) }
export function emote(e: string) { send({ t: 'e', e }) }
export function mute(id: string) { set(o => { const said = { ...o.said }; delete said[id]; return { muted: { ...o.muted, [id]: true }, said } }) }
export function report(id: string) { send({ t: 'r', id }); mute(id); say('Laporanmu terkirim, dan orang ini dibisukan untukmu.') }
/** Called every frame while in the room: tells the others where we are, only when that changed. */
export function move(x: number, z: number, r: number, a: string) { const now = performance.now(); if (get().state !== 'on' || now - lastAt < 220) return; if (Math.hypot(x - last.x, z - last.z) < 0.04 && Math.abs(r - last.r) < 0.15 && a === last.a) return; last = { x, z, r, a }; lastAt = now; const q = (v: number) => Math.round(v * 100) / 100; send({ t: 'm', x: q(x), z: q(z), r: q(r), a }) }
if (typeof document !== 'undefined') { let away: ReturnType<typeof setTimeout> | undefined; document.addEventListener('visibilitychange', () => { clearTimeout(away); if (document.hidden) away = setTimeout(() => { if (want && ws) { const s = ws; ws = null; s.close(1000); set({ people: {}, n: 0 }) } }, 45000); else if (want && !ws && get().state !== 'barred') join() }) }
