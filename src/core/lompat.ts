/** Kejar Tayang: run and jump across the rooftops to the broadcast tower before the deadline. Levels are laid out from their number, so everybody gets the same ones. Pure rules, metres and seconds, y points up. */
import { hashRoll } from './rng'
export const SPEED = 6.4, JUMP = 12.6, GRAV = 30, W = 0.56, H = 1.35, LIVES = 3
export interface Papan { x: number; y: number; w: number; h: number; kind: 'atap' | 'papan' | 'ide' | 'kosong' | 'geser'; x0?: number; span?: number; t?: number; bump?: number }
export interface Hama { x: number; y: number; dir: 1 | -1; a: number; b: number; dead: number; kind: 'bug' | 'hoaks' }
export interface Suka { x: number; y: number; got: boolean; t?: number }
export interface Lari { level: number; len: number; secs: number; solids: Papan[]; foes: Hama[]; hearts: Suka[]; x: number; y: number; vx: number; vy: number; face: 1 | -1; ground: Papan | null; coyote: number; buffer: number; t: number; lives: number; safe: number; hurt: number; score: number; likes: number; done: 'menang' | 'kalah' | null; events: ('loncat' | 'suka' | 'injak' | 'ide' | 'aduh' | 'menang' | 'kalah')[] }
export interface Arah { dir: -1 | 0 | 1; jump: boolean; held: boolean }
export function level(n: number): Lari {
  let i = 0
  const r = (k: string) => hashRoll(7001 + n * 131 + i * 7919, k), solids: Papan[] = [], foes: Hama[] = [], hearts: Suka[] = [], hard = Math.min(1, (n - 1) / 9), goal = 62 + Math.min(70, n * 8); let x = -6, last = ''
  const roof = (w: number) => { solids.push({ x, y: -3, w, h: 3, kind: 'atap' }); x += w }, heart = (hx: number, hy: number) => hearts.push({ x: hx, y: hy, got: false }), foe = (a: number, b: number, kind: Hama['kind'] = 'bug') => foes.push({ x: (a + b) / 2, y: 0, dir: -1, a, b, dead: 0, kind })
  roof(12)
  while (x < goal) {
    const kinds = ['celah', 'ide', 'tangga', 'hama', ...(n > 1 ? ['papan'] : []), ...(n > 2 ? ['geser'] : [])].filter(k => k !== last), k = kinds[Math.floor(r('k') * kinds.length)], q = r('q'); last = k; i++
    if (k === 'celah') { const g = 2 + q * (0.8 + hard * 1.2); for (let j = 0; j < 3; j++) heart(x + (g * (j + 0.5)) / 3, 1.9 + (j === 1 ? 0.6 : 0)); x += g; roof(6 + q * 3) }
    else if (k === 'ide') { const c = 2 + Math.floor(q * 3), at = x + 2.5; roof(c + 6); for (let j = 0; j < c; j++) solids.push({ x: at + j, y: 2.75, w: 1, h: 0.9, kind: 'ide' }); if (n > 1) foe(at - 1, at + c + 1.5) }
    else if (k === 'tangga') { const a = x + 2; roof(11); solids.push({ x: a, y: 0, w: 2.2, h: 1, kind: 'papan' }, { x: a + 2.2, y: 0, w: 2.6, h: 2, kind: 'papan' }); heart(a + 1, 1.7); heart(a + 3.5, 2.8); if (q < 0.35 + hard * 0.5) foe(a + 5.2, a + 8.6, q < 0.3 && n > 3 ? 'hoaks' : 'bug') }
    else if (k === 'hama') { const a = x + 2; roof(12); foe(a, a + 4); if (r('two') < 0.25 + hard * 0.6) foe(a + 5, a + 9, n > 3 ? 'hoaks' : 'bug'); for (let j = 0; j < 4; j++) heart(a + 1.4 + j * 1.9, 0.8) }
    else if (k === 'papan') { const c = 2 + Math.floor(q * 2), gap = 2 + hard * 0.5; for (let j = 0; j < c; j++) { x += gap; const y = 0.3 + r('y' + j * 31) * 1.3; solids.push({ x, y, w: 2.6 - hard * 0.5, h: 0.45, kind: 'papan' }); heart(x + 1.1, y + 1.2); x += 2.6 - hard * 0.5 } x += gap; roof(6) }
    else { x += 1; const span = 2 + hard * 0.8; solids.push({ x, y: 0.2, w: 2.8, h: 0.45, kind: 'geser', x0: x, span, t: q * 6 }); heart(x + 1.4 + span / 2, 2.1); x += span + 2.8 + 1; roof(6) }
  }
  const len = x + 3; roof(14); return { level: n, len, secs: Math.round(len / 2.6 + 18), solids, foes, hearts, x: 0, y: 0, vx: 0, vy: 0, face: 1, ground: null, coyote: 0, buffer: 0, t: 0, lives: LIVES, safe: 0, hurt: 0, score: 0, likes: 0, done: null, events: [] }
}
const hit = (l: Lari, p: Papan) => l.x + W / 2 > p.x && l.x - W / 2 < p.x + p.w && l.y + H > p.y && l.y < p.y + p.h
function oops(l: Lari, fall: boolean) {
  if (!fall && l.hurt > 0) return; l.lives--; l.hurt = 1.6; if (l.lives <= 0) { l.done = 'kalah'; l.events.push('kalah'); return } l.events.push('aduh'); if (fall) { l.x = l.safe; l.y = 0.02; l.vx = l.vy = 0; l.ground = null } else { l.vy = 8; l.vx = -l.face * 5 }
}
export function step(l: Lari, dt: number, a: Arah) {
  if (l.done) return; l.t += dt; l.hurt = Math.max(0, l.hurt - dt); if (l.t > l.secs) { l.done = 'kalah'; l.events.push('kalah'); return }
  for (const p of l.solids) { if (p.bump) p.bump = Math.max(0, p.bump - dt); if (p.kind === 'geser') { p.t! += dt; const was = p.x; p.x = p.x0! + (0.5 - Math.cos(p.t! * 1.1) / 2) * p.span!; if (l.ground === p) l.x += p.x - was } }
  const want = a.dir * SPEED, acc = (l.ground ? 60 : 32) * dt; l.vx += Math.max(-acc, Math.min(acc, want - l.vx)); if (a.dir) l.face = a.dir
  l.buffer = a.jump ? 0.13 : Math.max(0, l.buffer - dt); l.coyote = l.ground ? 0.1 : Math.max(0, l.coyote - dt); if (l.buffer > 0 && l.coyote > 0) { l.vy = JUMP; l.ground = null; l.buffer = l.coyote = 0; l.events.push('loncat') }
  // letting go early makes a small hop
  l.vy -= GRAV * dt * (l.vy > 0 && !a.held ? 1.9 : 1); l.vy = Math.max(-19, l.vy)
  l.x += l.vx * dt; for (const p of l.solids) if (hit(l, p) && l.y < p.y + p.h - 0.06) { l.x = l.vx > 0 ? p.x - W / 2 - 1e-4 : p.x + p.w + W / 2 + 1e-4; l.vx = 0 } l.x = Math.max(-5.6, l.x)
  l.y += l.vy * dt; l.ground = null
  for (const p of l.solids) { if (!hit(l, p)) continue; if (l.vy <= 0 && l.y > p.y + p.h - 0.65) { l.y = p.y + p.h; l.vy = 0; l.ground = p; if (p.kind === 'atap' && l.x > p.x + 0.6) l.safe = Math.max(0, p.x + 0.9) } else if (l.vy > 0) { l.y = p.y - H - 1e-3; l.vy = -1; if (p.kind === 'ide') { p.kind = 'kosong'; p.bump = 0.25; l.likes++; l.score += 20; l.hearts.push({ x: p.x + 0.5, y: p.y + 1.6, got: true, t: l.t }); l.events.push('ide') } } }
  for (const h of l.hearts) if (!h.got && Math.abs(h.x - l.x) < 0.62 && Math.abs(h.y - l.y - H / 2) < 0.95) { h.got = true; h.t = l.t; l.likes++; l.score += 10; l.events.push('suka') }
  for (const f of l.foes) {
    if (f.dead) { f.dead += dt; continue } f.x += f.dir * (f.kind === 'hoaks' ? 2.6 : 1.5) * dt; if (f.x < f.a) { f.x = f.a; f.dir = 1 } if (f.x > f.b) { f.x = f.b; f.dir = -1 }
    if (Math.abs(f.x - l.x) < 0.62 && l.y < f.y + 0.85 && l.y > f.y - 0.5) { if (l.vy < -0.5 && l.y > f.y + 0.2) { f.dead = 1e-3; l.vy = a.held ? 11 : 8; l.score += 25; l.events.push('injak') } else oops(l, false) }
  }
  if (l.y < -5) oops(l, true); if (!l.done && l.x > l.len) { l.done = 'menang'; l.score += 50 + Math.round(l.secs - l.t) * 2 + l.lives * 20; l.events.push('menang') }
}
