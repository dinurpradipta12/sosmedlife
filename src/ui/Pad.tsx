import { useEffect, useRef, useState, type PointerEvent as PE } from 'react'
import { play } from '../audio'
import { C } from '../core/content'
import * as E from '../core/engine'
import { stage } from '../render/stage'
import { useStore } from '../store'
import { Icon } from './bits'
import { interact, talkNpc } from './interactions'
type Near = { key: string; label: string; icon: string; go: (x: number, y: number) => void }
const reach = (): Near | null => {
  const n = stage?.near(); if (!n) return null
  if (n.kind === 'npc') return { key: 'n' + n.id, label: C.npcs.find(x => x.id === n.id)!.name, icon: 'chat', go: () => talkNpc(n.id) }
  const g = useStore.getState().g!, s = n.spot; return { key: 's' + s.id, label: s.id === 'kosdoor' ? E.kosHouse(g).name : s.label, icon: s.exit ? 'home' : 'search', go: (x, y) => interact(s, x, y) }
}
/** Touch screens walk with this pad, so a finger anywhere else is free to turn the camera. Sliding across it changes direction, corners walk diagonally, and holding on breaks into a run. */
export function Pad() {
  const [dir, setDir] = useState({ x: 0, z: 0 }), [near, setNear] = useState<Near | null>(null), id = useRef<number | null>(null)
  const go = (x: number, z: number) => { if (!stage) return; if (!x && !z) stage.pad.held = 0; stage.pad.x = x; stage.pad.z = z; setDir(d => (d.x === x && d.z === z ? d : { x, z })) }, stop = () => { id.current = null; go(0, 0) }
  useEffect(() => { const t = setInterval(() => { const n = reach(); setNear(o => (o?.key === n?.key ? o : n)) }, 160), h = () => document.hidden && stop(); document.addEventListener('visibilitychange', h); return () => { clearInterval(t); document.removeEventListener('visibilitychange', h); stop() } }, []) // eslint-disable-line
  const at = (e: PE<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5; if (Math.hypot(x, y) < 0.09) return go(0, 0); const a = Math.round(Math.atan2(y, x) / (Math.PI / 4)); go(Math.round(Math.cos((a * Math.PI) / 4)), Math.round(Math.sin((a * Math.PI) / 4))) }
  return <><div className="pad" role="group" aria-label="Tombol jalan" onPointerDown={e => { e.preventDefault(); if (id.current !== null) return; id.current = e.pointerId; try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* synthetic */ } at(e) }} onPointerMove={e => { if (e.pointerId === id.current) at(e) }} onPointerUp={e => { if (e.pointerId === id.current) stop() }} onPointerCancel={stop} onLostPointerCapture={stop} onContextMenu={e => e.preventDefault()}>
      <svg viewBox="0 0 150 150" aria-hidden="true"><path d="M53 16a12 12 0 0 1 12-12h20a12 12 0 0 1 12 12v37h37a12 12 0 0 1 12 12v20a12 12 0 0 1-12 12H97v37a12 12 0 0 1-12 12H65a12 12 0 0 1-12-12V97H16A12 12 0 0 1 4 85V65a12 12 0 0 1 12-12h37z" />{([[0, -1, 0], [1, 0, 90], [0, 1, 180], [-1, 0, 270]] as const).map(([x, z, r]) => <g key={r} transform={`rotate(${r} 75 75)`} className={(x && dir.x === x) || (z && dir.z === z) ? 'on' : ''}><rect x="58" y="9" width="34" height="42" rx="9" /><path className="ar" d="M66 34l9-10 9 10" /></g>)}<circle cx="75" cy="75" r="9" /></svg></div>
    {near && <button className="near" onClick={e => { const r = e.currentTarget.getBoundingClientRect(); play('tap'); near.go(r.left + r.width / 2, r.top) }}><Icon n={near.icon} size={24} />{near.label}</button>}</>
}
