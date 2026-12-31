/** Whensapp: story chats that always work, and real friends once the player switches the online part on. */
import { useEffect, useRef, useState } from 'react'
import { play } from '../audio'
import * as B from '../core/bareng'
import { C } from '../core/content'
import * as E from '../core/engine'
import * as O from '../core/obrol'
import * as K from '../core/sampingan'
import type { Look } from '../core/schema'
import { useRoom } from '../net'
import { photo } from '../render/photo'
import { stage } from '../render/stage'
import { useStore } from '../store'
import * as W from '../whens'
import { useWhens } from '../whens'
import { Icon } from './bits'
import { kerja } from './interactions'
const TINT = ['#f6cdb8', '#cfe3c0', '#f7dc9c', '#d9cdec', '#c4e0e6', '#f3c4cc'], hue = (s: string) => TINT[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % 6]
/** A face taken from any look, including other players'. */
export function Muka({ look, name, s = 44, on }: { look?: Look; name: string; s?: number; on?: boolean }) {
  const [src, set] = useState<string>(), key = JSON.stringify(look); useEffect(() => { let live = true; set(undefined); if (look) photo({ who: 'me', place: hue(name), mood: 'happy' }, look, 'face', () => live).then(u => { if (live && u) set(u) }, () => {}); return () => { live = false } }, [key, name]) // eslint-disable-line
  return <span className="wsa-face" style={{ width: s, height: s, background: hue(name) }}>{src ? <img src={src} alt="" draggable={false} /> : <b style={{ fontSize: s * 0.42 }}>{name[0]}</b>}{on && <i />}</span>
}
const lookOf = (id: string) => (id ? (C.looks[id] as Look | undefined) ?? C.npcs.find(n => n.id === id)?.look : undefined), di = (p: string) => (p === 'room' ? 'Di kamarnya' : C.environments[p]?.name ?? 'Sedang main')
const ago = (t: number) => { const m = Math.floor((Date.now() - t) / 60000); return m < 1 ? 'baru saja' : m < 60 ? `${m} mnt` : m < 1440 ? `${Math.floor(m / 60)} jam` : `${Math.floor(m / 1440)} hari` }
type Tab = 'chat' | 'cari' | 'kerja' | 'aku'
const TABS: [Tab, string, string][] = [['chat', 'Chat', 'chat'], ['cari', 'Cari teman', 'search'], ['kerja', 'Kerja', 'wallet'], ['aku', 'Profilku', 'user']]
export function Whensapp({ exit, first }: { exit: () => void; first?: string }) {
  const [tab, setTab] = useState<Tab>(TABS.some(t => t[0] === first) ? (first as Tab) : 'chat'), [who, setWho] = useState<string | null>(null), w = useWhens(), go = (t: Tab) => { play('tap'); setTab(t) }
  useEffect(() => () => W.openChat(null), [])
  if (w.open && w.friends[w.open]) return <Teman code={w.open} />
  if (who) return <Tokoh id={who} back={() => { play('tap'); setWho(null) }} kerja={() => { setWho(null); setTab('kerja') }} />
  return <><header><button className="round" onClick={exit} aria-label="Kembali ke layar utama"><Icon n="back" /></button><h2>Whensapp</h2><span /></header>
    <div className="phone-body wsa">{w.note && <p className="wsa-note" role="status">{w.note}</p>}{tab === 'chat' ? <Daftar open={setWho} cari={() => go('cari')} /> : tab === 'cari' ? <Cari /> : tab === 'kerja' ? <Kerjaan /> : <Aku />}</div>
    <nav className="wsa-nav">{TABS.map(([id, n, i]) => <button key={id} aria-current={tab === id} onClick={() => go(id)}><Icon n={i} size={22} fill={tab === id} />{n}{id === 'chat' && w.asks.length > 0 && <em>{w.asks.length}</em>}</button>)}</nav></>
}
function Daftar({ open, cari }: { open: (id: string) => void; cari: () => void }) {
  const g = useStore(s => s.g)!, w = useWhens(), known = O.KONTAK.filter(k => g.wa?.chats[k.id]?.m.length || ['ibu', 'adek', 'kos', 'raka'].includes(k.id) || (k.id === 'dinur' && g.boss?.hired)).sort((a, b) => (g.wa?.chats[b.id]?.m.at(-1)?.at ?? -1) - (g.wa?.chats[a.id]?.m.at(-1)?.at ?? -1)), friends = Object.values(w.friends).sort((a, b) => +b.on - +a.on || (b.last?.at ?? 0) - (a.last?.at ?? 0))
  return <>{w.asks.map(a => <div key={a.code} className="wsa-ask"><Muka look={a.look} name={a.name} /><span><b>{a.name}</b><small>Level {a.level}, ingin berteman</small></span><span className="wsa-two"><button className="btn" onClick={() => { play('tap'); W.answer(a.code, false) }}>Tolak</button><button className="btn main" onClick={() => { W.answer(a.code, true) }}>Terima</button></span></div>)}
    {friends.length > 0 && <><h3>Teman online</h3><ul className="wsa-list">{friends.map(f => <li key={f.code}><button onClick={() => { play('tap'); W.openChat(f.code) }}><Muka look={f.look} name={f.name} on={f.on} /><span><b>{f.name}</b><small>{f.last ? (f.last.me ? 'Kamu: ' : '') + (f.last.ajak ? B.AJAK[f.last.ajak].label : f.last.s) : f.on ? di(f.place) : 'Belum ada chat'}</small></span><span className="wsa-end"><small>{f.last ? ago(f.last.at) : ''}</small>{f.baru > 0 && <em>{f.baru}</em>}</span></button></li>)}</ul></>}
    {!friends.length && <button className="wsa-tip" onClick={cari}><Icon n="search" size={26} /><span><b>Cari teman yang sedang online</b><small>Ketemu, kerja sama, atau sekadar WFC bareng</small></span></button>}
    <h3>Kontak</h3><ul className="wsa-list">{known.map(k => { const p = O.siapa(g, k.id), c = g.wa?.chats[k.id], l = c?.m.at(-1); return <li key={k.id}><button onClick={() => { play('tap'); open(k.id) }}><Muka look={lookOf(p.look)} name={p.name} /><span><b>{p.name}</b><small>{l ? (l.me ? 'Kamu: ' : '') + l.t : p.bio}</small></span><span className="wsa-end"><small>{l ? E.clock(l.at) : ''}</small>{!!c?.baru && <em>{c.baru}</em>}</span></button></li> })}</ul></>
}
const Kepala = ({ back, look, name, sub, on, menu }: { back: () => void; look?: Look; name: string; sub: string; on?: boolean; menu?: () => void }) => <header className="wsa-head"><button className="round" onClick={back} aria-label="Kembali"><Icon n="back" /></button><Muka look={look} name={name} s={38} on={on} /><span><b>{name}</b><small>{sub}</small></span>{menu ? <button className="round" onClick={menu} aria-label="Pilihan"><Icon n="gear" /></button> : <i />}</header>
/** Keeps the newest line in view. */
function useEnd(dep: unknown) { const r = useRef<HTMLDivElement>(null); useEffect(() => { const e = r.current; if (e) e.scrollTop = e.scrollHeight }, [dep]); return r }
/** Lines appear one after another, as if typed. */
function Tokoh({ id, back, kerja: toWork }: { id: string; back: () => void; kerja: () => void }) {
  const g = useStore(s => s.g)!, mut = useStore(s => s.mut), calm = useStore(s => s.settings.reduceMotion), c = g.wa?.chats[id], all = c?.m ?? [], p = O.siapa(g, id), [shown, setShown] = useState(all.length), total = all.length, wait = shown < total && !calm, box = useEnd(`${shown}:${total}:${!!c?.ask}`), was = useRef(total)
  useEffect(() => { if (c?.baru) mut(x => O.baca(x, id)) }, [c?.baru]) // eslint-disable-line
  useEffect(() => { if (total < was.current || total - shown > 8) { was.current = total; setShown(total); return } was.current = total; if (shown >= total) return; const next = all[shown]; const t = setTimeout(() => { setShown(shown + 1); if (!next.me) play('pick') }, next.me ? 60 : Math.min(1300, 420 + next.t.length * 14)); return () => clearTimeout(t) }, [total, shown]) // eslint-disable-line
  const s = c?.ask && O.scene(c.ask.s), hati = id === 'ibu' || id === 'adek' ? O.wa(g).hati[id] : null, topics = O.TOPIK[id] ?? [], ty = wait && !all[shown]?.me
  return <><Kepala back={back} look={lookOf(p.look)} name={p.name} sub={ty ? 'sedang mengetik...' : hati !== null ? `Hubungan: ${hati > 75 ? 'hangat sekali' : hati > 50 ? 'baik' : hati > 30 ? 'agak renggang' : 'sedang ngambek'}` : p.bio} />
    <div className="wsa-room" ref={box}>{!total && <p className="wsa-sys">Belum ada obrolan. Pilih kalimat di bawah untuk memulai.</p>}{all.slice(0, calm ? total : shown).map((l, i) => l.sys ? <p key={i} className="wsa-sys">{l.t}</p> : <p key={i} className={l.me ? 'me' : ''}>{l.t}<time>{E.clock(l.at)}</time></p>)}{ty && <p className="wsa-ty" aria-label="Sedang mengetik"><i /><i /><i /></p>}</div>
    <div className="wsa-pick">{wait ? null : s ? s.opts.map((o, i) => { const ok = id === 'tipu' || O.boleh(g, o, c!.ask!.n); return <button key={o.t} disabled={!ok} onClick={() => { play('tap'); let r: O.Opt | null = null; mut(x => { r = O.jawab(x, id, i) }); const cash = r && O.bayar(r, 1000); if (cash) play('coin'); if ((r as O.Opt | null)?.buka === 'kerja') setTimeout(toWork, 1900) }}>{O.label(o, c!.ask!.n)}{!ok && <small>Uangmu tidak cukup</small>}</button> }) : c?.blok ? <p className="soft">Nomor ini sudah kamu blokir.</p> : topics.map((t, i) => { const ok = O.topikBisa(g, id, i); return t.tagih && !g.wa?.utang ? null : <button key={t.t} disabled={!ok} onClick={() => { play('tap'); mut(x => { O.mulai(x, id, i) }); if (t.uang) play('coin'); if (t.buka === 'kerja') setTimeout(toWork, 1500) }}>{t.t}{!ok && <small>{O.boleh(g, t, 0) ? 'Besok lagi' : 'Uangmu tidak cukup'}</small>}</button> })}</div></>
}
function Teman({ code }: { code: string }) {
  const w = useWhens(), g = useStore(s => s.g)!, f = w.friends[code], log = w.logs[code], [text, setText] = useState(''), [more, setMore] = useState<'' | 'ajak' | 'menu' | 'yakin'>(''), box = useEnd(log?.length), back = () => { play('tap'); W.openChat(null) }, send = () => { if (text.trim() && W.chat(code, text)) { play('tap'); setText('') } }
  return <><Kepala back={back} look={f.look} name={f.name} on={f.on} sub={f.on ? `Online, ${di(f.place)}` : `Level ${f.level}, sedang offline`} menu={() => { play('tap'); setMore(more === 'menu' ? '' : 'menu') }} />
    {(more === 'menu' || more === 'yakin') && <div className="wsa-menu">{more === 'yakin' ? <><p>Hapus {f.name} dari teman? Semua chat kalian ikut terhapus.</p><button onClick={() => { W.act('putus', code); setMore('') }}>Ya, hapus</button><button onClick={() => setMore('')}>Batal</button></> : <><button onClick={() => setMore('yakin')}>Hapus pertemanan</button><button onClick={() => { W.act('blokir', code); play('close') }}>Blokir</button><button onClick={() => { W.act('lapor', code); play('close'); W.say('Laporan terkirim, dan orang ini diblokir.') }}>Laporkan dan blokir</button></>}</div>}
    <div className="wsa-room" ref={box} role="log" aria-live="polite">{!log ? <p className="wsa-sys">Memuat chat...</p> : !log.length ? <p className="wsa-sys">Kalian sudah berteman. Sapa duluan, yuk. Jangan bagikan nomor HP, alamat, atau kata sandi.</p> : log.map(l => l.ajak ? <Ajakan key={l.id} l={l} code={code} g={g} /> : <p key={l.id} className={l.me ? 'me' : ''}>{l.s}<time>{new Date(l.at).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}{l.me && (l.baca ? ', dibaca' : '')}</time></p>)}</div>
    {w.note && <p className="wsa-note" role="status">{w.note}</p>}
    {more === 'ajak' && <div className="wsa-pick">{(Object.keys(B.AJAK) as B.Ajak[]).map(k => { const a = B.AJAK[k], ok = E.areaOf(a.place) === 'gang' || E.areaOpen(g, a.place); return <button key={k} disabled={!ok || !f.on} onClick={() => { play('tap'); W.invite(code, k); setMore('') }}>{a.label}<small>{!f.on ? 'Tunggu temanmu online' : ok ? a.gain : 'Kawasannya belum terbuka'}</small></button> })}</div>}
    <form className="wsa-form" onSubmit={e => { e.preventDefault(); send() }}><button type="button" className="round" aria-label="Ajak ketemu" aria-expanded={more === 'ajak'} onClick={() => { play('tap'); setMore(more === 'ajak' ? '' : 'ajak') }}><Icon n="calendar" size={22} /></button><input value={text} maxLength={200} placeholder={w.state === 'on' ? 'Tulis pesan' : 'Menyambung...'} aria-label="Tulis pesan" autoComplete="off" enterKeyHint="send" onChange={e => setText(e.target.value)} /><button className="round go" aria-label="Kirim" disabled={!text.trim() || w.state !== 'on'}><Icon n="send" size={22} /></button></form></>
}
function Ajakan({ l, code, g }: { l: W.Line; code: string; g: E.GameState }) {
  const a = B.AJAK[l.ajak!], j = useWhens(s => s.janji), ok = E.areaOf(a.place) === 'gang' || E.areaOpen(g, a.place), old = Date.now() - l.at > 3600e3
  return <div className={`wsa-inv ${l.me ? 'me' : ''}`}><Icon n={a.icon} size={34} /><b>{a.ask}</b><small>{B.sudah(g, l.ajak!) ? 'Bonus hari ini sudah kamu ambil, tapi tetap boleh ketemu.' : a.gain}</small>{l.jawab === 'ya' ? j?.code === code ? <button className="btn main" onClick={W.depart}>Berangkat</button> : <em>Diterima</em> : l.jawab === 'nanti' ? <em>Belum bisa sekarang</em> : l.jawab === 'lewat' || old ? <em>Sudah lewat</em> : l.me ? <em>Menunggu jawaban</em> : <span className="wsa-two"><button className="btn" onClick={() => { play('tap'); W.reply(code, l.id, false) }}>Nanti</button><button className="btn main" disabled={!ok} onClick={() => W.reply(code, l.id, true)}>{ok ? 'Ayo!' : 'Belum terbuka'}</button></span>}</div>
}
/** The consent step, shown until the player switches the online part on. */
function Nyalakan() {
  const setSettings = useStore(s => s.setSettings), w = useWhens(s => s.state), on = useStore(s => s.settings.whensOk)
  if (on) return <div className="wsa-off"><Icon n="globe" size={54} /><p>{w === 'join' ? 'Menyambung...' : w === 'barred' ? 'Kamu sedang tidak bisa memakai fitur online karena dilaporkan beberapa pemain.' : 'Belum tersambung. Fitur teman online cuma jalan di alamat utama game dan butuh internet.'}</p>{w === 'gone' && <button className="btn" onClick={() => { play('tap'); W.again() }}>Coba lagi</button>}</div>
  return <div className="wsa-off"><Icon n="social" size={54} /><h3>Ketemu pemain lain?</h3><p>Nama depan karakter, penampilan, level, dan tempatmu di dalam game akan terlihat pemain lain. Lokasi aslimu tidak pernah dipakai.</p><ul><li><Icon n="check" size={18} />Hanya teman yang bisa mengirimimu chat.</li><li><Icon n="check" size={18} />Jangan bagikan nomor HP, alamat, atau kata sandi.</li><li><Icon n="check" size={18} />Ada yang mengganggu? Blokir atau laporkan.</li></ul><button className="btn main" onClick={() => { play('good'); setSettings({ whensOk: true }) }}>Nyalakan teman online</button></div>
}
function Cari() {
  const w = useWhens(), g = useStore(s => s.g)!, [kode, setKode] = useState(''), people = useRoom(s => s.people), [, tick] = useState(0)
  useEffect(() => { if (w.state === 'on') W.scan() }, [w.state]); useEffect(() => { const t = setInterval(() => tick(n => n + 1), 700); return () => clearInterval(t) }, [])
  if (w.state !== 'on') return <Nyalakan />
  const list = w.list ?? [], near = list.filter(p => p.near), far = list.filter(p => !p.near), me = stage?.player.pos, yaw = stage?.cam.yaw ?? 0
  const spot = (p: W.Near) => { const b = me && Object.values(people).find(q => q.code === p.code); if (b && me) { const dx = b.x - me.x, dz = b.z - me.z, x = dx * Math.cos(yaw) - dz * Math.sin(yaw), z = dx * Math.sin(yaw) + dz * Math.cos(yaw), k = Math.min(1, 9 / Math.max(9, Math.hypot(x, z))); return [50 + (x * k * 38) / 9, 50 + (z * k * 38) / 9] } const a = [...p.code].reduce((n, c) => n * 31 + c.charCodeAt(0), 7) % 628 / 100; return [50 + Math.cos(a) * 42, 50 + Math.sin(a) * 42] }
  const Row = (p: W.Near) => { const friend = !!w.friends[p.code], sent = w.sent.includes(p.code), ask = w.asks.some(a => a.code === p.code); return <li key={p.code}><div><Muka look={p.look} name={p.name} on /><span><b>{p.name}</b><small>Level {p.level}, {di(p.place)}</small></span><button className={`btn ${friend || sent ? '' : 'main'}`} disabled={sent && !ask} onClick={() => { play('tap'); if (friend) W.openChat(p.code); else W.add(p.code) }}>{friend ? 'Chat' : ask ? 'Terima' : sent ? 'Terkirim' : 'Tambah'}</button></div></li> }
  return <><div className={`wsa-radar ${w.scanning ? 'on' : ''}`} role="img" aria-label={`${near.length} pemain di sekitarmu`}><i /><i /><i /><s /><Muka look={g.look} name={g.name} s={40} />{near.slice(0, 14).map(p => { const [x, y] = spot(p); return <span key={p.code} className="blip" style={{ left: `${x}%`, top: `${y}%` }}><Muka look={p.look} name={p.name} s={32} /></span> })}</div>
    <button className="btn main" disabled={w.scanning} onClick={() => { play('pick'); W.scan() }}><Icon n="search" size={22} />{w.scanning ? 'Memindai...' : 'Pindai lagi'}</button>
    <h3>Di sekitarmu, {di(g.place)}</h3>{near.length ? <ul className="wsa-list">{near.map(Row)}</ul> : <p className="soft">{g.place === 'room' ? 'Kamu sedang di kamar. Keluar ke gang atau kafe untuk ketemu orang.' : 'Belum ada pemain lain di sini. Coba kafe, atau lihat yang online di bawah.'}</p>}
    <h3>Online di tempat lain</h3>{far.length ? <ul className="wsa-list">{far.map(Row)}</ul> : <p className="soft">Belum ada yang lain. Ajak temanmu main, lalu tukar kode.</p>}
    <form className="wsa-kode" onSubmit={e => { e.preventDefault(); if (W.add(kode)) { play('tap'); setKode('') } }}><label htmlFor="wsa-k">Punya kode teman?</label><span><input id="wsa-k" value={kode} maxLength={12} placeholder="ABCD-2345" autoComplete="off" autoCapitalize="characters" onChange={e => setKode(e.target.value)} /><button className="btn" disabled={!kode.trim()}>Tambah</button></span></form><p className="wsa-kodeku">Kodemu <b>{W.tag(w.me)}</b></p></>
}
function Kerjaan() {
  const g = useStore(s => s.g)!, n = K.jatah(g)
  return <><p className="soft">Kerja singkat, dibayar hari itu juga. Sisa {Math.max(0, n)} dari {K.PER_HARI} hari ini.</p>{(Object.keys(K.KERJA) as K.Kerja[]).map(k => { const j = K.KERJA[k], why = K.alasan(g, k), here = g.place === j.place; return <article key={k} className="note wsa-job"><Icon n={j.icon} size={40} /><div><h3>{j.title}</h3><p>{j.intro}</p><small>{E.rupiah(j.min)} sampai {E.rupiah(j.max)}, {Math.round(j.mins / 60 * 10) / 10} jam, energi -{j.energy}</small></div><button className="btn main" disabled={!!why} onClick={() => { play('tap'); if (here) kerja(k); else stage?.travel(j.place) }}>{why ?? (here ? 'Mulai kerja' : `Pergi ke ${C.environments[j.place].name}`)}</button></article> })}</>
}
function Aku() {
  const w = useWhens(), g = useStore(s => s.g)!, setSettings = useStore(s => s.setSettings), [sure, setSure] = useState(false); if (w.state !== 'on') return <Nyalakan />
  return <><div className="wsa-me"><Muka look={g.look} name={g.name} s={84} /><b>{g.name.split(' ')[0]}</b><small>Level {g.level}</small><p>Kode teman</p><strong>{W.tag(w.me)}</strong><button className="btn" onClick={() => { play('tap'); void navigator.clipboard?.writeText(W.tag(w.me)).then(() => W.say('Kode tersalin.'), () => W.say('Belum bisa menyalin. Catat kodenya, ya.')) }}>Salin kode</button></div>
    <label className="set"><span>Tampil saat dicari pemain lain</span><input type="checkbox" checked={w.show} onChange={e => W.setShow(e.target.checked)} /></label>
    {w.blocked.length > 0 && <><h3>Diblokir</h3><ul className="wsa-list">{w.blocked.map(b => <li key={b.code}><div><Muka name={b.name} /><span><b>{b.name}</b></span><button className="btn" onClick={() => W.act('buka', b.code)}>Buka blokir</button></div></li>)}</ul></>}
    <button className="btn" onClick={() => { play('close'); setSettings({ whensOk: false }) }}>Matikan fitur online</button>
    {sure ? <div className="wsa-ask"><span><b>Hapus semuanya?</b><small>Profil, teman, dan chat online terhapus dari server.</small></span><span className="wsa-two"><button className="btn" onClick={() => setSure(false)}>Batal</button><button className="btn warn" onClick={() => { W.wipe(); setSettings({ whensOk: false }) }}>Hapus</button></span></div> : <button className="link" onClick={() => setSure(true)}>Hapus data Whensapp online</button>}
    <p className="soft">Chat disimpan paling lama 30 hari. Dengan login Google, daftar temanmu ikut ke perangkat lain.</p></>
}
/** Runs for as long as the game does: keeps the line open, reports where we are, and counts time spent together. */
export function WhensHost() {
  const ok = useStore(s => !!s.settings.whensOk), place = useStore(s => s.g?.place), look = useStore(s => JSON.stringify(s.g?.look) + s.g?.level + s.g?.name), room = useRoom(s => s.place + s.n), busy = useStore(s => !!(s.panel || s.challenge || s.talk || s.fade || s.tidur)), { janji: j, secs, state, note, friends } = useWhens(), first = useRef(true)
  useEffect(() => { if (ok) W.start(); return () => W.stop() }, [ok]); useEffect(() => { if (ok) W.here() }, [ok, place, room, state]); useEffect(() => { if (first.current) { first.current = false; return } if (ok) W.refresh() }, [look]) // eslint-disable-line
  useEffect(() => { if (!j) return; const t = setInterval(() => { const o = useWhens.getState(); if (!o.janji) return; if (Date.now() - o.janji.at > 1200e3) { useWhens.setState({ janji: null, secs: 0 }); return } if (document.hidden || !W.together()) return; if (o.secs + 1 < B.LAMA) { useWhens.setState({ secs: o.secs + 1 }); return } const q = o.janji; useWhens.setState({ janji: null, secs: 0 }); play('good'); stage?.emote('cheer', 1.6, 'happy'); useStore.getState().mut(g => { B.selesai(g, q.k, q.name) }) }, 1000); return () => clearInterval(t) }, [j])
  if (!j || busy) return null; const near = W.together(), f = friends[j.code]
  return <div className="wsa-janji" role="status"><Icon n={B.AJAK[j.k].icon} size={24} /><span><b>{near ? `Bareng ${j.name}` : `Janjian sama ${j.name}`}</b><small>{near ? 'Tetap di sini sebentar' : note || (f?.on ? `${j.name}: ${di(f.place)}` : `${j.name} sedang offline`)}</small>{near && <s><i style={{ width: `${(secs / B.LAMA) * 100}%` }} /></s>}</span>{!near && <button className="btn main" onClick={() => { play('tap'); W.depart() }}>Berangkat</button>}<button className="round" aria-label="Batalkan janji" onClick={() => { play('close'); useWhens.setState({ janji: null, secs: 0 }) }}><Icon n="close" size={18} /></button></div>
}
