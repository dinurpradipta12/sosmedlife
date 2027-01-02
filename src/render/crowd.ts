/** Everyone else in the shared room: real players, and a few residents who are clearly marked as NPCs. */
import * as THREE from 'three'
import { C } from '../core/content'
import { findPath, isFree, type Grid, type P2 } from '../core/nav'
import type { Look } from '../core/schema'
import { speak, useRoom, type Person } from '../net'
import { Character } from './character'
/** Resting poses, and how far below a chair they sit. */
const RENDAH: Record<string, number> = { selonjor: -0.36, rebah: 0, sender: 0.17 }, duduk = (a: string) => a === 'seatedIdle' || a in RENDAH, pose = (b: Body) => { b.c.selonjor = b.p.a === 'selonjor' || b.p.a === 'sender'; b.c.sandar = b.p.a === 'sender' ? 0.52 : 0; b.c.play(b.p.a === 'rebah' ? 'sleep' : 'seatedIdle', 0.2) }
interface Body { c: Character; x: number; z: number; r: number; p: Person; play: { a: string; until: number } | null; path: P2[]; wait: number; look: string; jam?: number; /** Stopped just short of this server position because somebody stands there. */ still?: [number, number] }
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
const HOME: { id: string; look: string; name: string; x: number; z: number; lines: string[] }[] = [
  { id: 'npc:citra', look: 'Citra', name: 'Citra', x: 1.2, z: -1.6, lines: ['Ada yang mau teh? Airnya baru mendidih.', 'Kontenmu yang kemarin lucu, lho.', 'Aku nunggu jemuran kering dulu.', 'Wifi di sofa paling kencang, percaya deh.'] },
  { id: 'npc:bayu', look: 'Bayu', name: 'Bayu', x: -0.4, z: 0.6, lines: ['Habis ini ada yang mau futsal?', 'Revisi ke-7. Doakan aku.', 'Siapa yang makan mi instanku?', 'Besok gajian, akhirnya.'] },
  { id: 'npc:ayu', look: 'Ayu', name: 'Ayu', x: 3.9, z: 0.4, lines: ['Teras paling enak pas sore.', 'Kakiku pegal habis keliling cari properti foto.', 'Kalau butuh lampu foto, pinjam punyaku saja.', 'Jangan lupa cuci gelasnya, ya.'] }]
