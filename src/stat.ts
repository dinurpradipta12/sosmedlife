import { useStore, type Store } from './store'
import { jaringan } from './muat'
import { day } from './core/engine'
/** Anonymous play statistics: a random number made on this device, how long it played, which steps it reached and what it opened. Never names, text or anything typed. */
declare const __BUILD__: string
const ID = 'sosmed-life-id', OFF = 'sosmed-life-nostat', STEPS = ['ate', 'first_post', 'class_done', 'first_income', 'kerja_dinur', 'agenda_pertama', 'kopi_deal', 'opening_done', 'slice_complete', 'cert_ruang']
const get = (k: string) => { try { return localStorage.getItem(k) } catch { return null } }, put = (k: string, v: string | null) => { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v) } catch { /* nothing is remembered, nothing is sent */ } }
const asked = () => navigator.doNotTrack === '1' || (navigator as { globalPrivacyControl?: boolean }).globalPrivacyControl === true
export const statAllowed = () => !get(OFF) && !asked()
const me = () => { let id = get(ID); if (!id) { id = [...crypto.getRandomValues(new Uint8Array(12))].map(b => b.toString(16).padStart(2, '0')).join(''); put(ID, id); if (get(ID) !== id) return null } return id }
const send = (method: string, body: object) => fetch('/api/t', { method, credentials: 'omit', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
export function allowStat(on: boolean) { if (on) { put(OFF, null); return } const id = get(ID); put(OFF, '1'); put(ID, null); if (id) void send('DELETE', { id }).catch(() => { /* offline: nothing more will be sent anyway */ }) }
const ua = navigator.userAgent, dev = /iPhone|iPod/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(ua) ? 'Android' : 'Komputer'
const app = () => matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches || (navigator as { standalone?: boolean }).standalone === true
/** Code that browsers and other apps slip into the page, and a dropped connection, are not faults of the game. */
export const asing = (m: unknown, file = '') => /^Script error\.?$|__gCrWeb|webkit\.messageHandlers|ResizeObserver loop|^(chrome|moz|safari)-extension/i.test(String(m)) || (!!file && !file.startsWith(location.origin))
/** Where it happened: the first of our own files on the stack. */
export const letak = (e: unknown) => { const l = /assets\/([A-Za-z]+)-[\w-]+\.js:(\d+):(\d+)/.exec(String((e as Error)?.stack ?? '')); return l ? ` @${l[1]} ${l[2]}.${(+l[3]).toString(36)}` : '' }
export function startStat() {
  const w = window as unknown as { __stat?: boolean }; if (self !== top || !import.meta.env.PROD || (/^(localhost|127\.)/.test(location.hostname) && !w.__stat)) return
  let begun = false, touched = 0, secs = 0, dead = 0, steps = new Set<string>(); const uses: Record<string, number> = {}, faults = new Set<string>(), told = new Set<string>()
  const use = (n: string) => { uses[n] = (uses[n] ?? 0) + 1 }, step = (n: string) => { if (!told.has(n)) steps.add(n) }
  const flush = () => {
    if (!begun || !statAllowed() || dead > 3) return; const id = me(), g = useStore.getState().g; if (!id || (!secs && !steps.size && !Object.keys(uses).length && !faults.size)) return
    const body = { id, build: __BUILD__, dev, app: app(), start: !told.has('buka'), secs: Math.round(secs), level: g?.level ?? 1, gday: g ? day(g.minutes) : 1, kos: g?.kos.id, base: g?.look.base, steps: [...steps], uses: { ...uses }, faults: [...faults] }
    for (const s of steps) told.add(s); steps = new Set(); secs = 0; faults.clear(); for (const k of Object.keys(uses)) delete uses[k]; void send('POST', body).then(r => { dead = r.ok ? 0 : dead + 1 }, () => { dead += 0.5 })
  }
  const alive = () => { touched = Date.now(); if (!begun) { begun = true; step('buka'); setTimeout(flush, 1500) } }; addEventListener('pointerdown', alive, true); addEventListener('keydown', alive, true)
  // only time with the game in view and somebody at the controls counts
  setInterval(() => { if (!document.hidden && Date.now() - touched < 120000) secs += 5 }, 5000); setInterval(flush, 300000); document.addEventListener('visibilitychange', () => { if (document.hidden) flush() })
  const see = (s: Store, p?: Store) => {
    if (s.screen === 'create') step('karakter'); if (s.screen === 'prolog') step('cerita'); if (s.g) { step('kos'); for (const f of STEPS) if (f in s.g.flags) step(f) }
    if (!p) return; if (s.panel && (s.panel !== p.panel || s.tab !== p.tab)) use((s.panel === 'phone' || s.panel === 'computer') && s.tab ? `${s.panel === 'phone' ? 'hp' : 'laptop'}:${s.tab.replace(/[^a-z]/g, '')}` : 'buka:' + s.panel)
    if (s.g && p.g && s.g.place !== p.g.place) use('tempat:' + s.g.place); if (s.talk && s.talk !== p.talk && !p.talk) use(s.talk.id === 'woe' ? 'rintangan:' + (s.g?.woes?.ask ?? '') : s.talk.id === 'agenda' ? 'agenda:' + (s.g?.boss?.id ?? '') : s.talk.npc ? 'ngobrol:' + s.talk.npc : 'cerita:' + s.talk.id); if (s.challenge && !p.challenge) use('tugas:' + s.challenge.kind); if (s.error && s.error !== p.error) fault(s.error)
  }, fault = (m: unknown) => { if (faults.size < 3) faults.add(String(m).replace(/https?:\/\/\S+/g, '').replace(/\d{5,}/g, '#').slice(0, 160)) }
  useStore.subscribe(see); addEventListener('error', e => { if (e.message && !asing(e.message, e.filename)) fault(e.message + letak(e.error)) }); addEventListener('unhandledrejection', e => { const m = (e.reason as Error)?.message ?? e.reason; if (!asing(m) && !jaringan(m)) fault(m + letak(e.reason)) })
}
