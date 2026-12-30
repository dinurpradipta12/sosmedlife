import { useState } from 'react'
import { play } from '../audio'
import { erase, settle, signIn, signOut, sync, useCloud, type Clash } from '../cloud'
import * as E from '../core/engine'
import type { SaveFile } from '../core/save'
import { useStore } from '../store'
import { Icon } from './bits'
const when = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'baru saja' : m < 60 ? `${m} menit lalu` : m < 1440 ? `${Math.round(m / 60)} jam lalu` : new Date(t).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) }
const status = (s: string, at: number) => useCloud.getState().clash.length ? 'Ada dua progres berbeda. Pilih salah satu di menu utama.' : s === 'busy' ? 'Menyamakan simpanan...' : s === 'offline' ? 'Belum tersambung. Simpanan tetap aman di perangkat ini.' : at ? `Tersimpan online ${when(at)}` : 'Siap menyimpan online'
/** Title screen: one small button in the corner. */
export function Account() {
  const { enabled, me, state, at, note } = useCloud(), [open, setOpen] = useState(false); if (!enabled) return null
  if (!me) return <div className="acct"><button className="acct-btn" onClick={() => { play('tap'); signIn() }}><Icon n="user" size={20} />Masuk dengan Google</button>{note && <p role="status">{note}</p>}</div>
  return <div className="acct"><button className="acct-btn" aria-expanded={open} onClick={() => { play('tap'); setOpen(!open) }}><Icon n={state === 'offline' ? 'bell' : 'check'} size={18} />{me.name}</button>{open && <div className="acct-menu"><b>{me.email}</b><p>{status(state, at)}</p><button className="btn" onClick={() => { play('tap'); void sync() }}>Samakan sekarang</button><button className="btn" onClick={() => { play('close'); setOpen(false); void signOut() }}>Keluar</button></div>}</div>
}
/** Settings: status, sign in or out, and a way to remove everything from the server. */
export function CloudBox() {
  const { enabled, me, state, at } = useCloud(), save = useStore(s => s.save), [sure, setSure] = useState(false), [msg, setMsg] = useState(''); if (!enabled) return null
  return <><h3>Simpanan online</h3>{!me ? <><p className="soft">Masuk supaya progresmu bisa dilanjutkan di perangkat lain.</p><button className="btn" onClick={() => { play('tap'); void save().then(signIn) }}>Masuk dengan Google</button></> : <><p className="soft" role="status">{me.email}. {msg || status(state, at)}</p><p className="soft"><a href="./privasi.html" target="_blank" rel="noreferrer">Data apa yang disimpan</a>. Foto dan video dari kamera HP hanya tersimpan di perangkat ini.</p>
    {sure ? <><p className="fix">Semua simpanan online dan data akunmu di server akan dihapus. Simpanan di perangkat ini tetap ada.</p><div className="acct-row"><button className="btn" onClick={() => setSure(false)}>Batal</button><button className="btn warn" onClick={() => void erase().then(ok => { setSure(false); if (!ok) setMsg('Belum berhasil dihapus. Coba lagi saat tersambung internet.') })}>Hapus data online</button></div></> : <div className="acct-row"><button className="btn" onClick={() => void save().then(sync)}>Samakan sekarang</button><button className="btn" onClick={() => void signOut()}>Keluar</button><button className="btn" onClick={() => setSure(true)}>Hapus data online</button></div>}</>}</>
}
const Card = ({ f, t, pick }: { f: SaveFile; t: string; pick: () => void }) => <button onClick={pick}><small>{t}</small><b>{f.state.name}</b><span>Level {f.state.level}, hari {E.day(f.state.minutes)}</span><span>{E.rupiah(f.state.money)}</span><em>Disimpan {when(f.savedAt)}</em></button>
/** Two devices went different ways: show both and let the player decide. */
export function Clashes() {
  const c = useCloud(s => s.clash[0]) as Clash | undefined; if (!c) return null; const go = (k: 'here' | 'there') => { play('good'); void settle(c, k) }
  return <div className="clash" role="dialog" aria-modal="true" aria-labelledby="cl-t"><div><h2 id="cl-t">Mau lanjut yang mana?</h2><p>Slot {c.slot} punya dua progres berbeda. Yang tidak dipilih akan terganti.</p><section><Card f={c.here} t="Di perangkat ini" pick={() => go('here')} /><Card f={c.there} t="Simpanan online" pick={() => go('there')} /></section></div></div>
}
