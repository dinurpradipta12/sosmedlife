import { useState, type ReactNode } from 'react'
import { emailOk, kirim, NILAI, type Masukan } from '../masukan'
import { Icon } from './icons'
/** Stars first; the rest may stay empty. */
export function FormMasukan({ asal, level, gday, name: nm = '', singkat, tap, sent, lewat }: { asal: Masukan['asal']; level?: number; gday?: number; name?: string; /** Only the stars until one is chosen. */ singkat?: boolean; tap?: () => void; sent?: (rating: number) => void; lewat?: ReactNode }) {
  const [rating, setRating] = useState(0), [name, setName] = useState(nm), [email, setEmail] = useState(''), [body, setBody] = useState(''), [wait, setWait] = useState(false), [err, setErr] = useState(''), ok = emailOk(email)
  const send = async () => { if (!rating) { setErr('Pilih bintangnya dulu, ya.'); return } if (!ok) { setErr('Alamat emailnya belum lengkap.'); return } setWait(true); setErr(''); const e = await kirim({ rating, name: name.trim(), email: email.trim(), body: body.trim(), level, gday, asal }); setWait(false); if (e) setErr(e); else sent?.(rating) }
  return <form className="fm" onSubmit={e => { e.preventDefault(); void send() }}>
    <div className="fm-star" role="radiogroup" aria-label="Rating 1 sampai 5 bintang">{[1, 2, 3, 4, 5].map(i => <button key={i} type="button" role="radio" aria-checked={rating === i} aria-label={`${i} bintang, ${NILAI[i]}`} className={i <= rating ? 'on' : ''} onClick={() => { tap?.(); setErr(''); setRating(i) }}><Icon n="star" size={40} fill={i <= rating} /></button>)}</div><p className="fm-kata" aria-live="polite">{NILAI[rating] || 'Ketuk bintangnya'}</p>
    {(!singkat || rating > 0) && <><label htmlFor="fm-body">Pesan<small>{rating && rating < 4 ? 'apa yang perlu diperbaiki?' : 'apa yang paling kamu suka, atau ingin ditambahkan?'}</small></label><textarea id="fm-body" rows={3} maxLength={1500} value={body} onChange={e => setBody(e.target.value)} />
      <div className="fm-dua"><div><label htmlFor="fm-nama">Nama<small>boleh kosong</small></label><input id="fm-nama" maxLength={40} autoComplete="name" value={name} onChange={e => setName(e.target.value)} /></div><div><label htmlFor="fm-email">Email<small>boleh kosong, kalau mau dibalas</small></label><input id="fm-email" type="text" inputMode="email" autoComplete="email" autoCapitalize="none" maxLength={120} aria-invalid={!ok} value={email} onChange={e => setEmail(e.target.value)} /></div></div></>}
    <p role="alert" className="fm-err">{err}</p><footer>{lewat}{(!singkat || rating > 0) && <button className="btn main" disabled={wait}>{wait ? 'Mengirim...' : 'Kirim'}</button>}</footer>
  </form>
}
