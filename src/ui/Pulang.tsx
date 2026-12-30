import { lazy, Suspense, useEffect, useState } from 'react'
import { play } from '../audio'
import * as E from '../core/engine'
import * as X from '../core/kasus'
import { useStore } from '../store'
import { Icon } from './bits'
const Scene = lazy(() => import('../render/PrologScene'))
/** Evicted: the bus back to the village, then the end of this try. */
export function Pulang() {
  const { g, mut, set, start, slot } = useStore(), calm = useStore(s => s.settings.reduceMotion), [i, setI] = useState(0), [ready, setReady] = useState(false), o = g!.over!, mom = E.kosHouse(g!).mom.name
  const T = [`Batas bayarnya lewat. ${mom} menunggu di depan pintu, dan kali ini tidak membawa kolak.`, 'Satu ransel, satu laptop, dan satu kardus mi. Busnya berangkat jam empat.', 'Gedung pelan-pelan berganti atap rumah, lalu sawah. Ibu sudah menunggu di terminal.'], last = i >= T.length
  useEffect(() => { play('warn') }, []); const next = () => { if (!last && ready) { play('tap'); setI(i + 1) } }
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.key === ' ' || e.key === 'Enter') && !(e.target as HTMLElement).closest('button')) { e.preventDefault(); next() } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) })
  const again = () => { play('open'); mut(x => X.comeback(x)); start(useStore.getState().g!, slot) }
  return <div className="prolog pulang" onClick={next}><Suspense fallback={null}><Scene act="bus" look={g!.look} pick={null} mom={null} progress={Math.min(1, i / T.length)} calm={calm} onReady={() => setReady(true)} /></Suspense>
    {ready && !last && <div className="talk"><div className="speech tell" role="dialog" aria-label="Cerita"><p aria-live="polite">{T[i]}</p><span className="more" aria-hidden="true" /></div></div>}
    {ready && last && <section className="over-card" role="dialog" aria-label="Game over"><h1>Game over</h1><p>Kamu pulang ke kampung halaman. Ibu memelukmu, lalu menyuruhmu makan.</p><dl><div><dt>Bertahan</dt><dd>{o.days} hari</dd></div><div><dt>Pekerjaan</dt><dd>{o.jobs}</dd></div><div><dt>Pemasukan</dt><dd>{E.rupiah(o.earned)}</dd></div></dl>
      <button className="btn main big" onClick={again}><Icon n="flag" size={20} />Merantau lagi</button><small>Keahlian, karya, dan teman tetap ada. Modalmu {E.rupiah(X.FRESH)} dan kamar paling murah di Kos Melati.</small><button className="btn" onClick={() => { play('close'); void useStore.getState().save().then(() => set({ screen: 'menu', g: null, panel: null })) }}>Ke menu utama</button></section>}
    <div className={`fade ${ready ? '' : 'on'}`} aria-hidden="true" /></div>
}
