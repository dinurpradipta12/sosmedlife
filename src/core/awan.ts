/** Lompat Awan: bounce from cloud to cloud, as high as the signal goes. Pure rules, y points up. */
import { hashRoll } from './rng'
export const LEBAR = 13, TINGGI = 10.5, GRAV = 21, BOING = 11.6, TOP = (BOING * BOING) / (2 * GRAV)
export interface Awan { x: number; y: number; w: number; kind: 'awan' | 'geser' | 'rapuh' | 'pegas'; x0: number; gone: number; t: number }
export interface Naik { seed: number; x: number; y: number; vy: number; vx: number; face: 1 | -1; cam: number; best: number; clouds: Awan[]; hearts: { x: number; y: number; got: boolean }[]; next: number; n: number; last: number; likes: number; t: number; over: boolean; events: ('mantul' | 'pegas' | 'suka' | 'jatuh')[] }
export const meter = (s: Naik) => Math.floor(s.best), skor = (s: Naik) => meter(s) + s.likes * 5
export function start(seed: number): Naik { const s: Naik = { seed, x: LEBAR / 2, y: 1, vy: BOING, vx: 0, face: 1, cam: 0, best: 0, clouds: [{ x: LEBAR / 2, y: 0.4, w: 13, kind: 'awan', x0: LEBAR / 2, gone: 0, t: 0 }], hearts: [], next: 2.2, n: 0, last: LEBAR / 2, likes: 0, t: 0, over: false, events: [] }; grow(s); return s }
function grow(s: Naik) {
  while (s.next < s.cam + TINGGI + 6) {
    const r = (k: string) => hashRoll(s.seed + s.n * 7919, k), h = Math.min(1, s.next / 160), kind: Awan['kind'] = s.n % 11 === 9 ? 'pegas' : r('k') < h * 0.45 ? 'geser' : r('k') > 1 - h * 0.28 ? 'rapuh' : 'awan', w = 2.5 - h * 0.7, lo = w / 2 + 0.2, x = Math.max(lo, Math.min(LEBAR - lo, s.last + (r('x') - 0.5) * 11)); s.last = x
   
    s.clouds.push({ x, y: s.next, w, kind, x0: x, gone: 0, t: r('t') * 6 }); if (r('h') < 0.34) s.hearts.push({ x: w / 2 + r('hx') * (LEBAR - w), y: s.next + 1.3, got: false })
    // one that breaks always has a firm one close by
    if (kind === 'rapuh') s.clouds.push({ x: x > LEBAR / 2 ? x - w - 0.6 : x + w + 0.6, y: s.next + 0.25, w, kind: 'awan', x0: 0, gone: 0, t: 0 })
    s.next += 1.5 + r('g') * (0.5 + h * 0.75); s.n++
  }
}
/** dir from -1 to 1. */
export function step(s: Naik, dt: number, dir: number) {
  if (s.over) return; s.t += dt; s.vx += (dir * 9.4 - s.vx) * Math.min(1, dt * 11); if (Math.abs(dir) > 0.1) s.face = dir > 0 ? 1 : -1; s.x += s.vx * dt; if (s.x < -0.4) s.x += LEBAR + 0.8; if (s.x > LEBAR + 0.4) s.x -= LEBAR + 0.8
  const was = s.y; s.vy -= GRAV * dt; s.y += s.vy * dt
  for (const c of s.clouds) { c.t += dt; if (c.kind === 'geser') c.x = Math.max(c.w / 2, Math.min(LEBAR - c.w / 2, c.x0 + Math.sin(c.t * 1.2) * 2)); if (c.gone) { c.gone += dt; continue } if (s.vy < 0 && was >= c.y && s.y <= c.y && Math.abs(s.x - c.x) < c.w / 2 + 0.28) { s.y = c.y; const up = c.kind === 'pegas'; s.vy = up ? BOING * 1.55 : BOING; if (c.kind === 'rapuh') c.gone = 1e-3; s.events.push(up ? 'pegas' : 'mantul') } }
  for (const h of s.hearts) if (!h.got && Math.abs(h.x - s.x) < 0.75 && Math.abs(h.y - s.y - 0.6) < 0.95) { h.got = true; s.likes++; s.events.push('suka') }
  s.best = Math.max(s.best, s.y); s.cam = Math.max(s.cam, s.y - TINGGI * 0.45); s.clouds = s.clouds.filter(c => c.y > s.cam - 2); s.hearts = s.hearts.filter(h => h.y > s.cam - 2); grow(s); if (s.y < s.cam - 1.6) { s.over = true; s.events.push('jatuh') }
}
