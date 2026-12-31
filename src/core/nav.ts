/** Grid navigation built from prop footprints. Renderer-independent, so it is unit-testable. */
import { C, PROPS } from './content'
import type { Environment } from './schema'
import SPONSOR from '../content/sponsor.json'
export type P2 = [number, number]
export interface Grid { x0: number; z0: number; w: number; h: number; cell: number; blocked: Uint8Array; /** Escalators, one way each: +1 only south, -1 only north. */ way?: Int8Array }
const CELL = 0.15, R = 0.19
export function footprint(prop: string, x: number, z: number, r: number, trunk?: number): [number, number, number, number, number] {
  if (trunk) return [x, z, trunk, trunk, 0]
  const m = PROPS[prop], a = (r * Math.PI) / 180, cx = (m[0] + m[3]) / 2, cz = (m[2] + m[5]) / 2
  return [x + cx * Math.cos(a) + cz * Math.sin(a), z - cx * Math.sin(a) + cz * Math.cos(a), (m[3] - m[0]) / 2, (m[5] - m[2]) / 2, a]
}
type Up = NonNullable<Environment['up']>
export type Lane = Up['lanes'][number]
/** The escalator under this point, if any. */
export const laneAt = (e: Pick<Environment, 'up'>, x: number, z: number): Lane | null => e.up?.lanes.find(l => Math.abs(x - l.x) < l.w / 2 && z < l.from && z > l.to) ?? null
/** Height of the floor at this point: ground, upper floor, or somewhere along an escalator. */
export function heightAt(e: Pick<Environment, 'up'>, x: number, z: number): number { const u = e.up; if (!u) return 0; const l = laneAt(e, x, z); if (l) { const a = l.from - 0.45, b = l.to + 0.45, k = Math.max(0, Math.min(1, (a - z) / (a - b))); return u.y * k } return z < u.z ? u.y : 0 }
export function buildGrid(env: Environment & { solids?: number[][] }, slots: Record<string, string | null>): Grid {
  const [W, D] = env.size, w = Math.floor(W / CELL), h = Math.floor(D / CELL), g: Grid = { x0: -W / 2, z0: -D / 2, w, h, cell: CELL, blocked: new Uint8Array(w * h) }
  const solid = env.placements.filter(p => p.collide !== false && !p.wall), up = env.up, /* what stands on one floor never blocks the other */ floor = new Map<number[], boolean>(), keep = <T extends number[]>(b: T, top: boolean) => { floor.set(b, top); return b }, boxes = solid.map(p => { const prop = p.prop ?? C.items.find(i => i.id === slots[p.slot!])?.prop; return prop ? keep(footprint(prop, p.x, p.z, p.r, p.trunk), (p.y ?? 0) > 1) : null }).filter(b => b !== null); for (const [x, z, hx, hz] of env.solids ?? []) boxes.push([x, z, hx, hz, 0]); for (const a of env.iklan ?? []) if (SPONSOR.slots.find(s => s.id === a.slot)?.kind === 'baliho') boxes.push([a.x - 0.95, a.z, 0.07, 0.07, 0], [a.x + 0.95, a.z, 0.07, 0.07, 0]); else boxes.push([a.x, a.z, 0.46, 0.1, 0])
  if (env.up) { // railing along the edge, handrails beside the escalators, and no walking underneath
    const { z, lanes } = env.up, holes = lanes.map(l => [l.x - l.w / 2, l.x + l.w / 2]).sort((a, b) => a[0] - b[0]), l0 = Math.min(...lanes.map(l => l.to)), l1 = Math.max(...lanes.map(l => l.from)); let from = -W / 2; for (const [a, b] of [...holes, [W / 2, W / 2]]) { if (a > from + 0.02) boxes.push([(from + a) / 2, z, (a - from) / 2, 0.06, 0]); from = b }
    for (const x of new Set(holes.flat().map(v => Math.round(v * 100) / 100))) boxes.push([x, (l0 + l1) / 2 + 0.05, 0.05, (l1 - l0) / 2 - 0.05, 0]); boxes.push([env.up.lift[0], env.up.lift[1], 0.85, 0.75, 0]); g.way = new Int8Array(w * h)
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const [x, q] = center(g, i, j), l = laneAt(env, x, q); if (l) g.way[j * w + i] = l.dir }
  }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const [x, z] = center(g, i, j); let b = x < g.x0 + R || x > -g.x0 - R || z < g.z0 + R || z > -g.z0 - R
    for (const q of boxes) { if (b) break; if (up && floor.has(q) && floor.get(q) !== z < up.z) continue; const [cx, cz, hx, hz, a] = q; const dx = x - cx, dz = z - cz, lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a), ox = Math.max(Math.abs(lx) - hx, 0), oz = Math.max(Math.abs(lz) - hz, 0); if (Math.hypot(ox, oz) < R) b = true }
    if (b) g.blocked[j * w + i] = 1
  }
  return g
}
const center = (g: Grid, i: number, j: number): P2 => [g.x0 + (i + 0.5) * g.cell, g.z0 + (j + 0.5) * g.cell]
const idx = (g: Grid, x: number, z: number): P2 => [Math.max(0, Math.min(g.w - 1, Math.floor((x - g.x0) / g.cell))), Math.max(0, Math.min(g.h - 1, Math.floor((z - g.z0) / g.cell)))]
export const isFree = (g: Grid, x: number, z: number) => { if (x < g.x0 || z < g.z0 || x > -g.x0 || z > -g.z0) return false; const [i, j] = idx(g, x, z); return !g.blocked[j * g.w + i] }
export function nearestFree(g: Grid, x: number, z: number): P2 {
  if (isFree(g, x, z)) return [x, z]; const [ci, cj] = idx(g, x, z); let best: P2 | null = null, bd = 1e9
  for (let r = 1; r < Math.max(g.w, g.h) && !best; r++) for (let j = cj - r; j <= cj + r; j++) for (let i = ci - r; i <= ci + r; i++) { if (i < 0 || j < 0 || i >= g.w || j >= g.h || g.blocked[j * g.w + i]) continue; const c = center(g, i, j), d = Math.hypot(c[0] - x, c[1] - z); if (d < bd) { bd = d; best = c } }
  return best ?? [0, 0]
}
function clear(g: Grid, a: P2, b: P2) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / (g.cell * 0.15)); for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / (n || 1), z = a[1] + ((b[1] - a[1]) * i) / (n || 1); if (g.way) { const [ci, cj] = idx(g, x, z), way = g.way[cj * g.w + ci]; if (way && Math.sign(b[1] - a[1]) === -way) return false } if (!isFree(g, x, z) || (i && i < n && !(isFree(g, x + 0.015, z) && isFree(g, x - 0.015, z) && isFree(g, x, z + 0.015) && isFree(g, x, z - 0.015)))) return false } return true }
/** A* with string pulling. Returns [] when unreachable. */
export function findPath(g: Grid, from: P2, to: P2): P2[] {
  const s = nearestFree(g, ...from), e = nearestFree(g, ...to), [si, sj] = idx(g, ...s), [ei, ej] = idx(g, ...e), N = g.w * g.h, start = sj * g.w + si, goal = ej * g.w + ei
  if (start === goal) return [e]
  const G = new Float32Array(N).fill(1e9), from_ = new Int32Array(N).fill(-1), closed = new Uint8Array(N), heap: [number, number][] = [[0, start]]; G[start] = 0
  const H = (k: number) => Math.hypot((k % g.w) - ei, Math.floor(k / g.w) - ej)
  const push = (x: [number, number]) => { heap.push(x); let i = heap.length - 1; while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p } }
  const pop = () => { const top = heap[0], l = heap.pop()!; if (heap.length) { heap[0] = l; let i = 0; for (;;) { let m = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[m][0]) m = c; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m } } return top }
  while (heap.length) {
    const [, k] = pop(); if (k === goal) break; if (closed[k]) continue; closed[k] = 1; const ci = k % g.w, cj = Math.floor(k / g.w)
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= g.w || j >= g.h || g.blocked[j * g.w + i]) continue; const way = g.way && (g.way[k] || g.way[j * g.w + i]); if (way && dj === -way) continue; if (di && dj && (g.blocked[cj * g.w + i] || g.blocked[j * g.w + ci])) continue; const n = j * g.w + i, c = G[k] + Math.hypot(di, dj); if (c < G[n]) { G[n] = c; from_[n] = k; push([c + H(n), n]) } }
  }
  if (from_[goal] < 0) return []
  const raw: P2[] = [e]; for (let k = from_[goal]; k !== start && k >= 0; k = from_[k]) raw.push(center(g, k % g.w, Math.floor(k / g.w))); raw.push(s); raw.reverse()
  const out: P2[] = []; let i = 0; while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !clear(g, raw[i], raw[j])) j--; out.push(raw[j]); i = j }
  return out
}
