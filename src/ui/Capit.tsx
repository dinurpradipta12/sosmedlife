/** The claw machine: steer above a doll, let go, and hope the grip holds. */
import { useEffect, useRef, useState } from 'react'
import { play } from '../audio'
import * as E from '../core/engine'
import * as L from '../core/mal'
import { useStore } from '../store'
import { Icon } from './bits'
type Fase = 'siap' | 'geser' | 'turun' | 'naik' | 'antar'
interface Isi { id: string; x: number }
const isi = (): Isi[] => { const ids = [...L.BONEKA].sort(() => Math.random() - 0.5).slice(0, 5); return ids.map((b, i) => ({ id: b.id, x: 0.29 + i * 0.155 + (Math.random() - 0.5) * 0.02 })) }
export function Capit() {
  const { g, mut, set } = useStore(), calm = useStore(s => s.settings.reduceMotion), [dolls, setDolls] = useState(isi), [msg, setMsg] = useState<{ t: string; ok?: boolean; id?: string } | null>(null), [, draw] = useState(0), st = useRef({ f: 'siap' as Fase, x: 0.12, y: 0, hold: null as Isi | null, slip: false }), s = st.current, left = L.sisa(g!), poor = g!.money < L.CAPIT
  const exit = () => { if (s.f !== 'siap' && s.f !== 'geser') return; play('close'); set({ challenge: null }) }
  const go = () => { if (s.f === 'siap') { let ok = false; mut(x => { ok = L.bayarCapit(x) }); if (!ok) return; play('coin'); setMsg(null); s.f = 'geser'; s.x = 0.12; if (dolls.length < 3) setDolls(isi()) } else if (s.f === 'geser') { s.f = 'turun'; play('tap') } draw(n => n + 1) }
  useEffect(() => {
    let last = performance.now(), dir = 1, raf = 0; const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000); last = now; const q = st.current
      if (q.f === 'geser') { q.x += dir * dt * (calm ? 0.26 : 0.4); if (q.x > 0.94) { q.x = 0.94; dir = -1 } if (q.x < 0.24) { q.x = Math.max(q.x, dir < 0 ? 0.24 : q.x); if (dir < 0) dir = 1 } }
      else if (q.f === 'turun') { q.y += dt * 1.15; if (q.y >= 1) { q.y = 1; q.f = 'naik'; play('pick'); const hit = [...here.current].sort((a, b) => Math.abs(a.x - q.x) - Math.abs(b.x - q.x))[0], d = hit ? Math.abs(hit.x - q.x) : 1; q.hold = d < L.PAS * 1.9 ? hit : null; q.slip = d >= L.PAS } }
      else if (q.f === 'naik') { q.y -= dt * 0.8; if (q.hold && q.slip && q.y < 0.45) { q.hold = null; play('warn'); setMsg({ t: 'Yah, lepas! Sedikit lagi pas tengahnya.' }) } if (q.y <= 0) { q.y = 0; q.f = 'antar'; if (!q.hold && !q.slip) q.slip = true } }
      else if (q.f === 'antar') { q.x -= dt * 0.7; if (q.x <= 0.1) { q.x = 0.1; q.f = 'siap'; const h = q.hold; q.hold = null; if (h) { const b = L.BONEKA.find(o => o.id === h.id)!; let baru = false; useStore.getState().mut(x => { baru = L.dapat(x, h.id) }); setDolls(o => o.filter(i => i !== h)); setMsg({ t: baru ? `${b.name}, koleksi baru!` : `Dapat ${b.name} lagi!`, ok: true, id: h.id }); play('good') } else setMsg(m => m ?? { t: 'Kosong. Tunggu sampai tepat di atas bonekanya.' }) } }
      if (q.f !== 'siap') draw(n => n + 1); raf = requestAnimationFrame(tick)
    }; raf = requestAnimationFrame(tick); return () => cancelAnimationFrame(raf)
  }, []) // eslint-disable-line
  const here = useRef(dolls); here.current = dolls; const X = (v: number) => 20 + v * 260, cy = 34 + s.y * 118, open = s.f === 'geser' || s.f === 'turun' || (s.f === 'siap')
  const Boneka = ({ d, x, y }: { d: Isi; x: number; y: number }) => { const b = L.BONEKA.find(o => o.id === d.id)!; return <div className="cp-doll" style={{ left: `${x / 3}%`, top: `${y / 2.1}%`, background: b.c }}><Icon n={b.icon} size={40} /></div> }
  return <div className="aksi capit" role="dialog" aria-modal="true" aria-label="Arena Capit"><div className="cp-in">
    <div className="cp-box"><svg viewBox="0 0 300 210" aria-hidden="true"><rect x="0" y="0" width="300" height="16" fill="#75587f" /><rect x="6" y="150" width="44" height="60" rx="6" fill="#5a4c66" /><rect x="14" y="160" width="28" height="50" rx="4" fill="#3d3545" /><g stroke="#5a4c66" strokeWidth="5" strokeLinecap="round" fill="none"><path d={`M${X(s.x)} 14V${cy}`} strokeWidth="3" /><path d={`M${X(s.x)} ${cy + 6}l${open ? -17 : -12} 14 ${open ? 3 : 7} 17M${X(s.x)} ${cy + 6}l${open ? 17 : 12} 14 ${open ? -3 : -7} 17`} /></g><rect x={X(s.x) - 15} y="8" width="30" height="13" rx="5" fill="#f6cf78" /><rect x={X(s.x) - 11} y={cy - 4} width="22" height="13" rx="5" fill="#e58f8a" /></svg>
      {dolls.map(d => d === s.hold ? <Boneka key={d.id} d={d} x={X(s.x)} y={cy + 32} /> : <Boneka key={d.id} d={d} x={X(d.x)} y={184} />)}{msg?.ok && <div className="cp-win"><Icon n={L.BONEKA.find(b => b.id === msg.id)!.icon} size={92} /></div>}</div>
    <section><h2>Arena Capit</h2><p role="status" className={msg?.ok ? 'cp-ok' : ''}>{msg?.t ?? (s.f === 'geser' ? 'Tekan Capit saat penjepit tepat di atas boneka.' : 'Penjepitnya bergerak sendiri. Kamu yang menentukan kapan turun.')}</p>
      <ul className="cp-col">{L.BONEKA.map(b => { const n = L.punya(g!, b.id); return <li key={b.id} className={n ? 'on' : ''} aria-label={`${b.name}: ${n}`} style={n ? { background: b.c } : undefined}><Icon n={b.icon} size={26} />{n > 1 && <em>{n}</em>}</li> })}</ul>
      <button className="btn main big" disabled={(s.f !== 'siap' && s.f !== 'geser') || (s.f === 'siap' && (left <= 0 || poor))} onPointerDown={e => { if (s.f === 'geser') { e.preventDefault(); go() } }} onClick={() => { if (s.f === 'siap') go() }} onKeyDown={e => { if (s.f === 'geser' && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); go() } }}>{s.f === 'geser' ? 'Capit!' : s.f !== 'siap' ? 'Tunggu...' : left <= 0 ? 'Besok lagi, ya' : poor ? 'Uangmu tidak cukup' : `Main, ${E.rupiah(L.CAPIT)}`}</button><small>Sisa {left} kali hari ini. Uangmu {E.rupiah(g!.money)}.</small></section></div>
    <button className="round aksi-out" onClick={exit} aria-label="Selesai bermain"><Icon n="close" /></button></div>
}
