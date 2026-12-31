import { useEffect } from 'react'
import { play } from '../audio'
import * as E from '../core/engine'
import * as W from '../core/wadai'
import { stage } from '../render/stage'
import { useStore } from '../store'
import { Icon, Sheet } from './bits'
import { closePanel } from './interactions'
/** Small drawings of the cakes, made for this game. */
const GAMBAR: Record<string, React.ReactNode> = {
  bingka: <>{[0, 60, 120, 180, 240, 300].map(a => <circle key={a} cx={32 + Math.cos((a * Math.PI) / 180) * 15} cy={32 + Math.sin((a * Math.PI) / 180) * 15} r="11" fill="#c9782c" />)}<circle cx="32" cy="32" r="19" fill="#e9ab52" /><circle cx="32" cy="32" r="8" fill="#b96f2b" /></>,
  lam: <>{[0, 1, 2, 3, 4, 5, 6].map(i => <rect key={i} x="12" y={16 + i * 5} width="40" height="5" fill={i % 2 ? '#8a4f2a' : '#f0c27a'} />)}</>,
  cincin: <>{[[24, 26], [40, 28], [32, 42]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="9" fill="none" stroke="#a9642e" strokeWidth="7" />)}</>,
  tatak: <><rect x="11" y="34" width="42" height="13" rx="2" fill="#e7cf8d" /><rect x="11" y="20" width="42" height="15" rx="3" fill="#fff" /><circle cx="23" cy="27" r="4" fill="#f0c35a" /><circle cx="40" cy="28" r="4" fill="#f0c35a" /></>,
  sarimuka: <><rect x="11" y="33" width="42" height="14" rx="2" fill="#fff4dc" /><rect x="11" y="19" width="42" height="15" rx="3" fill="#7fb35a" /></>,
  pais: <><path d="M8 34Q32 14 56 34 32 52 8 34" fill="#6d9c4c" /><path d="M10 34h44" stroke="#4f7a35" strokeWidth="2.5" /><path d="M22 25l4 18M42 25l-4 18" stroke="#c79468" strokeWidth="3" /></>,
  hintalu: <><path d="M10 28h44q-2 22-22 22T10 28" fill="#fff" stroke="#d9b48c" strokeWidth="2" /><ellipse cx="32" cy="28" rx="22" ry="7" fill="#c98a50" />{[[24, 27], [33, 25], [41, 28], [30, 30]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4.4" fill="#f3e6cf" />)}</>,
  eskelapa: <><path d="M19 16h26l-4 34H23z" fill="#fff" stroke="#d9b48c" strokeWidth="2" /><path d="M20 26h24l-3 24H23z" fill="#e0b070" /><rect x="25" y="28" width="7" height="7" rx="1.5" fill="#fff" opacity=".85" /><rect x="33" y="34" width="7" height="7" rx="1.5" fill="#fff" opacity=".85" /><path d="M36 28L42 8" stroke="#e58f8a" strokeWidth="3" /></>,
  untuk: <>{[[23, 38], [41, 38], [32, 25]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="11" fill="#d9964a" stroke="#b9742f" strokeWidth="2" />)}</>,
  ipau: <><rect x="11" y="22" width="42" height="26" rx="3" fill="#f3dfae" />{[28, 34, 40].map(y => <path key={y} d={`M11 ${y}h42`} stroke="#c98a50" strokeWidth="2.5" />)}<path d="M11 22q10 9 20 3t22 2v-5q-20-7-42 0" fill="#fff" /></>,
  kararaban: <><rect x="11" y="30" width="42" height="17" rx="3" fill="#a9642e" /><rect x="11" y="20" width="42" height="12" rx="3" fill="#fff7e6" /></> }
export const Kue = ({ id }: { id: string }) => <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">{GAMBAR[id]}</svg>
export function Pasar({ id }: { id: string }) {
  const { g, mut } = useStore(), l = W.LAPAK[id] ?? W.LAPAK.lapak1, hold = W.menahan(g!), n = W.WADAI.filter(w => W.sudah(g!, w.id)).length, open = W.buka(g!)
  const beli = (w: W.Wadai) => { let r: string | null = null; mut(x => { r = W.beli(x, w.id) }); if (!r) return; play('coin'); if (r === 'makan') { setTimeout(() => play('sruput'), 450); closePanel(); stage?.emote('eat', 2.4, 'happy') } }
  useEffect(() => { if (!open) closePanel() }, [open])
  return <Sheet title={`Lapak ${l.nama}`} wide onClose={closePanel} icon="moon"><p className="ps-sapa">"{l.sapa}"</p>{hold && <p className="ps-puasa">Kamu sedang puasa. Yang kamu beli disimpan dan dimakan saat berbuka, jam 18.00.</p>}
    <ul className="ps-list">{W.WADAI.filter(w => l.jual.includes(w.id)).map(w => { const poor = g!.money < w.cost, b = g!.stats['bekal:' + w.id] ?? 0; return <li key={w.id}><Kue id={w.id} /><div><h3>{w.name}{W.sudah(g!, w.id) && <small>Sudah dicicip</small>}</h3><p>{w.cerita}</p>{b > 0 && <p className="ps-bekal">{b} disimpan untuk berbuka</p>}</div><button className="btn main" disabled={poor} onClick={() => beli(w)}>{E.rupiah(w.cost)}</button></li> })}</ul><p className="soft">{n} dari {W.WADAI.length} wadai sudah kamu cicip. Lapak lain menjual yang berbeda.</p><Puasa /></Sheet>
}
export function Puasa() { const { g, mut } = useStore(), y = W.ikut(g!) === true; return <label className="ps-tick"><input type="checkbox" checked={y} onChange={() => { play('tap'); mut(x => { W.pilih(x, !y) }) }} />Aku ikut puasa (makan dan minum menunggu jam 18.00)</label> }
/** Asked once, on the first free moment of the month. */
export function TanyaPuasa() {
  const { mut } = useStore(), jawab = (y: boolean) => { play(y ? 'good' : 'tap'); mut(x => { W.pilih(x, y) }) }
  return <div className="scrim ac-scrim"><section className="ac-card ramadan" role="dialog" aria-modal="true" aria-labelledby="ps-t"><header><i><Icon n="moon" size={40} /></i><div><small>Ramadan di Kota Bahari</small><h2 id="ps-t">Karaktermu ikut puasa?</h2></div></header><div className="ac-body"><p>Kalau ikut, kamu tidak makan dan minum dari jam 04.30 sampai 18.00 waktu di dalam game. Kamu tidak cepat lapar, dan ada bonus suasana hati saat berbuka.</p><p>Tidak ikut juga tidak apa-apa. Pasar Wadai tetap terbuka untukmu, dan pilihan ini bisa diganti di lapaknya.</p></div><footer><button className="btn" onClick={() => jawab(false)}>Tidak ikut</button><button className="btn main" onClick={() => jawab(true)}>Ikut puasa</button></footer></section></div>
}
