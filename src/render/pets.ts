/** Pets in the world: the chosen one trots after you, the rest potter about the room, and the shop's own play in the pen. */
import * as THREE from 'three'
import type { GameState } from '../core/engine'
import { C } from '../core/content'
import { findPath, heightAt, isFree, nearestFree, type Grid } from '../core/nav'
import * as A from '../core/pet'
import type { Environment } from '../core/schema'
import { PetModel } from './pet'
interface Beast { m: PetModel; id: string; key: string; name: string; x: number; z: number; rot: number; path: [number, number][]; v: number; rest: number; plan: number; pen?: boolean; y?: number }
const PEN: [string, number][] = [['kelinci', 0], ['kucing', 1], ['anjing', 0], ['kura', 0]], BOX = [0.75, 2.75, 0.5, 1.75]
export class Pets {
  private all: Beast[] = []; private sig = ''; private place = ''
  constructor(private scene: THREE.Group) {}
  private fill(g: GameState, place: string, grid: Grid, p: THREE.Vector3) {
    for (const b of this.all) b.m.dispose(); this.all = []
    const add = (id: string, kind: string, color: string, name: string, x: number, z: number, pen = false) => { const m = new PetModel(kind, color); this.scene.add(m.group); this.all.push({ m, id, key: kind + color, name, x, z, rot: Math.random() * 6, path: [], v: 0, rest: 1 + Math.random() * 3, plan: 0, pen }) }
    const here = A.list(g).filter(q => q.id === g.pets?.out || place === 'room'); here.forEach((q, i) => { const f = nearestFree(grid, p.x - 0.7 + i * 0.35, p.z + 0.55 + (i % 2) * 0.4); add(q.id, q.kind, q.color, q.name, f[0], f[1]) })
    if (place === 'petshop') { PEN.forEach(([k, c], i) => { const d = A.kind(k); add('pen' + i, k, d.colors[c % d.colors.length].id, d.name, BOX[0] + 0.3 + i * 0.5, 1.1, true) }); for (const [k, x, y, z] of [['hamster', -2.27, 0.78, -2.43], ['burung', -1.45, 0.86, -2.45]] as const) { add('rak' + k, k, C.pets.kinds.find(q => q.id === k)!.colors[0].id, k, x, z, true); const b = this.all[this.all.length - 1]; b.rest = 1e9; b.rot = 0.2; b.m.group.position.y = y; b.m.group.scale.setScalar(0.62) } }
  }
  update(dt: number, g: GameState, place: string, grid: Grid, env: Environment, me: THREE.Vector3, face: number) {
    const sig = place + JSON.stringify(A.list(g).map(q => [q.id, q.color, q.name])) + g.pets?.out; if (sig !== this.sig || place !== this.place) { this.sig = sig; this.place = place; this.fill(g, place, grid, me) }
    for (const b of this.all) {
      const mine = A.list(g).find(q => q.id === b.id); b.m.sad = !!mine && mine.food < 15; b.rest -= dt; b.plan -= dt; const far = Math.hypot(me.x - b.x, me.z - b.z), follow = !b.pen && b.id === g.pets?.out && place !== 'room'
      if (follow && far > 9) { const f = nearestFree(grid, me.x - Math.sin(face) * 0.8, me.z - Math.cos(face) * 0.8); b.x = f[0]; b.z = f[1]; b.path = [] }
      else if (follow && b.plan <= 0 && b.rest < 900) { b.plan = 0.35; if (far > 1.25 && !(b.rest > 3.5)) { const s = Math.sin(face), c = Math.cos(face), f = nearestFree(grid, me.x - s * 0.62 + c * 0.42, me.z - c * 0.62 - s * 0.42); b.path = findPath(grid, nearestFree(grid, b.x, b.z), f) } }
      if (!b.path.length && b.rest <= 0) { b.rest = 2.5 + Math.random() * 5; if (b.pen) b.path = [[BOX[0] + Math.random() * (BOX[1] - BOX[0]), BOX[2] + Math.random() * (BOX[3] - BOX[2])]]; else { const R = follow ? 0.8 : 2, x = (follow ? me.x : b.x) + (Math.random() - 0.5) * 2 * R, z = (follow ? me.z : b.z) + (Math.random() - 0.5) * 2 * R, W = env.size; if (Math.abs(x) < W[0] / 2 - 0.3 && Math.abs(z) < W[1] / 2 - 0.3 && isFree(grid, x, z)) b.path = findPath(grid, nearestFree(grid, b.x, b.z), [x, z]) } }
      let want = 0; if (b.path.length) { const [x, z] = b.path[0], dx = x - b.x, dz = z - b.z, d = Math.hypot(dx, dz); want = follow ? Math.min(3.1, 0.9 + Math.max(0, far - 0.9) * 1.25) : b.key.startsWith('kura') ? 0.25 : 0.65; b.v += (want - b.v) * Math.min(1, dt * 6); const k = Math.min(d, b.v * dt); if (d > 1e-4) { b.x += (dx / d) * k; b.z += (dz / d) * k; const t = Math.atan2(dx, dz) - b.rot; b.rot += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, dt * 10) } if (d - k < 0.05) b.path.shift() } else { b.v *= 1 - Math.min(1, dt * 8); if (far < 1.8 && !b.pen) { const t = Math.atan2(me.x - b.x, me.z - b.z) - b.rot; b.rot += Math.atan2(Math.sin(t), Math.cos(t)) * Math.min(1, dt * 3) } }
      b.m.group.position.x = b.x; b.m.group.position.z = b.z; if (env.up) b.m.group.position.y = b.y = heightAt(env, b.x, b.z); else b.y = 0; b.m.group.rotation.y = b.rot; b.m.update(dt, b.v < 0.05 ? 0 : b.v)
    }
  }
  /** Small feet step out of the way of big ones. */
  dodge(dt: number, people: { x: number; z: number; floor?: number }[], grid: Grid) { for (const b of this.all) { if (b.pen) continue; for (const p of people) { const dx = b.x - p.x, dz = b.z - p.z, d = Math.hypot(dx, dz); if (d > 0.42 || Math.abs((p.floor ?? 0) - (b.y ?? 0)) > 1) continue; const k = Math.min(0.42 - d, dt * 2.4), x = b.x + (d < 0.01 ? k : (dx / d) * k), z = b.z + (d < 0.01 ? 0 : (dz / d) * k); if (isFree(grid, x, z)) { b.x = x; b.z = z; b.m.group.position.x = x; b.m.group.position.z = z } } } }
  mine() { return this.all.filter(b => !b.pen).map(b => ({ id: b.id, x: b.x, y: b.key.startsWith('burung') && b.v > 0.1 ? 0.9 : b.y ?? 0, z: b.z })) }
  at(x: number, z: number, r: number) { let best: Beast | null = null, d = r; for (const b of this.all) { if (b.pen) continue; const k = Math.hypot(b.x - x, b.z - z); if (k < d) { d = k; best = b } } return best }
  where(id: string) { return this.all.find(b => b.id === id) }
  stay(id: string, s: number) { const b = this.where(id); if (b) { b.path = []; b.rest = s } }
  cheer(id: string, a: 'happy' | 'eat') { const b = this.where(id); if (b) { b.path = []; b.rest = Math.max(b.rest, 2.5); b.m.play(a, a === 'eat' ? 2.4 : 1.6) } }
}
