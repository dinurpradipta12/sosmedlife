/** What makes each boarding room its own place: floor patterns, wall finishes, terrace railings, glass doors, the loft. */
import * as THREE from 'three'
import type { KosPlan } from '../core/schema'
import { partition } from '../core/room'
import { box, canvas } from './world'
import { bake, ball, box as soft, cyl, ring, slab } from './town/kit'
type Bins = Record<string, THREE.BufferGeometry[]>
const TRIM = '#fff6e2', H = 2.35, t = 0.12
const mix = (a: string, b: string, k: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()
let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
/** The floor keeps the colour the player painted it; the pattern belongs to the house. */
export function floorOf(kind: string, W: number, D: number, color: string) {
  const S = 120, w = W * S, d = D * S; seed = 7; const c1 = (k: number) => '#' + new THREE.Color(color).multiplyScalar(k).getHexString(), light = (k: number) => mix(color, '#ffffff', k)
  return canvas(w, d, c => {
    c.fillStyle = color; c.fillRect(0, 0, w, d)
    if (kind === 'semen') { for (let i = 0; i < 260; i++) { c.fillStyle = i % 2 ? 'rgba(255,255,255,.07)' : 'rgba(60,50,45,.06)'; c.beginPath(); c.ellipse(rnd() * w, rnd() * d, 20 + rnd() * 70, 14 + rnd() * 40, rnd() * 3, 0, 7); c.fill() } c.strokeStyle = 'rgba(70,60,55,.28)'; c.lineWidth = 2.5; c.strokeRect(w * 0.5, -5, w, d * 0.52); c.lineWidth = 1.6; for (const [x, y] of [[0.2, 0.75], [0.72, 0.3]]) { c.beginPath(); let a = x * w, b = y * d; c.moveTo(a, b); for (let i = 0; i < 7; i++) { a += 12 + rnd() * 16; b += (rnd() - 0.5) * 26; c.lineTo(a, b) } c.stroke() } }
    else if (kind === 'tegel') { const s = 54; for (let j = 0; j * s < d; j++) for (let i = 0; i * s < w; i++) { const x = i * s, y = j * s, o = (i + j) % 2; c.fillStyle = o ? light(0.34) : c1(0.97); c.fillRect(x, y, s, s); c.fillStyle = o ? c1(0.86) : light(0.5); c.beginPath(); c.moveTo(x + s / 2, y + 8); c.lineTo(x + s - 8, y + s / 2); c.lineTo(x + s / 2, y + s - 8); c.lineTo(x + 8, y + s / 2); c.fill(); c.fillStyle = o ? light(0.6) : c1(0.8); c.beginPath(); c.arc(x + s / 2, y + s / 2, 8, 0, 7); c.fill(); for (const [a, b] of [[0, 0], [s, 0], [0, s], [s, s]]) { c.beginPath(); c.arc(x + a, y + b, 7, 0, 7); c.fill() } c.strokeStyle = 'rgba(110,70,40,.22)'; c.lineWidth = 1.5; c.strokeRect(x, y, s, s) } }
    else if (kind === 'herring') { const a = 96, b = 24; c.save(); c.translate(w / 2, d / 2); c.rotate(Math.PI / 4); const n = Math.ceil((w + d) / b / 1.4); for (let i = -n; i < n; i++) for (let k = -8; k < 8; k++) { const x = i * b + k * 2 * a, y = i * b; for (const [px, py, pw, ph] of [[x, y, a, b], [x + a, y + b - a, b, a]]) { c.fillStyle = c1(0.8); c.fillRect(px, py, pw, ph); c.fillStyle = c1(0.9 + rnd() * 0.16); c.fillRect(px + 0.8, py + 0.8, pw - 1.6, ph - 1.6) } } c.restore() }
    else if (kind === 'terazo') { const col = ['#d58f7a', '#8fb0a0', '#e8c069', '#7d7388', '#ffffff', '#b9a48f']; for (let i = 0; i < 2100; i++) { c.fillStyle = col[i % 6]; c.globalAlpha = 0.55 + rnd() * 0.4; const x = rnd() * w, y = rnd() * d, r = 1.5 + rnd() * 4; c.beginPath(); for (let k = 0; k < 5; k++) c.lineTo(x + Math.cos(k * 1.26 + r) * r * (0.6 + rnd() * 0.6), y + Math.sin(k * 1.26 + r) * r * (0.6 + rnd() * 0.6)); c.fill() } c.globalAlpha = 1; c.strokeStyle = 'rgba(170,140,90,.5)'; c.lineWidth = 2; for (let x = 144; x < w; x += 144) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, d); c.stroke() } for (let y = 144; y < d; y += 144) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke() } }
    else if (kind === 'bata') { c.fillStyle = '#d9cdbb'; c.fillRect(0, 0, w, d); const a = 40, b = 20; for (let j = 0; j * b < d; j++) for (let i = -1; i * a < w; i++) { c.fillStyle = ['#c9765a', '#d58668', '#bd6c52', '#cf7f62'][Math.floor(rnd() * 4)]; c.beginPath(); c.roundRect(i * a + (j % 2) * a / 2 + 1.5, j * b + 1.5, a - 3, b - 3, 3); c.fill() } }
    else if (kind === 'rumput') { for (let i = 0; i < 26; i++) { c.fillStyle = i % 2 ? c1(0.93) : light(0.16); c.beginPath(); c.ellipse(rnd() * w, rnd() * d, 20 + rnd() * 40, 14 + rnd() * 26, rnd() * 3, 0, 7); c.fill() } for (let i = 0; i < 420; i++) { c.fillStyle = i % 2 ? c1(0.82) : light(0.35); c.beginPath(); c.arc(rnd() * w, rnd() * d, 1.5 + rnd() * 2, 0, 7); c.fill() } }
    else if (kind === 'dek') { const a = 20; for (let i = 0; i * a < w; i++) { c.fillStyle = ['#b98a5e', '#c2946a', '#b08257'][i % 3]; c.fillRect(i * a, 0, a - 2.5, d); c.fillStyle = 'rgba(60,35,20,.55)'; c.fillRect(i * a + a - 2.5, 0, 2.5, d) } }
    else { const a = 74; for (let y = 0; y < d; y += a) { let x = -rnd() * 260; while (x < w) { const l = 300 + rnd() * 240; c.fillStyle = c1(0.88 + rnd() * 0.18); c.fillRect(x, y, l, a); c.strokeStyle = 'rgba(60,30,15,.13)'; c.lineWidth = 1.4; for (let k = 0; k < 4; k++) { c.beginPath(); const q = y + 10 + rnd() * (a - 20); c.moveTo(x + 6, q); c.bezierCurveTo(x + l * 0.3, q + (rnd() - 0.5) * 16, x + l * 0.6, q + (rnd() - 0.5) * 16, x + l - 6, q); c.stroke() } c.fillStyle = 'rgba(60,30,15,.4)'; c.fillRect(x, y, 2.5, a); c.fillRect(x, y, l, 2.5); x += l } } }
  })
}
/** Pushes walls, railings and built-in corners into the per-side bins, so the side nearest the camera still steps away as one. */
export function buildRoom(B: Bins, p: KosPlan, W: number, D: number, wall: string) {
  const sides = [['n', 'z', -D / 2, 1, W], ['s', 'z', D / 2, -1, W], ['w', 'x', -W / 2, 1, D], ['e', 'x', W / 2, -1, D]] as const, z = p.zone, near = (a: number, b: number) => Math.abs(a - b) < 0.02
  const put = (k: string, a0: number, a1: number, y0: number, y1: number, out: number, thick: number, c: string) => { const [, ax, at, dir] = sides.find(s => s[0] === k)!, m = (a0 + a1) / 2, l = a1 - a0, off = at + dir * out; B[k].push(ax === 'z' ? box(m, (y0 + y1) / 2, off, l, y1 - y0, thick, c) : box(off, (y0 + y1) / 2, m, thick, y1 - y0, l, c)) }
  const low = { cat: mix(wall, '#7f9f86', 0.8), lis: mix(wall, '#b9cfa9', 0.75), polos: mix(wall, '#ffffff', 0.3), bata: '#f3ece2', kayu: '#c79a6c' }[p.walls]
  for (const [k, ax, , , L] of sides) {
    // the terrace side is open air: only the rest gets a full wall
    let runs: [number, number][] = [[-L / 2 - (ax === 'z' ? t : 0), L / 2 + (ax === 'z' ? t : 0)]]; const cut = z?.open.includes(k) ? (ax === 'z' ? [z.rect[0], z.rect[2]] : [z.rect[1], z.rect[3]]) : null
    if (p.petak) { const g = p.petak.pagar.filter(q => q.side === k).sort((a, b) => a.a - b.a), e = ax === 'z' ? t : 0; if (g.length) { runs = []; let from = -L / 2; for (const q of g) { if (q.a > from + 0.05) runs.push([from <= -L / 2 + 0.01 ? from - e : from, q.a]); rail(k, q.a, q.b); from = q.b } if (from < L / 2 - 0.05) runs.push([from, L / 2 + e]) } }
    if (cut) { runs = []; const e = ax === 'z' ? t : 0; if (cut[0] > -L / 2 + 0.05) runs.push([-L / 2 - e, cut[0]]); if (cut[1] < L / 2 - 0.05) runs.push([cut[1], L / 2 + e]); rail(k, cut[0], cut[1]) }
    for (const [a, b] of runs) {
      put(k, a, b, 0, H, -t / 2, t, wall); put(k, a - 0.01, b + 0.01, H, H + 0.05, -t / 2, t + 0.04, p.walls === 'kayu' ? '#8a5a3c' : p.walls === 'polos' ? '#d9cfe0' : TRIM)
      if (p.walls === 'lis') { put(k, a, b, 0, 0.72, -t / 2 + 0.012, t, low); put(k, a, b, 0.715, 0.76, -t / 2 + 0.024, t, TRIM); put(k, a, b, 0, 0.1, -t / 2 + 0.024, t, TRIM) }
      if (p.walls === 'cat') { put(k, a, b, 0, 1.05, -t / 2 + 0.006, t, low); put(k, a, b, 1.05, 1.075, -t / 2 + 0.008, t, mix(low, '#3c4a40', 0.45)); seed = k.charCodeAt(0) * 91; for (let i = 0; i < 4; i++) { const m = a + 0.4 + rnd() * (b - a - 0.8), y = 0.3 + rnd() * 1.5, w = 0.14 + rnd() * 0.2; put(k, m - w, m + w, y, y + 0.1 + rnd() * 0.14, -t / 2 + 0.009, t, mix(y < 0.95 ? low : wall, '#ffffff', 0.28)) } }
      if (p.walls === 'polos') { put(k, a, b, 0, 0.07, -t / 2 + 0.015, t, '#cbbfd2') }
      if (p.walls === 'bata' && W < 9) { put(k, a, b, 0, 0.98, -t / 2 + 0.004, t, '#dcd2c6'); for (let j = 0; j < 7; j++) for (let x = a + (j % 2 ? -0.14 : 0); x < b; x += 0.28) { const x0 = Math.max(a, x + 0.008), x1 = Math.min(b, x + 0.272); if (x1 - x0 > 0.03) put(k, x0, x1, 0.008 + j * 0.138, j * 0.138 + 0.13, -t / 2 + 0.014, t, j * 7 + Math.round(x * 9) & 3 ? low : '#ebe2d6') } put(k, a, b, 0.97, 1.02, -t / 2 + 0.03, t, '#c9a27e') }
      if (p.walls === 'bata' && W > 9) { put(k, a, b, 0, 0.82, -t / 2 + 0.012, t, '#8fb0a0'); put(k, a, b, 0.82, 0.87, -t / 2 + 0.03, t, '#a8683a'); put(k, a, b, 0, 0.1, -t / 2 + 0.03, t, '#a8683a') }
      if (p.walls === 'kayu') { const n = Math.round((b - a) / 0.2), s = (b - a) / n; for (let i = 0; i < n; i++) put(k, a + i * s + 0.006, a + (i + 1) * s - 0.006, 0, 1.12, -t / 2 + 0.014, t, i % 3 ? low : mix(low, '#7b4d30', 0.16)); put(k, a, b, 1.12, 1.18, -t / 2 + 0.035, t, '#8a5a3c'); put(k, a, b, 0, 0.09, -t / 2 + 0.03, t, '#8a5a3c'); for (let x = a + 0.06; x <= b; x += (b - a - 0.12) / Math.max(2, Math.round((b - a) / 1.8))) put(k, x - 0.05, x + 0.05, 1.18, H, -t / 2 + 0.03, t, '#8a5a3c'); put(k, a, b, H - 0.14, H, -t / 2 + 0.045, t, '#8a5a3c') }
    }
  }
  function rail(k: string, a: number, b: number) {
    const glass = !!z?.glass, n = Math.max(2, Math.round((b - a) / 0.16)), c = glass ? '#6d6276' : '#a8683a'; put(k, a, b, 0, 0.1, -t / 2, t, glass ? '#cfc6bd' : '#c9765a')
    for (let i = 0; i <= n; i++) { const x = a + ((b - a) * i) / n; put(k, x - 0.02, x + 0.02, 0.1, 0.84, -t / 2, 0.04, c) } put(k, a - 0.02, b + 0.02, 0.84, 0.91, -t / 2, 0.09, glass ? '#8a5a3c' : TRIM)
  }
  if (z) for (const s of partition(z, [W, D])) {
    const seg = (a: number, b: number, y0: number, y1: number, th: number, c: string) => B.main.push(s.ax === 'x' ? box(s.at, (y0 + y1) / 2, (a + b) / 2, th, y1 - y0, b - a, c) : box((a + b) / 2, (y0 + y1) / 2, s.at, b - a, y1 - y0, th, c))
    if (!z.glass) { seg(s.a, s.b, 0, 0.42, 0.1, wall); seg(s.a - 0.02, s.b + 0.02, 0.42, 0.47, 0.16, '#a8683a') }
    else { const n = Math.max(1, Math.round((s.b - s.a) / 0.9)); seg(s.a, s.b, 0, 0.09, 0.09, '#4f4858'); seg(s.a, s.b, 2.06, 2.16, 0.09, '#4f4858'); for (let i = 0; i <= n; i++) { const x = s.a + ((s.b - s.a) * i) / n; seg(x - 0.03, x + 0.03, 0, 2.16, 0.09, '#4f4858') } }
  }
  if (z?.glass) { const [g, c, w] = z.gap, at = g === 'x' ? z.rect[2] : z.rect[1]; B.main.push(g === 'x' ? box(at, 2.11, c, 0.09, 0.1, w, '#4f4858') : box(c, 2.11, at, w, 0.1, 0.09, '#4f4858')) }
  if (p.petak) for (const s of p.petak.sekat) { const seg = (y0: number, y1: number, th: number, c: string, o = 0) => B.main.push(s.ax === 'x' ? box(s.at, (y0 + y1) / 2, (s.a + s.b) / 2, th, y1 - y0, s.b - s.a + o, c) : box((s.a + s.b) / 2, (y0 + y1) / 2, s.at, s.b - s.a + o, y1 - y0, th, c)); seg(0, 0.98, 0.1, wall); seg(0, 0.09, 0.14, TRIM); seg(0.98, 1.04, 0.16, p.walls === 'kayu' ? '#8a5a3c' : '#b98a62', 0.06) }
  if (p.block) block(B, p.block.rect, p.block.h)
  if (p.walls === 'polos') { // the work corner: slats, a light strip, and a quiet air conditioner
    for (let x = 0.28; x < 2.05; x += 0.1) if (x < 0.42 || x > 1.86) put('n', x, x + 0.055, 0.07, 2.2, 0.018, 0.04, '#b98a62')
    put('n', 0.24, 2.08, 2.2, 2.26, 0.03, 0.07, '#8a5a3c'); put('n', 0.3, 2.02, 2.17, 2.2, 0.05, 0.03, '#ffe9b8'); put('n', -2.95, -2.05, 1.86, 2.14, 0.09, 0.18, '#fbfaf6'); put('n', -2.9, -2.1, 1.88, 1.91, 0.185, 0.02, '#cfd6dd')
  }
  if (p.walls === 'cat') { // a bare bulb on its wire, a nail with a shirt, the calendar from the shop
    put('n', -0.62, -0.6, 1.9, H, 0.01, 0.02, '#4c4658'); B.n.push(bake(() => { ball(-0.61, 1.82, -D / 2 + 0.06, 0.07, '#ffe39a'); cyl(-0.61, 1.88, -D / 2 + 0.06, 0.035, 0.08, '#4c4658') }))
    put('e', -1.62, -1.28, 1.2, 1.7, 0.012, 0.012, '#fffaf0'); put('e', -1.62, -1.28, 1.55, 1.7, 0.02, 0.012, '#c4574a'); for (let i = 0; i < 3; i++) put('e', -1.58, -1.32, 1.27 + i * 0.08, 1.3 + i * 0.08, 0.02, 0.006, '#b9aeb2')
    B.main.push(bake(() => { cyl(-0.42, 0, -D / 2 + 0.2, 0.12, 0.22, '#5a7ba6', 0.15); ring(-0.42, 0.22, -D / 2 + 0.2, 0.14, 0.016, '#e8eef2') }))
  }
}
/** A closed bathroom in the corner with a reading loft on its roof. */
function block(B: Bins, [x0, z0, x1, z1]: readonly number[], h: number) {
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, w = x1 - x0, d = z1 - z0
  B.block = [box(cx, h / 2, cz, w, h, d, '#dfeae6'), box(cx, 0.34, cz, w + 0.012, 0.68, d + 0.012, '#9cc0bd'), box(cx, h + 0.04, cz, w + 0.1, 0.09, d + 0.1, '#8a5a3c'), bake(() => {
    for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { slab(x0 + 0.11 + i * 0.215, 0.02 + j * 0.165, z1 + 0.004, 0.2, 0.15, 0.012, (i + j) % 2 ? '#a9cbc8' : '#93b9b6'); if (i < 7) slab(x0 - 0.004, 0.02 + j * 0.165, z0 + 0.13 + i * 0.225, 0.012, 0.15, 0.21, (i + j) % 2 ? '#a9cbc8' : '#93b9b6') }
    // door
    const dx = x0 + 0.8; soft(dx, 0, z1 + 0.02, 0.76, 1.34, 0.06, '#8a5a3c', 0.03); soft(dx, 0.02, z1 + 0.045, 0.64, 1.26, 0.05, '#e9b98a', 0.03); for (const y of [0.16, 0.72]) soft(dx, y, z1 + 0.072, 0.44, 0.42, 0.02, '#d9a270', 0.03); ball(dx + 0.24, 0.66, z1 + 0.1, 0.035, '#f0c35a'); soft(dx + 0.68, 0.9, z1 + 0.02, 0.3, 0.3, 0.03, '#fffaf0', 0.04); ball(dx + 0.68, 1.05, z1 + 0.045, 0.07, '#7cc3dc', 1.3, 1, 0.3); slab(dx, 0, z1 + 0.28, 0.6, 0.02, 0.36, '#e8a3a3')
    // loft: mattress, pillows, blanket, books, a lamp, railing with a gap for the ladder
    const y = h + 0.09; soft(cx + 0.22, y, cz - 0.05, w - 0.66, 0.16, d - 0.42, '#fff6e6', 0.07); soft(cx + 0.22, y + 0.1, cz + 0.26, w - 0.6, 0.1, d - 0.98, '#c98a72', 0.05); for (const [a, c] of [[-0.18, '#f6cf78'], [0.46, '#8fae84']] as const) soft(cx + a, y + 0.14, z0 + 0.36, 0.5, 0.16, 0.3, c, 0.07); ['#e8836b', '#86a874', '#7fb2d6'].forEach((c, i) => slab(x0 + 0.24, y + i * 0.05, z0 + 0.3, 0.26 - i * 0.02, 0.045, 0.2, c, i * 0.2)); cyl(x1 - 0.18, y, z0 + 0.2, 0.05, 0.3, '#8a5a3c'); cyl(x1 - 0.18, y + 0.28, z0 + 0.2, 0.13, 0.17, '#ffe39a', 0.08)
    for (let x = x0; x <= x1 + 0.01; x += w / 10) slab(x, y, z1, 0.035, 0.36, 0.035, '#a8683a'); slab(cx, y + 0.36, z1, w + 0.05, 0.05, 0.06, '#8a5a3c'); for (let z = z0 + 0.1; z <= z1; z += 0.18) if (Math.abs(z - (z1 - 0.4)) > 0.3) slab(x0, y, z, 0.035, 0.36, 0.035, '#a8683a')
    // ladder
    const lz = z1 - 0.4; for (const s of [-0.2, 0.2]) slab(x0 - 0.09, 0, lz + s, 0.06, h + 0.42, 0.06, '#a8683a'); for (let r = 0; r < 6; r++) slab(x0 - 0.09, 0.2 + r * 0.24, lz, 0.05, 0.045, 0.4, '#c08a5a')
  })]
}
/** Thin panes, drawn separately because they are see-through. */
export function panes(p: KosPlan, W: number, D: number): THREE.Mesh | null {
  const z = p.zone; if (!z?.glass) return null; const g = partition(z, [W, D]).map(s => new THREE.PlaneGeometry(s.b - s.a, 1.96).applyMatrix4(new THREE.Matrix4().makeRotationY(s.ax === 'x' ? Math.PI / 2 : 0).setPosition(s.ax === 'x' ? s.at : (s.a + s.b) / 2, 1.07, s.ax === 'x' ? (s.a + s.b) / 2 : s.at)))
  const m = new THREE.Group() as unknown as THREE.Mesh, mat = new THREE.MeshBasicMaterial({ color: '#d6f0f4', transparent: true, opacity: 0.24, side: THREE.DoubleSide, depthWrite: false }); for (const x of g) m.add(new THREE.Mesh(x, mat)); return m
}
