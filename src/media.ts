import { delKV, getKV, setKV } from './db'
/** Pixels of the player's own photos and videos. Kept apart from the save so saving stays instant. */
export interface Media { kind: 'foto' | 'video'; frames: Blob[]; fps: number }
const urls = new Map<string, Promise<{ kind: Media['kind']; fps: number; src: string[] } | null>>()
export async function putMedia(id: string, m: Media) { urls.set(id, Promise.resolve({ kind: m.kind, fps: m.fps, src: m.frames.map(b => URL.createObjectURL(b)) })); await setKV('media:' + id, m) }
export function media(id: string) { let p = urls.get(id); if (!p) { p = getKV<Media>('media:' + id).then(m => (m ? { kind: m.kind, fps: m.fps, src: m.frames.map(b => URL.createObjectURL(b)) } : null)); urls.set(id, p) } return p }
export function dropMedia(id: string) { void urls.get(id)?.then(m => m?.src.forEach(u => URL.revokeObjectURL(u))); urls.delete(id); void delKV('media:' + id) }
