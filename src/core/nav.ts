/** Grid navigation built from prop footprints. Renderer-independent, so it is unit-testable. */
import { C, PROPS } from './content'
import type { Environment } from './schema'
import SPONSOR from '../content/sponsor.json'
export type P2 = [number, number]
export interface Grid { x0: number; z0: number; w: number; h: number; cell: number; blocked: Uint8Array }
const CELL = 0.15, R = 0.19
export function footprint(prop: string, x: number, z: number, r: number, trunk?: number): [number, number, number, number, number] {
  if (trunk) return [x, z, trunk, trunk, 0]
  const m = PROPS[prop], a = (r * Math.PI) / 180, cx = (m[0] + m[3]) / 2, cz = (m[2] + m[5]) / 2
  return [x + cx * Math.cos(a) + cz * Math.sin(a), z - cx * Math.sin(a) + cz * Math.cos(a), (m[3] - m[0]) / 2, (m[5] - m[2]) / 2, a]
}
export function buildGrid(env: Environment & { solids?: number[][] }, slots: Record<string, string | null>): Grid {
  const [W, D] = env.size, w = Math.floor(W / CELL), h = Math.floor(D / CELL), g: Grid = { x0: -W / 2, z0: -D / 2, w, h, cell: CELL, blocked: new Uint8Array(w * h) }
  const boxes = env.placements.filter(p => p.collide !== false && !p.wall).map(p => { const prop = p.prop ?? C.items.find(i => i.id === slots[p.slot!])?.prop; return prop ? footprint(prop, p.x, p.z, p.r, p.trunk) : null }).filter(b => b !== null); for (const [x, z, hx, hz] of env.solids ?? []) boxes.push([x, z, hx, hz, 0]); for (const a of env.iklan ?? []) if (SPONSOR.slots.find(s => s.id === a.slot)?.kind === 'baliho') boxes.push([a.x - 0.95, a.z, 0.07, 0.07, 0], [a.x + 0.95, a.z, 0.07, 0.07, 0]); else boxes.push([a.x, a.z, 0.46, 0.1, 0])
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const [x, z] = center(g, i, j); let b = x < g.x0 + R || x > -g.x0 - R || z < g.z0 + R || z > -g.z0 - R
    for (const [cx, cz, hx, hz, a] of boxes) { if (b) break; const dx = x - cx, dz = z - cz, lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a), ox = Math.max(Math.abs(lx) - hx, 0), oz = Math.max(Math.abs(lz) - hz, 0); if (Math.hypot(ox, oz) < R) b = true }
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
function clear(g: Grid, a: P2, b: P2) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / (g.cell * 0.15)); for (let i = 0; i <= n; i++) { const x = a[0] + ((b[0] - a[0]) * i) / (n || 1), z = a[1] + ((b[1] - a[1]) * i) / (n || 1); if (!isFree(g, x, z) || (i && i < n && !(isFree(g, x + 0.015, z) && isFree(g, x - 0.015, z) && isFree(g, x, z + 0.015) && isFree(g, x, z - 0.015)))) return false } return true }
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
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { if (!di && !dj) continue; const i = ci + di, j = cj + dj; if (i < 0 || j < 0 || i >= g.w || j >= g.h || g.blocked[j * g.w + i]) continue; if (di && dj && (g.blocked[cj * g.w + i] || g.blocked[j * g.w + ci])) continue; const n = j * g.w + i, c = G[k] + Math.hypot(di, dj); if (c < G[n]) { G[n] = c; from_[n] = k; push([c + H(n), n]) } }
  }
  if (from_[goal] < 0) return []
  const raw: P2[] = [e]; for (let k = from_[goal]; k !== start && k >= 0; k = from_[k]) raw.push(center(g, k % g.w, Math.floor(k / g.w))); raw.push(s); raw.reverse()
  const out: P2[] = []; let i = 0; while (i < raw.length - 1) { let j = raw.length - 1; while (j > i + 1 && !clear(g, raw[i], raw[j])) j--; out.push(raw[j]); i = j }
  return out
}
