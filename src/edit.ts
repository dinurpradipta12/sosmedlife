import type { PhotoEdit, Ratio, Tone } from './core/edit'
/** Pixel work for the two editors. Plain canvas, so it behaves the same in every browser. */
export const SIZE: Record<Ratio, [number, number]> = { '1:1': [640, 640], '4:5': [640, 800], '9:16': [540, 960], '16:9': [800, 450] }
export const loadImg = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src })
export function shade(x: CanvasRenderingContext2D, w: number, h: number, t: Tone) {
  if (!t.bri && !t.con && !t.sat && !t.warm) return; const d = x.getImageData(0, 0, w, h), p = d.data, k = t.con >= 0 ? 1 + t.con / 60 : 1 + t.con / 110, m = 128 + t.bri * 1.7, s = Math.max(0, 1 + t.sat / 100), r = t.warm * 0.9, b = -t.warm * 0.9
  for (let i = 0; i < p.length; i += 4) { let R = (p[i] - 128) * k + m, G = (p[i + 1] - 128) * k + m, B = (p[i + 2] - 128) * k + m; const L = R * 0.3 + G * 0.59 + B * 0.11; R = L + (R - L) * s + r; G = L + (G - L) * s + r * 0.15; B = L + (B - L) * s + b; p[i] = R; p[i + 1] = G; p[i + 2] = B } x.putImageData(d, 0, 0)
}
export function words(x: CanvasRenderingContext2D, w: number, h: number, text: string, at: string, ink = '#ffffff', a = 1) {
  if (!text.trim() || a <= 0) return; let f = w * 0.105; x.save(); x.globalAlpha = a; x.textAlign = 'center'; x.lineJoin = 'round'; const font = () => { x.font = `600 ${f}px Fredoka, sans-serif` }; font(); const ls: string[] = []; for (const part of text.split('\n')) { let l = ''; for (const wd of part.split(' ')) { const n = l ? l + ' ' + wd : wd; if (x.measureText(n).width > w * 0.86 && l) { ls.push(l); l = wd } else l = n } ls.push(l) }
  const wide = Math.max(...ls.map(l => x.measureText(l).width)); if (wide > w * 0.9) { f *= (w * 0.9) / wide; font() } const H = ls.length * f * 1.15, y0 = at === 'atas' ? h * 0.07 + f : at === 'tengah' ? (h - H) / 2 + f : h * 0.94 - H + f * 0.9; x.lineWidth = f * 0.2; x.strokeStyle = ink === '#44302a' ? 'rgba(255,248,230,.95)' : 'rgba(60,36,30,.9)'; x.fillStyle = ink; ls.forEach((l, i) => { x.strokeText(l, w / 2, y0 + i * f * 1.15); x.fillText(l, w / 2, y0 + i * f * 1.15) }); x.restore()
}
/** Crop, colour and lettering, in that order. */
export function develop(to: HTMLCanvasElement, img: HTMLImageElement, e: PhotoEdit, t: Tone, scale = 1) {
  const [W, H] = SIZE[e.ratio].map(v => Math.round(v * scale)); if (to.width !== W || to.height !== H) { to.width = W; to.height = H } const x = to.getContext('2d', { willReadFrequently: true })!, k = Math.max(W / img.naturalWidth, H / img.naturalHeight) * e.zoom, w = img.naturalWidth * k, h = img.naturalHeight * k, ox = ((w - W) / 2) * e.x, oy = ((h - H) / 2) * e.y
  x.save(); if (e.flip) { x.translate(W, 0); x.scale(-1, 1) } x.imageSmoothingQuality = 'high'; x.drawImage(img, (W - w) / 2 + (e.flip ? -ox : ox), (H - h) / 2 + oy, w, h); x.restore(); shade(x, W, H, t); words(x, W, H, e.text, e.at, e.ink)
}
/** Fits any frame into the tall video canvas. */
export function cover(x: CanvasRenderingContext2D, img: HTMLImageElement, W: number, H: number, zoom = 1) { const k = Math.max(W / img.naturalWidth, H / img.naturalHeight) * zoom, w = img.naturalWidth * k, h = img.naturalHeight * k; x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h) }
export const toBlob = (c: HTMLCanvasElement, q = 0.86) => new Promise<Blob | null>(r => c.toBlob(r, 'image/webp', q))
