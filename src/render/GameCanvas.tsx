import { Canvas, invalidate, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { isTouch, scale } from '../rotate'
import { comeBack } from '../ui/Update'
import * as E from '../core/engine'
import { interact, petMenu, talkNpc } from '../ui/interactions'
import { guestMenu } from '../ui/Bersama'
import { busy, useStore } from '../store'
import { isKafe } from '../core/kafe'
import { useWfc } from '../wfc'
import { setStage, Stage } from './stage'

/** Test handles, see main.tsx. */
const LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
/** The resolution in use, so a re-render of the canvas never puts it back to the first value. */
let tajam = 1
/** When the picture last moved, so a frozen one is noticed. */
export const denyut = { t: 0, n: 0 }; const HP = isTouch(), galat = new Set<string>()
function Loop({ stage }: { stage: Stage }) {
  const { camera, gl, scene, setDpr: ubah } = useThree(), setDpr = (d: number) => { tajam = d; ubah(d) }, langit = useRef(''), genap = useRef(0);
  // changing the size of a canvas wipes it: draw at once, so an empty picture is never shown
  useEffect(() => { const asli = gl.setSize.bind(gl); gl.setSize = ((w: number, h: number, css?: boolean) => { asli(w, h, css); if (stage.ready && !gl.getContext().isContextLost()) gl.render(scene, camera) }) as typeof gl.setSize; return () => { gl.setSize = asli } }, [gl, scene, camera, stage])
  useEffect(() => { stage.lens.attach(gl, scene, camera as THREE.PerspectiveCamera) }, [stage, gl, scene, camera]); const acc = useRef({ t: 0, n: 0, slow: 0, fast: 0, dpr: 1, batas: 9, sejak: 0, hemat: 0, naik: 0 }), clock = useRef(0)
  const quality = useStore(s => s.settings.quality)
  useEffect(() => { scene.background = stage.bg; scene.fog = stage.fog; return () => { scene.background = null; scene.fog = null } }, [scene, stage])
  // three steps of lightness: what this phone needed last time is where it starts today
  const bayang = (h: number) => { stage.hemat = h; const on = h < 2; if (gl.shadowMap.enabled === on) return; gl.shadowMap.enabled = on; gl.shadowMap.needsUpdate = true; scene.traverse(o => { const m = (o as THREE.Mesh).material as THREE.Material | undefined; if (m) m.needsUpdate = true }) }
  useEffect(() => { const a = acc.current, max = Math.min(devicePixelRatio, quality === 'high' ? 2 : 1.5) * scale(), d = quality === 'low' ? 0.75 : max, h = quality === 'low' ? 2 : quality === 'auto' ? ingat.baca() : 0; a.dpr = quality === 'auto' && h ? Math.min(d, scale()) : d; a.batas = 9; a.hemat = h; setDpr(a.dpr); bayang(h) }, [quality, gl, scene]) // eslint-disable-line
  useEffect(() => useStore.subscribe((s, p) => { if (s.g !== p.g && s.g && (s.g.place !== stage.envId || s.g.look !== p.g?.look || s.g.slots !== p.g?.slots || Object.keys(s.g.flags).length !== Object.keys(p.g?.flags ?? {}).length || JSON.stringify(s.g.slots) !== '')) void stage.sync() }), [stage])
  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.066), st = useStore.getState(); denyut.t = performance.now()
    // shadows on a phone are drawn every other frame, or every fourth on a slow one: nobody sees it, and it saves a quarter of the work
    if (HP) { gl.shadowMap.autoUpdate = false; if (++genap.current % (stage.hemat ? 4 : 2) === 0) gl.shadowMap.needsUpdate = true }
    // one part that stumbles must never freeze the whole picture
    try { stage.update(dt, camera as THREE.PerspectiveCamera) } catch (e) { const m = String((e as Error)?.message ?? e); if (!galat.has(m)) { galat.add(m); reportError(e) } stage.darurat(dt, camera as THREE.PerspectiveCamera) } if (stage.ready) denyut.n++
    // the page behind the canvas wears the colour of the sky, whatever the browser may show for an instant
    if (stage.ready) { const c = '#' + stage.bg.getHexString(); if (c !== langit.current) { langit.current = c; const el = gl.domElement.closest<HTMLElement>('.world'); if (el) el.style.backgroundColor = c; document.body.style.backgroundColor = c } }
    // game clock
    if (st.g && (!busy(st) || ((st.panel === 'phone' || (stage.kerja && isKafe(stage.envId) && st.panel === 'computer')) && !st.reward && !st.challenge && !st.talk && !st.fade)) && st.speed && st.g.place !== 'bersama' && stage.ready && !stage.langit && !stage.film) { clock.current += raw * st.speed; if (clock.current > 0.5) { const n = clock.current; clock.current = 0; st.mut(g => E.tick(g, Math.min(4, n) * C_MIN())) } }
    // adaptive resolution: drop when slow, climb back when there is headroom
    const a = acc.current; a.t += raw; a.n++; if (a.t > 2) { const fps = a.n / a.t; if (LOCAL) (window as unknown as { __fps: number }).__fps = fps; a.t = a.n = 0; if (quality === 'auto') { if (performance.now() - a.sejak > 120000) a.batas = 9; const max = Math.min(devicePixelRatio * scale(), 1.5 * scale(), a.batas); a.slow = fps < 27 && !document.hidden && stage.ready ? a.slow + 1 : 0; if (a.hemat && fps > 56 && a.dpr >= max && a.naik < 1 && ++a.fast > 12) { /* a phone that was only busy for a moment gets everything back, once */ a.naik++; a.fast = 0; a.hemat = 0; bayang(0); ingat.tulis(0) } else if (a.slow > 2 && a.dpr <= scale() && a.hemat < 2) { /* shadows and passers-by go before the picture gets blurry */ a.slow = 0; a.hemat++; a.fast = 0; bayang(a.hemat); ingat.tulis(a.hemat) } else if (fps < 27 && a.dpr > (a.hemat < 2 ? scale() : 0.6)) { /* what was too heavy a moment ago is not tried again for two minutes, or the picture would keep jumping */ a.dpr = Math.max(0.6, a.dpr - 0.2); a.batas = a.dpr; a.sejak = performance.now(); a.fast = 0; setDpr(a.dpr) } else if (fps > 56 && a.dpr < max - 0.01 && ++a.fast > 4) { a.fast = 0; a.dpr = Math.min(max, a.dpr + 0.15); setDpr(a.dpr) } } }
  })
  return <primitive object={stage.scene} />
}
import { C } from '../core/content'
const C_MIN = () => C.economy.minutesPerSecond

