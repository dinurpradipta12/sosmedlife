/** Phone camera mode: the view from the player's own hands, turned around for selfies. */
import * as THREE from 'three'
import { C, PROPS } from '../core/content'
import type { Subject } from '../core/kamera'
import { isFree } from '../core/nav'
import { vh, vw } from '../rotate'
import type { Stage } from './stage'
const V = THREE.Vector3, clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
export type Frame = 'foto' | 'video'
/** Share of the screen the viewfinder covers: square for photos, tall for videos. */
export function finder(kind: Frame) { const W = vw(), H = vh(), tall = H > W, h = kind === 'foto' ? Math.min(H * (tall ? 0.6 : 0.78), W * (tall ? 0.94 : 0.62)) : Math.min(H * (tall ? 0.7 : 0.9), W * 0.62 * (16 / 9)), w = kind === 'foto' ? h : (h * 9) / 16; return { w, h, cy: tall ? H * 0.43 : H * 0.5 } }
export class Lens {
  on = false; selfie = false; yaw = 0; pitch = 0; fov = 38; private s: Stage; private gl: { r: THREE.WebGLRenderer; scene: THREE.Scene; cam: THREE.PerspectiveCamera } | null = null; private shake = 0; pose = 0
  constructor(s: Stage) { this.s = s }
  start() { if (this.on) return; const p = this.s.player; this.on = true; this.selfie = false; this.yaw = p.rot; this.pitch = 0; this.fov = 38; this.s.cancel(); if (p.seated) { p.seated = null; this.s.stepOut() } p.idle = 'idle'; p.c.play('idle', 0); void p.c.equip(undefined) }
  stop() { if (!this.on) return; this.on = false; this.s.player.c.group.visible = true; this.s.player.mood = 'neutral'; this.s.player.c.play('idle') }
  flip() { this.selfie = !this.selfie; this.pitch = 0; this.fov = this.selfie ? 34 : 38 }
  turn(dx: number, dy: number) { const k = this.fov / 38; this.yaw += dx * 0.0042 * k * (this.selfie ? -1 : 1); this.pitch = clamp(this.pitch + dy * 0.0036 * k, -0.7, 0.7) }
  zoom(k: number) { this.fov = clamp(this.fov * k, 14, 58) }
  /** A step forward, back or sideways, only onto free floor. */
  step(f: number, r: number) { const p = this.s.player, a = this.yaw + (this.selfie ? Math.PI : 0); for (const d of [0.35, 0.18]) { const x = p.pos.x + (Math.sin(a) * f - Math.cos(a) * r) * d, z = p.pos.z + (Math.cos(a) * f + Math.sin(a) * r) * d; if (isFree(this.s.grid, x, z)) { p.pos.x = x; p.pos.z = z; this.shake = 0.12; return true } } return false }
  smile(anim: string) { const c = this.s.player.c; c.play(anim, 0.2) }
  place(dt: number, cam: THREE.PerspectiveCamera) {
    const p = this.s.player, fl = this.s.fy(p.pos.x, p.pos.z), H = 1.2 + fl, a = this.yaw, dir = new V(Math.sin(a) * Math.cos(this.pitch), Math.sin(this.pitch), Math.cos(a) * Math.cos(this.pitch)); this.shake = Math.max(0, this.shake - dt); p.rot = a; p.c.group.visible = this.selfie; p.mood = 'happy'
    if (cam.view?.enabled) cam.clearViewOffset(); if (Math.abs(cam.fov - this.fov) > 0.01) { cam.fov += (this.fov - cam.fov) * (1 - Math.exp(-dt * 12)); cam.updateProjectionMatrix() }
    if (this.selfie) { const d = 2.15; cam.position.set(p.pos.x + Math.sin(a) * d, H + 0.12 - this.pitch * 0.9, p.pos.z + Math.cos(a) * d); cam.lookAt(p.pos.x, 1.08 + fl, p.pos.z) }
    else { cam.position.set(p.pos.x + Math.sin(a) * 0.12, H + Math.sin(this.shake * 26) * 0.02, p.pos.z + Math.cos(a) * 0.12); cam.lookAt(cam.position.clone().add(dir)) }
    // the frame sits a little above centre on upright screens, so the picture follows it
    const f = finder('foto'); if (Math.abs(f.cy - vh() / 2) > 2) cam.setViewOffset(vw(), vh(), 0, Math.round(vh() / 2 - f.cy), vw(), vh())
    for (const w of this.s.world!.walls) w.obj.visible = true
  }
  attach(r: THREE.WebGLRenderer, scene: THREE.Scene, cam: THREE.PerspectiveCamera) { this.gl = { r, scene, cam } }
  /** Copies the viewfinder out of a freshly rendered frame. */
  grab(kind: Frame, to: HTMLCanvasElement): void { const { r, scene, cam } = this.gl!, el = r.domElement, f = finder(kind), k = el.width / vw(), w = f.w * k, h = f.h * k, x = to.getContext('2d')!; r.render(scene, cam); x.imageSmoothingQuality = 'high'; x.drawImage(el, (el.width - w) / 2, f.cy * k - h / 2, w, h, 0, 0, to.width, to.height) }
  /** Names everything recognisable inside the frame, most prominent first. */
  see(kind: Frame): Subject[] {
    const cam = this.gl!.cam, f = finder(kind), out: Subject[] = [], fw = f.w / vw(), fh = f.h / vh(), oy = 1 - (2 * f.cy) / vh(), add = (key: string, name: string, x: number, y0: number, y1: number, z: number, wide = 0) => {
      const c = new V(x, (y0 + y1) / 2, z), d = c.distanceTo(cam.position); if (d < 0.35 || d > 13) return; const m = c.clone().project(cam); if (m.z > 1) return; const a = new V(x, y0, z).project(cam), b = new V(x, y1, z).project(cam), px = m.x / fw, py = (m.y - oy) / fh, size = Math.max((b.y - a.y) / 2 / fh, wide ? ((wide / d / (2 * Math.tan((cam.fov * Math.PI) / 360))) * vh()) / f.h : 0); if (Math.abs(px) > 0.95 || Math.abs(py) > 0.98 || size < 0.05 || !this.clear(cam.position, c, key)) return; const old = out.find(o => o.key === key); if (old) { if (size > old.size) Object.assign(old, { size, x: px, y: py }) } else out.push({ key, name, size, x: px, y: py }) }
    if (this.selfie) out.push({ key: 'me', name: 'Kamu', size: 0.8, x: 0, y: 0 })
    for (const [id, n] of this.s.npcs) if (n.place === this.s.envId && n.c.group.visible) add('npc:' + id, C.npcs.find(x => x.id === id)!.name, n.pos.x, 0.05 + this.s.fy(n.pos.x, n.pos.z), (n.seated ? 1.35 : 1.6) + this.s.fy(n.pos.x, n.pos.z), n.pos.z)
    for (const s of this.s.env.spots) { const [x, y, z, w, h] = s.hit; if (s.id === 'cat') continue; add('spot:' + s.id, s.label, x, y - h / 2, y + h / 2, z, w) }
    for (const p of this.s.env.placements) { const name = p.prop && C.briefs.names[p.prop]; if (!name) continue; const m = PROPS[p.prop!]; add('prop:' + p.prop, name, p.x, (p.y ?? 0) + m[1], (p.y ?? 0) + m[4], p.z, m[3] - m[0]) } if (this.s.envId === 'gang') add('prop:cat', C.briefs.names.cat, 1.1, 0, 0.5, -2.25, 0.4)
    return out.sort((a, b) => weight(b) - weight(a)).filter((s, i, l) => l.findIndex(t => t.name === s.name) === i || s.key.startsWith('spot:')).slice(0, 8)
  }
  /** Big buildings hide what stands behind them. */
  private clear(from: THREE.Vector3, to: THREE.Vector3, key: string) { const d = to.clone().sub(from), r = new THREE.Ray(from, d.clone().normalize()), b = new THREE.Box3(), hit = new V(); for (const p of this.s.env.placements) { if (!p.prop || p.wall || key === 'prop:' + p.prop) continue; const m = PROPS[p.prop]; if (!m || m[4] < 1.5 || /tree|lamp|palm|banner|pendant|sign/.test(p.prop)) continue; const y0 = p.y ?? 0; b.min.set(p.x + m[0] * 0.8, y0, p.z + m[2] * 0.8); b.max.set(p.x + m[3] * 0.8, y0 + m[4], p.z + m[5] * 0.8); if (Math.abs(p.r % 180) === 90) { b.min.set(p.x - m[5] * 0.8, y0, p.z - m[3] * 0.8); b.max.set(p.x + m[5] * 0.8, y0 + m[4], p.z + m[3] * 0.8) } if (b.containsPoint(to) || b.distanceToPoint(to) < 0.9) continue; if (r.intersectBox(b, hit) && hit.distanceTo(from) < d.length() - 0.3) return false } return true }
}
const weight = (s: Subject) => Math.min(s.size, 1.1) * (1.25 - Math.hypot(s.x, s.y * 0.8) * 0.7) * (s.key.startsWith('npc') || s.key === 'me' ? 1.5 : 1)
