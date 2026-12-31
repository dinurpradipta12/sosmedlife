/** Odd jobs on screen: serving customers at a counter, and the delivery round through the alley. */
import { useEffect, useRef, useState } from 'react'
import { play } from '../audio'
import { C } from '../core/content'
import * as E from '../core/engine'
import * as K from '../core/sampingan'
import type { Look } from '../core/schema'
import { akhiri, PAKET, target, tutup, useKurir } from '../kurir'
import { useStore } from '../store'
import { Icon } from './bits'
import { Muka } from './Whensapp'
const WAKTU = 50, ORANG = ['Dimas', 'Putri', 'Reza', 'Ayu', 'Bayu', 'Citra', 'Fajar', 'Gita', 'Hasan', 'Intan', 'Joni', 'mila', 'yusuf', 'vina', 'maya']
interface Tamu { id: number; who: string; want: string[]; got: number[]; left: number; full: number }
const nama = (id: string) => C.npcs.find(n => n.id === id)?.name ?? id
export function Shift() {
  const { challenge, g, mut, set } = useStore(), k = challenge!.id.slice(6) as K.Kerja, j = K.KERJA[k], [at, setAt] = useState<'siap' | 'main' | 'hasil'>('siap'), [out, setOut] = useState({ n: 0, pay: 0 }), exit = () => { play('close'); set({ challenge: null }) }, why = K.alasan(g!, k)
  const done = (n: number) => { let pay = 0; mut(x => { pay = K.selesai(x, k, n) }); setOut({ n, pay }); setAt('hasil'); play(pay ? 'coin' : 'stamp') }
  return <div className={`aksi aksi-${at} shift`} role="dialog" aria-modal="true" aria-label={j.title}>{at === 'main' ? <><Meja goods={j.goods} done={done} /><button className="round aksi-out" onClick={exit} aria-label="Berhenti, tanpa upah"><Icon n="close" /></button></>
    : <section className="aksi-card"><i className="aksi-ico"><Icon n={j.icon} size={54} /></i>{at === 'siap' ? <div><h2>{j.title}</h2><p>{j.intro}</p><p><b>Cara kerja.</b> {j.how}</p><p className="soft">{Math.round(j.mins / 6) / 10} jam, energi -{j.energy}. Upah {E.rupiah(j.min)} sampai {E.rupiah(j.max)}.</p>{why && <p className="aksi-tired">{why}.</p>}<span className="aksi-btns"><button className="btn" onClick={exit}>Kembali</button><button className="btn main" autoFocus disabled={!!why} onClick={() => { play('open'); setAt('main') }}>Mulai</button></span></div>
      : <div><h2>{out.n ? `${out.n} orang terlayani` : 'Belum ada yang terlayani'}</h2><p>{out.n >= 8 ? `${j.boss}: "Cepat banget! Besok datang lagi, ya."` : out.n >= 4 ? `${j.boss}: "Lumayan, makasih sudah bantu."` : `${j.boss}: "Tidak apa-apa, namanya juga belajar."`}</p>{out.pay > 0 && <p className="aksi-rec"><Icon n="wallet" size={22} />+{E.rupiah(out.pay)}</p>}<span className="aksi-btns"><button className="btn main" onClick={exit}>Selesai</button></span></div>}</section>}</div>
}
/** Three people in line at most. Tap goods for whoever needs them first. */
function Meja({ goods, done }: { goods: K.Barang[]; done: (n: number) => void }) {
  const st = useRef({ t: WAKTU, n: 0, id: 0, gap: 0.2, line: [] as Tamu[], end: false }), [, draw] = useState(0), [bad, setBad] = useState(''), [yes, setYes] = useState(0), fin = useRef(done); fin.current = done
  useEffect(() => { let last = performance.now(); const t = setInterval(() => { const s = st.current, now = performance.now(), dt = Math.min(0.5, (now - last) / 1000); last = now; if (s.end || document.hidden) return; s.t -= dt; s.gap -= dt
    for (const p of s.line) p.left -= dt; const gone = s.line.filter(p => p.left <= 0); if (gone.length) { s.line = s.line.filter(p => p.left > 0); play('warn') }
    if (s.line.length < 3 && s.gap <= 0) { const n = 1 + Math.floor(Math.random() * Math.min(3, 1.6 + s.n / 4)), want = [...Array(n)].map(() => goods[Math.floor(Math.random() * goods.length)].id), full = Math.max(7, 9 + n * 2.6 - s.n * 0.25), free = ORANG.filter(o => !s.line.some(l => l.who === o)); s.line = [...s.line, { id: s.id++, who: free[Math.floor(Math.random() * free.length)], want, got: [], left: full, full }]; s.gap = Math.max(0.8, 3 - s.n * 0.14); play('pick') }
    if (s.t <= 0) { s.end = true; fin.current(s.n) } draw(x => x + 1) }, 100); return () => clearInterval(t) }, []) // eslint-disable-line
  const s = st.current, tap = (id: string) => { if (s.end) return; const p = s.line.find(q => q.want.some((w, i) => w === id && !q.got.includes(i))); if (!p) { play('warn'); setBad(id); setTimeout(() => setBad(''), 260); s.t -= 1.5; return } p.got.push(p.want.findIndex((w, i) => w === id && !p.got.includes(i))); play('tap'); if (p.got.length === p.want.length) { s.n++; s.line = s.line.filter(q => q !== p); play('coin'); setYes(x => x + 1) } draw(x => x + 1) }
  return <div className="sh-room"><div className="aksi-top"><b className="aksi-place">{s.n} terlayani</b><div className="aksi-time"><i style={{ width: `${Math.max(0, s.t / WAKTU) * 100}%` }} /></div><span>{Math.max(0, Math.ceil(s.t))}</span></div>
    <div className="sh-line">{s.line.map(p => <article key={p.id} className={p.left < p.full * 0.3 ? 'mad' : ''}><div className="sh-want">{p.want.map((w, i) => { const b = goods.find(x => x.id === w)!; return <i key={i} className={p.got.includes(i) ? 'ok' : ''} aria-label={b.name}><Icon n={'b_' + b.id} size={34} /></i> })}</div><Muka look={(C.looks[p.who] ?? C.npcs.find(n => n.id === p.who)?.look) as Look} name={nama(p.who)} s={92} /><b>{nama(p.who)}</b><span><i style={{ width: `${(p.left / p.full) * 100}%` }} /></span></article>)}</div>
    {yes > 0 && <em key={yes} className="sh-yes">Makasih!</em>}
    <div className="sh-rak">{goods.map(b => <button key={b.id} className={bad === b.id ? 'bad' : ''} onPointerDown={e => { e.preventDefault(); tap(b.id) }} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tap(b.id) } }}><i><Icon n={'b_' + b.id} size={44} /></i>{b.name}</button>)}</div></div>
}
/** The strip at the top during a delivery round, and the pay slip after it. */
export function Kurir() {
  const { stops, done, left, hasil } = useKurir(), busy = useStore(s => !!(s.panel || s.challenge || s.talk || s.fade)); if (!stops.length) return null
  if (hasil) return <div className="aksi kurir-end"><section className="aksi-card"><i className="aksi-ico"><Icon n="bike" size={54} /></i><div><h2>{hasil.n} dari {PAKET} paket sampai</h2><p>{hasil.n === PAKET ? 'Raka: "Semua beres! Kamu hafal gang ini, ya."' : hasil.n ? 'Raka: "Sisanya biar aku antar. Makasih!"' : 'Raka: "Lho, paketnya masih di sini semua?"'}</p>{hasil.pay > 0 && <p className="aksi-rec"><Icon n="wallet" size={22} />+{E.rupiah(hasil.pay)}</p>}<span className="aksi-btns"><button className="btn main" autoFocus onClick={() => { play('tap'); tutup() }}>Selesai</button></span></div></section></div>
  if (busy) return null
  return <div className="wsa-janji kurir" role="status"><Icon n="bike" size={24} /><span><b>Antar ke {target()?.name}</b><small>Paket {done + 1} dari {PAKET}, {Math.ceil(left)} detik lagi</small></span><button className="round" aria-label="Berhenti mengantar" onClick={() => akhiri(done > 0)}><Icon n="close" size={18} /></button></div>
}
