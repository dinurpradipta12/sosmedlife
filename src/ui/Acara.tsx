import { useEffect, useState } from 'react'
import * as A from '../acara'
import { useAcara, type Acara } from '../acara'
import { play } from '../audio'
import * as E from '../core/engine'
import * as W from '../core/rintangan'
import { suasana } from '../core/tema'
import { ikut, MAGRIB } from '../core/wadai'
import * as N from '../net'
import { TanyaPuasa } from './Pasar'
import { stage } from '../render/stage'
import { busy, useStore } from '../store'
import { Icon } from './bits'
const IKON: Record<string, string> = { tahunbaru: 'star', imlek: 'sun', ramadan: 'moon', lebaran: 'heart', natal: 'tree', bebas: 'star' }
const datang = (x: Acara) => { const s = useStore.getState(); s.set({ menu: null, panel: null }); stage?.phone(false); if (s.g?.place !== x.tempat) stage?.berangkat(x.tempat) }
/** The invitation, the notice that it has begun, or the last call before the fireworks. */
function Undangan({ x, k, close }: { x: Acara; k: A.Kartu | 'lihat'; close: () => void }) {
  const on = A.jalan(x), here = useStore(s => s.g?.place === x.tempat), online = useStore(s => !!s.settings.whensOk), t = A.kini(), open = useStore(s => s.open)
  useEffect(() => { const f = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); close() } }; addEventListener('keydown', f, true); return () => removeEventListener('keydown', f, true) }) // eslint-disable-line
  return <div className="scrim ac-scrim"><section className={`ac-card ${x.jenis}`} role="dialog" aria-modal="true" aria-labelledby="ac-t"><header><i><Icon n={IKON[x.jenis] ?? 'star'} size={40} /></i><div><small>{k === 'api' ? 'Sebentar lagi mulai' : on ? 'Sedang berlangsung' : 'Undangan untukmu'}</small><h2 id="ac-t">{x.nama}</h2></div></header>
    <div className="ac-body"><p>{k === 'api' && x.f > t ? `Kembang apinya ${A.sisa(x.f - t)}. Jangan sampai ketinggalan!` : x.undangan}</p><dl><div><dt>Tempat</dt><dd>{A.tempatOf(x.tempat)}</dd></div><div><dt>{on ? 'Sampai' : 'Mulai'}</dt><dd>{A.kapan(on ? x.b : x.a)}</dd></div>{x.f > 0 && x.f + x.menit * 60e3 > t && <div><dt>Kembang api</dt><dd>{A.kapan(x.f)}</dd></div>}</dl>{!online && <button className="ac-link" onClick={() => { close(); open('phone', 'whensapp') }}><Icon n="social" size={20} />Nyalakan Whensapp online supaya ketemu pemain lain di sana</button>}{x.coba && <p className="ac-coba">Ini pratinjau, hanya terlihat di perangkat ini.</p>}</div>
    <footer><button className="btn" onClick={() => { play('close'); close() }}>{here ? 'Tutup' : 'Nanti dulu'}</button>{!here && <button className="btn main" autoFocus onClick={() => { play('open'); close(); datang(x) }}>{on ? 'Datang sekarang' : 'Lihat tempatnya'}</button>}</footer></section></div>
}
/** Everything about events that is not in the world itself. */
export function AcaraHost() {
  useAcara(s => s.detik); const { buka, langit } = useAcara(), s = useStore(), g = s.g!, free = !busy(s) && !s.menu && !langit && 'opening_done' in g.flags && !g.rewards?.length, t = A.kini(), [kartu, setKartu] = useState<{ x: Acara; k: A.Kartu } | null>(null)
  const siap = free && !kartu && !buka ? A.kartu() : null, tanda = siap ? siap.x.id + siap.k : ''; useEffect(() => { if (!tanda) return; const i = setTimeout(() => { const q = A.kartu(); if (!q) return; setKartu(q); A.surat(q.x); play('good') }, 1200); return () => clearTimeout(i) }, [tanda])
  const x = A.utama(t), look = buka ? A.semua(t).find(q => q.id === buka) : null, show = A.pertunjukan(t), here = !!show && show.tempat === g.place, d = show ? (show.f - t) / 1000 : 99, api = !!x && x.f > 0 && t < x.f + x.menit * 60e3
  useEffect(() => { if (!here || d > -20 || !langit) return; const k = 'nonton:' + show!.id; if (g.claimed[k]) return; s.mut(q => { q.claimed[k] = true; q.needs.mood = Math.min(100, q.needs.mood + 20); q.needs.social = Math.min(100, q.needs.social + 10); E.addXp(q, 15); E.toast(q, 'Kenangan indah. Suasana hati naik', 'good') }) }) // eslint-disable-line
  useEffect(() => { if (here && d > 0 && d < 10.5) play('tap') }, [here, Math.ceil(d)]) // eslint-disable-line
  // the drum at sunset
  const malam = suasana().pasar && E.hour(g.minutes) >= MAGRIB && E.hour(g.minutes) < MAGRIB + 1; useEffect(() => { if (!malam) return; const l = [0, 420, 840, 1150, 1400, 1600, 1760].map(ms => setTimeout(() => play('dug'), ms)); return () => l.forEach(clearTimeout) }, [malam])
  if (kartu) return <Undangan x={kartu.x} k={kartu.k} close={() => { A.catat(kartu.x.id, kartu.k); setKartu(null) }} />
  if (look) return <Undangan x={look} k="lihat" close={() => useAcara.setState({ buka: null })} />
  if (free && suasana().pasar && ikut(g) === null && !A.kartu()) return <TanyaPuasa />
  const film = () => { play('open'); stage?.tatap(false); s.open('sinema') }
  const quiet = !!(s.panel || s.talk || s.challenge || s.tidur || s.pindah || s.fade), woes = W.active(g).length > 0 || (g.stats.debt ?? 0) > 0
  return <>{here && d > 0 && d <= 10.2 && <div className="ac-hitung" key={Math.ceil(d)} aria-live="assertive">{Math.ceil(d)}</div>}{here && d <= 0 && d > -9 && s.panel !== 'sinema' && <div className="ac-salam" role="status">{A.salam(show!)}</div>}
    {here && !quiet && <div className={`ac-tonton ${langit ? '' : 'geser'}`}>{langit && <button className="btn" onClick={() => { play('good'); stage?.emote('cheer', 1.8, 'happy'); N.emote('cheer') }}><Icon n="star" size={20} />Sorak</button>}{d < -7 && <button className="btn rekam" onClick={film}><Icon n="film" size={20} />Bikin film</button>}<button className="btn main" onClick={() => { play('tap'); stage?.tatap(!langit) }}>{langit ? 'Berhenti menonton' : 'Lihat langit'}</button></div>}
    {!here && !quiet && !langit && x && A.jalan(x, t) && g.place === x.tempat && <div className="ac-tonton geser"><button className="btn" onClick={film}><Icon n="film" size={20} />Bikin film</button></div>}
    {x && !quiet && !langit && x.a - t < 24 * 36e5 && <button className={`ac-chip ${x.jenis} ${woes ? 'bawah' : ''}`} onClick={() => { play('open'); useAcara.setState({ buka: x.id }) }}><Icon n={IKON[x.jenis] ?? 'star'} size={20} /><b>{x.nama}</b><span>{x.coba ? 'Pratinjau' : ''} {api && A.jalan(x, t) ? (x.f > t ? `kembang api ${A.sisa(x.f - t)}` : 'kembang api menyala!') : A.jalan(x, t) ? `di ${A.tempatOf(x.tempat)}` : A.sisa(x.a - t)}</span></button>}{x?.coba && !langit && !quiet && <button className="ac-stop btn" onClick={A.selesaiCoba}>Akhiri pratinjau</button>}</>
}
