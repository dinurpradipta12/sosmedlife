import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useMemo } from 'react'
import type { Look } from '../core/schema'
import type { Pic, Who } from '../core/social'
import { Character } from '../render/character'
import type { Mood } from '../render/face'
import { buildPlace, lookOf, photo, photoNow } from '../render/photo'
import { media } from '../media'
import { useStore } from '../store'
/** A picture taken in the game world. */
/** Shows one of the player's own pictures; videos loop. */
export function Mine({ id, className = '', alt = '', still }: { id: string; className?: string; alt?: string; still?: boolean }) {
  const box = useRef<HTMLCanvasElement>(null), [m, set] = useState<Awaited<ReturnType<typeof media>> | undefined>(undefined), calm = useStore(s => s.settings.reduceMotion)
  useEffect(() => { let on = true; void media(id).then(x => on && set(x)); return () => { on = false } }, [id])
  useEffect(() => { if (!m || m.kind !== 'video' || still) return; const fr = m.src.map(u => { const i = new Image(); i.src = u; return i }); let k = 0; const t = setInterval(() => { const c = box.current, i = fr[k % fr.length]; if (c && i.complete && i.naturalWidth) { if (c.width !== i.naturalWidth) { c.width = i.naturalWidth; c.height = i.naturalHeight } c.getContext('2d')!.drawImage(i, 0, 0); if (!calm || k < 1) k++ } }, 1000 / m.fps); return () => clearInterval(t) }, [m, still, calm])
  if (m === undefined) return <span className={`shot wait ${className}`} />; if (!m) return <span className={`shot gone ${className}`}>Berkas foto ini tidak ada di perangkat ini</span>
  return m.kind === 'foto' || still ? <img className={`shot mine ${className}`} src={m.src[0]} alt={alt} draggable={false} /> : <canvas ref={box} className={`shot mine ${className}`} role="img" aria-label={alt} />
}
export function Shot(o: Parameters<typeof Made>[0]) { return o.pic.shot && o.size !== 'face' ? <Mine id={o.pic.shot} alt={o.alt} className={`${o.size ?? 'square'} ${o.className ?? ''}`} /> : <Made {...o} /> }
function Made({ pic, size = 'square', alt = '', className = '' }: { pic: Pic; size?: 'square' | 'tall' | 'face'; alt?: string; className?: string }) {
  const look = useStore(s => s.g!.look), key = JSON.stringify(pic) + size, [src, set] = useState(() => photoNow(pic, look, size))
  useEffect(() => { let on = true; const hit = photoNow(pic, look, size); if (hit) { set(hit); return } if (size !== 'square') set(undefined); photo(pic, look, size, () => on).then(u => { if (on && u) set(u) }, () => {}); return () => { on = false } }, [key, look]) // eslint-disable-line
  return src ? <img className={`shot ${size} ${className}`} src={src} alt={alt} draggable={false} /> : <span className={`shot ${size} wait ${className}`} role="img" aria-label={alt} />
}
const TINT = ['#f6cdb8', '#cfe3c0', '#f7dc9c', '#d9cdec', '#c4e0e6', '#f3c4cc']
export function Avatar({ w, ring, onClick, s = 38 }: { w: Who; ring?: 'new' | 'old'; onClick?: () => void; s?: number }) {
  const c = TINT[[...w.id].reduce((a, x) => a + x.charCodeAt(0), 0) % 6], inner = w.color && !w.npc ? <span className="mark" style={{ background: w.color, fontSize: s * 0.42 }}>{w.name[0]}</span> : <Shot size="face" pic={{ who: w.me && !w.npc ? 'me' : w.npc ?? w.id, place: c, mood: 'happy' }} />
  return onClick ? <button className={`ava ${ring ?? ''}`} style={{ width: s, height: s }} onClick={onClick} aria-label={w.handle}>{inner}</button> : <span className={`ava ${ring ?? ''}`} style={{ width: s, height: s }}>{inner}</span>
}
/** A moving clip: the character really performs it. */
function Act({ pic, look, still }: { pic: Pic; look: Look; still: boolean }) {
  const c = useMemo(() => new Character(), []), root = useMemo(() => new THREE.Group(), []), { scene } = useThree(), who = JSON.stringify(look)
  useEffect(() => { c.group.visible = false; void c.setLook({ ...look, hand: undefined }).then(() => { c.group.visible = true }) }, [who, c]) // eslint-disable-line
  useEffect(() => { if (c.ready) c.play(pic.pose ?? 'idle', 0.2); else c.current = pic.pose ?? 'idle'; c.mood = (pic.mood as Mood) ?? 'happy' }, [pic.pose, pic.mood, c])
  useEffect(() => { let on = true; void buildPlace(pic.place ?? 'kota').then(g => { if (!on) return; root.clear(); root.add(g); scene.background = new THREE.Color(g.userData.sky) }); return () => { on = false } }, [pic.place, root, scene]); useEffect(() => () => c.dispose(), [c])
  useFrame(({ camera, clock }, dt) => { const t = clock.elapsedTime, k = still ? 0 : 1; c.update(still ? 0.0001 : Math.min(dt, 0.05)); c.talking = pic.pose === 'talk'; c.group.rotation.y = Math.sin(t * 0.5) * 0.22 * k; camera.position.set(Math.sin(t * 0.35) * 0.5 * k, 1.12, 5 - Math.sin(t * 0.4) * 0.35 * k); camera.lookAt(0, 0.86, 0) })
  return <><primitive object={root} /><primitive object={c.group} /></>
}
export function Clip({ pic, still = false }: { pic: Pic; still?: boolean }) { const me = useStore(s => s.g!.look); return <Canvas className="vclip" dpr={[1, 1.5]} camera={{ fov: 27, near: 0.1, far: 40 }} gl={{ antialias: true }} onCreated={s => { s.gl.toneMapping = THREE.NoToneMapping }}><hemisphereLight args={['#fffaf4', '#e9c6ac', 2.1]} /><directionalLight position={[1.5, 4, 4]} intensity={1.5} color="#fff5e6" /><Act pic={pic} look={lookOf(pic.who, me)} still={still} /></Canvas> }
