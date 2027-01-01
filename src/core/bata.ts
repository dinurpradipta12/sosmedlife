/** Bersih Notifikasi: keep the message bouncing and clear a wall of notifications. Pure rules, y points up. */
import { hashRoll } from './rng'
export const LW = 16, LT = 10, R = 0.24, COLS = 10
export interface Bata { x: number; y: number; w: number; h: number; hp: number; c: number }
export interface Bola { x: number; y: number; vx: number; vy: number; stuck: boolean }
export interface Hadiah { x: number; y: number; kind: 'lebar' | 'tiga' | 'nyawa' }
export interface Main { seed: number; wave: number; x: number; to: number; w: number; wide: number; balls: Bola[]; bricks: Bata[]; drops: Hadiah[]; lives: number; score: number; combo: number; t: number; over: boolean; events: ('pantul' | 'pecah' | 'retak' | 'hadiah' | 'lepas' | 'bersih' | 'habis')[] }
const ball = (x: number): Bola => ({ x, y: 1.25, vx: 0, vy: 0, stuck: true }), speed = (m: Main) => Math.min(11.5, 7.4 + m.wave * 0.5)
function wall(m: Main) {
  const rows = Math.min(6, 3 + Math.floor(m.wave / 2)), bw = (LW - 1.2) / COLS, shape = m.wave % 4; m.bricks = []
  for (let r = 0; r < rows; r++) for (let c = 0; c < COLS; c++) { const mid = Math.abs(c - (COLS - 1) / 2); if ((shape === 1 && (r + c) % 3 === 2) || (shape === 2 && mid < 1 && r < rows - 1) || (shape === 3 && mid > 4.6 - r * 0.7)) continue; m.bricks.push({ x: 0.6 + c * bw + 0.05, y: LT - 1.5 - r * 0.72, w: bw - 0.1, h: 0.6, hp: m.wave > 1 && hashRoll(m.seed, `hp${m.wave}${r}:${c}`) < 0.12 + m.wave * 0.04 ? 2 : 1, c: (r + m.wave) % 6 }) }
}
export function start(seed: number): Main { const m: Main = { seed, wave: 1, x: LW / 2, to: LW / 2, w: 2.9, wide: 0, balls: [ball(LW / 2)], bricks: [], drops: [], lives: 3, score: 0, combo: 0, t: 0, over: false, events: [] }; wall(m); return m }
export function lepas(m: Main) { for (const b of m.balls) if (b.stuck) { b.stuck = false; const a = (hashRoll(m.seed, 'a' + Math.floor(m.t * 10)) - 0.5) * 0.9; b.vx = Math.sin(a) * speed(m); b.vy = Math.cos(a) * speed(m) } }
export function step(m: Main, dt: number) {
  if (m.over) return; m.t += dt; m.wide = Math.max(0, m.wide - dt); const w = m.wide > 0 ? m.w * 1.55 : m.w, half = w / 2; m.to = Math.max(half, Math.min(LW - half, m.to)); m.x += (m.to - m.x) * Math.min(1, dt * 22)
  for (const b of m.balls) {
    if (b.stuck) { b.x = m.x; b.y = 1.25; continue } b.x += b.vx * dt; b.y += b.vy * dt
    if (b.x < R) { b.x = R; b.vx = Math.abs(b.vx) } if (b.x > LW - R) { b.x = LW - R; b.vx = -Math.abs(b.vx) } if (b.y > LT - R) { b.y = LT - R; b.vy = -Math.abs(b.vy) }
    // where it lands on the tray decides where it goes
    if (b.vy < 0 && b.y < 1.0 + R && b.y > 0.45 && Math.abs(b.x - m.x) < half + R) { const a = Math.max(-1, Math.min(1, (b.x - m.x) / half)) * 1.05, v = speed(m); b.vx = Math.sin(a) * v; b.vy = Math.cos(a) * v; b.y = 1.0 + R; m.combo = 0; m.events.push('pantul') }
    for (const k of m.bricks) { if (k.hp <= 0) continue; const nx = Math.max(k.x, Math.min(k.x + k.w, b.x)), ny = Math.max(k.y, Math.min(k.y + k.h, b.y)), dx = b.x - nx, dy = b.y - ny; if (dx * dx + dy * dy > R * R) continue
      if (Math.abs(dx) > Math.abs(dy)) b.vx = Math.sign(dx || -b.vx) * Math.abs(b.vx); else b.vy = Math.sign(dy || -b.vy) * Math.abs(b.vy); k.hp--; if (k.hp <= 0) { m.combo++; m.score += 10 + Math.min(40, (m.combo - 1) * 5); m.events.push('pecah'); const r = hashRoll(m.seed, `d${Math.round(k.x * 10)}${Math.round(k.y * 10)}${m.wave}`); if (r < 0.13) m.drops.push({ x: k.x + k.w / 2, y: k.y, kind: r < 0.06 ? 'lebar' : r < 0.11 ? 'tiga' : 'nyawa' }) } else m.events.push('retak'); break }
    // never an endless flat bounce
    if (Math.abs(b.vy) < 1.6) b.vy = (b.vy < 0 ? -1 : 1) * 1.6
  }
  m.bricks = m.bricks.filter(k => k.hp > 0); m.balls = m.balls.filter(b => b.y > -0.8)
  for (const d of m.drops) { d.y -= 3.4 * dt; if (d.y < 1.3 && d.y > 0.4 && Math.abs(d.x - m.x) < half + 0.4) { d.y = -9; m.events.push('hadiah'); m.score += 15; if (d.kind === 'lebar') m.wide = 14; else if (d.kind === 'nyawa') m.lives = Math.min(5, m.lives + 1); else { const b = m.balls.find(q => !q.stuck); if (b && m.balls.length < 6) for (const s of [-1, 1]) { const a = Math.atan2(b.vx, b.vy) + s * 0.45, v = speed(m); m.balls.push({ x: b.x, y: b.y, vx: Math.sin(a) * v, vy: Math.cos(a) * v, stuck: false }) } } } } m.drops = m.drops.filter(d => d.y > -1)
  if (!m.balls.length) { m.lives--; m.combo = 0; m.drops = []; if (m.lives <= 0) { m.over = true; m.events.push('habis') } else { m.balls = [ball(m.x)]; m.events.push('lepas') } }
  else if (!m.bricks.length) { m.wave++; m.score += 100; m.balls = [ball(m.x)]; m.drops = []; wall(m); m.events.push('bersih') }
}
