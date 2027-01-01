/** The remote control, and the choice of games for the console. The picture itself is on the set in the room; this is only what sits in your hand. */
import { useEffect, useRef, useState } from 'react'
import { play } from '../audio'
import * as H from '../core/hiburan'
import * as T from '../core/tv'
import { stage } from '../render/stage'
import { useStore } from '../store'
import { matikan, putar, useTv } from '../tv'
import { Icon } from './bits'
import { durasi } from './siaran'
/** The same picture, as large as the screen allows. */
function Besar() { const r = useRef<HTMLCanvasElement>(null); useEffect(() => { let id = 0; const f = () => { id = requestAnimationFrame(f); const c = r.current?.getContext('2d'), s = stage?.tv.gambar; if (c && s) c.drawImage(s, 0, 0, 640, 360) }; f(); return () => cancelAnimationFrame(id) }, []); return <canvas ref={r} width={640} height={360} role="img" aria-label="Layar TV" /> }
export function Tv() {
  const q = useTv(), g = useStore(s => s.g)!, open = useStore(s => s.open), [besar, setBesar] = useState(false), [pilih, setPilih] = useState(true), [, tick] = useState(0), ch = T.SALURAN.find(c => c.id === q.s)!, acara = T.acara(q.s), kini = acara.find(a => a.id === q.id), all = durasi(g, q.s, q.id)
  useEffect(() => { const t = setInterval(() => tick(n => n + 1), 300); return () => clearInterval(t) }, [])
  const selesai = () => { play('close'); open(null) }, ganti = (s: T.Saluran) => { play('tap'); putar(s, T.acara(s)[0].id); setPilih(s === 'film' || s === 'drama') }, mulai = (id: string) => { play('open'); putar(q.s, id); setPilih(false) }
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { if (besar) setBesar(false); else selesai() } else if (e.key === ' ') { e.preventDefault(); useTv.setState(x => ({ jeda: !x.jeda })) } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }) // eslint-disable-line
  return <div className={`tv ${besar ? 'besar' : ''}`} role="dialog" aria-label="Nonton TV">{besar && <div className="tv-layar"><Besar /></div>}
    {stage?.tv.sub && !q.habis && <p className="tv-sub" aria-live="polite">{stage.tv.sub}</p>}
    <section className="tv-remote"><div className="tv-ch" role="tablist" aria-label="Saluran">{T.SALURAN.map(c => <button key={c.id} role="tab" aria-selected={c.id === q.s} onClick={() => ganti(c.id)}><b>{c.no}</b>{c.name}</button>)}</div>
      {pilih && acara.length > 1 && <div className="tv-daftar">{acara.map(a => <button key={a.id} aria-pressed={a.id === q.id} onClick={() => mulai(a.id)}>{a.name}<small>{a.note}</small></button>)}</div>}
      <div className="tv-baris">{all > 0 && <button className="round" onClick={() => { play('tap'); if (q.habis) putar(q.s, q.id); else useTv.setState({ jeda: !q.jeda }) }} aria-label={q.habis || q.jeda ? 'Putar' : 'Jeda'}><Icon n={q.habis || q.jeda ? 'play' : 'pause'} size={20} /></button>}<span><b>{kini?.name}</b><small>{q.habis ? 'Tamat' : ch.name}</small>{all > 0 && <s><i style={{ width: `${Math.min(100, (q.at / all) * 100)}%` }} /></s>}</span>
        {acara.length > 1 && <button className="btn" aria-expanded={pilih} onClick={() => { play('tap'); setPilih(!pilih) }}>{pilih ? 'Tutup daftar' : 'Pilih acara'}</button>}<button className="btn" aria-pressed={besar} onClick={() => { play('tap'); setBesar(!besar) }}>{besar ? 'Lihat kamar' : 'Layar penuh'}</button><button className="btn" onClick={() => { play('close'); matikan(); open(null) }}>Matikan</button><button className="btn main" onClick={selesai}>Selesai</button></div></section></div>
}
/** What the console can play. Records are shared with the arcade on the phone. */
export function Konsol() {
  const g = useStore(s => s.g)!, open = useStore(s => s.open), mut = useStore(s => s.mut), set = useStore(s => s.set), main = (k: H.Fun) => { play('open'); mut(x => T.main(x)); set({ panel: null, tab: '', challenge: { kind: 'latihan', id: 'aksi_' + k } }) }
  return <div className="scrim" onPointerDown={e => e.target === e.currentTarget && open(null)}><div className="ks" role="dialog" aria-label="Konsol game"><header><h2>Mau main apa?</h2><button className="round" onClick={() => { play('close'); open(null) }} aria-label="Tutup"><Icon n="close" /></button></header><div>{(['lompat', 'awan', 'bata', 'tangkap'] as const).map(k => { const f = H.FUN[k], b = g.stats['aksi:' + k]; return <button key={k} onClick={() => main(k)}><Icon n={f.icon} size={40} /><b>{f.title}</b><small>{b === undefined ? 'Belum dicoba' : `Rekor ${b} ${f.unit}`}</small></button> })}</div><p className="soft">Main pertama tiap hari menaikkan suasana hati dan memakan waktu 30 menit.</p></div></div>
}
