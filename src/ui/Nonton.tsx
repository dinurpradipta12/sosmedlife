/** The streaming app on the laptop. A film counts once it has been watched to the end. */
import { useEffect, useRef, useState } from 'react'
import { play } from '../audio'
import * as N from '../core/nonton'
import { useStore } from '../store'
import { useWfc } from '../wfc'
import { Icon } from './bits'
import { gambar, H, lama, W } from './film'
import { NoData } from './Phone'
function Poster({ f }: { f: N.Film }) { const r = useRef<HTMLCanvasElement>(null); useEffect(() => { const c = r.current?.getContext('2d'); if (c) gambar(c, f.id, f.name, f.id === 'berkas' ? 27 : 13.5) }, [f]); return <canvas ref={r} width={W} height={H} aria-hidden="true" /> }
export function Nonton({ exit }: { exit: () => void }) {
  const g = useStore(s => s.g)!, mut = useStore(s => s.mut), [id, setId] = useState<string | null>(null), f = N.FILM.find(x => x.id === id)
  if (f) return <Putar key={f.id} f={f} tutup={() => { play('close'); setId(null) }} />
  if (!N.bisa(g)) return <NoData home={exit} />
  return <div className="nt"><p className="soft">{N.penuh(g) ? 'Film pertama hari ini paling terasa. Habis satu film, waktu maju 45 menit.' : 'Kamu sudah nonton hari ini. Boleh lagi, tapi efeknya lebih kecil.'}</p><ul>{N.FILM.map(x => <li key={x.id}><button onClick={() => { play('open'); mut(y => { N.mulai(y) }); setId(x.id) }}><span><Poster f={x} /><i><Icon n="play" size={26} /></i></span><b>{x.name}</b><small>{x.jenis}. {x.note}</small>{!!g.stats['film:' + x.id] && <em>Sudah ditonton</em>}</button></li>)}</ul></div>
}
function Putar({ f, tutup }: { f: N.Film; tutup: () => void }) {
  const cv = useRef<HTMLCanvasElement>(null), at = useRef(0), makan = useRef(false), [sub, setSub] = useState(''), [jeda, setJeda] = useState(false), [p, setP] = useState(0), [habis, setHabis] = useState(false), all = lama(f.id), mut = useStore(s => s.mut)
  useEffect(() => {
    if (jeda || habis) return; let id = 0, last = performance.now(), mark = 0
    const go = (now: number) => { const el = cv.current, dt = Math.min(1, (now - last) / 1000); last = now; id = requestAnimationFrame(go); if (!el || !el.offsetParent || document.hidden) return; at.current += dt; if (useWfc.getState().makan) makan.current = true; const s = gambar(el.getContext('2d')!, f.id, f.name, Math.min(at.current, all - 0.4)); setSub(s); if (now - mark > 250) { mark = now; setP(at.current / all) } if (at.current >= all) { cancelAnimationFrame(id); setP(1); setHabis(true); play('good'); mut(g => { N.selesai(g, f.id, makan.current) }) } }
    id = requestAnimationFrame(go); return () => cancelAnimationFrame(id)
  }, [jeda, habis]) // eslint-disable-line
  return <div className="nt-play"><div className="nt-layar"><canvas ref={cv} width={W} height={H} role="img" aria-label={`Film ${f.name}`} />{sub && !habis && <p aria-live="polite">{sub}</p>}{habis && <div className="nt-habis"><h3>Tamat</h3><p>{f.after}</p><button className="btn main" onClick={tutup}>Pilih film lain</button></div>}</div>
    <footer><button className="round" onClick={tutup} aria-label="Kembali ke daftar film"><Icon n="back" size={20} /></button><button className="round" disabled={habis} onClick={() => { play('tap'); setJeda(!jeda) }} aria-label={jeda ? 'Putar' : 'Jeda'}><Icon n={jeda ? 'play' : 'pause'} size={20} /></button><s><i style={{ width: `${p * 100}%` }} /></s><b>{f.name}</b></footer></div>
}
