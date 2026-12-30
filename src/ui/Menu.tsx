import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react'
import { play, unlock } from '../audio'
import * as E from '../core/engine'
import type { SaveFile } from '../core/save'
import { deleteSlot, loadSlot, onLate, SLOTS } from '../db'
import { useStore } from '../store'
import { Chase } from './Chase'
import { onCloud } from '../cloud'
import { Account, Clashes } from './Account'
import { resumeSlot } from './Update'
import { canInstall, firstVisit, Install, Tilt } from './Install'
import { Icon } from './bits'
const TitleScene = lazy(() => import('../render/TitleScene'))
/** If 3D cannot start, the still picture underneath simply stays. */
class Quiet extends Component<{ children: ReactNode; fail: () => void }, { e: boolean }> { state = { e: false }; static getDerivedStateFromError() { return { e: true } } componentDidCatch() { this.props.fail() } render() { return this.state.e ? null : this.props.children } }
declare const __BUILD__: string
let greeted = false
export function Menu() {
  const { set, load, settings } = useStore(), [files, setFiles] = useState<Record<number, { file: SaveFile | null; error?: string }> | null>(null), [mode, setMode] = useState<'home' | 'new' | 'load'>('home'), [sure, setSure] = useState<number | null>(null), [err, setErr] = useState(''), [guide, setGuide] = useState(firstVisit), shut = useCallback(() => setGuide(false), [])
  const [phase, setPhase] = useState<'splash' | 'open' | 'done'>(greeted ? 'done' : 'splash'), [p, setP] = useState(0), [go2, setGo] = useState(false), [live, setLive] = useState(false), born = useRef(performance.now())
  const calm = settings.reduceMotion || matchMedia('(prefers-reduced-motion: reduce)').matches, lite = settings.quality === 'low' || matchMedia('(pointer: coarse)').matches
  useEffect(() => { const look = () => void Promise.all(SLOTS.map(async s => [s, await loadSlot(s)] as const)).then(x => setFiles(Object.fromEntries(x)), () => setFiles({})); look(); const t = setTimeout(() => setGo(true), 900), off = onLate(look), off2 = onCloud(look); return () => { clearTimeout(t); off(); off2() } }, [])
  useEffect(() => { const s = resumeSlot(); if (s) void load(s) }, []) // eslint-disable-line
  const [go3d, setGo3d] = useState(0), fails = useRef(0)
  /** The 3D scene can fail for passing reasons: a dropped connection, or the phone taking the graphics back while the app was away. The picture fills in and the scene is started afresh. */
  const again = useCallback(() => { setLive(false); if (fails.current++ > 5) return ready(false); const start = () => { if (document.hidden) { document.addEventListener('visibilitychange', start, { once: true }); return } setGo3d(n => n + 1) }; setTimeout(start, 500 * fails.current) }, []) // eslint-disable-line
  const ready = useCallback((ok: boolean) => { setLive(ok); if (ok) fails.current = 0; if (greeted) return; greeted = true; const wait = Math.max(0, 1900 - (performance.now() - born.current)); setTimeout(() => { setPhase('open'); setTimeout(() => setPhase('done'), 1000) }, wait) }, [])
  // never hold anyone at the door: after 25 seconds the still picture takes over and the scene joins when it can
  useEffect(() => { const t = setTimeout(() => { if (!greeted) ready(false) }, 25000); return () => clearTimeout(t) }, [ready])
  const f = files ?? {}, last = SLOTS.map(s => f[s]?.file).filter((x): x is SaveFile => !!x).sort((a, b) => b.savedAt - a.savedAt)[0]
  const pick = (s: number) => { play('tap'); if (mode === 'load') { void load(s).then(e => e && setErr(e)); return } if (f[s]?.file || f[s]?.error) { setSure(s); return } set({ slot: s, screen: 'create' }) }
  const go = (m: typeof mode) => { play('tap'); setSure(null); setErr(''); setMode(m) }
  return <div className={`title ${phase}`} onPointerDown={unlock}>
    <h1 className="sr">Sosmed Life! Social Media Career Simulator</h1>
    {(files || go2) && <Quiet key={go3d} fail={again}><Suspense><div className={`title-live ${live ? 'on' : ''}`} aria-hidden><TitleScene hero={last?.state.look ?? null} calm={calm} lite={lite} onProgress={setP} onReady={() => ready(true)} onFail={again} /></div></Suspense></Quiet>}
    {phase !== 'done' && <div className="splash" aria-hidden><i className="rays" /></div>}
    <img className="logo" src="./art/logo.webp" width={1000} height={807} alt="" draggable={false} />
    {phase === 'splash' && <div className="splash-load" role="status"><Chase line /><span className="bar"><i style={{ width: `${Math.max(5, p * 100)}%` }} /></span></div>}
    <nav className="title-menu" inert={phase === 'splash'} aria-label="Menu utama">
      {mode === 'home' ? <div className="home">
        {last ? <button className="sign gold" aria-label={`Lanjutkan, ${last.state.name}, hari ${E.day(last.state.minutes)}`} onClick={() => { play('good'); void load(last.slot) }}><b>Lanjutkan</b><span>{last.state.name}, hari {E.day(last.state.minutes)}</span></button> : <button className="sign gold" onClick={() => { play('good'); set({ slot: 1, screen: 'create' }) }}><b>Mulai bermain</b></button>}
        {last && <div className="row"><button className="sign" onClick={() => go('new')}>Permainan baru</button><button className="sign" onClick={() => go('load')}>Pilih simpanan</button></div>}
        {canInstall() && <button className="sign" onClick={() => { play('open'); setGuide(true) }}>Pasang di layar utama</button>}
      </div> : <div className="saves"><header><button className="round" aria-label="Kembali" onClick={() => go('home')}><Icon n="back" /></button><h2>{mode === 'new' ? 'Simpan di mana?' : 'Lanjutkan yang mana?'}</h2></header>
        {SLOTS.map(s => { const x = f[s]?.file; return sure === s ? <div key={s} className="save ask"><p>Ganti permainan {x?.state.name ?? 'di slot ini'}? Yang lama akan hilang.</p><button className="btn" onClick={() => setSure(null)}>Batal</button><button className="btn warn" onClick={() => void deleteSlot(s).then(() => set({ slot: s, screen: 'create' }))}>Ganti</button></div>
          : <button key={s} className={`save ${x ? '' : 'empty'}`} disabled={mode === 'load' && !x} onClick={() => pick(s)}><i style={x ? { background: x.state.look.topColor } : undefined}>{x ? x.state.name.slice(0, 1).toUpperCase() : s}</i><b>{x ? x.state.name : `Slot ${s}`}</b><span>{x ? `Bab ${x.state.chapter}, hari ${E.day(x.state.minutes)}` : f[s]?.error ?? 'Masih kosong'}</span>{x && <em>{E.rupiah(x.state.money)}</em>}</button> })}
        {err && <p className="fix">{err}</p>}</div>}
    </nav>
    {phase === 'done' && !live && <small className="t3d-why">Animasi menyusul. Kode {__BUILD__.slice(4, 12)}-{files ? 1 : 0}{go2 ? 1 : 0}{fails.current}-{Math.round(p * 100)}</small>}
    {phase === 'done' && <Account />}<Clashes />
    {phase === 'done' && (guide ? <Install close={shut} /> : <Tilt />)}
  </div>
}