/** How light this device had to go, kept for three days. */
const ingat = { baca: () => { try { const [h, t] = (localStorage.getItem('jp:hemat') ?? '').split(' ').map(Number); return h > 0 && Date.now() - t < 2592e5 ? Math.min(2, h) : 0 } catch { return 0 } }, tulis: (h: number) => { try { localStorage.setItem('jp:hemat', `${h} ${Date.now()}`) } catch { /* private window */ } } }
export function GameCanvas() {
  const irit = useStore(s => s.settings.quality === 'low')
  const stage = useMemo(() => new Stage(), []), host = useRef<HTMLDivElement>(null), cam = useRef<THREE.Camera | null>(null), kafe = useWfc(s => !!s.sesi), full = useStore(s => !!(s.challenge || (s.panel === 'computer' && !kafe) || s.panel === 'pause' || s.panel === 'wardrobe'))
  useEffect(() => { denyut.n = 0; denyut.t = performance.now(); setStage(stage); void stage.sync(true); return () => { setStage(null); stage.dispose(); document.body.style.backgroundColor = '' } }, [stage])
  useEffect(() => {
    const el = host.current!, pts = new Map<number, { x: number; y: number }>(); let moved = 0, pinch = 0, last = { x: 0, y: 0 }
    const ray = (e: PointerEvent) => { const r = el.getBoundingClientRect(), v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), rc = new THREE.Raycaster(); rc.setFromCamera(v, cam.current!); return rc.ray }
    const down = (e: PointerEvent) => { if (stage.builder.on && cam.current && !pts.size && stage.builder.grab(ray(e))) { pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; try { el.setPointerCapture(e.pointerId) } catch { /* synthetic */ } return } pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (pts.size === 1) { moved = 0; last = { x: e.clientX, y: e.clientY } } if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); moved = 99 } try { el.setPointerCapture(e.pointerId) } catch { /* synthetic pointers */ } }
    const move = (e: PointerEvent) => { const p = pts.get(e.pointerId); if (!p) return; p.x = e.clientX; p.y = e.clientY; if (stage.builder.held) { stage.builder.drag(ray(e)); return } if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (stage.lens.on) stage.lens.zoom(pinch / d); else stage.cam.tDist *= pinch / d; pinch = d; return } const dx = e.clientX - last.x, dy = e.clientY - last.y; moved += Math.abs(dx) + Math.abs(dy); if (stage.lens.on) stage.lens.turn(dx, dy); else if (moved > 8) { stage.cam.tYaw -= dx * 0.0075; stage.cam.tPitch += dy * 0.005 } last = { x: e.clientX, y: e.clientY } }
    const up = (e: PointerEvent) => { if (stage.builder.held) { pts.delete(e.pointerId); stage.builder.drop(); return } if (stage.builder.on && pts.size === 1 && moved <= 8 && e.type !== 'pointercancel') stage.builder.select(null); const tap = pts.size === 1 && moved <= 8; pts.delete(e.pointerId); if (!tap || e.type === 'pointercancel' || !cam.current || !stage.ready) return; const st = useStore.getState(); if (busy(st)) return; const r = el.getBoundingClientRect(), v = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), rc = new THREE.Raycaster(); rc.setFromCamera(v, cam.current); const h = stage.pick(rc.ray); if (st.menu) st.set({ menu: null }); if (!h) return; if (h.kind === 'ground') { if (isTouch()) return; stage.ping(h.x, h.z); stage.walkTo(h.x, h.z) } else if (h.kind === 'npc') talkNpc(h.id); else if (h.kind === 'pet') petMenu(h.id, e.clientX, e.clientY); else if (h.kind === 'guest') guestMenu(h.id, e.clientX, e.clientY); else interact(h.spot, e.clientX, e.clientY) }
    const wheel = (e: WheelEvent) => { e.preventDefault(); if (stage.lens.on) { stage.lens.zoom(1 + Math.sign(e.deltaY) * 0.07); return } stage.cam.tDist *= 1 + Math.sign(e.deltaY) * 0.09 }
    const kd = (e: KeyboardEvent) => { if ((e.target as HTMLElement).closest?.('input,textarea,[contenteditable]')) return; const k = e.key.toLowerCase(); stage.keys.add(k); if (k === 'q') stage.cam.tYaw -= 0.4; if (k === 'e') stage.cam.tYaw += 0.4 }, ku = (e: KeyboardEvent) => { stage.keys.delete(e.key.toLowerCase()) }, bl = () => stage.keys.clear()
    el.addEventListener('pointerdown', down); el.addEventListener('pointermove', move); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up); el.addEventListener('wheel', wheel, { passive: false }); addEventListener('keydown', kd); addEventListener('keyup', ku); addEventListener('blur', bl)
    return () => { el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', up); el.removeEventListener('wheel', wheel); removeEventListener('keydown', kd); removeEventListener('keyup', ku); removeEventListener('blur', bl) }
  }, [stage])
  // phones with a 120 Hz screen draw 60 times a second, and the thrifty setting 30: less heat, and the battery lasts longer
  useEffect(() => { if (full || !(HP || irit)) return; let raf = 0, last = 0; const jeda = irit ? 29 : 10, f = (t: number) => { raf = requestAnimationFrame(f); if (t - last < jeda) return; last = t; invalidate() }; raf = requestAnimationFrame(f); return () => cancelAnimationFrame(raf) }, [full, irit])
  // a picture that stands still while the game goes on: wake it, and if that does not help, save and come back to the same place
  useEffect(() => {
    if (full) return; let diam = 0; denyut.t = performance.now(); const lagi = () => { denyut.t = performance.now(); diam = 0 }, t = setInterval(() => { if (document.hidden || performance.now() - denyut.t < 1500) { diam = 0; return } diam++; if (diam === 2 || diam === 4) invalidate(); if (diam === 7) { reportError(new Error('Gambar berhenti')); void comeBack() } }, 1000)
    document.addEventListener('visibilitychange', lagi); return () => { clearInterval(t); document.removeEventListener('visibilitychange', lagi) }
  }, [full])
  return <div ref={host} className="world" data-paused={full}>
    <Canvas shadows={{ type: THREE.PCFShadowMap }} frameloop={full ? 'never' : HP || irit ? 'demand' : 'always'} dpr={tajam} camera={{ fov: 32, near: 0.1, far: 70 }} gl={{ antialias: true, powerPreference: 'high-performance' }} onCreated={s => { cam.current = s.camera; s.gl.toneMapping = THREE.NoToneMapping; s.gl.domElement.addEventListener('webglcontextlost', e => { e.preventDefault(); /* most of the time the phone hands the graphics back within a moment */ setTimeout(() => { if (!s.gl.getContext().isContextLost()) return; void comeBack().then(ok => ok || useStore.setState({ error: 'Tampilan 3D terhenti. Progresmu sudah tersimpan. Muat ulang untuk melanjutkan.' })) }, 3000) }); s.gl.domElement.addEventListener('webglcontextrestored', () => { s.gl.shadowMap.needsUpdate = true }); if (LOCAL) Object.assign(window, { __gl: s.gl, __at: (x: number, y: number, z: number) => { const v = new THREE.Vector3(x, y, z).project(s.camera), r = s.gl.domElement.getBoundingClientRect(); return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height] }, __stage: () => ({ env: stage.envId, ready: stage.ready, pos: stage.player.pos.toArray(), anim: stage.player.c.current, idle: !stage.player.steps.length && !stage.player.path.length, seated: !!stage.player.seated, cam: stage.cam, tris: stage.player.c.triangles, npcs: [...stage.npcs].filter(([, n]) => n.place === stage.envId).map(([id, n]) => ({ id, pos: n.pos.toArray(), idle: !n.steps.length && !n.path.length, spot: n.spot, seated: !!n.seated })) }) }) }}><Loop stage={stage} /></Canvas>
  </div>
}
