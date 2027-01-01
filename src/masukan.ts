/** Sending a rating and a message to the makers. Shared by the game and the /feedback page. */
export interface Masukan { rating: number; name: string; email: string; body: string; level?: number; gday?: number; asal: 'popup' | 'game' | 'halaman' }
export const ALAMAT = 'https://sociallife.ruangsosmedid.com/feedback', NILAI = ['', 'Kurang banget', 'Kurang', 'Lumayan', 'Seru', 'Suka banget']
const ua = navigator.userAgent, dev = /iPhone|iPod/.test(ua) ? 'iPhone' : /iPad/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1) ? 'iPad' : /Android/.test(ua) ? 'Android' : 'Komputer'
export const emailOk = (s: string) => !s.trim() || /^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(s.trim())
/** Returns null when it arrived, otherwise what to tell the player. */
export async function kirim(m: Masukan): Promise<string | null> {
  try { const r = await fetch('/api/masukan', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ...m, dev }) }); if (r.ok && (r.headers.get('content-type') ?? '').includes('json')) return null; return r.status === 429 ? 'Sudah banyak feedback terkirim barusan. Coba lagi satu jam lagi, ya.' : r.status === 400 ? 'Cek lagi bintang dan alamat emailnya.' : r.status >= 500 ? 'Server sedang penuh. Coba lagi sebentar lagi, tulisanmu masih ada di sini.' : `Belum bisa dikirim dari sini. Buka ${ALAMAT}` } catch { return 'Tidak ada sambungan internet. Tulisanmu masih ada, coba kirim lagi nanti.' }
}
const ASKED = 'sosmed-life-dinilai', PLAYED = 'sosmed-life-main', get = (k: string) => { try { return localStorage.getItem(k) } catch { return '1' } }, put = (k: string, v: string) => { try { localStorage.setItem(k, v) } catch { /* then nothing is asked */ } }
export const sudahDitanya = () => !!get(ASKED), tandai = () => put(ASKED, '1')
/** Seconds of real play on this device. */
export const mainLama = (add = 0) => { const n = (+(get(PLAYED) ?? 0) || 0) + add; if (add) put(PLAYED, String(n)); return n }
