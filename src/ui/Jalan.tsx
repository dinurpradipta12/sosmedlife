/** Getting there: how to travel, waiting for the Ngojek, the ride itself, and the stars afterwards. Plus sitting down with a client who asked to meet. */
import { hujan } from '../core/cuaca'
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { mesin, play } from '../audio'
import { C } from '../core/content'
import * as E from '../core/engine'
import * as V from '../core/kendaraan'
import * as P from '../core/perjalanan'
import * as Tm from '../core/temu'
import { stage } from '../render/stage'
import { useStore } from '../store'
import { Icon } from './bits'
import { Shot } from './Shot'
const muat = () => import('../render/Jalan'), Scene = lazy(muat)
const nama = (id: string) => C.areas.find(a => a.id === id)?.name ?? C.environments[id]?.name ?? id, WAJAH: Record<string, string> = { udin: 'arga', santo: 'ujang', yanti: 'laras', darto: 'yusuf', rian: 'kevin' }
const Muka = ({ s }: { s: P.Sopir }) => <span className="jl-muka"><Shot size="face" pic={{ who: WAJAH[s.id], place: '#f9cfae', mood: 'happy' }} /></span>
/** One row per way of getting there. */
const Cara = ({ p, on }: { p: P.Pilihan; on: () => void }) => <button className="jl-cara" disabled={!!p.halang} onClick={on}><Icon n={p.icon} size={34} /><span><b>{p.nama}</b><small>{p.halang ?? p.ket}</small></span><em>{p.menit} menit<strong>{p.harga ? E.rupiah(p.harga) : 'Gratis'}</strong></em></button>
export function Perjalanan() { const j = useStore(s => s.jalan), kartu = useStore(s => s.kartu); return <>{j?.tahap === 'pilih' ? <Pilih /> : j ? <Naik key={j.ke + j.moda} /> : null}{kartu === 'nilai' && !j && <Nilai />}{kartu === 'temu' && !j && <Bertemu />}</> }
function Pilih() {
  const { g, jalan: j, set } = useStore(), list = P.pilihan(g!, j!.menit), close = () => { play('close'); set({ jalan: null }) }
  useEffect(() => { void muat(); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, []) // eslint-disable-line
  return <div className="jl-scrim" onPointerDown={e => { if (e.target === e.currentTarget) close() }}><section className="jl-kartu" role="dialog" aria-modal="true" aria-label="Pilih cara ke sana"><header><h2>Ke {nama(j!.ke)} naik apa?</h2><button className="round" onClick={close} aria-label="Batal pergi"><Icon n="close" /></button></header><div className="jl-list">{list.map(p => <Cara key={p.moda} p={p} on={() => stage?.berangkat(j!.ke, j!.menit, p.moda)} />)}</div></section></div>
}
/** From the order to the last metre. The scene is being built while the driver is on the way. */
function Naik() {
  const j = useStore(s => s.jalan)!, g = useStore(s => s.g)!, calm = useStore(s => s.settings.reduceMotion), fade = useStore(s => s.fade), set = useStore(s => s.set), pesan = j.tahap === 'pesan', s = j.sopir, lama = calm ? 3 : j.rupa === 'kaki' ? 4.6 : 5.6
  const [ready, setReady] = useState(false), [dapat, setDapat] = useState(false), [p, setP] = useState(0), t = useRef(0), mark = useRef(0), mulai = useRef(0), usai = useRef(false), siap = useRef(false), kata = useMemo(() => s && s.kata[(g.ngojek?.kali ?? 0) % s.kata.length], []) // eslint-disable-line
  const naskah = useMemo(() => ({ dari: E.areaOf(j.dari), ke: E.areaOf(j.ke), nama: nama(j.ke), rupa: j.rupa!, look: hujan(g) && g.gear?.punya.jas && (j.rupa === 'motor' || j.rupa === 'sepeda') ? { ...g.look, topColor: g.gear.punya.jas } : g.look, sopir: s, prop: j.moda?.startsWith('u:') ? V.jenis(g.garasi!.list.find(u => `u:${u.n}` === j.moda)!.id).prop : undefined, malam: E.hour(g.minutes) >= 18.3 || E.hour(g.minutes) < 5.5, hujan: hujan(g), calm, lama }), []) // eslint-disable-line
  const selesai = () => { if (usai.current) return; usai.current = true; if (stage) stage.scene.visible = true; set({ jalan: null, kartu: s ? 'nilai' : null }); play('tutup') }
  useEffect(() => { if (!pesan) return; const a = setTimeout(() => { setDapat(true); play('pick') }, 1100), at = performance.now(), b = setInterval(() => { const w = performance.now() - at; if ((w > 2700 && siap.current) || w > 9000) { clearInterval(b); stage?.naik() } }, 150); return () => { clearTimeout(a); clearInterval(b) } }, [pesan])
  useEffect(() => { if (pesan) return; mulai.current = performance.now(); const i = setInterval(() => { const w = performance.now() - mulai.current, st = useStore.getState(); if (w > 25000 || (!st.fade && w > 900 && ((w > 8000 && t.current === 0) || t.current >= lama))) selesai() }, 120); return () => clearInterval(i) }, [pesan]) // eslint-disable-line
  const jalan = !pesan && ready; useEffect(() => { if (!jalan) return; const off = mesin(j.rupa!); return off }, [jalan]) // eslint-disable-line
  useEffect(() => () => { if (stage) stage.scene.visible = true }, [])
  const lewati = () => { play('tap'); if (pesan) { stage?.naik(); return } t.current = lama; if (!useStore.getState().fade) selesai(); else { usai.current = true; if (stage) stage.scene.visible = true; set({ jalan: null, kartu: s ? 'nilai' : null }) } }
  const sisa = Math.max(1, Math.ceil((j.lama ?? j.menit) * (1 - p)))
  return <div className={`jl ${jalan ? 'on' : ''}`} role="dialog" aria-label={`Perjalanan ke ${nama(j.ke)}`}><Suspense fallback={null}><Scene naskah={naskah} run={jalan} onReady={() => { siap.current = true; setReady(true) }} onStep={dt => { t.current += dt; if (stage && !useStore.getState().fade) stage.scene.visible = t.current > lama - 0.5; if (t.current - mark.current > 0.12) { mark.current = t.current; setP(Math.min(useStore.getState().fade ? 0.96 : 1, t.current / lama)) } }} /></Suspense>
    {!pesan && !ready && <div className="jl-tunggu"><p>{nama(j.ke)}</p></div>}
    {pesan && <div className="jl-scrim"><section className="jl-kartu jl-pesan" aria-live="polite"><div className="jl-merek"><Icon n="helm" size={30} /><b>Ngojek</b></div>{dapat && s ? <><Muka s={s} /><h2>{s.nama}</h2><p className="jl-bin"><Icon n="star" size={18} />{s.nilai}</p><p>{j.moda === 'ngojek_mobil' ? P.mobilnya(s) : s.kendaraan}</p><strong>Sudah di depan. Yuk, naik!</strong></> : <><span className="jl-cari" aria-hidden="true"><i /><i /><Icon n="pin" size={34} /></span><h2>Mencari yang terdekat</h2><p>Ke {nama(j.ke)}, {E.rupiah(P.tarif(j.menit, j.moda === 'ngojek_mobil'))}</p></>}</section></div>}
    {jalan && <><div className="jl-rute"><b>{nama(E.areaOf(j.dari))}</b><i><s style={{ width: `${p * 100}%` }} /><u style={{ left: `${p * 100}%` }} /></i><b>{nama(j.ke)}</b><em>{p >= 1 ? 'Sampai' : `${sisa} mnt`}</em></div>{s && kata && p > 0.14 && p < 0.97 && <p className="jl-kata"><b>{s.nama}</b>{kata}</p>}</>}
    {(pesan || jalan) && <button className="btn jl-lewat" onClick={lewati}><Icon n="fast" size={18} />{pesan ? 'Langsung naik' : 'Lewati'}</button>}{fade && null}</div>
}
/** Small and out of the way: it leaves by itself. */
function Nilai() {
  const { g, mut, set } = useStore(), r = g!.ngojek?.riwayat[0], s = P.SOPIR.find(x => x.nama === r?.sopir), [b, setB] = useState(0), sibuk = useStore(q => !!(q.fade || q.panel || q.talk || q.reward || q.challenge)), tutup = () => set({ kartu: null })
  useEffect(() => { if (b || sibuk) return; const t = setTimeout(tutup, 12000); return () => clearTimeout(t) }, [b, sibuk]) // eslint-disable-line
  useEffect(() => { if (!r || r.bintang || !s) tutup() }, []) // eslint-disable-line
  if (!r || !s || sibuk) return null; const kirim = (tip: number) => { play(tip ? 'coin' : 'good'); mut(x => { P.nilai(x, b, tip) }); tutup() }
  return <aside className="jl-nilai" aria-label="Nilai perjalananmu"><Muka s={s} /><div>{b ? <><b>Tip buat {s.nama}?</b><div className="jl-tip">{P.TIP.map(t => <button key={t} className="btn" disabled={g!.money < t} onClick={() => kirim(t)}>{t ? E.rupiah(t) : 'Tidak dulu'}</button>)}</div></> : <><b>{s.pamit}</b><div className="jl-bintang">{[1, 2, 3, 4, 5].map(n => <button key={n} aria-label={`${n} bintang`} onClick={() => { play('bintang'); setB(n) }}><Icon n="star" size={28} /></button>)}</div></>}</div><button className="round" onClick={() => { play('close'); tutup() }} aria-label="Tutup"><Icon n="close" size={18} /></button></aside>
}
/** The client is at the table. */
function Bertemu() {
  const { g, mut, set } = useStore(), [t] = useState(() => g!.temu), [h, setH] = useState<ReturnType<typeof Tm.jawab>>(null), close = () => { play('close'); set({ kartu: null }) }
  useEffect(() => { if (!t) set({ kartu: null }) }, []) // eslint-disable-line
  if (!t) return null; const q = Tm.soal(t), l = Tm.telat(g!, t), siapa = ['vina', 'hendra', 'ratna', 'dion'][t.n % 4]
  return <div className="jl-scrim"><section className="jl-kartu jl-temu" role="dialog" aria-modal="true" aria-label={`Bertemu ${t.client}`}><div className="jl-meja"><Shot pic={{ who: siapa, pose: 'talk', mood: h && !h.v ? 'think' : 'happy', place: t.di }} /></div><div className="jl-isi"><h2>{t.client}</h2>{h ? <><p>{h.r}</p><p className="jl-honor"><Icon n="wallet" size={22} />{E.rupiah(h.uang)}{h.telat > 15 && <small>Dipotong karena telat {h.telat} menit</small>}</p><button className="btn main" onClick={close}>Selesai</button></> : <>{l > 15 && <p className="jl-telat">Dia melirik jam. Kamu telat {l} menit.</p>}<p>{q.t}</p>{q.o.map(o => <button key={o.i} className="btn" onClick={() => { const b: { r: ReturnType<typeof Tm.jawab> } = { r: null }; mut(x => { b.r = Tm.jawab(x, o.i) }); play(b.r?.v ? 'coin' : 'warn'); setH(b.r) }}>{o.t}</button>)}</>}</div></section></div>
}
/** The client has arrived and so have you. */
export function AjakTemu() { const t = useStore(s => s.g?.temu), siap = useStore(s => !!s.g && Tm.siap(s.g)), { mut, set } = useStore.getState(); return t && siap ? <button className="jl-ajak" onClick={() => { play('open'); mut(Tm.duduk); set({ kartu: 'temu' }) }}><Icon n="chat" size={24} /><span><b>{t.client} sudah di sini</b><small>Ketuk untuk menemui</small></span></button> : null }
/** The app on the phone. */
export function AppNgojek() {
  const g = useStore(s => s.g)!, [ke, setKe] = useState<string | null>(null), disini = E.areaOf(g.place), tuju = [...(disini === 'gang' ? [] : [{ id: 'room', name: 'Pulang ke rumah', minutes: 15, icon: 'home' }]), ...C.areas.filter(a => !a.soon && a.id !== disini && E.areaOpen(g, a.id))], a = tuju.find(x => x.id === ke)
  if (a) return <div className="kosapp one"><button className="link" onClick={() => { play('tap'); setKe(null) }}><Icon n="back" size={18} />Ganti tujuan</button><h3>{a.name}</h3><div className="jl-list">{P.pilihan(g, a.minutes).filter(p => p.moda.startsWith('ngojek')).map(p => <Cara key={p.moda} p={p} on={() => stage?.berangkat(a.id, a.minutes, p.moda)} />)}</div><p className="soft">Saldomu {E.rupiah(g.money)}. Bayarnya dari saldo saat berangkat.</p></div>
  return <div className="kosapp"><div className="jl-merek"><Icon n="helm" size={34} /><b>Mau ke mana?</b></div><div className="jl-list">{tuju.map(x => <button key={x.id} className="jl-cara" onClick={() => { play('tap'); setKe(x.id) }}><Icon n={x.icon} size={34} /><span><b>{x.name}</b><small>Mulai {E.rupiah(P.tarif(x.minutes, false))}</small></span><Icon n="next" size={20} /></button>)}</div>
    {g.ngojek && g.ngojek.riwayat.length > 0 && <><h3>Perjalanan terakhir</h3><ul className="rows">{g.ngojek.riwayat.slice(0, 6).map((r, i) => <li key={i}><span>{nama(r.ke)}<small>{r.sopir}, hari {E.day(r.at)}{r.bintang ? `, ${r.bintang} bintang` : ''}</small></span><b>{E.rupiah(r.harga)}</b></li>)}</ul></>}</div>
}
