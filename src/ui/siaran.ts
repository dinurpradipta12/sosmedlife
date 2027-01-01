/** Everything a television can show, drawn on one 640 by 360 canvas. Gives back the subtitle. */
import type { GameState } from '../core/engine'
import * as T from '../core/tv'
import * as N from '../core/nonton'
import { gambarDrama, panjang, serial } from './drama'
import { gambar, H, kucing, lama, langit, orang, W } from './film'
type C = CanvasRenderingContext2D
const { sin, abs, floor, min } = Math
const kotak = (c: C, x: number, y: number, w: number, h: number, r: number, f: string) => { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill() }
const teks = (c: C, s: string, x: number, y: number, n: number, f: string, w = 800, lebar = 560) => { c.font = `${w} ${n}px "Nunito Variable", sans-serif`; c.fillStyle = f; c.textBaseline = 'alphabetic'; const baris: string[] = []; let k = ''; for (const q of s.split(' ')) { const u = k ? k + ' ' + q : q; if (c.measureText(u).width > lebar && k) { baris.push(k); k = q } else k = u } baris.push(k); baris.forEach((b, i) => c.fillText(b, x, y + i * n * 1.25)) }
/** How long a programme lasts in seconds; 0 goes on for ever. */
export function durasi(g: GameState, s: T.Saluran, id: string): number { return s === 'film' ? lama(id) : s === 'drama' ? serial(id)!.eps.reduce((a, _, i) => a + panjang(id, i), 0) : s === 'kabar' ? T.berita(g).length * T.KARTU : 0 }
let kecil: HTMLCanvasElement | null = null
export function siaran(c: C, g: GameState, s: T.Saluran, id: string, at: number): string {
  if (s === 'film') return gambar(c, id, N.FILM.find(f => f.id === id)!.name, at)
  c.save(); let out = ''
  if (s === 'drama') {
    const d = serial(id)!; let t = at, ep = 0; while (ep < d.eps.length - 1 && t >= panjang(id, ep)) { t -= panjang(id, ep); ep++ } t = min(t, panjang(id, ep) - 0.05)
    // the serial is upright; the set is wide: the picture in the middle, its own colours at the sides
    kecil ??= Object.assign(document.createElement('canvas'), { width: 270, height: 480 }); gambarDrama(kecil.getContext('2d')!, id, ep, t); c.drawImage(kecil, 20, 130, 230, 130, 0, 0, W, H); c.fillStyle = 'rgba(28,22,38,.62)'; c.fillRect(0, 0, W, H); c.drawImage(kecil, 0, 84, 270, 270, 140, 0, 360, 360)
    c.textAlign = 'left'; teks(c, d.judul, 18, 38, 17, '#fff6e2', 800, 110); teks(c, `Episode ${ep + 1}`, 518, 38, 17, '#ffd978'); out = ''
  } else if (s === 'kabar') {
    const l = T.berita(g), n = min(l.length - 1, floor(at / T.KARTU)), b = l[n], t = at % T.KARTU; langit(c, '#3f6f8f', '#8fc3cf'); for (let i = 0; i < 9; i++) { const h = 60 + ((i * 47) % 90); kotak(c, i * 74 - 8, 262 - h, 62, h + 10, 6, '#5f8fa8') ; for (let k = 0; k < 3; k++) kotak(c, i * 74 + 6, 276 - h + k * 24, 12, 12, 3, (i + k) % 3 ? '#8fb9cb' : '#ffe08a') }
    orang(c, 470, 318, 2.1, { baju: '#e5735a', rambut: '#3b2b33', mood: n === 0 ? 1 : 0, panjang: true, tangan: t < 0.8 ? t : 0 }); kotak(c, 340, 266, 270, 70, 14, '#a8683a'); kotak(c, 330, 254, 290, 18, 8, '#d9a066')
    c.textAlign = 'left'; kotak(c, 26, 28, 176, 34, 9, '#e5735a'); teks(c, 'Kabar Bahari', 40, 52, 21, '#fff6e2'); const x = 26 - (1 - min(1, t * 3)) ** 3 * 400; kotak(c, x, 84, 312, 150, 16, '#fff8ea'); teks(c, b.j, x + 20, 118, 23, '#4a3038', 800, 272); teks(c, b.i, x + 20, 182, 17, '#6b4a3a', 700, 272)
    kotak(c, 0, 330, W, 30, 0, '#4a3038'); c.beginPath(); c.rect(0, 330, W, 30); c.clip(); const jalan = l.map(q => q.j).join('.   ') + '.   '; c.font = '800 16px "Nunito Variable", sans-serif'; const w = c.measureText(jalan).width; c.fillStyle = '#ffe9b8'; for (let i = 0; i < 4; i++) c.fillText(jalan, i * w - ((at * 46) % w), 351)
  } else {
    const q = at * 2.1, f = ['#8c6f9f', '#e58a6c', '#6fa08f', '#5b7fb0'][floor(at / 8) % 4]; c.fillStyle = f; c.fillRect(0, 0, W, H); for (let i = 0; i < 14; i++) { c.globalAlpha = 0.16; c.fillStyle = '#fff6e2'; c.beginPath(); c.moveTo(320, 190); const a = (i / 14) * 6.283 + at * 0.25; c.arc(320, 190, 520, a, a + 0.22); c.fill() } c.globalAlpha = 1
    for (let i = 0; i < 24; i++) { const h = 20 + abs(sin(q * 3.1 + i * 1.3) * sin(q * 1.7 + i * 0.4)) * 90; kotak(c, 12 + i * 26, 344 - h, 18, h, 6, i % 2 ? '#ffd978' : '#fff6e2') }
    const lompat = abs(sin(q * 3.14)) * 16; orang(c, 190, 318 - lompat, 1.5, { baju: '#ffd978', rambut: '#4a3038', mood: 1, tangan: abs(sin(q * 3.14)), hadap: sin(q) }); orang(c, 460, 318 - (16 - lompat), 1.5, { baju: '#9fdcc8', rambut: '#8a5a3a', mood: 1, panjang: true, tangan: 1 - abs(sin(q * 3.14)), hadap: -sin(q) }); kucing(c, 325, 322 - lompat * 0.6, 1.5, at * 2.4, { mood: 1, jalan: true })
  }
  c.restore(); return out
}
