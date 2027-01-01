/** Whensapp, client side: friends, private chat, who is online, and invitations to meet somewhere in town. */
import { create } from 'zustand'
import { blip, play } from './audio'
import { AJAK, type Ajak } from './core/bareng'
import { C } from './core/content'
import * as E from './core/engine'
import * as L from './core/lahan'
import { look as lookZ, type Look } from './core/schema'
import { adopt, device, rejoin, served, setPrefer, useRoom } from './net'
import { stage } from './render/stage'
import { useStore } from './store'
export interface Card { code: string; name: string; look: Look; level: number }
/** One line in a guest book, or a visit that did something. */
export interface Catatan { id: number; code: string; name: string; jenis: 'buku' | 'siram'; s: string; at: number; me?: boolean }
export interface Friend extends Card { /** Their plot is open to friends. */ lahan?: boolean; on: boolean; place: string; room: number; baru: number; last: { s: string; ajak: Ajak | null; me: boolean; at: number } | null }
export interface Line { id: number; me: boolean; s: string; ajak: Ajak | null; jawab: 'ya' | 'nanti' | 'lewat' | null; at: number; baca: boolean }
export interface Near extends Card { place: string; room: number; near: boolean }
/** Someone to meet: set when an invitation is accepted. */
export interface Janji { code: string; name: string; k: Ajak; at: number }
/** One line in the group: from a player, or from a resident of the town. */
export interface GLine { id: number; me: boolean; code: string | null; npc: string | null; s: string; at: number }
export interface Grup { in: boolean; n: number; on: number; baru: number; last: { s: string; npc: string | null; name: string; at: number } | null; list: GLine[] | null; orang: Record<string, Card> }
interface W { /** The guest book on screen: one's own or a friend's. */ buku: { code: string; list: Catatan[] } | null; grup: Grup | null; gbuka: boolean; state: 'off' | 'join' | 'on' | 'gone' | 'barred'; me: string; friends: Record<string, Friend>; asks: Card[]; sent: string[]; blocked: { code: string; name: string }[]; show: boolean; logs: Record<string, Line[]>; open: string | null; list: Near[] | null; scanning: boolean; note: string; janji: Janji | null; secs: number }
export const useWhens = create<W>(() => ({ buku: null, grup: null, gbuka: false, state: 'off', me: '', friends: {}, asks: [], sent: [], blocked: [], show: true, logs: {}, open: null, list: null, scanning: false, note: '', janji: null, secs: 0 }))
const set = useWhens.setState, get = useWhens.getState
let ws: WebSocket | null = null, want = false, tries = 0, retry: ReturnType<typeof setTimeout> | undefined, beat: ReturnType<typeof setInterval> | undefined, noteT: ReturnType<typeof setTimeout> | undefined
const WHY: Record<string, string> = { kasar: 'Belum terkirim. Pakai kata yang lebih enak dibaca, ya.', pribadi: 'Jangan bagikan link, nomor HP, atau akun di sini.', cepat: 'Pelan-pelan, tunggu sebentar.', ulang: 'Pesan yang sama sudah terkirim.', kode: 'Kode itu tidak ditemukan. Cek lagi hurufnya.', sudah: 'Kalian sudah berteman.', penuh: 'Daftar temannya sudah penuh.', pelan: 'Tunggu sebentar sebelum coba lagi.', ajak: 'Tunggu sebentar sebelum mengajak lagi.', teman: 'Kalian belum berteman.', basi: 'Ajakan ini sudah lewat.', level: 'Levelmu belum cukup untuk bergabung.', grup: 'Gabung dulu ke grupnya.', tutup: 'Lahannya sedang ditutup.', kosong: 'Temanmu belum membuka lahannya.', buku: 'Tunggu semenit sebelum menulis lagi.' }
export const say = (t: string) => { set({ note: t }); clearTimeout(noteT); noteT = setTimeout(() => set({ note: '' }), 4000) }
const send = (m: unknown) => { if (ws?.readyState === 1) { ws.send(JSON.stringify(m)); return true } return false }
const card = <T extends Card>(p: T): T => { const l = lookZ.safeParse(p.look); return { ...p, name: String(p.name).slice(0, 18), look: l.success ? l.data : (C.looks.player_f as Look) } }
const toast = (t: string, kind: 'good' | 'info' = 'info') => useStore.getState().mut(g => E.toast(g, t, kind))
const where = () => { const g = useStore.getState().g, r = useRoom.getState(); return { place: g?.place ?? '', room: r.place === g?.place ? r.n : 0 } }
const mine = () => { const g = useStore.getState().g!; return { name: g.name.split(' ')[0], look: g.look, level: g.level } }
/** Is this chat on screen right now? */
const reading = (code: string) => { const s = useStore.getState(); return get().open === code && (s.panel === 'phone' ? s.tab === 'whensapp' : s.panel === 'computer') && !document.hidden }
export const unread = (s: W) => Object.values(s.friends).reduce((n, f) => n + f.baru, 0) + s.asks.length + (s.grup?.baru ?? 0)
export const tag = (code: string) => `${code.slice(0, 4)}-${code.slice(4)}`
const meet = (code: string, k: Ajak) => { const f = get().friends[code]; if (f) set({ janji: { code, name: f.name, k, at: Date.now() }, secs: 0 }) }
export function start() {
  want = true; if (ws || !useStore.getState().g) return; if (!served()) { set({ state: 'gone' }); return } set({ state: 'join' }); clearTimeout(retry); const s = (ws = new WebSocket(`${location.origin.replace(/^http/, 'ws')}/api/whensapp?d=${device()}`)); let ok = false
  s.onopen = () => { if (!useStore.getState().g) { s.close(1000); return } send({ t: 'hi', ...mine(), ...where() }); clearInterval(beat); beat = setInterval(() => { if (ws?.readyState === 1) ws.send('ping') }, 30000) }
  s.onmessage = e => {
    if (e.data === 'pong') return; let m; try { m = JSON.parse(e.data) } catch { return } const o = get()
    if (m.t === 'all') { ok = true; tries = 0; const friends = Object.fromEntries((m.friends as Friend[]).map(f => [f.code, card(f)])); set({ state: 'on', grup: { on: 0, list: null, orang: {}, ...m.grup }, me: m.me, friends, asks: (m.asks as Card[]).map(card), sent: m.sent, blocked: m.blocked, show: m.show, logs: {}, open: o.open && friends[o.open] ? o.open : null }); if (get().open) send({ t: 'log', code: get().open }); if (get().gbuka && m.grup?.in) send({ t: 'g' }); kirim = ''; kabar(m.kabar ?? []) }
    else if (m.t === 'kabar') kabar(m.list)
    else if (m.t === 'buku') set({ buku: { code: m.code, list: m.list } })
    else if (m.t === 'lihat') { const f = o.friends[m.code], g = useStore.getState().g; if (f && g && tuju === m.code) { tuju = ''; set({ buku: { code: m.code, list: m.buku } }); stage?.kunjungi({ code: m.code, name: f.name, lahan: L.terima(m.isi, E.day(g.minutes)) }) } }
    else if (m.t === 'lahan') { const g = useStore.getState().g, k = g && L.tamu(g); if (g && k?.code === m.code) { const baru = L.terima(m.isi, E.day(g.minutes)); useStore.getState().mut(() => { k!.lahan = baru }) } }
    else if (m.t === 'tutup') diantar(m.code)
    else if (m.t === 'datang') { const f = o.friends[m.code]; if (f) { play('good'); toast(`${f.name} sedang berkunjung ke lahanmu`, 'good') } }
    else if (m.t === 'g') set({ grup: { in: m.in, n: m.n, on: m.on, baru: get().gbuka ? 0 : m.baru, last: m.last, list: m.list, orang: Object.fromEntries((m.orang as Card[]).map(p => [p.code, card(p)])) } })
    else if (m.t === 'gc') { const q = o.grup; if (!q) return; const l = m.m as GLine, p = m.p ? card(m.p as Card) : null, now = o.gbuka && !document.hidden; set({ grup: { ...q, list: q.list ? [...q.list, l].slice(-60) : q.list, orang: p ? { ...q.orang, [p.code]: p } : q.orang, baru: now || l.me ? 0 : q.baru + 1, last: { s: l.s, npc: l.npc, name: p?.name ?? '', at: l.at } } }); if (now && !l.me) { send({ t: 'gbaca' }); blip('a', 0, 420) } }
    else if (m.t === 'f') { const f = card(m.f as Friend), had = o.friends[f.code]; set({ friends: { ...o.friends, [f.code]: f }, sent: o.sent.filter(c => c !== f.code) }); if (m.fresh) { play('good'); toast(`Kamu dan ${f.name} sekarang berteman`, 'good') } else if (had && !had.on && f.on) toast(`${f.name} online`) }
    else if (m.t === 'f-') { diantar(m.code); const friends = { ...o.friends }, logs = { ...o.logs }; delete friends[m.code]; delete logs[m.code]; set({ friends, logs, open: o.open === m.code ? null : o.open, janji: o.janji?.code === m.code ? null : o.janji }) }
    else if (m.t === 'ask') { const p = card(m.p as Card); set({ asks: [...o.asks.filter(a => a.code !== p.code), p] }); play('good'); toast(`${p.name} ingin berteman denganmu. Buka Whensapp.`) }
    else if (m.t === 'ask-') set({ asks: o.asks.filter(a => a.code !== m.code) }); else if (m.t === 'sent') set({ sent: [...new Set([...o.sent, m.code as string])] })
    else if (m.t === 'cari') set({ list: (m.list as Near[]).map(card), scanning: false }); else if (m.t === 'log') { set({ logs: { ...o.logs, [m.code]: m.list } }); seen(m.code) }
    else if (m.t === 'baca') { const l = o.logs[m.code]; if (l) set({ logs: { ...o.logs, [m.code]: l.map(x => (x.me ? { ...x, baca: true } : x)) } }) }
    else if (m.t === 'c') {
      const l = m.m as Line, f = o.friends[m.code], log = o.logs[m.code], now = reading(m.code); if (!f) return; set({ logs: log ? { ...o.logs, [m.code]: [...log.map(x => (l.ajak && x.ajak && !x.jawab && x.me === l.me ? { ...x, jawab: 'lewat' as const } : x)), l].slice(-60) } : o.logs, friends: { ...o.friends, [m.code]: { ...f, baru: l.me || now ? f.baru : f.baru + 1, last: { s: l.s, ajak: l.ajak, me: l.me, at: l.at } } } })
      if (!l.me) { if (now) { send({ t: 'baca', code: m.code }); blip('a', 0, 420) } else { play('good'); toast(l.ajak ? `Whensapp, ${f.name}: ${AJAK[l.ajak].ask}` : `Whensapp, ${f.name}: ${l.s.length > 60 ? l.s.slice(0, 58) + '...' : l.s}`) } }
    } else if (m.t === 'jawab') { const l = o.logs[m.code], f = o.friends[m.code]; if (l) set({ logs: { ...o.logs, [m.code]: l.map(x => (x.id === m.id ? { ...x, jawab: m.jawab } : x)) } }); if (m.jawab === 'ya') { meet(m.code, m.ajak); play('good'); toast(`Janjian sama ${f?.name}: ${AJAK[m.ajak as Ajak].label}. Tekan Berangkat.`, 'good') } else if (f && l?.find(x => x.id === m.id)?.me) toast(`${f.name} belum bisa sekarang`) }
    else if (m.t === 'no') { set({ scanning: false }); say(WHY[m.why] ?? 'Belum berhasil. Coba lagi.') }
  }
  s.onclose = e => { clearInterval(beat); if (ws !== s) return; ws = null; if (e.code === 4010) { adopt(null); stop(); return } if (!want) return; if (e.code === 4003) { set({ state: 'barred' }); return } if (!ok && ++tries > 3) { set({ state: 'gone' }); return } set({ state: 'join' }); retry = setTimeout(() => want && start(), Math.min(20000, 1500 * 2 ** tries)) }
}
// ------------------------------------------------------------ plots
let tuju = '', kirim = ''
/** The layout goes up when it changed, and only when friends may see it. Once it has been up, closing it goes up too. */
export function titip() { const g = useStore.getState().g, buka = useStore.getState().settings.lahanTutup !== true; if (!g || get().state !== 'on') return; const isi = buka ? L.salin(g) : null; if (buka && !isi) return; const s = JSON.stringify({ t: 'lahan', isi, buka }); if (s !== kirim && send(JSON.parse(s))) kirim = s }
export const kunjungi = (code: string) => { tuju = code; if (!send({ t: 'lihat', code })) say('Belum tersambung. Coba lagi sebentar.') }
export const siramTeman = () => { const g = useStore.getState().g, k = g && L.tamu(g); if (k) send({ t: 'siram', code: k.code }) }
export const bukuku = () => { send({ t: 'buku' }) }
export const tulis = (code: string, s: string) => send({ t: 'tulis', code, s: s.trim() })
export const hapusBuku = (id: number) => send({ t: 'buku-', id })
/** What guests did since last time. */
function kabar(list: Catatan[]) { if (!list.length) return; useStore.getState().mut(g => { const siram = [...new Set(list.filter(k => k.jenis === 'siram').map(k => k.name))]; if (siram.length) L.disiram(g, siram.join(' dan ')); for (const k of list.filter(k => k.jenis === 'buku').slice(-3)) E.toast(g, `${k.name} menulis di buku tamumu: ${k.s.length > 50 ? k.s.slice(0, 48) + '...' : k.s}`, 'good') }); play('good'); send({ t: 'kabar' }); if (get().buku?.code === get().me) bukuku() }
/** The gate closed while standing inside. */
function diantar(code: string) { const g = useStore.getState().g; if (g && L.tamu(g)?.code === code) { toast('Lahannya baru saja ditutup. Kamu kembali ke gang.'); stage?.travel('gang', 1) } }
export function stop() { want = false; tries = 0; clearTimeout(retry); clearInterval(beat); const s = ws; ws = null; s?.close(1000); set({ state: 'off', grup: null, me: '', friends: {}, asks: [], sent: [], blocked: [], logs: {}, open: null, list: null, janji: null, secs: 0, buku: null }) }
/** The key changed: come back as whoever this is now. */
export function reconnect() { if (!want) return; stop(); start() }
export const again = () => { tries = 0; start() }
export const here = () => { send({ t: 'di', ...where() }) }
export const refresh = () => { if (useStore.getState().g) send({ t: 'aku', ...mine() }) }
export const scan = () => { set({ scanning: true }); if (!send({ t: 'cari' })) set({ scanning: false }); setTimeout(() => set({ scanning: false }), 5000) }
export const add = (raw: string) => { const code = raw.toUpperCase().replace(/[^A-Z0-9]/g, ''); if (code === get().me) { say('Itu kodemu sendiri.'); return false } if (code.length !== 8) { say('Kode teman terdiri dari 8 huruf dan angka.'); return false } return send({ t: 'tambah', code }) }
export const answer = (code: string, ok: boolean) => send({ t: ok ? 'terima' : 'tolak', code })
export const act = (t: 'putus' | 'blokir' | 'lapor' | 'buka', code: string) => send({ t, code })
export const setShow = (on: boolean) => { if (send({ t: 'tampil', on })) set({ show: on }) }
export const wipe = () => send({ t: 'hapus' })
export const chat = (code: string, s: string) => send({ t: 'c', code, s: s.trim() })
/** The group. Opening it asks for the latest lines. */
export const grup = { gabung: () => { refresh(); return send({ t: 'g+' }) }, keluar: () => send({ t: 'g-' }), kirim: (s: string) => send({ t: 'gc', s: s.trim() }), lapor: (id: number) => send({ t: 'glapor', id }), buka: (on: boolean) => { set(o => ({ gbuka: on, grup: on && o.grup ? { ...o.grup, baru: 0 } : o.grup })); if (on && get().grup?.in) send({ t: 'g' }) } }
export const invite = (code: string, k: Ajak) => send({ t: 'ajak', code, k })
export const reply = (code: string, id: number, ok: boolean) => send({ t: 'jawab', code, id, ok })
function seen(code: string) { set(o => (o.friends[code]?.baru ? { friends: { ...o.friends, [code]: { ...o.friends[code], baru: 0 } } } : {})) }
export function openChat(code: string | null) { set({ open: code }); if (code) { seen(code); send({ t: 'log', code }) } }
/** Go where the invitation says, to the same copy of the place as the friend. */
export function depart() {
  const j = get().janji, g = useStore.getState().g; if (!j || !g || !stage) return; const to = AJAK[j.k].place; if (E.areaOf(to) !== 'gang' && !E.areaOpen(g, to)) { say(`${C.environments[to].name} belum terbuka untukmu.`); return }
  if (g.place !== to) { stage.berangkat(to); return } useStore.getState().open(null); stage.phone(false); if (!together()) rejoin()
}
/** Is the friend from the invitation in this very room? */
export const together = () => { const j = get().janji, r = useRoom.getState(), g = useStore.getState().g; return !!j && !!g && g.place === AJAK[j.k].place && r.place === g.place && Object.values(r.people).some(p => p.code === j.code) }
setPrefer(place => { const o = get(), f = o.janji && o.friends[o.janji.code]; if (f?.on && f.place === place && f.room) return f.room; return Object.values(o.friends).find(x => x.on && x.place === place && x.room)?.room ?? 0 })
if (typeof document !== 'undefined') { let away: ReturnType<typeof setTimeout> | undefined; document.addEventListener('visibilitychange', () => { clearTimeout(away); if (document.hidden) away = setTimeout(() => { if (want && ws) { const s = ws; ws = null; s.close(1000); set({ state: 'join' }) } }, 120000); else if (want && !ws && get().state !== 'barred') start() }) }
