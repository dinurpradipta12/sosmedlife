import { openDB, type IDBPDatabase } from 'idb'
import { migrate, type SaveFile } from './core/save'
import type { GameState } from './core/engine'
/** IndexedDB with an in-memory fallback, so a blocked storage never blocks play. */
const mem = new Map<string, unknown>(); let dbp: Promise<IDBPDatabase | null> | null = null
export let persistent = true
/** The database keeps its first name so earlier saves still load. */
const db = () => (dbp ??= openDB('just-posting', 1, { upgrade: d => { d.createObjectStore('kv') } }).catch(() => { persistent = false; return null }))
async function get<T>(k: string): Promise<T | undefined> { const d = await db(); try { return d ? await d.get('kv', k) : (mem.get(k) as T) } catch { return mem.get(k) as T } }
async function set(k: string, v: unknown) { mem.set(k, v); const d = await db(); try { await d?.put('kv', v, k) } catch { persistent = false } }
async function del(k: string) { mem.delete(k); const d = await db(); try { await d?.delete('kv', k) } catch { /* keep playing */ } }
export const SLOTS = [1, 2, 3]
export const saveSlot = (slot: number, state: GameState) => set('save' + slot, { slot, savedAt: Date.now(), state: { ...structuredClone(state), toasts: [] } } satisfies SaveFile)
export async function loadSlot(slot: number): Promise<{ file: SaveFile | null; error?: string }> { const f = await get<SaveFile>('save' + slot); if (!f) return { file: null }; try { return { file: { ...f, state: migrate(f.state) } } } catch (e) { return { file: null, error: (e as Error).message } } }
export const deleteSlot = (slot: number) => del('save' + slot)
export const getKV = get, setKV = set, delKV = del
