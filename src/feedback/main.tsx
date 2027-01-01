import '@fontsource-variable/nunito'
import '@fontsource/fredoka/500.css'
import '@fontsource/fredoka/600.css'
import '../statistik/statistik.css'
import './feedback.css'
import { useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Chase } from '../ui/Chase'
import { FormMasukan } from '../ui/FormMasukan'
import { Icon } from '../ui/icons'
interface Isi { id: number; at: number; name: string; email: string; rating: number; body: string; dev: string; level: number; gday: number; asal: string }
interface Kotak { nilai: { k: number; n: number }[]; list: Isi[] }
const num = (n: number, d = 0) => n.toLocaleString('id-ID', { maximumFractionDigits: d, minimumFractionDigits: d }), ASAL: Record<string, string> = { popup: 'popup di game', game: 'tombol di game', halaman: 'halaman ini' }
const Bintang = ({ n, s = 20 }: { n: number; s?: number }) => <span className="bt" role="img" aria-label={`${n} dari 5 bintang`}>{[1, 2, 3, 4, 5].map(i => <Icon key={i} n="star" size={s} fill={i <= n} />)}</span>
/** Anyone may write. */
function Tulis({ owner }: { owner: () => void }) {
  const [done, setDone] = useState(false)
  return <main className="gate fb"><Chase line={false} /><section><h1>{done ? 'Terima kasih!' : 'Gimana rasanya main Sosmed Life!?'}</h1>{done ? <><p>Masukanmu sudah sampai dan akan dibaca satu per satu.</p><a className="btn main" href="/">Ke game</a></> : <FormMasukan asal="halaman" sent={() => setDone(true)} lewat={<a className="btn" href="/">Ke game</a>} />}</section><button className="pemilik" onClick={owner}>Masuk sebagai pemilik</button></main>
}
function Kode({ ok, back }: { ok: () => void; back: () => void }) {
  const [code, setCode] = useState(''), [err, setErr] = useState(''), [wait, setWait] = useState(false)
  return <main className="gate"><Chase line={false} /><form onSubmit={e => { e.preventDefault(); setWait(true); setErr(''); void fetch('/api/stats/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code }) }).then(r => { if (r.ok) ok(); else setErr(r.status === 401 ? 'Kodenya belum cocok. Cek lagi hurufnya.' : 'Server belum bisa dihubungi. Coba sebentar lagi.') }, () => setErr('Tidak ada sambungan internet.')).finally(() => setWait(false)) }}><h1>Kotak masuk feedback</h1><label htmlFor="kode">Kode akses, sama dengan statistik</label><input id="kode" type="password" autoComplete="current-password" value={code} onChange={e => setCode(e.target.value)} autoFocus /><button className="btn main" disabled={wait || code.trim().length < 8}>{wait ? 'Memeriksa...' : 'Buka kotak masuk'}</button><p role="alert">{err}</p></form><button className="pemilik" onClick={back}>Kembali menulis feedback</button></main>
}
function Masuk({ k, star, pick, more, drop, out, bad }: { k: Kotak; star: number; pick: (n: number) => void; more: (() => void) | null; drop: (id: number) => void; out: () => void; bad: boolean }) {
  const of = (i: number) => k.nilai.find(x => x.k === i)?.n ?? 0, all = k.nilai.reduce((a, x) => a + x.n, 0), avg = all ? k.nilai.reduce((a, x) => a + x.k * x.n, 0) / all : 0, [ask, setAsk] = useState(0)
  return <><header className="top"><div className="top-in"><div><h1>Feedback pemain</h1><nav aria-label="Saring bintang">{[0, 5, 4, 3, 2, 1].map(i => <button key={i} aria-pressed={star === i} onClick={() => pick(i)}>{i ? `${i} bintang` : 'Semua'}</button>)}</nav></div><Chase line={false} /></div></header>
    <main><section className="fb-nilai"><div><b>{all ? num(avg, 1) : '-'}</b><Bintang n={Math.round(avg)} s={26} /><span>{num(all)} feedback</span></div><ul>{[5, 4, 3, 2, 1].map(i => <li key={i}><span>{i}</span><div><i style={{ width: `${all ? (of(i) / all) * 100 : 0}%` }} /></div><b>{num(of(i))}</b></li>)}</ul></section>
      {bad && <p className="warn">Data terbaru belum bisa diambil. Kalau ini terjadi sepanjang hari, kuota harian server mungkin habis dan normal lagi jam 08.00 WITA.</p>}
      {k.list.length ? <div className="fb-list">{k.list.map(x => <article key={x.id} className="note"><header><Bintang n={x.rating} /><time>{new Date(x.at).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</time></header><p className={x.body ? '' : 'none'}>{x.body || 'Hanya memberi bintang.'}</p><footer><div><b>{x.name || 'Tanpa nama'}</b>{x.email && <a href={`mailto:${encodeURIComponent(x.email).replace('%40', '@')}?subject=${encodeURIComponent('Feedback Sosmed Life!')}`}>{x.email}</a>}<small>{x.dev}{x.level ? `, level ${x.level}, hari ${x.gday}` : ''}, dari {ASAL[x.asal] ?? 'game'}</small></div>{ask === x.id ? <span><button className="btn" onClick={() => setAsk(0)}>Batal</button><button className="btn main" onClick={() => { setAsk(0); drop(x.id) }}>Ya, hapus</button></span> : <button className="btn" onClick={() => setAsk(x.id)}>Hapus</button>}</footer></article>)}</div> : <p className="none">{star ? 'Belum ada feedback dengan bintang ini.' : 'Belum ada feedback. Popup rating muncul setelah pemain bermain sekitar 12 menit.'}</p>}
      {more && <button className="btn" onClick={more}>Tampilkan yang lebih lama</button>}
      <footer><span>Hanya kamu yang bisa membuka daftar ini.</span><a className="btn" href="/statistik">Statistik</a><a className="btn" href="/">Ke game</a><button className="btn" onClick={out}>Keluar</button></footer></main></>
}
function App() {
  const [k, setK] = useState<Kotak | null>(null), [at, setAt] = useState<'cek' | 'tulis' | 'kode'>('cek'), [star, setStar] = useState(0), [bad, setBad] = useState(false), [more, setMore] = useState(false)
  const get = useCallback(async (n: number, before = 0) => { try { const r = await fetch(`/api/masukan?bintang=${n}&sebelum=${before}`, { cache: 'no-store' }); if (r.status === 401) { setK(null); setAt(a => (a === 'kode' ? a : 'tulis')); return } if (!r.ok) throw new Error(); const d = (await r.json()) as Kotak; setMore(d.list.length === 50); setBad(false); setK(o => (before && o ? { ...d, list: [...o.list, ...d.list] } : d)) } catch { setBad(true); setAt(a => (a === 'cek' ? 'tulis' : a)) } }, [])
  useEffect(() => { void get(0) }, [get])
  if (k) return <Masuk k={k} star={star} bad={bad} pick={n => { setStar(n); void get(n) }} more={more ? () => void get(star, k.list.at(-1)!.id) : null} drop={id => void fetch('/api/masukan?id=' + id, { method: 'DELETE' }).then(r => { if (r.ok) void get(star); else setBad(true) }, () => setBad(true))} out={() => void fetch('/api/stats/logout', { method: 'POST' }).finally(() => { setK(null); setAt('tulis') })} />
  return at === 'cek' ? <main className="gate" /> : at === 'kode' ? <Kode ok={() => void get(0)} back={() => setAt('tulis')} /> : <Tulis owner={() => setAt('kode')} />
}
createRoot(document.getElementById('root')!).render(<App />)
