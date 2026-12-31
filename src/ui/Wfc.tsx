import { useEffect, useRef, useState } from 'react'
import { play } from '../audio'
import { C } from '../core/content'
import * as E from '../core/engine'
import * as F from '../core/wfc'
import { KAFE } from '../core/kafe'
import { cafe } from '../core/nama'
import { menahan } from '../core/wadai'
import type { Spot } from '../core/schema'
import { bingkai, type Sikap } from '../render/meja'
import { stage } from '../render/stage'
import { onScreen, vh, vw } from '../rotate'
import { adIn, count } from '../sponsor'
import { useStore } from '../store'
import { useWfc } from '../wfc'
import { Icon } from './bits'
import { clearDesk, Desktop } from './Desktop'
const S = () => useStore.getState()
const lama = (m: number) => { const j = Math.floor(m / 60), n = Math.floor(m % 60); return j ? `${j} jam ${n} mnt` : `${n} mnt` }
/** Sit down and open the laptop: from here on you look through your own eyes. */
export function mulaiWfc(s: Spot) {
  stage!.useSpot(s, () => { const g = S().g!; if (!(g.place in KAFE)) return; play('ketik'); S().mut(x => F.mulai(x)); clearDesk(); useWfc.setState({ sesi: { place: g.place, from: S().g!.minutes, minum: false, sikap: 'santai' } }); stage!.pov(true); S().open('computer') })
}
/** Close the lid and see what the session was worth. */
export function selesaiWfc() {
  const w = useWfc.getState().sesi; if (!w) return; useWfc.setState({ sesi: null }); let h: F.Hasil | null = null; if (S().g) S().mut(g => { h = F.selesai(g, w.from); const r = h as F.Hasil; E.toast(g, r.xp ? `WFC ${lama(r.menit)}: +${r.xp} XP, suasana hati naik` : r.menit < F.MINIMAL ? `WFC ${lama(r.menit)}. Mulai 30 menit ada bonusnya` : `WFC ${lama(r.menit)}. Bonus hari ini sudah penuh`, r.xp ? 'good' : undefined) }); stage?.pov(false); if (S().panel === 'computer') { play('close'); S().open(null) }
}
export function Wfc() {
  const w = useWfc(s => s.sesi)!, g = useStore(s => s.g)!, layar = useRef<HTMLDivElement>(null), [menu, setMenu] = useState(false), [, again] = useState(0), W = vw(), H = vh(), big = bingkai('dekat', W, H), ke = (k: Sikap) => { play('tap'); setMenu(false); useWfc.setState({ sesi: { ...w, sikap: k } }); stage!.sikap = k }, hold = menahan(g)
  useEffect(() => onScreen(() => again(n => n + 1)), [])
  // the real screen follows the painted one, frame by frame
  useEffect(() => { stage!.kaca = r => { const el = layar.current; if (el) { el.style.transform = `translate(${r.x}px,${r.y}px) scale(${r.h / bingkai('dekat', vw(), vh()).h})`; el.style.visibility = r.y > vh() * 0.9 ? 'hidden' : 'visible' } }; const t = () => stage?.ketuk(); addEventListener('keydown', t, true); addEventListener('pointerdown', t, true); return () => { if (stage) stage.kaca = null; removeEventListener('keydown', t, true); removeEventListener('pointerdown', t, true) } }, [])
  useEffect(() => { const a = adIn(KAFE[w.place].slot); count(a, 'lihat'); const i = setInterval(() => count(adIn(KAFE[w.place].slot), 'lihat'), 60000); return () => clearInterval(i) }, []) // eslint-disable-line
  const order = (id: string) => { let ok = false; S().mut(x => { ok = F.minum(x, w.place as E.Eatery, id) }); if (!ok) return; play('coin'); setTimeout(() => play('gelas'), 500); setMenu(false); useWfc.setState({ sesi: { ...w, minum: true } }); stage!.gelas() }
  const pandang = useRef<{ x: number; y: number } | null>(null)
  return <div className={`wfc ${w.sikap}`}><div className="wfc-lihat" onPointerDown={e => { if (w.sikap !== 'lihat') return; pandang.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId) }} onPointerMove={e => { const p = pandang.current; if (!p) return; stage!.toleh(e.clientX - p.x, e.clientY - p.y); pandang.current = { x: e.clientX, y: e.clientY } }} onPointerUp={() => { pandang.current = null }} onPointerCancel={() => { pandang.current = null }} />
    <div className="wfc-screen" ref={layar} style={{ width: big.w, height: big.h }}><Desktop /></div>
    {w.sikap !== 'dekat' && <div className="wfc-info"><b>{cafe(w.place)}</b><span>{E.clock(g.minutes)}</span><small>WFC {lama(Math.max(0, g.minutes - w.from))}{w.minum ? ', fokus penuh' : ''}</small></div>}
    <nav className="wfc-nav" aria-label="Sesi WFC">{w.sikap === 'lihat' ? <button className="main" onClick={() => ke('santai')}><i><Icon n="gig" size={24} /></i>Kerja lagi</button> : <><button onClick={() => ke(w.sikap === 'dekat' ? 'santai' : 'dekat')}><i><Icon n={w.sikap === 'dekat' ? 'back' : 'search'} size={24} /></i>{w.sikap === 'dekat' ? 'Mundur' : 'Dekatkan'}</button><button onClick={() => ke('lihat')}><i><Icon n="globe" size={24} /></i>Lihat kafe</button></>}<button aria-expanded={menu} onClick={() => { play('open'); setMenu(!menu) }}><i><Icon n="hunger" size={24} /></i>Pesan</button><button className="off" onClick={selesaiWfc}><i><Icon n="close" size={24} /></i>Selesai</button></nav>
    {menu && <div className="wfc-menu" role="dialog" aria-label="Pesan ke meja"><h3>Pesan ke meja</h3><p>{hold ? 'Sedang puasa. Tunggu jam 18.00, ya.' : w.minum ? 'Fokusmu sudah penuh. Boleh tambah lagi.' : 'Dengan pesanan di meja, tugas selesai 15% lebih cepat.'}</p>{C.economy[w.place as E.Eatery].map(f => <button key={f.id} disabled={hold || g.money < f.cost} onClick={() => order(f.id)}><b>{f.name}</b><em>{E.rupiah(f.cost)}</em></button>)}</div>}
  </div>
}
