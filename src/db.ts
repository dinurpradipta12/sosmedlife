import { openDB, type IDBPDatabase } from 'idb'
import { migrate, type SaveFile } from './core/save'
import type { GameState } from './core/engine'
import { stamp } from './core/segel'
/** IndexedDB, with a memory and localStorage copy of what matters. An installed iPhone app can leave IndexedDB waiting forever without an error, so nothing here ever waits longer than a moment. */
const mem = new Map<string, unknown>(), MIRROR = /^(save\d|settings)$/, LIMIT = 1500
export let persistent = true
const slow = <T>(p: Promise<T>, ms = LIMIT) => new Promise<T>((ok, no) => { const t = setTimeout(() => no(new Error('lambat')), ms); p.then(v => { clearTimeout(t); ok(v) }, e => { clearTimeout(t); no(e as Error) }) })
let base: IDBPDatabase | null = null, opening: Promise<IDBPDatabase | null> | null = null; const late = new Set<() => void>()
/** Called when the database answers after everyone stopped waiting. */
export const onLate = (f: () => void) => { late.add(f); return () => { late.delete(f) } }
/** The database keeps its first name so earlier saves still load. */
const ask = async () => openDB('just-posting', 1, { upgrade: d => { d.createObjectStore('kv') }, terminated: () => { base = null; opening = null } }).then(d => { const was = !base; base = d; return [d, was] as const })
async function open() { for (let n = 0; n < 4; n++) { const p = ask(); try { return (await slow(p))[0] } catch (e) { if ((e as Error).message !== 'lambat') break; void p.then(([, was]) => { if (was) { persistent = true; late.forEach(f => f()) } }, () => { /* the next try may do better */ }) } if (base) return base } persistent = false; setTimeout(() => { opening = null }, 5000); return null }
const db = () => base ? Promise.resolve(base) : (opening ??= open())
const kept = (k: string): unknown => { if (mem.has(k)) return mem.get(k); if (!MIRROR.test(k)) return undefined; try { const s = localStorage.getItem('jp:' + k); return s ? JSON.parse(s) : undefined } catch { return undefined } }
const at = (v: unknown) => (v as { savedAt?: number } | undefined)?.savedAt ?? 0
async function get<T>(k: string): Promise<T | undefined> { const m = kept(k); if (m !== undefined && mem.has(k)) return m as T; const d = MIRROR.test(k) ? await slow(db(), 2200).catch(() => null) : await db(); try { const v = d ? ((await slow(d.get('kv', k) as Promise<unknown>, 4000)) ?? undefined) : undefined; return (v === undefined || at(m) > at(v) ? m : v) as T | undefined } catch { base = null; opening = null; return m as T | undefined } }
async function set(k: string, v: unknown) { mem.set(k, v); if (MIRROR.test(k)) try { localStorage.setItem('jp:' + k, JSON.stringify(v)) } catch { /* full or blocked: the database still has it */ } const d = await db(); try { await (d && slow(d.put('kv', v, k), 4000)) } catch { persistent = false; base = null; opening = null } }
async function del(k: string) { mem.delete(k); try { localStorage.removeItem('jp:' + k) } catch { /* same */ } const d = await db(); try { await d?.delete('kv', k) } catch { /* keep playing */ } }
export const SLOTS = [1, 2, 3]
const saved = new Set<(f: SaveFile) => void>(), gone = new Set<(slot: number) => void>()
/** Lets the cloud copy follow along without the save code knowing about it. */
export const onSave = (f: (s: SaveFile) => void) => { saved.add(f) }, onDelete = (f: (slot: number) => void) => { gone.add(f) }
export const writeSlot = (f: SaveFile) => set('save' + f.slot, f)
export const saveSlot = async (slot: number, state: GameState) => { const f = { slot, savedAt: Date.now(), state: { ...structuredClone(state), toasts: [] } } as SaveFile; f.segel = stamp(f.savedAt, f.state); await writeSlot(f); saved.forEach(x => x(f)) }
export async function loadSlot(slot: number): Promise<{ file: SaveFile | null; error?: string }> { let f = await get<SaveFile>('save' + slot); if (!f) return { file: null }; const edited = (x: SaveFile) => !!x.segel && x.segel !== stamp(x.savedAt, x.state)
  // one of the two copies on this device was edited by hand: use the untouched one
  if (edited(f)) { const d = await db(), v = d ? ((await slow(d.get('kv', 'save' + slot) as Promise<SaveFile | undefined>, 4000).catch(() => undefined)) ?? undefined) : undefined; if (!v || edited(v)) return { file: null, error: 'Simpanan ini diubah dari luar game, jadi tidak bisa dibuka' }; f = v; await writeSlot(v) }
  try { return { file: { ...f, state: migrate(f.state) } } } catch (e) { return { file: null, error: (e as Error).message } } }
export const deleteSlot = async (slot: number, quiet = false) => { await del('save' + slot); if (!quiet) gone.forEach(f => f(slot)) }
export const getKV = get, setKV = set, delKV = del
