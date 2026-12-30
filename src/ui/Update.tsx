import { useEffect, useRef, useState } from 'react'
import { play } from '../audio'
import { useStore } from '../store'
import { Icon } from './bits'
declare const __BUILD__: string
const EVERY = 120000, WAIT = 15, keep = { get: (k: string) => { try { return sessionStorage.getItem(k) } catch { return null } }, set: (k: string, v: string) => { try { sessionStorage.setItem(k, v) } catch { /* private window */ } }, drop: (k: string) => { try { sessionStorage.removeItem(k) } catch { /* same */ } } }
/** After an update the game goes straight back to where the player was. */
export const resumeSlot = () => { const s = keep.get('resume'); keep.drop('resume'); return s ? +s : null }
/** The phone took the graphics back, usually while the app was in the background: save, reload, and carry on in the same place. */
export async function comeBack(): Promise<boolean> {
  if (Date.now() - +(keep.get('back') ?? 0) < 30000) return false; const s = useStore.getState(); if (s.g) await s.save(); keep.set('resume', String(s.slot)); if (!keep.get('resume')) return false; keep.set('back', String(Date.now()))
  if (document.hidden) document.addEventListener('visibilitychange', () => location.reload(), { once: true }); else location.reload(); return true
}
/** Just tried this release? If the server still hands out the old files, wait ten minutes instead of reloading in a loop. */
const fresh = (id: string) => { const [was, at] = (keep.get('tried') ?? '').split(' '); return was === id && Date.now() - +at < 600000 }
/** Looks for a newer release while the game is open. Saves first, then reloads by itself unless the player is in the middle of something. */
export function Update() {
  const [news, setNews] = useState<{ id: string; notes: string[] } | null>(null), [left, setLeft] = useState(WAIT), later = useRef(0), busy = useStore(s => !!(s.challenge || s.talk || s.fade || s.reward || s.panel === 'kamera' || s.panel === 'computer' || s.panel === 'decor' || s.screen === 'create' || s.screen === 'prolog')), typing = () => document.documentElement.classList.contains('typing') || !!document.activeElement?.matches('input,textarea')
  useEffect(() => {
    // embedded copies are refreshed by the page that hosts them
    if (!import.meta.env.PROD || self !== top) return; let off = false
    const look = async () => { if (document.hidden || Date.now() < later.current) return; try { const r = await fetch('./version.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return; const v = (await r.json()) as { id: string; notes?: string[] }; if (!off && v.id && v.id !== __BUILD__ && !fresh(v.id)) { setNews({ id: v.id, notes: v.notes ?? [] }); setLeft(WAIT) } } catch { /* offline: try again later */ } }
    const t = setInterval(look, EVERY), f = setTimeout(look, 4000); addEventListener('visibilitychange', look); addEventListener('online', look); return () => { off = true; clearInterval(t); clearTimeout(f); removeEventListener('visibilitychange', look); removeEventListener('online', look) }
  }, [])
  const go = async () => { play('good'); keep.set('tried', `${news!.id} ${Date.now()}`); const s = useStore.getState(); if (s.screen === 'game' && s.g) { await s.save(); keep.set('resume', String(s.slot)) } location.reload() }
  const auto = !!news && !busy
  useEffect(() => { if (!auto) return; const t = setInterval(() => { if (typing()) return; setLeft(n => { if (n <= 1) { clearInterval(t); void go(); return 0 } return n - 1 }) }, 1000); return () => clearInterval(t) }, [auto]) // eslint-disable-line
  if (!news) return null
  return <div className="upd" role="status"><Icon n="bell" size={34} /><div><b>Ada versi baru</b>{news.notes.length > 0 ? <ul>{news.notes.slice(0, 3).map(n => <li key={n}>{n}</li>)}</ul> : <p>Progresmu disimpan dulu, lalu game dimuat ulang.</p>}<small>{auto ? `Diperbarui otomatis dalam ${left} detik` : 'Diperbarui otomatis setelah kegiatanmu selesai'}</small></div><footer><button className="btn" onClick={() => { play('close'); later.current = Date.now() + 600000; setNews(null) }}>Nanti</button><button className="btn main" onClick={() => void go()}>Perbarui</button></footer></div>
}
