/** Going outside: the weather and its forecast, what you carry and ride, and the buttons and score while rolling. */
import { useEffect } from 'react'
import { play } from '../audio'
import * as Cu from '../core/cuaca'
import { C } from '../core/content'
import * as E from '../core/engine'
import * as G from '../core/gear'
import { TRIK } from '../core/luncur'
import { useLuncur } from '../render/luncur'
import { stage } from '../render/stage'
import { isTouch } from '../rotate'
import { useStore } from '../store'
import { Icon, Sheet } from './bits'
import { closePanel } from './interactions'
const malam = (jam: number) => jam >= 19 || jam < 5
export const ikonCuaca = (w: string, jam = 12) => (w === 'clear' ? (malam(jam) ? 'moon' : 'sun') : w === 'rain' ? 'hujan' : w)
/** Beside the clock: what the sky is doing. */
export function CuacaKecil() { const g = useStore(s => s.g)!, open = useStore(s => s.open), w = g.weather as Cu.Cuaca, n = Cu.NAMA[w] ?? Cu.NAMA.clear; return <button className={`cuaca-btn ${w}`} onClick={() => { play('open'); open('cuaca') }} aria-label={`Cuaca: ${n.nama}. Lihat prakiraan`}><Icon n={ikonCuaca(w, E.hour(g.minutes))} size={26} /><span>{n.nama}</span></button> }
export function PanelCuaca() {
  const g = useStore(s => s.g)!, mut = useStore(s => s.mut), open = useStore(s => s.open), w = g.weather as Cu.Cuaca, n = Cu.NAMA[w] ?? Cu.NAMA.clear, l = Cu.prakiraan(g, 8), ada = G.punya(g, 'payung'), buka = Cu.berpayung(g), hari = E.day(g.minutes), nanti = l.slice(1).find(x => x.w === 'rain' || x.w === 'lebat')
  return <Sheet title="Cuaca" wide onClose={closePanel} icon={ikonCuaca(w, E.hour(g.minutes))}><div className={`cu-kini ${w}`}><Icon n={ikonCuaca(w, E.hour(g.minutes))} size={70} /><div><h3>{n.nama}</h3><p>{n.ket}</p>{Cu.kuyup(g) ? <p><b>Bajumu basah kuyup.</b> Masuk ke dalam ruangan supaya kering.</p> : (g.basah ?? 0) > 5 && <p>Bajumu mulai basah, {Math.round(g.basah!)}%.</p>}</div></div>
    <ul className="cu-nanti">{l.map((x, i) => <li key={i} className={x.kini ? 'kini' : ''}><small>{x.kini ? 'Sekarang' : x.hari === hari ? x.waktu : x.hari === hari + 1 ? `Besok ${x.waktu.toLowerCase()}` : 'Lusa'}</small><Icon n={ikonCuaca(x.w, x.jam)} size={34} /><b>{Cu.NAMA[x.w].nama}</b><small>jam {String(x.jam).padStart(2, '0')}</small></li>)}</ul>
    <div className="cu-payung"><GAlat id="payung" c={g.gear?.punya.payung ?? '#cfc6c2'} s={56} /><span><b>{ada ? (buka ? 'Payungmu siap' : 'Payungmu ditutup') : 'Kamu belum punya payung'}</b><small>{ada ? (buka ? 'Terbuka sendiri waktu hujan' : 'Kamu akan kehujanan') : `${nanti ? 'Sebentar lagi hujan. ' : ''}Beli di toko Raka di gang, ${E.rupiah(G.alat('payung').harga)}`}</small></span>{ada ? <button className="btn" onClick={() => { play('kain'); mut(x => G.ganti(x, 'payung')) }}>{buka ? 'Tutup' : 'Pakai lagi'}</button> : <button className="btn" onClick={() => { play('tap'); open('peta', 'gang') }}>Ke toko</button>}</div></Sheet>
}
/** Drawings of the gear, in the colour the player picked. */
export function GAlat({ id, c, s = 84 }: { id: G.Alat; c: string; s?: number }) {
  const L = '#5b4038', o = { stroke: L, strokeWidth: 2.4, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }, W = '#fffaf0', roda = (x: number, y: number, r = 5) => <g key={x}><circle cx={x} cy={y} r={r} fill={W} {...o} /><circle cx={x} cy={y} r={r / 3} fill={L} /></g>
  const d: Record<G.Alat, React.ReactNode> = {
    payung: <><path d="M40 12v48q0 8 7 8t7-7" fill="none" {...o} strokeWidth={4} /><path d="M8 40Q10 12 40 11q30 1 32 29-6-6-11 0-5-6-10 0-5-6-11 0-6-6-11 0-5-6-10 0-5-6-11 0" fill={c} {...o} /><path d="M29 40Q29 19 40 11q11 8 11 29-5-6-11 0-6-6-11 0" fill={W} {...o} /></>,
    jas: <><path d="M26 22q2-14 14-14t14 14l12 12-7 9-6-4v31H27V39l-6 4-7-9z" fill={c} {...o} /><path d="M31 23q0-9 9-9t9 9q-9 7-18 0" fill={W} {...o} /><path d="M40 28v41" {...o} />{[36, 47, 58].map(y => <circle key={y} cx="45" cy={y} r="2" fill={W} />)}<path d="M17 62q-4 6 0 8 4-2 0-8M64 56q-4 6 0 8 4-2 0-8" fill="#8fc4e0" /></>,
    papan: <><path d="M6 32q-1-7 7-5l9 5h36l9-5q8-2 7 5-2 9-14 9H20Q8 41 6 32" fill={c} {...o} /><path d="M24 36h32" stroke={W} strokeWidth="3" strokeLinecap="round" /><path d="M23 41v6M57 41v6" {...o} />{roda(23, 52, 7)}{roda(57, 52, 7)}</>,
    roda: <><path d="M24 12h20v20q4 6 16 7 9 2 8 15H20V16q0-4 4-4" fill={c} {...o} /><path d="M24 20h20M30 28h14M34 35h10" stroke={W} strokeWidth="3" strokeLinecap="round" /><path d="M18 54h52" {...o} strokeWidth={5} />{[26, 38, 50, 62].map(x => roda(x, 62, 6))}</>,
    helm: <><path d="M10 46Q9 14 40 13t31 31l-2 6H12z" fill={c} {...o} /><path d="M8 48q32 10 65-1" fill="none" {...o} strokeWidth={5} />{[26, 40, 54].map((x, i) => <path key={x} d={`M${x} ${i === 1 ? 22 : 27}v10`} stroke={L} strokeWidth="5" strokeLinecap="round" />)}<path d="M17 52q4 16 17 17M60 51q-4 13-17 18" fill="none" {...o} /></>,
    deker: <>{[24, 56].map(x => <g key={x}><path d={`M${x - 13} 20q13-7 26 0v36q-13 9-26 0z`} fill="#5d566c" {...o} /><ellipse cx={x} cy="38" rx="10" ry="12" fill={c} {...o} /><path d={`M${x - 4} 32q4-4 8 0`} fill="none" stroke={W} strokeWidth="2.6" strokeLinecap="round" /></g>)}</> }
  return <svg viewBox="0 0 80 80" width={s} height={s} aria-hidden="true">{d[id]}</svg>
}
/** What is owned, what can be bought here, and its colour. */
export function PanelGear({ toko }: { toko: boolean }) {
  const g = useStore(s => s.g)!, mut = useStore(s => s.mut), open = useStore(s => s.open), luar = !C.environments[g.place]?.indoor
  return <Sheet title={toko ? 'Payung dan perlengkapan main' : 'Barang bawaanmu'} wide onClose={closePanel} icon="skate">{toko ? <p className="soft">Uangmu {E.rupiah(g.money)}.</p> : <p className="soft">Yang belum kamu punya dijual di toko Raka dan di Arunika Skatepark.</p>}
    <ul className="gr-list">{G.ALAT.map(a => { const w = g.gear?.punya[a.id], on = G.dipakai(g, a.id), roda = a.id === 'papan' || a.id === 'roda'; return <li key={a.id} className={w ? 'punya' : ''}><GAlat id={a.id} c={w ?? G.WARNA[G.ALAT.indexOf(a) % 5]} /><div><b>{a.nama}</b><small>{a.ket}</small>{w ? <><span className="gr-warna" role="group" aria-label={`Warna ${a.nama.toLowerCase()}`}>{G.WARNA.map(c => <button key={c} style={{ background: c }} aria-pressed={w === c} aria-label={`Warna ${G.WARNA.indexOf(c) + 1}`} onClick={() => { play('pick'); mut(x => G.warnai(x, a.id, c)) }} />)}</span>{a.id !== 'jas' && <button className={`btn ${on ? 'main' : ''}`} aria-pressed={on} onClick={() => { play('tap'); mut(x => G.ganti(x, a.id)) }}>{roda ? (on ? 'Dibawa' : 'Bawa yang ini') : on ? 'Dipakai' : 'Dilepas'}</button>}</> : toko ? <button className="btn main" disabled={g.money < a.harga} onClick={() => { let ok = false; mut(x => { ok = G.beli(x, a.id, G.WARNA[G.ALAT.indexOf(a) % 5]) }); play(ok ? 'coin' : 'warn') }}>Beli {E.rupiah(a.harga)}</button> : <em>{E.rupiah(a.harga)}</em>}</div></li> })}</ul>
    {G.jenis(g) ? luar && <div className="gr-main"><button className="btn main" onClick={() => { closePanel(); setTimeout(() => stage?.roda.naik(), 60) }}>{G.jenis(g) === 'papan' ? 'Naik skateboard sekarang' : 'Pakai sepatu roda sekarang'}</button></div> : !toko && <div className="gr-main"><button className="btn main" onClick={() => { play('tap'); open('peta', 'skatepark') }}>Ke skatepark</button></div>}</Sheet>
}
export function PanelTantangan() {
  const g = useStore(s => s.g)!, l = G.tantangan(g), s = G.lihat(g), nama = [...Object.values(TRIK.papan), ...Object.values(TRIK.roda)].filter((t, i, a) => a.findIndex(x => x.nama === t.nama) === i), bisa = nama.filter(t => s.trik[t.nama]).length
  return <Sheet title="Papan tantangan" wide onClose={closePanel} icon="trophy"><ul className="tt-list">{l.map(t => <li key={t.id} className={t.beres ? 'beres' : ''}><Icon n={t.beres ? 'check' : 'flag'} size={28} /><span><b>{t.t}</b><i><s style={{ width: `${(t.ada / t.butuh) * 100}%` }} /></i></span><small>{t.beres ? 'Beres' : `${t.ada} dari ${t.butuh}`}</small></li>)}</ul><p className="soft">Tiap tantangan Rp10.000 dan 6 XP, berganti tiap hari. Rekor sesi 75 detikmu {s.rekor.toLocaleString('id-ID')} poin.</p><h3>Trik yang sudah kamu daratkan, {bisa} dari {nama.length}</h3><ul className="tt-trik">{nama.map(t => <li key={t.nama} className={s.trik[t.nama] ? 'bisa' : ''}>{t.nama}<small>{s.trik[t.nama] ? `${s.trik[t.nama]} kali` : `${t.poin} poin`}</small></li>)}</ul></Sheet>
}
/** One tap from walking to rolling, when there is something to roll on. */
export function NaikRoda() {
  const g = useStore(s => s.g)!, open = useStore(s => s.open), on = useLuncur(s => s.on), j = G.jenis(g); if (on || C.environments[g.place]?.indoor || g.place === 'lahan') return null
  if (!j && g.place !== 'skatepark') return null; return <div className="tata naik-roda"><button onClick={() => { if (j) { if (!stage?.roda.naik()) play('warn') } else { play('open'); open('gear') } }}><Icon n="skate" size={24} />{j === 'papan' ? 'Skateboard' : j === 'roda' ? 'Sepatu roda' : 'Perlengkapan'}</button>{j && <button className="gr-atur" aria-label="Atur perlengkapan" onClick={() => { play('open'); open('gear') }}><Icon n="gear" size={20} /></button>}</div>
}
/** While rolling: jump, trick, get off, and in the park the score. */
export function RodaHud() {
  const s = useLuncur(), g = useStore(x => x.g)!, park = g.place === 'skatepark', touch = isTouch(); useEffect(() => { if (!s.hasil) return; const t = setTimeout(() => useLuncur.setState({ hasil: null }), 7000); return () => clearTimeout(t) }, [s.hasil]); if (!s.on) return null
  const akhir = s.kombo.slice(-4)
  return <div className="lc" role="group" aria-label="Kendali papan">{park && <div className="lc-skor" role="status">{s.hasil ? <><b>{s.hasil.skor.toLocaleString('id-ID')} poin</b><span>{s.hasil.rekor ? 'Rekor barumu!' : `Rekormu ${G.lihat(g).rekor.toLocaleString('id-ID')}`}</span></> : <>{s.sesi !== null ? <><b>{s.skor.toLocaleString('id-ID')}</b><span className={s.sesi < 11 ? 'mepet' : ''}>{s.sesi} detik lagi</span></> : <button className="btn main" onClick={() => stage?.roda.mulai()}>Mulai sesi 75 detik</button>}{akhir.length > 0 && <em key={s.kombo.length}>{akhir.join(' + ')}<strong>{s.poin} x {s.kali}</strong></em>}</>}</div>}
    <button className="lc-lompat" aria-label="Lompat" onPointerDown={e => { e.preventDefault(); stage?.roda.lompat() }}><Icon n="up" size={34} /><span>Lompat{!touch && <kbd>Spasi</kbd>}</span></button><button className={`lc-trik ${s.udara ? 'siap' : ''}`} aria-label="Trik" onPointerDown={e => { e.preventDefault(); stage?.roda.trik() }}><Icon n="star" size={30} /><span>Trik{!touch && <kbd>J</kbd>}</span></button><button className="lc-turun" onClick={() => { play('tap'); stage?.roda.turun() }}><Icon n="lari" size={22} />Turun</button></div>
}
