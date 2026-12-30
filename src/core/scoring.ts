import type { Challenge, ChallengeOf } from './schema'
export interface Criterion { label: string; score: number; max: number; note: string }
export interface Result { quality: number; stars: number; criteria: Criterion[] }
export type Rect = { x: number; y: number; s: number }
export type Answer =
  | { type: 'choice' | 'analytics'; picks: number[] } | { type: 'sort'; map: Record<number, string> } | { type: 'write'; text: string }
  | { type: 'strategy'; picks: Record<string, number> } | { type: 'script'; seq: string[] } | { type: 'layout'; pos: Record<string, Rect>; palette: string }
  | { type: 'schedule'; at: Record<string, [number, number]> }

export const starsFor = (q: number) => (q >= 92 ? 5 : q >= 78 ? 4 : q >= 62 ? 3 : q >= 42 ? 2 : 1)
const done = (criteria: Criterion[]): Result => {
  const max = criteria.reduce((a, c) => a + c.max, 0) || 1
  const quality = Math.round(Math.max(0, Math.min(100, (criteria.reduce((a, c) => a + c.score, 0) / max) * 100)))
  return { quality, stars: starsFor(quality), criteria }
}
const lum = (hex: string) => { const v = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2] }
export const contrast = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05) }

const questions = (ch: ChallengeOf<'choice'> | ChallengeOf<'analytics'>, picks: number[]) =>
  done(ch.questions.map((q, i) => { const o = q.options[picks[i]]; return { label: q.q, score: (o?.v ?? 0) * 100, max: 100, note: o?.f ?? 'Belum dijawab.' } }))

