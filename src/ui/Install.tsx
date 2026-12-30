import { useEffect, useState, type ReactNode } from 'react'
import { play } from '../audio'
import { onScreen, rotated } from '../rotate'
import { Icon } from './bits'
type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
let ask: Prompt | null = null; const heard = new Set<() => void>()
/** Android offers its own install dialog. Caught early, before React is up, and kept for the button. */
export function listenInstall() { addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e as Prompt; heard.forEach(f => f()) }); addEventListener('appinstalled', () => { ask = null; heard.forEach(f => f()) }) }
export const installed = () => matchMedia('(display-mode:standalone),(display-mode:fullscreen)').matches && !document.fullscreenElement || (navigator as { standalone?: boolean }).standalone === true
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1), inApp = /Instagram|FBAN|FBAV|TikTok|musical_ly|Line\//i.test(navigator.userAgent)
export const canInstall = () => self === top && matchMedia('(pointer:coarse)').matches && !installed()
const KEY = 'sosmed-life-install', seen = () => { try { return !!localStorage.getItem(KEY) } catch { return false } }
export const firstVisit = () => canInstall() && !seen()
const pic = (d: ReactNode) => <svg viewBox="0 0 48 48" fill="none" stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
const share = pic(<><path d="M24 29V7M16 14l8-8 8 8" /><path d="M15 20h-4v21h26V20h-4" /></>), dots = pic(<><circle cx="24" cy="10" r="2.6" fill="currentColor" /><circle cx="24" cy="24" r="2.6" fill="currentColor" /><circle cx="24" cy="38" r="2.6" fill="currentColor" /></>), add = pic(<><rect x="8" y="8" width="32" height="32" rx="8" /><path d="M24 16v16M16 24h16" /></>), tilt = pic(<><rect x="6" y="15" width="36" height="20" rx="5" /><path d="M36 22v6M15 8c5-4 13-4 18 0M33 3v5h-5" /></>)
const STEPS = {
  ios: [[share, 'Ketuk Bagikan', <>Buka link ini di Safari, lalu ketuk ikon ini. Tidak kelihatan? Ketuk <b>•••</b> dulu.</>], [add, 'Tambah ke Layar Utama', <>Gulir ke bawah, pilih <b>Add to Home Screen</b>, lalu ketuk <b>Tambah</b>.</>], [tilt, 'Buka dan miringkan HP', <>Buka ikon Sosmed Life! di layar utama. Matikan kunci rotasi supaya layarnya penuh.</>]],
  android: [[dots, 'Ketuk titik tiga', <>Buka link ini di Chrome, lalu ketuk menu di pojok kanan atas.</>], [add, 'Tambahkan ke layar utama', <>Pilih <b>Add to Home screen</b> atau <b>Instal aplikasi</b>, lalu ketuk <b>Instal</b>.</>], [tilt, 'Buka dari layar utama', <>Game langsung terbuka penuh dan landscape.</>]],
} as const
export function Install({ close }: { close: () => void }) {
  const [os, setOs] = useState<'ios' | 'android'>(ios ? 'ios' : 'android'), [, draw] = useState(0)
  useEffect(() => { const f = () => { if (installed()) close(); else draw(n => n + 1) }; heard.add(f); return () => { heard.delete(f) } }, [close])
  const out = () => { play('close'); try { localStorage.setItem(KEY, '1') } catch { /* asks again next time */ } close() }
  const now = async () => { const a = ask; if (!a) return; play('good'); ask = null; await a.prompt(); if ((await a.userChoice).outcome === 'accepted') out(); else draw(n => n + 1) }
  return <div className="inst" role="dialog" aria-modal="true" aria-labelledby="inst-t"><div className="inst-card"><header><img src="./art/icon-192.png" alt="" width={56} height={56} /><div><h2 id="inst-t">Pasang dulu, baru main</h2><p>Layarnya jadi penuh dan game bisa dibuka seperti aplikasi.</p></div><div className="chips" role="group" aria-label="Jenis HP">{(['ios', 'android'] as const).map(o => <button key={o} className={os === o ? 'chip on' : 'chip'} aria-pressed={os === o} onClick={() => { play('tap'); setOs(o) }}>{o === 'ios' ? 'iPhone' : 'Android'}</button>)}</div></header>
    {inApp && <p className="inst-warn">Kamu membuka link ini dari dalam aplikasi lain. Buka dulu di {ios ? 'Safari' : 'Chrome'} supaya bisa dipasang.</p>}
    <ol>{STEPS[os].map(([i, t, d], n) => <li key={t}><span>{i}<em>{n + 1}</em></span><b>{t}</b><p>{d}</p></li>)}</ol>
    <footer><small>{os === 'ios' ? 'Simpanan di Safari tidak ikut pindah, jadi pasang sebelum mulai main.' : 'Simpananmu tetap ada setelah dipasang.'}</small><button className="btn" onClick={out}>Main di browser saja</button>{os === 'android' && ask && <button className="btn main" onClick={() => void now()}>Pasang sekarang</button>}</footer></div></div>
}
/** iPhones only hide the clock and battery when the phone itself is on its side. */
export function Tilt() {
  const [up, setUp] = useState(rotated()); useEffect(() => onScreen(() => setUp(rotated())), [])
  return ios && up && installed() ? <p className="tilt" role="status">{tilt}Miringkan HP dan matikan kunci rotasi supaya layarnya penuh</p> : null
}
