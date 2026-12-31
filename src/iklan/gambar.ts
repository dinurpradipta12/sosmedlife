/** Draws a sponsor's picture into the frame it will hang in. The game and the dashboard share this, so the preview is what players get. */
import S from '../content/sponsor.json'
export type Kind = 'baliho' | 'poster' | 'kafe' | 'feed' | 'klien'
export interface Look { bg: string; fit: 'pas' | 'penuh' }
export const SIZE: Record<Kind, [number, number]> = { baliho: [1024, 576], poster: [768, 1024], kafe: [512, 512], feed: [800, 800], klien: [400, 400] }
export function compose(kind: Kind, img: CanvasImageSource & { width: number; height: number } | null, look: Look): HTMLCanvasElement {
  const [W, H] = SIZE[kind], c = document.createElement('canvas'), x = c.getContext('2d')!; c.width = W; c.height = H; if (!img) { house(x, W, H); return c }
  x.fillStyle = look.bg; x.fillRect(0, 0, W, H); const pad = look.fit === 'pas' && kind === 'kafe' ? 0.86 : 1, k = look.fit === 'penuh' ? Math.max(W / img.width, H / img.height) : Math.min(W / img.width, H / img.height) * pad, w = img.width * k, h = img.height * k; x.imageSmoothingQuality = 'high'; x.drawImage(img, (W - w) / 2, (H - h) / 2, w, h); return c
}
/** The empty spot advertises itself. */
function house(x: CanvasRenderingContext2D, W: number, H: number) {
  const tall = H > W, u = Math.min(W, H) / 100, font = (n: number, w = 600) => { x.font = `${w} ${n * u}px Fredoka, 'Nunito Variable', sans-serif` }; x.fillStyle = '#ffd45c'; x.fillRect(0, 0, W, H); x.fillStyle = '#ffe08a'; const cx = W * (tall ? 0.5 : 0.74), cy = H * (tall ? 0.7 : 0.52); for (let i = 0; i < 14; i++) { const a = (i / 14) * Math.PI * 2; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a) * W * 2, cy + Math.sin(a) * W * 2); x.lineTo(cx + Math.cos(a + 0.22) * W * 2, cy + Math.sin(a + 0.22) * W * 2); x.fill() }
  // a phone holding a picture frame with room for one more
  x.save(); x.translate(cx, cy); x.rotate(0.09); const w = 34 * u, h = 50 * u; x.fillStyle = '#5a3f35'; x.beginPath(); x.roundRect(-w / 2, -h / 2, w, h, 6 * u); x.fill(); x.fillStyle = '#fffaf0'; x.beginPath(); x.roundRect(-w / 2 + 2.4 * u, -h / 2 + 5 * u, w - 4.8 * u, h - 10 * u, 3 * u); x.fill(); x.setLineDash([3 * u, 2.4 * u]); x.lineWidth = 1.1 * u; x.strokeStyle = '#b5541c'; x.beginPath(); x.roundRect(-11 * u, -14 * u, 22 * u, 22 * u, 3 * u); x.stroke(); x.setLineDash([]); x.fillStyle = '#b5541c'; x.fillRect(-5 * u, -3.8 * u, 10 * u, 1.8 * u); x.fillRect(-0.9 * u, -7.9 * u, 1.8 * u, 10 * u); x.fillStyle = '#ef5d6c'; x.beginPath(); const hy = 13.5 * u; x.moveTo(0, hy + 4 * u); x.bezierCurveTo(-7 * u, hy - 1 * u, -3 * u, hy - 5 * u, 0, hy - 1.6 * u); x.bezierCurveTo(3 * u, hy - 5 * u, 7 * u, hy - 1 * u, 0, hy + 4 * u); x.fill(); x.restore()
  x.fillStyle = '#44302a'; x.textAlign = tall ? 'center' : 'left'; const tx = tall ? W / 2 : W * 0.07; font(tall ? 15 : 14.5); const lines = tall ? ['Pasang', 'iklanmu di sini'] : ['Pasang', 'iklanmu', 'di sini'], y0 = H * (tall ? 0.15 : 0.27); lines.forEach((l, i) => { font(tall && i ? 12 : 15); x.fillText(l, tx, y0 + i * 15.5 * u) }); font(6.6, 500); x.fillText('@' + S.house.handle, tx, y0 + (lines.length - 1) * 15.5 * u + 12 * u)
}
