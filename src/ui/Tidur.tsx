/** Falling asleep and waking up: the real room stays on screen while the sky turns, the body stays in bed until morning, and only then gets up. */
import { useEffect, useRef, useState } from 'react'
import { play } from '../audio'
import { night } from '../ambience'
import * as E from '../core/engine'
import * as M from '../core/mimpi'
import { stage } from '../render/stage'
import { useStore } from '../store'
import { Icon } from './bits'
const ease = (k: number) => k * k * (3 - 2 * k)
export function Tidur() {
  const t = useStore(s => s.tidur)!, dreaming = useStore(s => !!s.challenge), mut = useStore(s => s.mut), set = useStore(s => s.set), calm = useStore(s => s.settings.reduceMotion), [min, setMin] = useState(t.from), k = useRef(0), slept = useRef(false), dreamt = useRef(!t.dream), up = useRef(false), hold = useRef(false); hold.current = dreaming
  const secs = t.nap ? 4.5 : calm ? 6 : 11, span = t.to - t.from, mid = Math.max(0.3, Math.min(0.72, ((26.2 * 60 - (t.from % 1440 < 720 ? t.from % 1440 + 1440 : t.from % 1440)) || 0) / span || 0.5))
  const rest = () => { if (slept.current) return; slept.current = true; mut(x => { E.sleep(x, t.nap); if (t.dream && !x.over) M.mark(x, t.dream, t.day) }) }
  const wake = () => { if (up.current) return; up.current = true; rest(); const st = stage; if (!st || useStore.getState().g?.over) { night.hour = null; if (st) st.clock = null; set({ tidur: null }); return } st.wakeUp(t.nap, () => { night.hour = null; st.clock = null; set({ tidur: null }) }) }
  useEffect(() => {
    play('kain'); const lamp = setTimeout(() => play('saklar2'), 900); let raf = 0, last = performance.now(), go = 0
    const f = (n: number) => { raf = requestAnimationFrame(f); const dt = Math.min(0.06, (n - last) / 1000); last = n; if (go < 1.3) setMin(m => m + 1e-6); if (hold.current || up.current || document.hidden) return; go += dt; if (go < 1.3) return; k.current = Math.min(1, k.current + dt / secs)
      const at = t.from + span * ease(k.current); if (!dreamt.current && ease(k.current) >= mid) { dreamt.current = true; rest(); set({ challenge: { kind: 'main', id: 'mimpi_' + t.dream }, tab: t.why, menu: null }) } setMin(at); night.hour = (at / 60) % 24; if (stage) stage.clock = at; if (k.current >= 1) wake() }
    raf = requestAnimationFrame(f); return () => { cancelAnimationFrame(raf); clearTimeout(lamp) }
  }, []) // eslint-disable-line
  const h = (min / 60) % 24, sun = h >= 5.5 && h < 18.5, arc = sun ? (h - 5.5) / 13 : ((h < 12 ? h + 24 : h) - 18.5) / 11, x = 8 + arc * 84, y = 78 - Math.sin(arc * Math.PI) * 62
  return <div className="lelap" role="status" aria-label={`Tidur, jam ${E.clock(min)}`}><div className="lelap-sky" aria-hidden="true"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path d="M8 78 Q50 -46 92 78" /></svg><i className={sun ? 'surya' : 'bulan'} style={{ left: `${x}%`, top: `${y}%` }}><Icon n={sun ? 'sun' : 'moon'} size={34} /></i></div><b>{E.clock(min)}</b><span>{h < 5 || h >= 18.5 ? 'Lelap...' : h < 7 ? 'Hampir pagi' : t.nap ? 'Rebahan sebentar' : 'Mulai mengantuk'}</span><p className="zzz" aria-hidden="true" style={{ left: `${(stage?.dozing[0] ?? 0.5) * 100}%`, top: `${(stage?.dozing[1] ?? 0.4) * 100}%` }}><i>z</i><i>z</i><i>Z</i></p><button className="btn" onClick={() => { play('tap'); if (!dreamt.current) { k.current = Math.max(k.current, 0.62) ; dreamt.current = true; rest(); set({ challenge: { kind: 'main', id: 'mimpi_' + t.dream }, tab: t.why, menu: null }) } else { k.current = 1; setMin(t.to); wake() } }}>Lewati</button></div>
}
