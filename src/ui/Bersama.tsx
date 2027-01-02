import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { play } from '../audio'
import * as N from '../net'
import { useRoom } from '../net'
import { stage } from '../render/stage'
import { vh, vw } from '../rotate'
import { busy, useStore } from '../store'
import { add, openChat, useWhens } from '../whens'
import { Icon } from './bits'
const QUICK = ['Halo semua!', 'Lagi ngerjain apa?', 'Semangat ya!', 'Wkwkwk', 'Setuju', 'Aku duluan, ya'], MOVES: [string, string, string][] = [['wave', 'Dadah', '👋'], ['cheer', 'Hore', '🎉'], ['happy', 'Senang', '😄'], ['thumbsUp', 'Mantap', '👍']]
const LIFE = (t: string) => 4200 + t.length * 55
/** Add them in Whensapp, or write to them when that is done already. */
const befriend = (code?: string) => { if (!code) return []; const w = useWhens.getState(), s = useStore.getState(); if (w.friends[code]) return [{ label: 'Chat di Whensapp', run: () => { s.open('phone', 'whensapp'); openChat(code) } }]; if (w.state !== 'on') return [{ label: 'Tambah teman', note: 'Nyalakan Whensapp dulu', run: () => s.open('phone', 'whensapp+cari') }]; const ask = w.asks.some(a => a.code === code), sent = w.sent.includes(code); return [{ label: ask ? 'Terima jadi teman' : 'Tambah teman', note: sent ? 'Menunggu jawabannya' : undefined, disabled: sent, run: () => { add(code) } }] }
/** Menu on another person. Residents can only be greeted. */
export function guestMenu(id: string, x: number, y: number) {
  const p = stage?.crowd.who(id); if (!p) return; play('tap'); const s = useStore.getState(), wave = () => { stage!.toGuest(id, () => { stage!.emote('wave', 1.5, 'happy'); if (p.npc) stage!.crowd.greet(id); else N.emote('wave') }) }, quiet = useRoom.getState().muted[id]
  if (p.npc) { wave(); return } s.set({ menu: { x, y, title: p.name, items: [{ label: 'Sapa', run: wave }, ...befriend(p.code), ...(quiet ? [] : [{ label: 'Bisukan', note: 'Chat-nya tidak tampil untukmu', run: () => N.mute(id) }]), { label: 'Laporkan', note: 'Kirim chat terakhirnya ke pengelola game', run: () => N.report(id) }] } })
}
/** Fits the chat bar between the clock on the left and the buttons on the right, whatever their width is at this moment. Runs on every render, so at least each 600 ms. */
function muat(el: HTMLElement) {
  const W = vw(), st = el.style, hud = document.querySelector<HTMLElement>('.clock'), kanan = [...document.querySelectorAll<HTMLElement>('.cam-btn,.phone-btn')].filter(e => e.offsetWidth); st.left = st.width = st.minWidth = st.bottom = ''
  if (!hud || W < vh()) return
  const L = hud.offsetLeft + hud.offsetWidth + 10, R = Math.min(W - 12, ...kanan.map(e => e.offsetLeft)) - 10 - (document.querySelector('.pad') ? 62 : 0), most = el.offsetWidth; st.minWidth = '0'
  if (R - L < 190) { st.bottom = `${vh() - hud.offsetTop + 8}px`; return }
  const w = Math.min(most, R - L); st.width = `${w}px`; st.left = `${Math.max(L + w / 2, Math.min(R - w / 2, W / 2))}px`
}
/** Everything that belongs to the shared room: names and bubbles over heads, and the chat bar at the bottom. */
export function Bersama({ place, tuan }: { place: string; /** Whose plot, when this is a plot. */ tuan?: string }) {
  const { state, people, said, note, quiet, muted } = useRoom(), hall = place === 'bersama', ok = useStore(s => s.settings.ruangOk || s.settings.whensOk), setSettings = useStore(s => s.setSettings), g = useStore(s => s.g)!, hidden = useStore(s => !!(s.panel || s.challenge || s.talk || s.fade)), [text, setText] = useState(''), [pop, setPop] = useState(false), [, tick] = useState(0), box = useRef<HTMLDivElement>(null), field = useRef<HTMLInputElement>(null), bar = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { if (bar.current) muat(bar.current) })
  useEffect(() => { if (ok) N.join(place, place === 'lahan' ? tuan : undefined); return () => N.leave() }, [ok, place])
  useEffect(() => { let raf = 0; const f = () => { raf = requestAnimationFrame(f); const h = stage?.crowd.heads, el = box.current; if (!h || !el) return; const W = vw(), H = vh(); for (const c of el.children as unknown as HTMLElement[]) { const p = h[c.dataset.id!]; if (!p) { c.style.visibility = 'hidden'; continue } const x = p[0] * W, y = p[1] * H, off = x < -60 || x > W + 60 || y < -40 || y > H + 60; c.style.visibility = off ? 'hidden' : ''; c.style.transform = `translate(${Math.max(70, Math.min(W - 70, x)).toFixed(1)}px,${Math.max(46, y).toFixed(1)}px)`; c.style.zIndex = `${Math.round(y)}` } }; raf = requestAnimationFrame(f); const t = setInterval(() => tick(n => n + 1), 600); return () => { cancelAnimationFrame(raf); clearInterval(t) } }, [])
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Enter' && !(e.target as HTMLElement).closest('input,textarea,button,a') && !busy(useStore.getState())) { e.preventDefault(); field.current?.focus() } else if (e.key === 'Escape') field.current?.blur() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  const all = [{ id: 'me', name: g.name.split(' ')[0], npc: false }, ...(stage?.crowd.list() ?? [])], now = Date.now(), n = Object.keys(people).length, send = (t: string) => { N.chat(t); play('tap') }
  const status = state === 'on' ? (n ? `${n + 1} orang di sini` : 'Baru kamu yang online') : state === 'join' ? 'Menyambung...' : state === 'full' ? 'Semua ruang penuh' : state === 'barred' ? 'Kamu sedang tidak bisa masuk ruang online' : state === 'gone' ? 'Belum tersambung, cuma ada NPC' : 'Mode sendiri, cuma ada NPC'
  return <><div className="heads" ref={box} aria-hidden="true" style={{ visibility: hidden ? 'hidden' : undefined }}>{all.map(p => { const s = said[p.id], live = s && now - s.at < LIFE(s.t) && !(quiet && p.id !== 'me' && !p.npc); return <div key={p.id} data-id={p.id} className={p.id === 'me' ? 'me' : p.npc ? 'npc' : ''}>{live && <q key={s.at}>{s.t}</q>}<b>{p.name}{p.npc && <i>NPC</i>}{muted[p.id] && <Icon n="mute" size={13} />}</b></div> })}</div>
    <p className="sr-only" role="log" aria-live="polite">{Object.entries(said).filter(([, s]) => now - s.at < 1500).map(([id, s]) => `${all.find(p => p.id === id)?.name ?? ''}: ${s.t}`).join('. ')}</p>
    {!hidden && (hall || n > 0) && <><div className={`ruang-top ${state}`}><i />{status}{state === 'gone' && ok && <button onClick={() => { play('tap'); N.again() }}>Coba lagi</button>}{state === 'on' && n > 0 && <button aria-pressed={quiet} onClick={() => { play('tap'); useRoom.setState({ quiet: !quiet }) }}>{quiet ? 'Tampilkan chat' : 'Sembunyikan chat'}</button>}</div>
      {note && <p className="ruang-note" role="status">{note}</p>}
      {!ok ? <section className="ruang-ask" aria-label="Aturan ruang bersama"><h2>Ketemu penghuni lain?</h2><p>Nama depan karaktermu, penampilan, dan chat akan terlihat oleh pemain lain yang sedang online.</p><ul><li><Icon n="check" size={18} />Bersikap baik, seperti di kos sungguhan.</li><li><Icon n="check" size={18} />Jangan bagikan nama lengkap, nomor HP, alamat, atau kata sandi.</li><li><Icon n="check" size={18} />Ada yang mengganggu? Ketuk orangnya, lalu bisukan atau laporkan.</li></ul><button className="btn main" onClick={() => { play('good'); setSettings({ ruangOk: true }) }}>Oke, sambungkan</button><small>Belum mau? Jalan-jalan saja di sini, atau keluar lewat pintu kamarmu.</small></section>
        : state === 'on' && <div className="chatbar" ref={bar}>{pop && <div className="chat-pop"><div>{MOVES.map(([a, t, e]) => <button key={a} aria-label={t} title={t} onClick={() => { play('tap'); setPop(false); if (!stage?.player.seated) stage?.emote(a, 1.7, 'happy'); N.emote(a) }}>{e}</button>)}</div>{QUICK.map(q => <button key={q} className="q" onClick={() => { setPop(false); send(q) }}>{q}</button>)}</div>}
          <form onSubmit={e => { e.preventDefault(); if (text.trim()) { send(text); setText('') } }}><button type="button" className="round" aria-expanded={pop} aria-label="Emote dan kalimat cepat" onClick={() => { play('tap'); setPop(!pop) }}><Icon n="mood" size={24} /></button><input ref={field} value={text} maxLength={80} placeholder="Ngobrol di sini" aria-label="Tulis pesan" autoComplete="off" enterKeyHint="send" onChange={e => setText(e.target.value)} onFocus={() => setPop(false)} /><button className="round go" aria-label="Kirim" disabled={!text.trim()}><Icon n="next" size={22} /></button></form></div>}</>}</>
}
