/** Hands-on furnishing: pick a piece up, slide it over the floor or a wall, turn it, put it down where it fits. */
import * as THREE from 'three'
import { play } from '../audio'
import { PROPS } from '../core/content'
import * as R from '../core/room'
import { useStore } from '../store'
import { matte } from './assets'
import type { Stage } from './stage'
import { need } from './world'
const V = THREE.Vector3, rad = (d: number) => (d * Math.PI) / 180
export class Builder {
  on = false; key: string | null = null; held = false; undo: string[] = []
  private s: Stage; private ghost = new THREE.Group(); private old: THREE.Group[] = []; private at: R.Piece | null = null; private off = new V(); private lift = 0; private rot = 0; private plate: THREE.Mesh; private grid: THREE.LineSegments; private y0 = 0; private view = { yaw: 0, pitch: 0, dist: 0 }
  constructor(s: Stage) {
    this.s = s; this.grid = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#fffdf5', transparent: true, opacity: 0.5 })); this.grid.position.y = 0.012
    this.plate = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#7fc56a', transparent: true, opacity: 0.6, depthWrite: false })); this.plate.renderOrder = 2
  }
  private get g() { return useStore.getState().g! }
  private tell(why: string | null = null) { useStore.setState({ build: { key: this.key, why, moving: this.held } }) }
  private rule() { const [W, D] = R.sizeOf(this.g), p: number[] = []; for (let x = -W / 2; x <= W / 2 + 0.01; x += 0.4) p.push(x, 0, -D / 2, x, 0, D / 2); for (let z = -D / 2; z <= D / 2 + 0.01; z += 0.4) p.push(-W / 2, 0, z, W / 2, 0, z); this.grid.geometry.dispose(); this.grid.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(p, 3)) }
  start() { if (this.on) return; this.on = true; this.rule(); this.undo = []; const c = this.s.cam, p = this.s.player; this.view = { yaw: c.tYaw, pitch: c.tPitch, dist: c.tDist }; c.tPitch = rad(54); c.tDist = 10.8 * Math.max(1, R.sizeOf(this.g)[0] / 5.6); this.s.cancel(); p.seated = null; p.idle = 'idle'; p.c.play('idle', 0); void p.c.equip(undefined); p.c.group.visible = false; this.s.scene.add(this.grid); this.tell() }
  stop() { if (!this.on) return; this.select(null); this.on = false; this.grid.removeFromParent(); const c = this.s.cam, p = this.s.player; c.tYaw = this.view.yaw; c.tPitch = this.view.pitch; c.tDist = this.view.dist; p.c.group.visible = true; void this.s.sync().then(() => this.s.stepOut()) }
  /** The scene without the lifted piece is ready: older copies can go. */
  settled(skip: string | null) { this.old.forEach(o => o.removeFromParent()); this.old = []; void skip }
  mark() { const g = this.g; this.undo.push(JSON.stringify({ at: g.room.at, slots: g.slots })); if (this.undo.length > 40) this.undo.shift() }
  back() { const u = this.undo.pop(); if (!u) return; this.select(null); const o = JSON.parse(u); useStore.getState().mut(g => { g.room = { ...g.room, at: o.at }; g.slots = o.slots }); play('tap') }
  select(key: string | null) {
    if (key === this.key) return; this.held = false; if (this.ghost.children.length) { this.old.push(this.ghost); this.ghost = new THREE.Group() } this.plate.removeFromParent(); this.key = key; this.at = key ? { ...this.g.room.at[key] } : null; this.tell(); if (key) void this.model(key); else void this.s.sync()
  }
  /** Rebuild the lifted copy, for example after swapping the desk. */
  async model(key: string) {
    const { list, chair } = R.placements(this.g, { only: key }), all = [...list, ...(chair ? [{ ...chair, y: 0 }] : [])], P = await need(all.map(x => x.prop!)); if (this.key !== key) return
    const p = this.g.room.at[key]; this.at = { ...p }; this.y0 = R.dasar(this.g, key, p); this.ghost.clear(); this.ghost.position.set(p.x, 0, p.z); this.rot = this.ghost.rotation.y = rad(p.r); this.ghost.updateMatrixWorld(); const inv = this.ghost.matrixWorld.clone().invert()
    for (const x of all) { const m = new THREE.Mesh(P.get(x.prop!)!, matte); m.castShadow = true; new THREE.Matrix4().makeRotationY(rad(x.r)).setPosition(x.x, x.y ?? 0, x.z).premultiply(inv).decompose(m.position, m.quaternion, m.scale); m.userData.y = m.position.y; this.ghost.add(m) }
    this.s.scene.add(this.ghost); const w = R.kindOf(key) === 'wall', b = PROPS[R.propOf(this.g, key)]; this.plate.geometry.dispose(); this.plate.geometry = w ? new THREE.PlaneGeometry(b[3] - b[0] + 0.12, b[4] - b[1] + 0.12).translate((b[0] + b[3]) / 2, (b[1] + b[4]) / 2, 0.004) : new THREE.PlaneGeometry(b[3] - b[0] + 0.14, b[5] - b[2] + 0.14).rotateX(-Math.PI / 2).translate((b[0] + b[3]) / 2, 0.03, (b[2] + b[5]) / 2); this.s.scene.add(this.plate); this.paint(null); void this.s.sync()
  }
  private paint(why: string | null) { (this.plate.material as THREE.MeshBasicMaterial).color.set(why ? '#e2604a' : '#7fc56a'); this.tell(why) }
  /** Which piece does this ray touch first? */
  private hit(ray: THREE.Ray): string | null {
    let best: [number, string] | null = null; const b = new THREE.Box3(), at = new V(), m = new THREE.Matrix4(), r = new THREE.Ray(), up = new Set(this.s.world?.walls.filter(w => w.obj.visible).map(w => w.side))
    for (const [k, p] of Object.entries(this.g.room.at)) { const q = PROPS[R.propOf(this.g, k)], kind = R.kindOf(k); if (kind === 'wall' && !up.has(p.wall!)) continue; m.makeRotationY(rad(p.r)).setPosition(p.x, p.y ?? R.dasar(this.g, k, p), p.z).invert(); r.copy(ray).applyMatrix4(m); b.min.set(q[0] - 0.03, q[1], q[2] - 0.03); b.max.set(q[3] + 0.03, q[4] + 0.03, q[5] + 0.03); if (!r.intersectBox(b, at)) continue; const d = at.distanceTo(r.origin) + (kind === 'flat' ? 0.5 : 0); if (!best || d < best[0]) best = [d, k] }
    return best?.[1] ?? null
  }
  private floor(ray: THREE.Ray, y = 0) { const t = (y - ray.origin.y) / ray.direction.y; return t > 0 ? ray.at(t, new V()) : null }
  private wall(ray: THREE.Ray): { wall: R.Side; along: number; y: number } | null {
    const [W, D] = R.sizeOf(this.g), up = new Set(this.s.world?.walls.filter(w => w.obj.visible).map(w => w.side)); let best: { d: number; wall: R.Side; along: number; y: number } | null = null
    for (const [w, ax, c] of [['n', 'z', -D / 2], ['s', 'z', D / 2], ['e', 'x', W / 2], ['w', 'x', -W / 2]] as const) { if (!up.has(w)) continue; const t = (c - ray.origin[ax]) / ray.direction[ax]; if (t <= 0) continue; const p = ray.at(t, new V()), along = ax === 'z' ? p.x : p.z, len = (ax === 'z' ? W : D) / 2, out = Math.max(0, Math.abs(along) - len) + Math.max(0, p.y - 2.4, -p.y); if (!best || out < best.d) best = { d: out, wall: w, along, y: p.y } }
    return best
  }
  /** Finger or mouse down. True when it took hold of furniture, so the camera stays still. */
  grab(ray: THREE.Ray): boolean {
    const k = this.hit(ray); if (!k) return false; if (k !== this.key) { this.select(k); play('pick') } this.held = true; const p = this.at!
    if (R.kindOf(k) === 'wall') { const h = this.wall(ray); this.off.set(0, h ? (p.y ?? 0) - h.y : 0, 0); if (h) this.off.x = (h.wall === 'n' || h.wall === 's' ? p.x : p.z) - h.along } else { const f = this.floor(ray); this.off.set(f ? p.x - f.x : 0, 0, f ? p.z - f.z : 0) } this.tell(); return true
  }
  drag(ray: THREE.Ray) {
    const k = this.key, p = this.at; if (!k || !p) return; const g = this.g; let to: R.Piece
    if (R.kindOf(k) === 'wall') { const h = this.wall(ray); if (!h) return; to = R.onWall(R.propOf(g, k), h.wall, h.along + this.off.x, h.y + this.off.y, R.sizeOf(g)); to = R.tidy(g, k, to) } else { const f = this.floor(ray); if (!f) return; to = R.tidy(g, k, { ...p, x: f.x + this.off.x, z: f.z + this.off.z }) }
    if (to.x === p.x && to.z === p.z && to.y === p.y && to.wall === p.wall) return; this.at = to; this.paint(R.problem(g, k, to))
  }
  drop() { this.held = false; this.commit() }
  private commit(): boolean {
    const k = this.key, p = this.at; if (!k || !p) return false; const was = this.g.room.at[k]; if (JSON.stringify(was) === JSON.stringify(p)) { this.paint(null); return true }
    const why = R.problem(this.g, k, p); if (why) { this.at = { ...was }; this.paint(null); this.tell(why); play('warn'); return false } this.mark(); useStore.getState().mut(g => R.put(g, k, p)); play('place'); this.paint(null); return true
  }
  /** Quarter turn. When it does not fit where it stands, it steps to the nearest spot that does. */
  turn() {
    const k = this.key, p = this.at; if (!k || !p || R.kindOf(k) === 'wall') return; const g = this.g, base = { ...p, r: (((Math.round(p.r / 90) * 90 + 90) % 360) + 360) % 360 }
    for (const [dx, dz] of RING) { const t = R.tidy(g, k, { ...base, x: base.x + dx, z: base.z + dz }); if (!R.problem(g, k, t)) { this.at = t; this.commit(); return } } this.tell('Tidak muat kalau diputar di sini'); play('warn')
  }
  nudge(dx: number, dz: number) { const k = this.key, p = this.at; if (!k || !p) return; this.at = R.kindOf(k) === 'wall' ? R.tidy(this.g, k, { ...p, ...(p.wall === 'e' || p.wall === 'w' ? { z: p.z + dx } : { x: p.x + dx }), y: (p.y ?? 0) - dz }) : R.tidy(this.g, k, { ...p, x: p.x + dx, z: p.z + dz }); this.commit() }
  /** Moved by the player's own hands instead of a finger: the lifted copy simply follows. */
  bawa(x: number, z: number, r: number, y: number) { this.plate.removeFromParent(); this.ghost.position.set(x, this.ghost.position.y + (y - this.ghost.position.y) * 0.2, z); this.rot += Math.atan2(Math.sin(rad(r) - this.rot), Math.cos(rad(r) - this.rot)) * 0.3; this.ghost.rotation.y = this.rot }
  update(dt: number) {
    if (!this.on || !this.key || !this.at || !this.ghost.children.length) return; const k = 1 - Math.exp(-dt * 18), p = this.at, wall = R.kindOf(this.key) === 'wall', y0 = this.g.room.at[this.key]?.y ?? 0; this.lift += ((this.held && !wall ? 0.12 : 0) - this.lift) * k
    this.ghost.position.x += (p.x - this.ghost.position.x) * k; this.ghost.position.z += (p.z - this.ghost.position.z) * k; const ty = wall ? (p.y ?? 0) - (this.ghost.children[0].userData.y as number) : this.lift + R.dasar(this.g, this.key, p) - this.y0; void y0; this.ghost.position.y += (ty - this.ghost.position.y) * (wall ? k : 1)
    const d = Math.atan2(Math.sin(rad(p.r) - this.rot), Math.cos(rad(p.r) - this.rot)); this.rot += d * k; this.ghost.rotation.y = this.rot; this.plate.position.set(p.x, wall ? p.y ?? 0 : R.dasar(this.g, this.key, p), p.z); this.plate.rotation.y = rad(p.r)
  }
}
const RING: [number, number][] = [[0, 0]]; for (let r = 1; r <= 8; r++) for (let a = 0; a < 12; a++) RING.push([Math.cos((a * Math.PI) / 6) * r * 0.15, Math.sin((a * Math.PI) / 6) * r * 0.15])