function sort(ch: ChallengeOf<'sort'>, map: Record<number, string>): Result {
  return done(ch.buckets.map(b => {
    const mine = ch.cards.map((c, i) => ({ ...c, i })).filter(c => c.b === b), miss = mine.filter(c => map[c.i] !== b)
    return { label: b, score: mine.length - miss.length, max: mine.length, note: miss.length ? `Seharusnya di sini: ${miss.map(m => `"${m.t}"`).join(', ')}.` : 'Semua kartu tepat.' }
  }).filter(c => c.max > 0))
}
export const norm = (s: string) => s.toLowerCase().replace(/[.,]/g, m => (m === '.' ? '' : ' ')).replace(/\s+/g, ' ')
function write(ch: ChallengeOf<'write'>, text: string): Result {
  const t = text.trim(), n = norm(t), first = t.split(/[.!?\n]/)[0] ?? ''
  const words = t.toLowerCase().split(/\s+/).filter(Boolean), unique = new Set(words).size
  const has = (w: string) => (/^[a-z]+$/.test(w) && w.length <= 3 ? new RegExp(`\\b${w}\\b`).test(n) : n.includes(norm(w)))
  const cr: Criterion[] = ch.criteria.map(c => {
    let ok = 0
    if (c.kind === 'any') ok = Math.min(1, (c.words ?? []).filter(has).length / (c.need ?? 1))
    if (c.kind === 'avoid') ok = t.length >= 20 && !(c.words ?? []).some(has) ? 1 : 0
    if (c.kind === 'hook') {
      const dull = /^(halo|hai|kami (menjual|menyediakan)|dijual|jual|promo|assalam)/i.test(first), fw = first.split(/\s+/).filter(Boolean).length
      const vivid = /\?/.test(t.slice(0, 110)) || /(sore|pagi|malam|hujan|aroma|wangi|hangat|kangen|baru matang|bayangkan|pernah|siapa|tadi|diam-diam|lembut|akhirnya|kalau|laptop,|teh)/i.test(t.slice(0, 90))
      ok = !t ? 0 : dull ? 0.2 : fw > 16 ? 0.45 : vivid ? 1 : 0.6
    }
    return { label: c.label, score: Math.round(ok * c.weight), max: c.weight, note: ok >= 0.9 ? c.good : c.bad }
  })
  const len = t.length >= ch.min && t.length <= ch.max
  cr.push({ label: 'Panjang pas', score: len ? 12 : t.length > ch.max ? 5 : 0, max: 12, note: len ? 'Enak dibaca sekali gulir.' : t.length < ch.min ? `Terlalu pendek. Minimal ${ch.min} karakter.` : `Terlalu panjang. Maksimal ${ch.max} karakter.` })
  // keyword piles are not writing: scale everything down when the text barely forms sentences
  if (t && (words.length < 8 || unique / words.length < 0.55)) for (const c of cr) { c.score = Math.round(c.score * 0.4); if (c.label === 'Kalimat pembuka menarik') c.note = 'Ini masih kumpulan kata. Rangkai jadi kalimat utuh.' }
  return done(cr)
}
function strategy(ch: ChallengeOf<'strategy'>, picks: Record<string, number>): Result {
  const chosen = ch.slots.map(s => ({ s, o: s.options[picks[s.id]] }))
  const cr = chosen.map(({ s, o }) => ({ label: s.label, score: (o?.v ?? 0) * 20, max: 20, note: o?.f ?? 'Belum dipilih.' }))
  const tags: Record<string, number> = {}; for (const { o } of chosen) if (o) tags[o.tag] = (tags[o.tag] ?? 0) + 1
  const best = Math.max(0, ...Object.values(tags)) / ch.slots.length
  cr.push({ label: 'Alur nyambung', score: Math.round(25 * Math.max(0, (best - 0.4) / 0.6)), max: 25, note: best === 1 ? 'Semua kartu mendorong tujuan yang sama.' : 'Ada kartu yang menarik ke arah lain. Baca dari tujuan sampai ajakan sebagai satu kalimat.' })
  return done(cr)
}
function script(ch: ChallengeOf<'script'>, seq: string[]): Result {
  const cards = seq.map(id => ch.cards.find(c => c.id === id)!).filter(Boolean), sec = cards.reduce((a, c) => a + c.sec, 0)
  const names: Record<string, string> = { hook: 'Hook', place: 'Suasana', proof: 'Bukti', cta: 'Ajakan' }
  const cr: Criterion[] = ch.order.map(r => {
    const c = cards.filter(x => x.role === r), b = c.length ? c.reduce((a, x) => a + x.v, 0) / c.length : 0
    return { label: names[r] ?? r, score: b * 18, max: 18, note: c.length ? c.sort((x, y) => x.v - y.v)[0].f : 'Bagian ini belum ada.' }
  })
  const idx = cards.map(c => ch.order.indexOf(c.role)), ok = idx.length > 1 && idx.every((v, i) => !i || v >= idx[i - 1])
  cr.push({ label: 'Urutan', score: ok ? 16 : idx[0] === 0 ? 7 : 0, max: 16, note: ok ? 'Alurnya mengalir dari hook sampai ajakan.' : 'Buka dengan hook dan tutup dengan ajakan.' })
  const fit = sec >= ch.min && sec <= ch.max
  cr.push({ label: 'Durasi', score: fit ? 14 : Math.max(0, 14 - Math.abs(sec - (sec < ch.min ? ch.min : ch.max)) * 2), max: 14, note: fit ? `${sec} detik, pas.` : `${sec} detik. Targetnya ${ch.min} sampai ${ch.max} detik.` })
  return done(cr)
}
export function rectOf(e: { w: number; h: number }, p: Rect) { const w = e.w * p.s, h = e.h * p.s; return { l: p.x - w / 2, r: p.x + w / 2, t: p.y - h / 2, b: p.y + h / 2, w, h } }
function layout(ch: ChallengeOf<'layout'>, pos: Record<string, Rect>, paletteId: string): Result {
  const E = ch.elements.map(e => ({ e, r: pos[e.id] ? rectOf(e, pos[e.id]) : null })), placed = E.filter(x => x.r) as { e: (typeof ch.elements)[0]; r: ReturnType<typeof rectOf> }[]
  const pal = ch.palettes.find(p => p.id === paletteId), cr: Criterion[] = [], all = placed.length === ch.elements.length
  cr.push({ label: 'Elemen lengkap', score: (placed.length / ch.elements.length) * 14, max: 14, note: all ? 'Semua elemen terpasang.' : 'Masih ada elemen yang belum dipasang.' })
  let over = 0; for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) { const a = placed[i].r, b = placed[j].r, w = Math.min(a.r, b.r) - Math.max(a.l, b.l), h = Math.min(a.b, b.b) - Math.max(a.t, b.t); if (w > 0.004 && h > 0.004) over += (w * h) / Math.min(a.w * a.h, b.w * b.h) }
  cr.push({ label: 'Tidak bertumpuk', score: placed.length < 2 ? 0 : Math.max(0, 20 - over * 40), max: 20, note: placed.length < 2 ? 'Pasang dulu elemennya.' : over < 0.02 ? 'Setiap elemen punya ruang sendiri.' : 'Ada elemen yang saling menutupi. Geser atau kecilkan.' })
  const out = placed.filter(({ r }) => r.l < 0.035 || r.r > 0.965 || r.t < 0.025 || r.b > 0.975).length
  cr.push({ label: 'Ruang tepi', score: placed.length ? 12 * (1 - out / placed.length) : 0, max: 12, note: out ? 'Beri jarak dari tepi supaya tidak terpotong.' : 'Tepinya lega.' })
  const T = placed.find(x => x.e.kind === 'title'), texts = placed.filter(x => ['text', 'cta', 'logo'].includes(x.e.kind)), cta = placed.find(x => x.e.kind === 'cta')
  const big = T && texts.every(x => T.r.h > x.r.h * 1.25), up = T && (T.r.t + T.r.b) / 2 < 0.5
  cr.push({ label: 'Hierarki', score: (big ? 12 : 0) + (up ? 6 : 0), max: 18, note: big && up ? 'Mata langsung ke judul.' : !big ? 'Judul harus jelas lebih besar dari teks lain.' : 'Naikkan judul ke setengah bagian atas.' })
  let align = 0; for (const k of ['l', 'c'] as const) { const xs = placed.map(({ r }) => (k === 'l' ? r.l : (r.l + r.r) / 2)); align = Math.max(align, ...xs.map(x => xs.filter(y => Math.abs(x - y) < 0.022).length)) }
  const al = placed.length > 1 ? (align - 1) / (placed.length - 1) : 0
  cr.push({ label: 'Kesejajaran', score: 14 * al, max: 14, note: al > 0.7 ? 'Elemennya mengikuti satu garis.' : 'Sejajarkan elemen ke satu garis kiri atau garis tengah.' })
  cr.push({ label: 'Ajakan di akhir', score: cta && T && cta.r.t > T.r.b ? 8 : 0, max: 8, note: cta && T && cta.r.t > T.r.b ? 'Urutan bacanya enak.' : 'Taruh ajakan di bawah judul.' })
  const c = pal ? contrast(pal.bg, pal.fg) : 0
  cr.push({ label: 'Kontras warna', score: c >= 4.5 ? 14 : c >= 3 ? 7 : 0, max: 14, note: c >= 4.5 ? `Rasio ${c.toFixed(1)} banding 1, mudah dibaca.` : `Rasio ${c.toFixed(1)} banding 1. Pilih pasangan warna yang lebih kontras (minimal 4,5).` })
  return done(cr)
}
function schedule(ch: ChallengeOf<'schedule'>, at: Record<string, [number, number]>): Result {
  const cr: Criterion[] = ch.posts.map(p => {
    const a = at[p.id]; if (!a) return { label: p.t, score: 0, max: 14, note: 'Belum dijadwalkan.' }
    const inW = a[0] >= p.window[0] && a[0] <= p.window[1], pre = p.after ? at[p.after] : undefined, ordered = !p.after || (!!pre && (pre[0] < a[0] || (pre[0] === a[0] && pre[1] < a[1])))
    return { label: p.t, score: (inW ? 9 : 0) + (ordered ? 5 : 0), max: 14, note: inW && ordered ? 'Waktunya tepat.' : p.f }
  })
  const v = Object.values(at), heat = v.length ? v.reduce((a, [d, s]) => a + (ch.heat[d]?.[s] ?? 1), 0) / (v.length * 3) : 0
  cr.push({ label: 'Jam audiens aktif', score: Math.round(18 * Math.min(1, heat / 0.86)), max: 18, note: heat > 0.8 ? 'Kebanyakan tayang saat audiens aktif.' : 'Pindahkan beberapa konten ke jam yang lebih ramai.' })
  const days = v.map(x => x[0]), crowd = days.length - new Set(days).size
  cr.push({ label: 'Tidak menumpuk', score: v.length < 2 ? 0 : Math.max(0, 12 - crowd * 5), max: 12, note: crowd ? 'Ada dua konten di hari yang sama. Beri jeda.' : 'Jaraknya nyaman.' })
  return done(cr)
}
export function grade(ch: Challenge, a: Answer): Result {
  if (ch.type !== a.type) throw new Error('Jawaban tidak cocok dengan tantangan')
  switch (ch.type) {
    case 'choice': case 'analytics': return questions(ch, (a as { picks: number[] }).picks)
    case 'sort': return sort(ch, (a as Extract<Answer, { type: 'sort' }>).map)
    case 'write': return write(ch, (a as Extract<Answer, { type: 'write' }>).text)
    case 'strategy': return strategy(ch, (a as Extract<Answer, { type: 'strategy' }>).picks)
    case 'script': return script(ch, (a as Extract<Answer, { type: 'script' }>).seq)
    case 'layout': { const l = a as Extract<Answer, { type: 'layout' }>; return layout(ch, l.pos, l.palette) }
    case 'schedule': return schedule(ch, (a as Extract<Answer, { type: 'schedule' }>).at)
  }
}
