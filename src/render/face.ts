import type { Look } from '../core/schema'
export type Mood = 'neutral' | 'happy' | 'sad' | 'surprised' | 'angry' | 'sleepy' | 'closed' | 'wink' | 'think'
export interface FaceState { mood: Mood; blink: boolean; talk: number }
export const FW = 320, FH = 352
/** Draws eyes, brows, blush and mouth after the character sheets: tall dark oval eyes, short brows, a small curved smile. */
export function drawFace(c: CanvasRenderingContext2D, L: Look, f: FaceState) {
  c.clearRect(0, 0, FW, FH); c.lineCap = 'round'; c.lineJoin = 'round'
  const S = FW / 0.6, X = (k: number) => FW / 2 + k * S, Y = (k: number) => FH - (k - 0.06) * S, femme = L.base === 'femme', brow = L.hairColor ?? '#3a2a26', line = '#3a2823', lip = femme ? '#cf5b4a' : '#6e4030'
  for (const s of [-1, 1]) { const g = c.createRadialGradient(X(s * 0.232), Y(0.262), 3, X(s * 0.232), Y(0.262), 38); g.addColorStop(0, `rgba(244,124,104,${femme ? 0.5 : 0.34})`); g.addColorStop(1, 'rgba(244,124,104,0)'); c.fillStyle = g; c.fillRect(X(s * 0.232) - 40, Y(0.262) - 40, 80, 80) }
  const style = L.eyes, arc = (up: boolean, w = 26, lw = 8) => { c.strokeStyle = line; c.lineWidth = lw; c.beginPath(); if (up) { c.moveTo(-w, 9); c.quadraticCurveTo(0, -23, w, 9) } else { c.moveTo(-w, -6); c.quadraticCurveTo(0, 17, w, -6) } c.stroke() }
  for (const s of [-1, 1]) {
    c.save(); c.translate(X(s * 0.172), Y(0.4)); const shut = f.blink || f.mood === 'closed' || f.mood === 'sleepy' || (f.mood === 'wink' && s < 0)
    if (f.mood === 'wink' && s < 0) { c.strokeStyle = line; c.lineWidth = 8; c.beginPath(); c.moveTo(-25, 10); c.quadraticCurveTo(0, -24, 25, 8); c.stroke(); if (femme) { c.lineWidth = 5; c.beginPath(); c.moveTo(-23, 4); c.lineTo(-35, 0); c.moveTo(-17, -4); c.lineTo(-27, -11); c.stroke() } }
    else if (style === 'smile' && f.mood !== 'surprised') arc(f.mood !== 'sad' && f.mood !== 'sleepy', 27, 8.5)
    else if (f.mood === 'happy') arc(true, 25, 8.5)
    else if (shut) arc(false, 24, 7.5)
    else {
      const w = style === 'small' ? 17 : style === 'round' ? 33 : femme ? 30 : 27, h = (style === 'small' ? 29 : style === 'round' ? 43 : style === 'almond' ? 42 : femme ? 51 : 56) * (f.mood === 'surprised' ? 1.06 : 1), look = f.mood === 'think' ? -8 : 0
      if (style === 'round' || (femme && style === 'oval')) { c.fillStyle = '#fffaf2'; c.beginPath(); c.ellipse(s * 4, 3, w + 4, h + 1, 0, 0, 7); c.fill() }
      const g = c.createLinearGradient(0, -h, 0, h); g.addColorStop(0, '#241613'); g.addColorStop(0.55, '#33211c'); g.addColorStop(1, L.eyeColor); c.fillStyle = g; c.beginPath(); c.ellipse(0, look, w, h, 0, 0, 7); c.fill()
      c.fillStyle = 'rgba(255,255,255,.96)'; c.beginPath(); c.ellipse(-s * 5, look - h * 0.52, 7.5, 9.5, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(s * 4, look + h * 0.56, w * 0.42, h * 0.2, 0, 0, 7); c.fill()
      if (femme && style !== 'small') { c.strokeStyle = line; c.lineWidth = 7.5; c.beginPath(); c.ellipse(0, look + 2, w + 2, h + 1, 0, 1.13 * Math.PI, 1.87 * Math.PI); c.stroke(); c.lineWidth = 5; for (const [a, b] of [[0.98, 0.5], [0.72, 0.82]]) { c.beginPath(); c.moveTo(s * (w + 1) * a, look - h * b); c.lineTo(s * ((w + 1) * a + 13), look - h * b - 11); c.stroke() } }
    }
    c.restore()
    const x = X(s * 0.17), up = f.mood === 'surprised' ? -9 : f.mood === 'think' && s > 0 ? -10 : 0, t = f.mood === 'angry' ? 12 : f.mood === 'sad' ? -11 : 0, y = Y(femme ? 0.587 : 0.578) + up + (f.mood === 'angry' ? 6 : 0), bw = L.brows === 'none' ? 0 : L.brows === 'thick' ? 13 : L.brows === 'thin' ? 5.5 : 9
    if (bw) { c.strokeStyle = brow; c.lineWidth = bw; c.beginPath(); c.moveTo(x - s * 19, y + t); c.quadraticCurveTo(x + s * 2, y - (L.brows === 'flat' ? 2 : 12), x + s * 23, y + 2 - t * 0.6); c.stroke() }
  }
  if (L.lens) for (const s of [-1, 1]) { c.globalAlpha = 0.26; c.fillStyle = L.lens; c.beginPath(); c.arc(X(s * 0.172), Y(0.4), 62, 0, 7); c.fill(); c.globalAlpha = 1 }
  if (L.lines) { c.strokeStyle = 'rgba(120,66,44,.34)'; c.lineWidth = 3; for (const s of [-1, 1]) for (const [dy, l] of [[-5, 13], [6, 11]]) { c.beginPath(); c.moveTo(X(s * 0.252), Y(0.4) + dy); c.quadraticCurveTo(X(s * 0.252) + s * l * 0.6, Y(0.4) + dy * 1.3, X(s * 0.252) + s * l, Y(0.4) + dy * 2.4); c.stroke() } for (const s of [-1, 1]) { c.beginPath(); c.moveTo(X(s * 0.105), Y(0.262)); c.quadraticCurveTo(X(s * 0.128), Y(0.225), X(s * 0.122), Y(0.19)); c.stroke() } }
  if (L.freckles) { c.fillStyle = 'rgba(150,80,50,.42)'; for (const s of [-1, 1]) for (const [a, b] of [[0, 0], [12, 7], [-11, 8]]) { c.beginPath(); c.arc(X(s * 0.2) + a, Y(0.29) + b, 2.6, 0, 7); c.fill() } }
  const mx = X(0), my = Y(0.2), open = (w: number, h: number) => { c.fillStyle = '#8c3630'; c.beginPath(); c.moveTo(mx - w, my - 9); c.quadraticCurveTo(mx, my - 2, mx + w, my - 9); c.bezierCurveTo(mx + w * 0.9, my + h, mx - w * 0.9, my + h, mx - w, my - 9); c.fill(); c.save(); c.clip(); c.fillStyle = '#f58d7c'; c.beginPath(); c.ellipse(mx, my + h * 0.72, w * 0.62, h * 0.42, 0, 0, 7); c.fill(); c.restore() }
  c.strokeStyle = lip; c.lineWidth = 7
  if (f.talk > 0.15) open(20 + f.talk * 7, 12 + f.talk * 20)
  else if (f.mood === 'surprised') { c.fillStyle = '#8c3630'; c.beginPath(); c.ellipse(mx, my, 10, 14, 0, 0, 7); c.fill() }
  else if (f.mood === 'happy' || f.mood === 'wink' || (L.mouth === 'grin' && f.mood === 'neutral')) open(31, 32)
  else if (f.mood === 'sad' || f.mood === 'angry') { c.beginPath(); c.moveTo(mx - 19, my + 8); c.quadraticCurveTo(mx, my - 11, mx + 19, my + 8); c.stroke() }
  else if (f.mood === 'think') { c.beginPath(); c.moveTo(mx - 13, my + 3); c.quadraticCurveTo(mx, my - 5, mx + 13, my + 3); c.stroke() }
  else if (f.mood === 'closed' || f.mood === 'sleepy' || L.mouth === 'small') { c.beginPath(); c.moveTo(mx - 14, my - 2); c.quadraticCurveTo(mx, my + 7, mx + 14, my - 2); c.stroke() }
  else if (L.mouth === 'flat') { c.beginPath(); c.moveTo(mx - 17, my); c.lineTo(mx + 17, my); c.stroke() }
  else { c.beginPath(); c.moveTo(mx - 37, my - 11); c.quadraticCurveTo(mx, my + 22, mx + 37, my - 11); c.stroke() }
  if (L.mustache) { c.fillStyle = brow; const y = Y(0.262); c.beginPath(); c.moveTo(mx, y - 9); c.bezierCurveTo(mx + 14, y - 22, mx + 38, y - 12, mx + 50, y + 8); c.bezierCurveTo(mx + 34, y + 13, mx + 14, y + 12, mx, y + 4); c.bezierCurveTo(mx - 14, y + 12, mx - 34, y + 13, mx - 50, y + 8); c.bezierCurveTo(mx - 38, y - 12, mx - 14, y - 22, mx, y - 9); c.fill(); if (L.chin !== false) { c.beginPath(); c.ellipse(mx, Y(0.105), 13, 10, 0, 0, 7); c.fill() } }
}
