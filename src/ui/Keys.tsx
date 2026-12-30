import { useEffect, useRef, useState } from 'react'
import { play } from '../audio'
import { onType } from '../rotate'
import { Icon } from './bits'
type Field = HTMLInputElement | HTMLTextAreaElement
const ABC = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'], NUM = ['1234567890', '-/:;()&@"', "#%+=_'*"], EMO = ['😊😂🥰😍😎🤩😭🙏👍', '🔥✨💖🎉☕🍜🍰📸🎬', '🐱🌸🌿🌧️🌙⭐💡🛵🏡']
const split = (s: string) => [...new Intl.Segmenter('id', { granularity: 'grapheme' }).segment(s)].map(x => x.segment)
/** The game's own keyboard, for phones: landscape stays landscape while you type. */
export function Keys() {
  const [el, setEl] = useState<Field | null>(null), [page, setPage] = useState<'abc' | 'num' | 'emo'>('abc'), [up, setUp] = useState(false), [pos, setPos] = useState(0), [, draw] = useState(0), cur = useRef({ el: null as Field | null, pos: 0 }), rep = useRef<ReturnType<typeof setTimeout> | undefined>(undefined), line = useRef<HTMLDivElement>(null)
  const caps = (f: Field, p: number) => f instanceof HTMLTextAreaElement || f.id === 'nm' ? /(^|[.!?\n]\s*)$/.test(f.value.slice(0, p)) : false
  const to = (p: number) => { const f = cur.current.el; if (!f) return; p = Math.max(0, Math.min(f.value.length, p)); cur.current.pos = p; setPos(p); try { f.setSelectionRange(p, p) } catch { /* some types have no caret */ } draw(n => n + 1) }
  /** Writes through the native setter so React hears it like real typing. */
  const write = (v: string, p: number) => { const f = cur.current.el!; if (f.maxLength > 0 && v.length > f.maxLength) { play('warn'); return } const proto = f instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(f, v); f.dispatchEvent(new Event('input', { bubbles: true })); const d = f.value.length - v.length; to(p + (d < 0 ? d : 0)); setUp(caps(f, cur.current.pos)) }
  const put = (t: string) => { const f = cur.current.el; if (!f) return; const p = cur.current.pos; write(f.value.slice(0, p) + t + f.value.slice(p), p + t.length) }
  const del = () => { const f = cur.current.el; if (!f || !cur.current.pos) return; const p = cur.current.pos, last = split(f.value.slice(0, p)).at(-1)?.length ?? 1; write(f.value.slice(0, p - last) + f.value.slice(p), p - last) }
  const done = () => { const f = cur.current.el; if (!f) return; cur.current.el = null; f.classList.remove('kb-on'); setEl(null); f.dispatchEvent(new FocusEvent('focusout', { bubbles: true })) }
  const enter = () => { const f = cur.current.el; if (!f) return; if (f instanceof HTMLTextAreaElement) { put('\n'); return } done(); if (f.form) f.form.requestSubmit() }
  useEffect(() => {
    const open = (f: Field) => { if (f === cur.current.el || f.disabled) return; if (cur.current.el) done(); cur.current = { el: f, pos: f.value.length }; f.classList.add('kb-on'); setEl(f); setPos(f.value.length); setPage('abc'); setUp(caps(f, f.value.length)); setTimeout(() => f.scrollIntoView({ block: 'center' }), 60) }
    // a field that disappears takes its keyboard with it
    const gone = setInterval(() => { if (cur.current.el && !cur.current.el.isConnected) { cur.current.el = null; setEl(null) } }, 250)
    const out = (e: PointerEvent) => { const f = cur.current.el, t = e.target as HTMLElement; if (!f || t.closest('.keys')) return; if (t !== f) done(); else setTimeout(() => { if (cur.current.el === f && f.selectionStart !== null) to(f.selectionStart) }, 60) }
    // a real keyboard paired with the phone still works
    const key = (e: KeyboardEvent) => { if (!cur.current.el || !e.isTrusted || e.ctrlKey || e.metaKey) return; if (e.key === 'Backspace') del(); else if (e.key === 'Enter') enter(); else if (e.key === 'ArrowLeft') to(cur.current.pos - 1); else if (e.key === 'ArrowRight') to(cur.current.pos + 1); else if (e.key.length === 1) put(e.key); else return; e.preventDefault(); e.stopPropagation() }
    onType(open); addEventListener('pointerdown', out); addEventListener('keydown', key, true); return () => { onType(() => {}); clearInterval(gone); removeEventListener('pointerdown', out); removeEventListener('keydown', key, true) }
  }, []) // eslint-disable-line
  useEffect(() => { document.documentElement.classList.toggle('typing', !!el); return () => document.documentElement.classList.remove('typing') }, [el])
  useEffect(() => { line.current?.querySelector('i')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }) }, [pos, el])
  if (!el) return null
  const v = el.value, rows = page === 'abc' ? ABC : page === 'num' ? NUM : EMO, tap = (f: () => void) => (e: React.PointerEvent) => { e.preventDefault(); play('tap'); f() }
  // keys that close the keyboard act on release, so the same touch cannot land on whatever was underneath
  const lift = (f: () => void) => () => { play('tap'); f() }
  const hold = (e: React.PointerEvent) => { e.preventDefault(); play('tap'); del(); const stop = () => { clearTimeout(rep.current); removeEventListener('pointerup', stop); removeEventListener('pointercancel', stop) }, again = () => { del(); rep.current = setTimeout(again, 70) }; rep.current = setTimeout(again, 420); addEventListener('pointerup', stop); addEventListener('pointercancel', stop) }
  const name = el.getAttribute('aria-label') ?? ([...(el.labels?.[0]?.childNodes ?? [])].find(n => !n.contains(el) && n.textContent?.trim())?.textContent?.trim() || el.placeholder), multi = el instanceof HTMLTextAreaElement
  return <div className="keys" role="group" aria-label="Papan ketik" onPointerDown={e => e.preventDefault()} onClick={e => e.preventDefault()}><div className="kb-top"><small>{name}</small><div className={multi ? 'many' : ''} ref={line} onPointerDown={e => { e.preventDefault(); const t = (e.target as HTMLElement).closest('[data-i]') as HTMLElement | null; to(t ? +t.dataset.i! : v.length) }}>{v ? split(v).reduce<{ out: React.ReactNode[]; i: number }>((a, c) => { if (a.i === pos) a.out.push(<i key="caret" />); a.out.push(<span key={a.i} data-i={a.i}>{c}</span>); a.i += c.length; return a }, { out: [], i: 0 }).out : <em>{el.placeholder || 'Ketik di sini'}</em>}{pos >= v.length && <i key="end" />}</div><button className="kb-ok" onClick={lift(done)}><Icon n="check" size={18} />Selesai</button></div>
    {rows.map((r, n) => <div key={page + n} className="kb-row">{n === 2 && (page === 'abc' ? <button className={`wide ${up ? 'on' : ''}`} aria-label="Huruf besar" aria-pressed={up} onPointerDown={tap(() => setUp(!up))}><Icon n="up" size={20} /></button> : <span className="wide" />)}{split(r).map(c => { const t = page === 'abc' && up ? c.toUpperCase() : c; return <button key={c} onPointerDown={tap(() => put(t))}>{t}</button> })}{n === 2 && <button className="wide" aria-label="Hapus" onPointerDown={hold}><Icon n="erase" size={20} /></button>}</div>)}
    <div className="kb-row last"><button className="wide" onPointerDown={tap(() => setPage(page === 'num' ? 'abc' : 'num'))}>{page === 'num' ? 'abc' : '123'}</button><button aria-label={page === 'emo' ? 'Huruf' : 'Emoji'} onPointerDown={tap(() => setPage(page === 'emo' ? 'abc' : 'emo'))}><Icon n="mood" size={24} /></button><button onPointerDown={tap(() => put(','))}>,</button><button className="space" aria-label="Spasi" onPointerDown={tap(() => put(' '))}>spasi</button><button onPointerDown={tap(() => put('.'))}>.</button><button onPointerDown={tap(() => put('?'))}>?</button><button aria-label="Geser kursor ke kiri" onPointerDown={tap(() => to(pos - 1))}><Icon n="back" size={16} /></button><button aria-label="Geser kursor ke kanan" onPointerDown={tap(() => to(pos + 1))}><Icon n="next" size={16} /></button><button className="wide go" onClick={lift(enter)}>{multi ? 'Baris baru' : el.form ? 'Kirim' : 'Oke'}</button></div></div>
}