const SPOTS: P2[] = [[1.2, -1.6], [-0.4, 0.6], [3.9, 0.4], [-2.2, 1.6], [-4.0, 1.4], [1.3, 2.7], [3.9, 2.6], [-0.2, -1.6], [3.0, -2.3], [-4.1, 0.3]]
export class Crowd {
  private at = new Map<string, Body>(); private root: THREE.Object3D; private on = false; private fy: (x: number, z: number) => number = () => 0; private talk = 6; /** Where each head is on screen, 0 to 1. */ heads: Record<string, [number, number]> = {}
  constructor(root: THREE.Object3D) { this.root = root }
  private add(p: Person) { const b: Body = { c: new Character(), x: p.x, z: p.z, r: p.r, p, play: null, path: [], wait: 3 + Math.random() * 8, look: '' }; this.at.set(p.id, b); this.root.add(b.c.group); this.dress(b); return b }
  private dress(b: Body) { b.look = JSON.stringify(b.p.look); void b.c.setLook(b.p.look).catch(() => b.c.setLook(C.looks.player_f as Look).catch(() => {})) }
  private drop(id: string) { const b = this.at.get(id); if (!b) return; b.c.dispose(); b.c.group.removeFromParent(); this.at.delete(id); delete this.heads[id] }
  /** How high somebody lies at this point: hammocks hang above the ground. */ jaring: (x: number, z: number) => number = () => 0
  emote(id: string, a: string) { const b = this.at.get(id); if (b && !duduk(b.p.a)) b.play = { a, until: performance.now() + 2100 } }
  where(id: string) { const b = this.at.get(id); return b ? { x: b.x, z: b.z } : null }
  who(id: string) { return this.at.get(id)?.p }
  list() { return [...this.at.values()].map(b => ({ id: b.p.id, name: b.p.name, npc: !!b.p.npc, x: b.x, z: b.z, seated: duduk(b.p.a) })) }
  /** For keeping people apart. */
  bodies() { return [...this.at.values()] }
  update(dt: number, here: boolean, hall: boolean, grid: Grid, me: THREE.Vector3, fy: (x: number, z: number) => number) {
    this.fy = fy; if (!here) { if (this.on) { for (const id of [...this.at.keys()]) this.drop(id); this.on = false; this.heads = {} } return } this.on = true
    const people = useRoom.getState().people, real = Object.values(people), want = new Set([...real.map(p => p.id), ...(hall && real.length < 7 ? HOME.map(h => h.id) : [])]); for (const id of [...this.at.keys()]) if (!want.has(id)) this.drop(id)
    for (const p of real) { const b = this.at.get(p.id) ?? this.add(p); if (b.p !== p) { b.p = p; if (JSON.stringify(p.look) !== b.look) this.dress(b) } this.follow(b, dt) }
    if (hall && real.length < 7) for (const h of HOME) this.wander(this.at.get(h.id) ?? this.add({ id: h.id, name: h.name, look: C.looks[h.look] as Look, x: h.x, z: h.z, r: Math.random() * 6, a: 'idle', npc: true }), dt, grid, me)
    if (hall && (this.talk -= dt) < 0) { this.talk = 11 + Math.random() * 12; if (real.length < 7) { const h = HOME[Math.floor(Math.random() * HOME.length)]; if (!document.hidden) speak(h.id, { t: h.lines[Math.floor(Math.random() * h.lines.length)], at: Date.now() }) } }
    for (const b of this.at.values()) { b.c.group.position.set(b.x, fy(b.x, b.z) + (b.p.a === 'rebah' ? this.jaring(b.x, b.z) : RENDAH[b.p.a] ?? 0), b.z); b.c.group.rotation.y = b.r; const n = Math.hypot(me.x - b.x, me.z - b.z) < 2.4; b.c.lookAt = n ? new THREE.Vector3(me.x, 1.2 + fy(me.x, me.z), me.z) : null; b.c.talking = Date.now() - (useRoom.getState().said[b.p.id]?.at ?? 0) < 1400; b.c.lengkung = b.p.a === 'rebah' && this.jaring(b.x, b.z) > 0; b.c.update(dt) }
  }
  /** Walks to where the server last saw them. Far away means we missed something, so step straight there. */
  private follow(b: Body, dt: number) {
    const p = b.p, dx = p.x - b.x, dz = p.z - b.z, d = Math.hypot(dx, dz), sit = duduk(p.a); if (!sit) b.c.selonjor = false; if (d > 3.5) { b.x = p.x; b.z = p.z; b.r = p.r; return }
    if (d > (sit ? 0.02 : 0.05) && !(!sit && d < 0.9 && (b.jam ?? 0) > 0.15 ) && !(b.still && d < 0.75 && !sit && b.still[0] === p.x && b.still[1] === p.z)) { b.still = undefined; const sp = Math.min(3.2, Math.max(1.1, d * 3.2)), k = Math.min(d, sp * dt); b.x += (dx / d) * k; b.z += (dz / d) * k; if (sit && d < 0.7) { b.r += wrap(p.r - b.r) * Math.min(1, dt * 9); pose(b); return } b.r += wrap(Math.atan2(dx, dz) - b.r) * Math.min(1, dt * 11); b.c.play(sp > 2.1 ? 'run' : 'walk', 0.16, sp > 2.1 ? sp / 2.15 : sp); b.play = null; return }
    b.still = [p.x, p.z]; b.r += wrap(p.r - b.r) * Math.min(1, dt * 9); if (sit) { pose(b); return } if (b.play) { if (performance.now() < b.play.until) { b.c.play(b.play.a, 0.2); return } b.play = null } b.c.play(p.a === 'phone' ? 'phone' : 'idle', 0.25)
  }
  private wander(b: Body, dt: number, grid: Grid, me: THREE.Vector3) {
    if (b.path.length) { const [x, z] = b.path[0], dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz), k = Math.min(d, 1.05 * dt); if (d > 1e-4) { b.x += (dx / d) * k; b.z += (dz / d) * k } b.r += wrap(Math.atan2(dx, dz) - b.r) * Math.min(1, dt * 9); b.c.play('walk', 0.16, 1.05); if (d - k < 0.03) b.path.shift(); if ((b.jam ?? 0) > 0.5) { const e = b.path[b.path.length - 1]; b.path = e && Math.hypot(e[0] - b.x, e[1] - b.z) > 0.8 ? b.path : []; b.jam = 0 } return }
    if (b.play) { if (performance.now() < b.play.until) { b.c.play(b.play.a, 0.2); return } b.play = null } const near = Math.hypot(me.x - b.x, me.z - b.z) < 1.5; if (near) b.r += wrap(Math.atan2(me.x - b.x, me.z - b.z) - b.r) * Math.min(1, dt * 5); b.c.play('idle', 0.25)
    if (near || (b.wait -= dt) > 0) return; b.wait = 8 + Math.random() * 14; const s = SPOTS[Math.floor(Math.random() * SPOTS.length)]; if (isFree(grid, ...s) && ![...this.at.values()].some(o => o !== b && Math.hypot(o.x - s[0], o.z - s[1]) < 0.7)) b.path = findPath(grid, [b.x, b.z], s)
  }
  /** Face someone and greet them. */
  greet(id: string) { const h = HOME.find(x => x.id === id), b = this.at.get(id); if (!h || !b) return; b.path = []; b.wait = 9; b.play = { a: 'wave', until: performance.now() + 1700 }; speak(id, { t: ['Halo! Baru pulang?', 'Eh, kamu. Duduk sini.', 'Hai! Sehat?'][Math.floor(Math.random() * 3)], at: Date.now() }) }
  project(cam: THREE.Camera, me: THREE.Vector3, seated: boolean) { const v = new THREE.Vector3(), put = (id: string, x: number, z: number, s: boolean) => { v.set(x, (s ? 1.42 : 1.78) + this.fy(x, z), z).project(cam); this.heads[id] = [(v.x + 1) / 2, (1 - v.y) / 2] }; for (const b of this.at.values()) put(b.p.id, b.x, b.z, duduk(b.p.a)); put('me', me.x, me.z, seated) }
}
