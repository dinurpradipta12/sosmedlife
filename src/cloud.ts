import { create } from 'zustand'
import { loadSlot, onDelete, onSave, SLOTS, writeSlot } from './db'
import { migrate, type SaveFile } from './core/save'
import { toast, type GameState } from './core/engine'
import { sig, useStore } from './store'
import { adopt, device } from './net'
import { reconnect } from './whens'
/** Cloud saves for players who sign in with Google. The game never waits for this: everything is saved on the device first and copied up afterwards. */
export interface Clash { slot: number; here: SaveFile; there: SaveFile }
interface Cloud { enabled: boolean; me: { name: string; email: string } | null; state: 'idle' | 'busy' | 'ok' | 'offline'; at: number; clash: Clash[]; note: string }
export const useCloud = create<Cloud>(() => ({ enabled: false, me: null, state: 'idle', at: 0, clash: [], note: '' }))
const set = useCloud.setState, get = useCloud.getState, KEY = 'jp:cloud'
type Row = { slot: number; savedAt: number; state: GameState | null }
/** For each slot: the cloud version this device last agreed with, and what the progress looked like then. The clock alone moving on is not progress. */
type Base = { at: number; sig: string }
const bases = (): Record<string, Base> => { try { return JSON.parse(localStorage.getItem(KEY) ?? '{}') } catch { return {} } }
const mark = (g: GameState | null) => { if (!g) return ''; const t = `${sig({ ...g, rewards: undefined })}|${g.xp}|${g.reputation}`; let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h + ':' + t.length }
const base = (slot: number, at: number, g: GameState | null) => { try { localStorage.setItem(KEY, JSON.stringify({ ...bases(), [slot]: { at, sig: mark(g) } })) } catch { /* asks again next time */ } }
const forget = () => { try { localStorage.removeItem(KEY) } catch { /* same */ } }
/** Small enough requests may finish after the app is put away. */
const pack = (body: string) => ({ body, keepalive: body.length < 60000 })
const call = (path: string, method = 'GET', body?: unknown) => fetch('/api/' + path, { method, credentials: 'same-origin', cache: 'no-store', headers: method === 'GET' ? {} : { 'x-sosmed': '1', 'content-type': 'application/json' }, ...(body === undefined ? {} : pack(JSON.stringify(body))) })
const out = () => { forget(); set({ me: null, state: 'idle', clash: [] }) }
const changed = new Set<() => void>(); export const onCloud = (f: () => void) => { changed.add(f); return () => { changed.delete(f) } }
const file = (r: Row): SaveFile => ({ slot: r.slot, savedAt: r.savedAt, state: r.state! })
const clashWith = (c: Clash) => set(s => ({ clash: [...s.clash.filter(x => x.slot !== c.slot), c] }))
async function push(slot: number, savedAt: number, state: GameState | null, over = bases()[slot]?.at ?? 0): Promise<boolean> {
  const r = await call('saves/' + slot, 'PUT', { savedAt, base: over, state }); if (r.status === 401) { out(); return false } if (r.ok) { base(slot, savedAt, state); return true }
  if (r.status === 422) { set({ note: `Simpanan slot ${slot} tidak cocok dengan aturan game, jadi tidak disalin ke simpanan online.` }); return false }
  if (r.status === 409) { const there = (await r.json()) as Row; if (there.state && state) clashWith({ slot, here: { slot, savedAt, state }, there: file({ ...there, slot }) }); else if (there.state) { await writeSlot(file({ ...there, slot })); base(slot, there.savedAt, there.state) } else return push(slot, savedAt, state, there.savedAt) } else throw new Error('' + r.status)
  return false
}
let run: Promise<void> | null = null
/** Brings device and cloud together. Newer wins only when one side changed; when both did, the player chooses. */
export const sync = () => (run ??= go().finally(() => { run = null }))
async function go() {
  if (!get().me) return; set({ state: 'busy' })
  try {
    const r = await call('saves'); if (r.status === 401) return out(); if (!r.ok) throw new Error('' + r.status); const rows = ((await r.json()) as { saves: Row[] }).saves, seen = bases(); let took = false
    for (const slot of SLOTS) {
      const there = rows.find(x => x.slot === slot), here = (await loadSlot(slot)).file, b = seen[slot], mine = !!here && here.savedAt !== b?.at && mark(here.state) !== b?.sig, theirs = !!there && there.savedAt !== b?.at
      if (theirs && !mine) { if (there.state && !(here && here.savedAt === there.savedAt)) { await writeSlot(file(there)); took = true; base(slot, there.savedAt, there.state); const s = useStore.getState(); if (s.screen === 'game' && s.slot === slot) { s.start(migrate(there.state), slot); s.mut(g => { toast(g, 'Progres dari perangkat lain sudah dilanjutkan di sini', 'good') }) } } else if (!there.state && here) { await onDeviceDelete(slot); took = true } base(slot, there.savedAt, there.state) }
      else if (mine && !theirs) await push(slot, here!.savedAt, here!.state, there?.savedAt ?? 0)
      else if (mine && theirs) { if (!there.state) await push(slot, here!.savedAt, here!.state, there.savedAt); else if (there.savedAt === here!.savedAt) base(slot, there.savedAt, there.state); else clashWith({ slot, here: here!, there: file(there) }) }
    }
    set({ state: 'ok', at: Date.now() }); if (took) changed.forEach(f => f())
  } catch { set({ state: 'offline' }) }
}
const onDeviceDelete = (slot: number) => import('./db').then(d => d.deleteSlot(slot, true))
/** The player picked one of two different saves. The other one is replaced everywhere. */
export async function settle(c: Clash, keep: 'here' | 'there') {
  set(s => ({ clash: s.clash.filter(x => x !== c), state: 'busy' }))
  try { if (keep === 'there') { await writeSlot(c.there); base(c.slot, c.there.savedAt, c.there.state) } else { const now = (await loadSlot(c.slot)).file ?? c.here; await push(c.slot, now.savedAt, now.state, c.there.savedAt) } set({ state: 'ok', at: Date.now() }) } catch { set({ state: 'offline' }) } changed.forEach(f => f())
}
export const signIn = () => { location.href = '/api/auth/google' }
/** Friends belong to the account: the same Whensapp on every device that signs in, and gone from this one after signing out. */
async function key() { try { const r = await call('kunci', 'PUT', { d: device() }); if (!r.ok) return; const { d } = (await r.json()) as { d: string }; if (/^[a-f0-9]{24}$/.test(d) && d !== device()) { adopt(d); reconnect() } } catch { /* next start */ } }
export async function signOut() { try { await call('logout', 'POST') } catch { /* the cookie runs out by itself */ } out(); adopt(null); reconnect() }
export async function erase(): Promise<boolean> { try { const r = await call('account', 'DELETE'); if (!r.ok) return false; out(); adopt(null); reconnect(); return true } catch { return false } }
const late: Record<number, ReturnType<typeof setTimeout>> = {}, wait: Record<number, () => void> = {}
function later(slot: number, job: () => Promise<boolean>, ms: number) { clearTimeout(late[slot]); const go = () => { clearTimeout(late[slot]); delete wait[slot]; void job().then(ok => ok && get().me && set({ state: 'ok', at: Date.now() }), () => set({ state: 'offline' })) }; wait[slot] = go; if (ms) late[slot] = setTimeout(go, ms); else go() }
export async function startCloud() {
  if (self !== top) return; const q = new URLSearchParams(location.search), why = q.get('masuk'); if (why) history.replaceState(null, '', location.pathname)
  onSave(f => { if (get().me && !get().clash.some(c => c.slot === f.slot)) later(f.slot, () => push(f.slot, f.savedAt, f.state), document.hidden ? 0 : 6000) }); onDelete(slot => { if (get().me && bases()[slot]) later(slot, () => push(slot, Date.now(), null), 300) })
  document.addEventListener('visibilitychange', () => { if (document.hidden) setTimeout(() => Object.values(wait).forEach(f => f()), 60); else if (get().me) void sync() }); addEventListener('online', () => void sync())
  try { const r = await call('me'); if (!r.ok || !/json/.test(r.headers.get('content-type') ?? '')) return; const d = (await r.json()) as { enabled: boolean; me: Cloud['me'] }; set({ enabled: d.enabled, me: d.me ?? null, note: why === 'gagal' ? 'Login belum berhasil. Coba sekali lagi.' : why === 'ok' && !d.me ? 'Login tidak tersimpan. Izinkan cookie untuk situs ini, lalu coba lagi.' : '' }); if (d.me) { void key(); await sync() } } catch { /* offline, or hosted without the server part */ }
}
