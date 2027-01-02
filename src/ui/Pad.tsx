import { useEffect, useRef, useState, type PointerEvent as PE } from 'react'
import { play } from '../audio'
import { C } from '../core/content'
import * as E from '../core/engine'
import { stage } from '../render/stage'
import { useStore } from '../store'
import { Icon } from './bits'
import { guestMenu } from './Bersama'
import { interact, petMenu, talkNpc } from './interactions'
/** One picture per kind of place, since the button carries no words. */
const GAMBAR: Record<string, string> = { work: 'task', scroll: 'moon', cook: 'panci', dress: 'gaya', read: 'learn', warung: 'shop', pick: 'tree', pet: 'paw', map: 'map', iklan: 'flag', inspire: 'bulb', jog: 'lari', cafe: 'b_kopi', readstall: 'learn', hangout: 'social', baring: 'moon', wfc: 'task', mancing: 'fish', petdoor: 'paw', balap: 'bike', office: 'career', board: 'quest', ruang: 'learn', ruko: 'career', shopbaju: 'gaya', shopkamar: 'sofa', shopalat: 'camera', capit: 'trophy', koin: 'coin', panggung: 'star', direktori: 'map', eskrim: 'shop', minuman: 'b_jus', photo: 'camera', bioskop: 'film', arkade: 'trophy', foodcourt: 'hunger', santai: 'sun', adopsi: 'paw', pakan: 'paw', duduk: 'sofa', warungpantai: 'hunger', kelapa: 'b_jus', jagung: 'hunger', voli: 'mood', sender: 'sun', selonjor: 'sun', rebah: 'moon', daftar: 'sakit', loket: 'perisai', apotek: 'sakit', belanja: 'shop', gear: 'skate', tantangan: 'trophy', tim_soal: 'chat', kantor_brief: 'quest', kantor_kopi: 'b_kopi', kantor_temui: 'chat', loteng: 'learn', mandi: 'mandi', masak: 'panci', nonton: 'film', rencana: 'task', baca: 'learn', wadai: 'b_kue', serve: 'shop' }
type Near = { key: string; label: string; icon: string; go: (x: number, y: number) => void }
const reach = (): Near | null => {
  const n = stage?.near(); if (!n) return null
  if (n.kind === 'npc') return { key: 'n' + n.id, label: C.npcs.find(x => x.id === n.id)!.name, icon: 'chat', go: () => talkNpc(n.id) }
  if (n.kind === 'pet') return { key: 'p' + n.id, label: n.name, icon: 'paw', go: (x, y) => petMenu(n.id, x, y) }
  if (n.kind === 'guest') return { key: 'g' + n.id, label: n.name, icon: 'chat', go: (x, y) => guestMenu(n.id, x, y) }
  const g = useStore.getState().g!, s = n.spot; return { key: 's' + s.id, label: s.id === 'kosdoor' ? E.kosHouse(g).name : s.label, icon: s.exit ? 'pintu' : GAMBAR[s.actions[0]] ?? 'search', go: (x, y) => interact(s, x, y) }
}
/** Touch screens walk with this stick, so a finger anywhere else is free to turn the camera. A light push walks, a full push runs. */
export function Pad() {
  const knob = useRef<HTMLElement>(null), base = useRef<HTMLDivElement>(null), [near, setNear] = useState<Near | null>(null), id = useRef<number | null>(null)
  const go = (x: number, z: number) => { if (stage) { stage.pad.x = Math.hypot(x, z) < 0.16 ? 0 : x; stage.pad.z = Math.hypot(x, z) < 0.16 ? 0 : z } if (knob.current) knob.current.style.transform = `translate(${x * 62}%, ${z * 62}%)` }, stop = () => { id.current = null; base.current?.classList.remove('on'); go(0, 0) }
  useEffect(() => { const t = setInterval(() => { const n = reach(); setNear(o => (o?.key === n?.key ? o : n)) }, 160), h = () => document.hidden && stop(); document.addEventListener('visibilitychange', h); return () => { clearInterval(t); document.removeEventListener('visibilitychange', h); stop() } }, []) // eslint-disable-line
  const at = (e: PE<HTMLDivElement>) => { const r = e.currentTarget.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width - 0.5) * 2.7, z = ((e.clientY - r.top) / r.height - 0.5) * 2.7, l = Math.max(1, Math.hypot(x, z)); go(x / l, z / l) }
  return <><div ref={base} className="pad" role="group" aria-label="Analog jalan" onPointerDown={e => { e.preventDefault(); if (id.current !== null) return; id.current = e.pointerId; e.currentTarget.classList.add('on'); try { e.currentTarget.setPointerCapture(e.pointerId) } catch { /* synthetic */ } at(e) }} onPointerMove={e => { if (e.pointerId === id.current) at(e) }} onPointerUp={e => { if (e.pointerId === id.current) stop() }} onPointerCancel={stop} onLostPointerCapture={stop} onContextMenu={e => e.preventDefault()}><i ref={knob} /></div>
    {near && <button className="near" aria-label={near.label} title={near.label} onClick={e => { const r = e.currentTarget.getBoundingClientRect(); play('tap'); near.go(r.left + r.width / 2, r.top) }}><Icon n={near.icon} size={30} /></button>}</>
}
