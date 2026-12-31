import { addAfterEffect } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { pertunjukan, salam, semua, jalan } from '../acara'
import { play, rekamSuara } from '../audio'
import { vh, vw, isTouch } from '../rotate'
import { pilih, SHOTS, type Shot } from '../render/sinema'
import { stage } from '../render/stage'
import { useStore } from '../store'
import { Icon } from './bits'
import { Pad } from './Pad'
type Rasio = 'lebar' | 'tegak'
const LAMA = 60, UKUR: Record<Rasio, [number, number]> = { lebar: [1280, 544], tegak: [720, 1280] }, POSE: [string, string][] = [['wave', 'Dadah'], ['cheer', 'Sorak'], ['happy', 'Lompat'], ['present', 'Bentang tangan']]
const kotak = (r: Rasio) => { const W = vw(), H = vh(), a = UKUR[r][0] / UKUR[r][1], w = Math.min(W, H * a); return { w, h: w / a } }
const JENIS = ['video/mp4;codecs=avc1.42E01E,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'], jenis = () => (typeof MediaRecorder === 'undefined' || !HTMLCanvasElement.prototype.captureStream ? null : JENIS.find(t => MediaRecorder.isTypeSupported(t)) ?? null)
/** Everything the viewer of the film will see, drawn over the bare picture: soft dark edges and the title. */
function lukis(x: CanvasRenderingContext2D, src: HTMLCanvasElement, r: Rasio, teks: string) {
  const [W, H] = UKUR[r], b = kotak(r), k = src.width / vw(), w = b.w * k, h = b.h * k; x.drawImage(src, (src.width - w) / 2, (src.height - h) / 2, w, h, 0, 0, W, H)
  const g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.45, W / 2, H / 2, Math.hypot(W, H) * 0.56); g.addColorStop(0, 'rgba(15,10,30,0)'); g.addColorStop(1, 'rgba(15,10,30,.5)'); x.fillStyle = g; x.fillRect(0, 0, W, H)
  if (teks) { let s = r === 'lebar' ? 52 : 58; x.textAlign = 'center'; x.fillStyle = '#fff8e6'; x.shadowColor = 'rgba(20,12,40,.7)'; x.shadowBlur = 16; do { x.font = `600 ${s}px Fredoka, sans-serif`; s -= 3 } while (x.measureText(teks).width > W * 0.88 && s > 22); x.fillText(teks, W / 2, H * (r === 'lebar' ? 0.86 : 0.84)); x.shadowBlur = 0 }
  x.textAlign = 'right'; x.font = '600 20px Fredoka, sans-serif'; x.fillStyle = 'rgba(255,248,230,.75)'; x.fillText('Sosmed Life!', W - 22, H - 18)
}
export function Sinema() {
  const { g, open } = useStore(), st = stage!, acara = pertunjukan() ?? semua().find(x => jalan(x) && x.tempat === g!.place), [rasio, setRasio] = useState<Rasio>('lebar'), [shot, setShot] = useState<Shot | null>(null), [teks, setTeks] = useState(acara ? salam(acara) : ''), [tulis, setTulis] = useState(false), [rec, setRec] = useState<number | null>(null), [hasil, setHasil] = useState<{ url: string; blob: Blob; ext: string } | null>(null), [err, setErr] = useState(''), [, redraw] = useState(0)
  const kini = useRef({ rasio, teks }); kini.current = { rasio, teks }; const stop = useRef<(() => void) | null>(null), luar = !st.env.indoor, b = kotak(rasio), mime = jenis()
  useEffect(() => { st.rekam(true); const f = () => redraw(n => n + 1); addEventListener('resize', f); return () => { stop.current?.(); st.rekam(false); removeEventListener('resize', f) } }, []) // eslint-disable-line
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && !tulis) { if (hasil) setHasil(null); else close() } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }) // eslint-disable-line
  useEffect(() => () => { if (hasil) URL.revokeObjectURL(hasil.url) }, [hasil])
  const close = () => { play('close'); open(null) }, ambil = (s: Shot | null) => { play('tap'); setShot(s); if (st.film) pilih(st.film, s) }
  const mulai = () => {
    if (stop.current) { stop.current(); return } const src = document.querySelector<HTMLCanvasElement>('.world canvas'); if (!mime || !src) { setErr('Browser ini belum bisa merekam video. Coba Chrome atau Safari terbaru, atau pakai perekam layar HP-mu.'); return }
    const [W, H] = UKUR[rasio], c = document.createElement('canvas'), x = c.getContext('2d', { alpha: false })!, tetap = rasio; c.width = W; c.height = H; x.imageSmoothingQuality = 'high'; lukis(x, src, tetap, kini.current.teks)
    let off = () => { /* set below */ }; const suara = rekamSuara(), s = c.captureStream(30); suara?.stream.getAudioTracks().forEach(t => s.addTrack(t)); let m: MediaRecorder; try { m = new MediaRecorder(s, { mimeType: mime, videoBitsPerSecond: 7e6 }) } catch { suara?.lepas(); setErr('Rekaman belum bisa dimulai di browser ini.'); return }
    const l: Blob[] = [], t0 = performance.now(); m.ondataavailable = e => { if (e.data.size) l.push(e.data) }; off = addAfterEffect(() => { lukis(x, src, tetap, kini.current.teks) }); const jam = setInterval(() => { const d = (performance.now() - t0) / 1000; setRec(d); if (d >= LAMA) stop.current?.() }, 250)
    m.onstop = () => { off(); clearInterval(jam); suara?.lepas(); s.getTracks().forEach(t => t.stop()); setRec(null); const blob = new Blob(l, { type: mime.split(';')[0] }); if (blob.size > 2000) { setHasil({ url: URL.createObjectURL(blob), blob, ext: mime.includes('mp4') ? 'mp4' : 'webm' }); play('good') } else setErr('Rekamannya terlalu pendek. Coba lagi.') }
    stop.current = () => { stop.current = null; if (m.state !== 'inactive') m.stop() }; setErr(''); setRec(0); play('pick'); m.start(1000); if (st.film) { st.film.t = 0; if (st.film.auto) st.film.shot = 'siluet' }
  }
  const nama = `sosmed-life-${new Date().toISOString().slice(0, 10)}`, simpan = async () => { if (!hasil) return; const file = new File([hasil.blob], `${nama}.${hasil.ext}`, { type: hasil.blob.type }); if (isTouch() && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return } catch (e) { if ((e as Error).name === 'AbortError') return } } const a = document.createElement('a'); a.href = hasil.url; a.download = file.name; a.click() }
  const tarik = useRef<{ x: number; y: number } | null>(null)
  return <div className={`sin ${rec !== null ? 'rec' : ''}`} role="dialog" aria-label="Mode sinematik"><div className="sin-geser" onPointerDown={e => { tarik.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={e => { const q = tarik.current; if (!q || !st.film) return; st.film.yaw -= (e.clientX - q.x) * 0.006; st.film.tilt = Math.max(-0.5, Math.min(0.9, st.film.tilt + (e.clientY - q.y) * 0.004)); tarik.current = { x: e.clientX, y: e.clientY } }} onPointerUp={() => { tarik.current = null }} onPointerCancel={() => { tarik.current = null }} onWheel={e => { if (st.film) st.film.zoom = Math.max(0.5, Math.min(1.6, st.film.zoom * (1 + Math.sign(e.deltaY) * 0.06))) }} />
    <div className="sin-layar" style={{ width: b.w, height: b.h }}><i />{teks && <p style={{ fontSize: Math.min(b.h * (rasio === 'lebar' ? 0.1 : 0.05), (b.w * 1.5) / Math.max(8, teks.length)) }}>{teks}</p>}</div>
    <header><button className="cam-ic" onClick={close} aria-label="Tutup mode sinematik"><Icon n="close" /></button>{rec === null ? <><button className="sin-btn" onClick={() => { play('tap'); setRasio(rasio === 'lebar' ? 'tegak' : 'lebar') }}><Icon n="film" size={18} />{rasio === 'lebar' ? 'Layar lebar' : 'Tegak 9:16'}</button><button className="sin-btn" onClick={() => { play('tap'); setTulis(true) }}>Tulisan</button></> : <span className="cam-time sin-jam"><i />{Math.floor(rec)} dtk</span>}</header>
    <nav className="sin-shot" aria-label="Gerak kamera"><button aria-pressed={shot === null} onClick={() => ambil(null)}>Otomatis</button>{SHOTS.map(s => <button key={s.id} aria-pressed={shot === s.id} onClick={() => ambil(s.id)}>{s.name}</button>)}</nav>
    <aside className="sin-pose" aria-label="Gaya">{POSE.map(([a, n]) => <button key={a} onClick={() => { play('tap'); if (st.santai) st.cancel(); st.emote(a, 2.4, 'happy') }}>{n}</button>)}{luar && <><button onClick={() => { play('tap'); st.rest('selonjor') }}>Duduk</button><button onClick={() => { play('tap'); st.rest('rebah') }}>Rebahan</button></>}</aside>
    <button className="cam-shot sin-rec" onClick={mulai} aria-label={rec === null ? 'Mulai merekam' : 'Berhenti merekam'}><i /></button>{isTouch() && <div className="hud touch sin-pad"><Pad /></div>}
    {err && <p className="sin-err" role="alert">{err}<button onClick={() => setErr('')}>Oke</button></p>}
    {tulis && <div className="scrim" onPointerDown={e => { if (e.target === e.currentTarget) setTulis(false) }}><form className="sin-teks" onSubmit={e => { e.preventDefault(); setTulis(false) }}><h3>Tulisan di film</h3><input autoFocus value={teks} maxLength={44} placeholder="Kosongkan kalau tidak perlu" onChange={e => setTeks(e.target.value)} /><div>{acara && <button type="button" className="btn" onClick={() => setTeks(salam(acara))}>{salam(acara)}</button>}<button type="button" className="btn" onClick={() => setTeks('')}>Hapus</button><button className="btn main">Selesai</button></div></form></div>}
    {hasil && <div className="scrim"><section className="sin-hasil" role="dialog" aria-label="Hasil rekaman"><video src={hasil.url} controls autoPlay loop playsInline /><div><h3>Filmmu jadi</h3><p>Video ini hanya ada di layar ini. Simpan dulu sebelum ditutup.</p><button className="btn main" onClick={() => void simpan()}>Simpan atau bagikan</button><button className="btn" onClick={() => setHasil(null)}>Rekam lagi</button></div></section></div>}</div>
}
