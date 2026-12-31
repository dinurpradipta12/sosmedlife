/** Sponsors as the game sees them: fetched from our own server, kept for offline play, and counted without knowing who is looking. */
import { create } from 'zustand'
import S from './content/sponsor.json'
import { statAllowed } from './stat'
import type { Kind, Look } from './iklan/gambar'
export interface Ad extends Look { id: string; slot: string; brand: string; handle: string; text: string; link: string; img: string; rename: boolean; mission: string; to: string }
export const SLOTS = S.slots as { id: string; kind: Kind; name: string; where: string; place?: string; many?: number }[]
const KEY = 'jp:sponsor', HASH = /^[\w-]{22}$/
const day = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10), current = (l: Ad[]) => l.filter(a => a.to >= day())
const kept = (): Ad[] => { try { return current(read(JSON.parse(localStorage.getItem(KEY) ?? '[]'))) } catch { return [] } }
/** Trust nothing that arrives: only known places, plain text, and pictures from our own address. */
function read(l: unknown): Ad[] { return (Array.isArray(l) ? l : []).filter((a): a is Ad => !!a && typeof a.id === 'string' && SLOTS.some(s => s.id === a.slot) && typeof a.brand === 'string' && typeof a.text === 'string' && typeof a.handle === 'string' && typeof a.to === 'string' && (a.img === '' || HASH.test(a.img)) && (a.link === '' || /^https:\/\//.test(a.link)) && /^#[0-9a-f]{6}$/i.test(a.bg)) }
export const useSponsor = create<{ list: Ad[]; open: string | null }>(() => ({ list: typeof localStorage === 'undefined' ? [] : kept(), open: null }))
const list = () => useSponsor.getState().list
export const adIn = (slot: string) => list().find(a => a.slot === slot) ?? null, adsIn = (slot: string) => list().filter(a => a.slot === slot)
export const picture = (a: Ad) => (a.img ? `/api/sponsor/img/${a.img}` : '')
const pics = new Map<string, Promise<HTMLImageElement | null>>()
export const loadPic = (a: Ad | null) => { if (!a?.img) return Promise.resolve(null); let p = pics.get(a.img); if (!p) { p = new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { pics.delete(a.img); ok(null) }; i.src = picture(a) }); pics.set(a.img, p) } return p }
const served = () => typeof window !== 'undefined' && self === top && /^https?:$/.test(location.protocol) && !document.querySelector('meta[name="jp-models"][content="json"]')
// ---------------------------------------------------------------- counting: one look per ad every five minutes, sent in small batches
const tally = new Map<string, number>(), last = new Map<string, number>()
export function count(a: Ad | null, kind: 'lihat' | 'buka' | 'kunjung') { if (!a || !statAllowed()) return; const k = `${a.id}|${kind}`, now = Date.now(); if (now - (last.get(k) ?? 0) < (kind === 'lihat' ? 300000 : 5000)) return; last.set(k, now); tally.set(k, (tally.get(k) ?? 0) + 1) }
function flush() { if (!tally.size || !served()) return; const l = [...tally].slice(0, 20).map(([k, n]) => [...k.split('|'), n]); for (const [id, k] of l) tally.delete(`${id}|${k}`); void fetch('/api/sponsor/hit', { method: 'POST', credentials: 'omit', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ l }) }).catch(() => { /* not worth retrying */ }) }
export async function refresh() { try { const r = await fetch('/api/sponsor', { credentials: 'omit', cache: 'no-store' }); if (!r.ok || !/json/.test(r.headers.get('content-type') ?? '')) return; const l = current(read(((await r.json()) as { list: unknown }).list)); if (JSON.stringify(l) === JSON.stringify(list())) return; useSponsor.setState({ list: l }); try { localStorage.setItem(KEY, JSON.stringify(l)) } catch { /* asks again next time */ } } catch { /* offline: what was kept still counts */ } }
export function startSponsor() { if (!served()) { useSponsor.setState({ list: [] }); return } void refresh(); let at = Date.now(); setInterval(() => { if (!document.hidden) { flush(); if (Date.now() - at > 600000) { at = Date.now(); void refresh() } } }, 45000); document.addEventListener('visibilitychange', () => { if (document.hidden) flush(); else if (Date.now() - at > 20000) { at = Date.now(); void refresh() } }) }
