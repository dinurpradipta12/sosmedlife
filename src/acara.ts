/** Events as the game sees them: fetched with the server's clock, so everybody looks up at the same moment. */
import { create } from 'zustand'
import A from './content/acara.json'
import * as E from './core/engine'
import { kunci, setSuasana, type Tema } from './core/tema'
import { refresh as sponsorBaru } from './sponsor'
import { stage } from './render/stage'
import { useStore } from './store'
export interface Acara { id: string; jenis: string; nama: string; tempat: string; mulai: string; selesai: string; api: string; menit: number; undangan: string; suasana: boolean; malam: boolean; zona: 'wita' | 'setempat'; /** Real moments, worked out here. */ a: number; b: number; f: number; coba?: boolean }
export const JENIS = A.jenis, TEMPAT = A.tempat, tempatOf = (id: string) => TEMPAT.find(t => t.id === id)?.name ?? id
const WHEN = /^20\d\d-\d\d-\d\dT\d\d:\d\d$/, KEY = 'jp:acara', SEEN = 'jp:acara-lihat'
/** Wall-clock time in WITA, or in the player's own zone when the owner chose that. */
export const saat = (s: string, zona: string) => Date.parse(s + ':00' + (zona === 'setempat' ? '' : '+08:00'))
function read(l: unknown): Acara[] { return (Array.isArray(l) ? l : []).filter(x => !!x && ['id', 'jenis', 'nama', 'tempat', 'mulai', 'selesai', 'api', 'undangan'].every(k => typeof x[k] === 'string') && WHEN.test(x.mulai) && WHEN.test(x.selesai) && (x.api === '' || WHEN.test(x.api)) && A.jenis.some(j => j.id === x.jenis) && A.tempat.some(t => t.id === x.tempat)).map(x => ({ ...x, menit: Math.max(1, Math.min(10, Number(x.menit) || 5)), a: saat(x.mulai, x.zona), b: saat(x.selesai, x.zona), f: x.api ? saat(x.api, x.zona) : 0 }) as Acara) }
const kept = () => { try { return read(JSON.parse(localStorage.getItem(KEY) ?? '[]')) } catch { return [] } }
let slip = 0
/** The server's time, whatever this device's clock says. */
export const kini = () => Date.now() + slip
interface S { list: Acara[]; /** Goes up once a second while something is near, so counters move. */ detik: number; buka: string | null; /** Watching the sky right now. */ langit: boolean }
export const useAcara = create<S>(() => ({ list: typeof localStorage === 'undefined' ? [] : kept(), detik: 0, buka: null, langit: false }))
const list = () => useAcara.getState().list
export const jalan = (x: Acara, t = kini()) => x.a <= t && x.b > t, nanti = (x: Acara, t = kini()) => x.a > t
/** What the player should hear about: the one running, otherwise the next within a week. A celebration goes before the month-long market. */
export const utama = (t = kini()) => { const l = [...list()].sort((p, q) => p.a - q.a), day = (x: Acara) => Number(x.jenis === 'ramadan'); return l.filter(x => jalan(x, t)).sort((p, q) => day(p) - day(q) || q.a - p.a)[0] ?? l.find(x => nanti(x, t) && x.a - t < 7 * 864e5) ?? null }
export const semua = (t = kini()) => list().filter(x => x.b > t).sort((p, q) => p.a - q.a)
/** The show on right now or about to start, if any. */
export const pertunjukan = (t = kini()) => list().find(x => x.f && t > x.f - 60e3 && t < x.f + x.menit * 60e3 + 6000) ?? null
/** A party with fireworks always happens under a dark sky. */
export const gelap = (place: string, t = kini()) => list().some(x => x.tempat === place && jalan(x, t) && (x.malam || !!x.f))
export const jam = (t: number) => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
const hari = (t: number) => { const d = (x: number) => new Date(x).setHours(0, 0, 0, 0), n = Math.round((d(t) - d(kini())) / 864e5); return n === 0 ? 'hari ini' : n === 1 ? 'besok' : new Date(t).toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long' }) }
export const kapan = (t: number) => `${hari(t)} jam ${jam(t)}`
export const tahunOf = (x: Acara) => new Date((x.f || x.b) + 6 * 36e5).getFullYear()
export const isi = (s: string, x: Acara) => s.replaceAll('{tahun}', String(tahunOf(x))).replaceAll('{tempat}', tempatOf(x.tempat)).replaceAll('{nama}', x.nama).replaceAll('{jam}', jam(x.f || x.a))
export const salam = (x: Acara) => isi(A.jenis.find(j => j.id === x.jenis)!.salam, x)
export const sisa = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60); return h > 47 ? `${Math.round(h / 24)} hari lagi` : h ? `${h} jam ${m} menit lagi` : m ? `${m}.${String(s % 60).padStart(2, '0')} menit lagi` : `${s} detik lagi` }
// ---------------------------------------------------------------- the town follows
function apply() {
  const t = kini(), on = list().filter(x => jalan(x, t)), pasar = on.some(x => x.jenis === 'ramadan'), look = on.filter(x => x.suasana && x.jenis !== 'bebas').sort((p, q) => q.a - p.a)[0], was = kunci()
  setSuasana(on.length ? { tema: (look?.jenis as Tema | undefined) ?? null, buka: [...new Set(on.map(x => x.tempat))], pasar, tahun: look ? tahunOf(look) : 2027 } : null); if (kunci() !== was) void stage?.sync()
}
useAcara.subscribe((s, p) => { if (s.list !== p.list) apply() })
// ---------------------------------------------------------------- invitations: one when it is announced, one when it starts, one just before the fireworks
export type Kartu = 'undangan' | 'mulai' | 'api'
const seen = (): Record<string, string[]> => { try { return JSON.parse(localStorage.getItem(SEEN) ?? '{}') as Record<string, string[]> } catch { return {} } }
export function catat(id: string, k: Kartu) { const s = seen(); s[id] = [...new Set([...(s[id] ?? []), ...(k === 'undangan' ? [k] : k === 'mulai' ? ['undangan', k] : ['undangan', 'mulai', k])])]; const keep = new Set(list().map(x => x.id)); for (const i of Object.keys(s)) if (!keep.has(i)) delete s[i]; try { localStorage.setItem(SEEN, JSON.stringify(s)) } catch { /* shows again next time */ } }
export function kartu(t = kini()): { x: Acara; k: Kartu } | null {
  const s = seen(), place = useStore.getState().g?.place; for (const x of list()) { const had = s[x.id] ?? []; if (x.f && t > x.f - 300e3 && t < x.f + (x.menit - 0.3) * 60e3 && !had.includes('api') && place !== x.tempat) return { x, k: 'api' }; if (jalan(x, t) && !had.includes('mulai') && place !== x.tempat) return { x, k: 'mulai' }; if (nanti(x, t) && x.a - t < 7 * 864e5 && !had.includes('undangan')) return { x, k: 'undangan' } } return null
}
/** The invitation also stays in the player's messages. */
export function surat(x: Acara) { useStore.getState().mut(g => { const k = 'acara:' + x.id; if (g.claimed[k]) return; g.claimed[k] = true; E.message(g, 'Panitia Kota Bahari', `${x.nama}. ${x.undangan} ${tempatOf(x.tempat)}, ${kapan(x.a)}.`) }) }
// ---------------------------------------------------------------- staying up to date
const served = () => self === top && /^https?:$/.test(location.protocol) && !document.querySelector('meta[name="jp-models"][content="json"]')
let coba: Acara | null = null
/** The owner's rehearsal: the event starts now and the first rocket goes up in under a minute. Only on this device. */
function rehearse() { try { const q = JSON.parse(localStorage.getItem('jp:coba') ?? 'null') as { at: number; x: unknown } | null; if (!q || Date.now() - q.at > 20 * 60e3) { localStorage.removeItem('jp:coba'); return } const x = read([{ ...(q.x as object), id: 'coba' + q.at }])[0]; if (!x) return; const t = q.at; coba = { ...x, id: 'coba' + t, a: t - 1000, b: t + 20 * 60e3, f: x.f ? t + 100e3 : 0, menit: Math.min(x.menit, 3), coba: true } } catch { /* nothing to rehearse */ } }
export function selesaiCoba() { coba = null; try { localStorage.removeItem('jp:coba') } catch { /* fine */ } useAcara.setState(s => ({ list: s.list.filter(x => !x.coba) })) }
let versi: number | null = null
async function refresh() {
  try { const t0 = Date.now(), r = await fetch('/api/sponsor/acara', { credentials: 'omit', cache: 'no-store' }); if (!r.ok || !/json/.test(r.headers.get('content-type') ?? '')) return; const d = (await r.json()) as { now: number; list: unknown; v?: number }, t1 = Date.now(); if (Number.isFinite(d.now) && t1 - t0 < 6000) slip = Math.round(d.now - (t0 + t1) / 2); if (d.v !== undefined && versi !== null && d.v !== versi) setTimeout(() => void sponsorBaru(), 400); if (d.v !== undefined) versi = d.v; const l = read(d.list); try { localStorage.setItem(KEY, JSON.stringify(d.list)) } catch { /* asks again next time */ } useAcara.setState({ list: coba ? [coba, ...l] : l }) } catch { /* offline: what was kept still counts */ }
}
export function startAcara() {
  if (served()) { rehearse(); if (coba) useAcara.setState(s => ({ list: [coba!, ...s.list] })); void refresh(); let at = Date.now(); setInterval(() => { if (!document.hidden && Date.now() - at > 60e3) { at = Date.now(); void refresh() } }, 10000); document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - at > 5e3) { at = Date.now(); void refresh() } }); addEventListener('storage', e => { if (e.key === 'jp:segar') { at = Date.now(); void refresh(); void sponsorBaru() } }) }
  apply(); setInterval(() => { if (!list().length) return; apply(); useAcara.setState(s => ({ detik: s.detik + 1 })) }, 1000)
}
