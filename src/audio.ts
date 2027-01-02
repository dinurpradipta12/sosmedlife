/** Everything you hear: short recorded effects, voices, ambience and songs. Recordings and their licences are listed in docs/08-suara.md; voices, chimes and songs are made for this game. */
import S from './content/suara.json'
import { useStore } from './store'
import { isKafe } from './core/kafe'
declare const __SUARA__: string
type Clip = keyof typeof S.efek
export type Loop = keyof typeof S.latar
export type Song = keyof typeof S.lagu
let ctx: AudioContext | null = null, out: DynamicsCompressorNode, music: GainNode, sfx: GainNode, amb: GainNode, quiet = false
const cfg = () => useStore.getState().settings
// ------------------------------------------------------------ files
const files = new Map<string, Promise<AudioBuffer>>(), packed = () => !!document.querySelector('meta[name="jp-models"][content="json"]')
function file(name: string): Promise<AudioBuffer> {
  let p = files.get(name); if (p) return p; const u = `${import.meta.env.BASE_URL}suara/${name}.${packed() ? 'json' : 'mp3'}?v=${__SUARA__}`
  p = fetch(u).then(async r => { if (!r.ok) throw new Error(name); return packed() ? Uint8Array.from(atob(((await r.json()) as { glb: string }).glb), c => c.charCodeAt(0)).buffer : r.arrayBuffer() }).then(b => ctx!.decodeAudioData(b)); p.catch(() => files.delete(name)); files.set(name, p); return p
}
let sprite: AudioBuffer | null = null
// ------------------------------------------------------------ start, and the phone's silent switch
/** iPhones mute web audio with the silent switch unless the page says it plays media. Newer Safari has a setting for that; older ones follow a playing <audio> element. */
let mute: HTMLAudioElement | null = null
function media() {
  const on = cfg().silent !== false, s = (navigator as unknown as { audioSession?: { type: string } }).audioSession; if (s) { try { s.type = on ? 'playback' : 'ambient' } catch { /* older */ } return }
  if (!/iP(hone|ad|od)/.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1 && /Mac/.test(navigator.userAgent))) return
  if (!on) { mute?.pause(); return } if (!mute) { const n = 4000, b = new Uint8Array(44 + n), v = new DataView(b.buffer), w = (o: number, t: string) => [...t].forEach((c, i) => (b[o + i] = c.charCodeAt(0))); w(0, 'RIFF'); v.setUint32(4, 36 + n, true); w(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true); w(36, 'data'); v.setUint32(40, n, true); b.fill(128, 44); mute = new Audio(URL.createObjectURL(new Blob([b], { type: 'audio/wav' }))); mute.loop = true; mute.setAttribute('playsinline', '') }
  void mute.play().catch(() => { /* next tap */ })
}
/** iPhones sometimes refuse to start sound, for instance during a call. Never an error: the next tap tries again. */
const nyala = () => { ctx?.resume().catch(() => { /* next tap */ }) }
export function unlock() {
  if (ctx) { if (ctx.state !== 'running' && !document.hidden) nyala(); if (mute?.paused && !document.hidden) media(); return }
  media(); try { ctx = new AudioContext() } catch { return }
  out = ctx.createDynamicsCompressor(); out.threshold.value = -14; out.ratio.value = 5; out.attack.value = 0.004; out.release.value = 0.18; out.connect(ctx.destination); music = ctx.createGain(); sfx = ctx.createGain(); amb = ctx.createGain(); for (const g of [music, sfx, amb]) { g.gain.value = 0; g.connect(out) } levels(); next = ctx.currentTime + 0.3; window.setInterval(schedule, 120)
  void file('efek').then(b => { sprite = b }).catch(() => { /* the synth stands in */ }); void import('./ambience').then(m => m.startAmbience(), () => { /* a quiet town is still a town */ })
  document.addEventListener('visibilitychange', () => { if (document.hidden) { mute?.pause(); ctx!.suspend().catch(() => { /* already asleep */ }) } else { nyala(); media() } })
}
/** The game's own sound as a track for a film. */
export function rekamSuara() { if (!ctx) return null; const d = ctx.createMediaStreamDestination(); out.connect(d); return { stream: d.stream, lepas: () => { try { out.disconnect(d) } catch { /* already off */ } } } }
/** Dreams have no background music. */
export function hush(on: boolean) { quiet = on; levels() }
export function levels() { if (!ctx) return; const s = cfg(), t = ctx.currentTime; music.gain.setTargetAtTime(quiet ? 0 : s.music, t, quiet ? 0.5 : 0.25); sfx.gain.setTargetAtTime(s.sfx * 0.9, t, 0.05); amb.gain.setTargetAtTime(s.amb ?? 0.5, t, 0.2) }
useStore.subscribe((s, p) => { if (s.settings !== p.settings) { levels(); if (ctx && s.settings.silent !== p.settings.silent) media(); if (s.settings.song !== p.settings.song) tuneIn(true) } })
// ------------------------------------------------------------ building blocks
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
function note(t: number, n: number, d: number, v: number, type: OscillatorType, to: AudioNode, cut = 2200) {
  const o = ctx!.createOscillator(), a = ctx!.createGain(), f = ctx!.createBiquadFilter(); o.type = type; o.frequency.value = hz(n); f.type = 'lowpass'; f.frequency.value = cut
  a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + 0.012); a.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(f).connect(a).connect(to); o.start(t); o.stop(t + d + 0.05)
}
let air: AudioBuffer | null = null
const breath = () => { if (!air) { air = ctx!.createBuffer(1, ctx!.sampleRate, ctx!.sampleRate); const a = air.getChannelData(0); for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1 } const s = ctx!.createBufferSource(); s.buffer = air; s.loop = true; s.loopStart = 0; s.loopEnd = 1; return s }
/** Filtered noise: whispers, gusts, the s and t in speech. */
function hiss(t: number, d: number, v: number, from: number, to: number, q = 3) { const s = breath(), f = ctx!.createBiquadFilter(), a = ctx!.createGain(); f.type = 'bandpass'; f.Q.value = q; f.frequency.setValueAtTime(from, t); f.frequency.exponentialRampToValueAtTime(to, t + d); a.gain.setValueAtTime(0.0001, t); a.gain.linearRampToValueAtTime(v, t + d * 0.3); a.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(f).connect(a).connect(sfx); s.start(t, Math.random() * 0.8); s.stop(t + d + 0.05) }
// ------------------------------------------------------------ effects
type Synth = 'good' | 'coin' | 'stamp' | 'dug' | 'bisik' | 'kaget' | 'kejut' | 'hilang' | 'gelap' | 'bintang' | 'loncat'
export type Sfx = Clip | Synth
/** One recorded clip. rate bends the pitch, so repeated steps and barks never sound copied. */
export function clip(k: Clip, vol = 1, rate = 1, to?: AudioNode, wait = 0) { if (!ctx || !sprite) return false; const [at, d] = S.efek[k], s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = sprite; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(to ?? sfx); s.start(ctx.currentTime + wait, at, d + 0.03); return true }
const STAND: Partial<Record<Clip, [number, number]>> = { tap: [76, 0.07], open: [72, 0.18], close: [67, 0.16], place: [62, 0.08], pick: [74, 0.06], warn: [56, 0.3] }
export function play(s: Sfx) {
  if (!ctx) return; if (s in S.efek) { if (!clip(s as Clip, 1, 0.97 + Math.random() * 0.06)) { const q = STAND[s as Clip]; if (q) note(ctx.currentTime, q[0], q[1], 0.3, 'sine', sfx, 3200) } return }
  const t = ctx.currentTime, n = (d: number, p: number, l = 0.15, v = 0.4, ty: OscillatorType = 'sine') => note(t + d, p, l, v, ty, sfx, 3200)
  switch (s as Synth) {
    case 'good': [72, 76, 79, 84].forEach((p, i) => n(i * 0.08, p, 0.35, 0.34)); break; case 'coin': n(0, 88, 0.1); n(0.07, 93, 0.35); break; case 'stamp': n(0, 40, 0.18, 0.9, 'triangle'); n(0.01, 52, 0.08, 0.4, 'square'); break; case 'loncat': hiss(t, 0.22, 0.25, 500, 2200); break
    case 'dug': n(0, 33, 0.14, 0.75); n(0.17, 30, 0.16, 0.55); break; case 'bisik': hiss(t, 0.7, 0.5, 900, 2600); n(0.1, 63, 0.5, 0.06, 'triangle'); break; case 'hilang': hiss(t, 0.35, 0.35, 3200, 700); [84, 79, 74].forEach((p, i) => n(i * 0.05, p, 0.16, 0.22)); break; case 'gelap': n(0, 50, 0.4, 0.4, 'triangle'); n(0.05, 37, 0.9, 0.5); hiss(t, 0.9, 0.3, 500, 200); break; case 'kejut': n(0, 75, 0.12, 0.25, 'sawtooth'); n(0, 76, 0.12, 0.25, 'sawtooth'); break; case 'bintang': n(0, 84 + Math.floor(Math.random() * 3) * 4, 0.35, 0.28); break
    case 'kaget': [49, 50, 56, 61, 62, 68].forEach(p => note(t, p, 0.85, 0.24, 'sawtooth', sfx, 2800)); hiss(t, 0.6, 0.8, 2600, 500); n(0, 28, 0.5, 0.8)
  }
}
const VOX: Record<string, Partial<Record<'panggil' | 'senang' | 'makan', Clip[]>>> = { kucing: { panggil: ['meong1', 'meong2', 'meong3'], senang: ['dengkur'], makan: ['kunyah'] }, anjing: { panggil: ['guguk', 'rengek'], senang: ['guguk'], makan: ['kunyah'] }, hamster: { panggil: ['cicit'], senang: ['cicit'], makan: ['kunyah'] }, kelinci: { panggil: ['cicit2'], senang: ['cicit2'], makan: ['kunyah'] }, burung: { panggil: ['kicau1', 'kicau2', 'kicau3'], senang: ['kicau2', 'kicau3'], makan: ['kicau1'] }, kura: { panggil: ['kain2'], senang: ['kain2'], makan: ['kunyah'] } }
/** What a pet has to say. */
export function pet(kind: string, what: 'panggil' | 'senang' | 'makan' = 'panggil', vol = 1) { const l = VOX[kind]?.[what]; if (l) clip(l[Math.floor(Math.random() * l.length)], vol, 0.94 + Math.random() * 0.14) }
let foot = 0
export function step(floor: 'lantai' | 'tanah' | 'rumput', run: boolean) { foot++; const l: Record<string, Clip[]> = { lantai: ['lantai1', 'lantai2'], tanah: ['tanah1', 'tanah2', 'tanah3'], rumput: ['rumput1', 'rumput2', 'rumput3'] }; clip(l[floor][foot % l[floor].length], (run ? 0.8 : 0.55) * (floor === 'lantai' ? 0.8 : 1), 0.92 + Math.random() * 0.16) }
// ------------------------------------------------------------ voices: a small mouth built from three resonances, no recordings of anyone
const VOWEL: Record<string, [number, number, number]> = { a: [880, 1450, 2900], i: [330, 2550, 3400], u: [380, 900, 2600], e: [520, 2150, 2950], o: [560, 980, 2700], m: [270, 1150, 2300] }
let lastTalk = 0
/** One sung vowel. f0 slides from a to b; breathy adds air, for sighs and yawns. */
function sing(t: number, v: string, a: number, b: number, d: number, vol: number, air = 0, end = v) {
  const c = ctx!, o = c.createOscillator(), g = c.createGain(), big = a < 230 ? 0.9 : a > 420 ? 1.16 : 1.06, F = VOWEL[v], G = VOWEL[end]; o.type = 'sawtooth'; o.frequency.setValueAtTime(a, t); o.frequency.linearRampToValueAtTime(b, t + d); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.022, d * 0.3)); g.gain.setValueAtTime(vol, t + d * 0.55); g.gain.exponentialRampToValueAtTime(0.001, t + d); const s = air ? breath() : null, sg = air ? c.createGain() : null; if (s && sg) { sg.gain.value = air; s.connect(sg); s.start(t); s.stop(t + d + 0.02) }
  F.forEach((f, i) => { const q = c.createBiquadFilter(), w = c.createGain(); q.type = 'bandpass'; q.Q.value = [5, 9, 9][i]; q.frequency.setValueAtTime(f * big, t); q.frequency.linearRampToValueAtTime(G[i] * big, t + d); w.gain.value = (v === 'm' ? [1.5, 0.16, 0.06] : [1.15, 0.72, 0.3])[i]; o.connect(q); sg?.connect(q); q.connect(w).connect(g) }); g.connect(sfx); o.start(t); o.stop(t + d + 0.03)
}
const TONE: Record<string, [number, number, number]> = { happy: [1.13, 0.17, 1.05], surprised: [1.2, 0.2, 1.1], sad: [0.88, 0.06, 0.75], angry: [0.95, 0.1, 1.25], think: [0.94, 0.08, 0.85], sleepy: [0.84, 0.05, 0.7], wink: [1.08, 0.16, 1] }
/** Called for every letter that appears. Vowels become syllables; s, t and k add a tick of air. */
export function blip(text: string, i: number, base: number, mood?: string) {
  if (!ctx) return; const t = ctx.currentTime, ch = (text[i] ?? '').toLowerCase(), [k, sway, loud] = TONE[mood ?? ''] ?? [1, 0.11, 1]; if (!'aiueo'.includes(ch) || !ch) return; if (t - lastTalk < 0.082) return; lastTalk = t
  const pre = (text[i - 1] ?? '').toLowerCase(), h = ((i * 7919 + text.length * 31) % 17) / 17 - 0.5, near = text.slice(i).search(/[.!?]/), ask = near >= 0 && near < 9 && text[i + near] === '?', f = base * k * (1 + h * sway * 2) * (ask ? 1.12 + (9 - near) * 0.022 : near >= 0 && near < 5 ? 0.92 : 1)
  if ('stkpc'.includes(pre)) hiss(t, 0.035, 0.13 * loud, 3800, 5200, 1.4); sing(t + 0.008, ch, f, f * (ask ? 1.07 : 0.97), 0.1, 0.62 * loud, 0, ch)
}
export type Feel = 'tawa' | 'kaget' | 'mikir' | 'keluh' | 'kesal' | 'kuap' | 'hm'
export function express(e: Feel, base: number) {
  if (!ctx) return; const t = ctx.currentTime + 0.01; lastTalk = t + 0.12
  if (e === 'tawa') for (let i = 0; i < 4; i++) { hiss(t + i * 0.125, 0.05, 0.12, 1500, 2300, 1); sing(t + 0.02 + i * 0.125, i % 2 ? 'e' : 'a', base * (1.28 - i * 0.07), base * (1.16 - i * 0.07), 0.095, 0.36 - i * 0.04, 0.12) } else if (e === 'kaget') { hiss(t, 0.08, 0.2, 1200, 2600, 1); sing(t + 0.03, 'o', base * 1.05, base * 1.62, 0.26, 0.42, 0.06, 'a') } else if (e === 'mikir') { sing(t, 'm', base * 0.92, base * 0.84, 0.24, 0.5); sing(t + 0.22, 'm', base * 0.84, base * 1.0, 0.24, 0.42) } else if (e === 'keluh') { hiss(t, 0.65, 0.16, 1500, 600, 1); sing(t + 0.05, 'a', base * 1.02, base * 0.66, 0.6, 0.22, 0.5, 'u') } else if (e === 'kesal') { hiss(t, 0.16, 0.26, 900, 500, 1); sing(t + 0.02, 'u', base * 0.95, base * 0.74, 0.2, 0.46, 0.2, 'm') } else if (e === 'kuap') { sing(t, 'a', base * 0.8, base * 1.12, 0.45, 0.24, 0.35); sing(t + 0.42, 'a', base * 1.12, base * 0.62, 0.6, 0.22, 0.4, 'u') } else sing(t, 'm', base, base * 1.12, 0.17, 0.46)
}
/** Reads the line and the face, and picks the sound that comes before the words. */
export function feeling(text: string, mood?: string): Feel | null {
  const s = text.toLowerCase(); if (/(ha){2,}|(he){2,}|(hi){2,}|wk+w/.test(s)) return 'tawa'; if (/^(hm+|em+|coba|sebentar)\b/.test(s) || mood === 'think') return 'mikir'; if (/^(hah|astaga|wah|wow|lho|loh|ya ampun|eh)\b/.test(s) || mood === 'surprised') return 'kaget'; if (/^(aduh|yah|huh|hadeh|haduh|capek|maaf)\b/.test(s) || mood === 'sad') return 'keluh'; if (mood === 'angry') return 'kesal'; if (mood === 'sleepy') return 'kuap'
  if (mood === 'happy' || mood === 'wink') return /!/.test(text) ? 'tawa' : 'hm'; return text.length % 3 === 0 ? 'hm' : null
}
// ------------------------------------------------------------ ambience loops
const loops = new Map<Loop, { g: GainNode; f: BiquadFilterNode; s: AudioBufferSourceNode | null; v: number; off: number }>()
const spin = (b: AudioBuffer, len: number) => { const s = ctx!.createBufferSource(); s.buffer = b; s.loop = true; s.loopStart = 0.15; s.loopEnd = 0.15 + len; return s }
/** Sets how loud a background layer should be. cut muffles it, as if heard through a wall. */
export function layer(k: Loop, v: number, cut = 16000) {
  if (!ctx) return; let l = loops.get(k); if (!l) { if (v <= 0) return; const g = ctx.createGain(), f = ctx.createBiquadFilter(); f.type = 'lowpass'; g.gain.value = 0; f.connect(g).connect(amb); l = { g, f, s: null, v: 0, off: 0 }; loops.set(k, l) }
  const me = l; if (v > 0 && !me.s && !files.has('latar_' + k)) void 0; if (v > 0 && !me.s) { void file('latar_' + k).then(b => { if (me.s || me.v <= 0) return; me.s = spin(b, S.latar[k]); me.s.connect(me.f); me.s.start(0, 0.15 + Math.random() * 5) }).catch(() => { /* silence is fine */ }) }
  if (me.v !== v) { me.v = v; me.off = ctx.currentTime; me.g.gain.setTargetAtTime(v, ctx.currentTime, 0.9) } me.f.frequency.setTargetAtTime(cut, ctx.currentTime, 0.4); if (v <= 0 && me.s && ctx.currentTime - me.off > 6) { me.s.stop(); me.s.disconnect(); me.s = null }
}
export const near = (k: Clip, vol: number, rate = 1, wait = 0) => clip(k, vol, rate, amb, wait)
export function thunder(v: number) { if (!ctx) return; const t = ctx.currentTime, s = breath(), f = ctx.createBiquadFilter(), g = ctx.createGain(); s.playbackRate.value = 0.35; f.type = 'lowpass'; f.frequency.setValueAtTime(380, t); f.frequency.exponentialRampToValueAtTime(70, t + 3.4); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.09); g.gain.linearRampToValueAtTime(v * 0.4, t + 0.5); g.gain.linearRampToValueAtTime(v * 0.7, t + 0.8); g.gain.exponentialRampToValueAtTime(0.0008, t + 3.6); s.connect(f).connect(g).connect(amb); s.start(t); s.stop(t + 3.7) }
/** A rocket leaving, and the burst: a deep thump, its tail, and sometimes crackle. */
export function letus(v: number) { if (!ctx || v <= 0) return; hiss(ctx.currentTime, 1.1, 0.07 * v, 1400, 3400, 6) }
export function ledak(v: number, wait = 0, crackle = false) {
  if (!ctx || v <= 0) return; const t = ctx.currentTime + wait, s = breath(), f = ctx.createBiquadFilter(), g = ctx.createGain(), o = ctx.createOscillator(), og = ctx.createGain(); s.playbackRate.value = 0.7; f.type = 'lowpass'; f.frequency.setValueAtTime(1500, t); f.frequency.exponentialRampToValueAtTime(110, t + 1.1); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.85 * v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0008, t + 1.4); s.connect(f).connect(g).connect(sfx); s.start(t, Math.random() * 0.8); s.stop(t + 1.45)
  o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.35); og.gain.setValueAtTime(0.9 * v, t); og.gain.exponentialRampToValueAtTime(0.0008, t + 0.5); o.connect(og).connect(sfx); o.start(t); o.stop(t + 0.55); if (crackle) for (let k = 0; k < 9; k++) hiss(t + 0.7 + Math.random() * 0.9, 0.04, 0.16 * v, 3800, 5600, 1.2)
}
// ------------------------------------------------------------ songs
export type Pick = 'suasana' | 'acak' | 'marimba' | Song
export const SONGS: [Pick, string, string][] = [['suasana', 'Ikut suasana', 'Berganti sesuai tempat, waktu, dan cuaca'], ['acak', 'Acak', 'Ganti lagu tiap beberapa menit'], ['marimba', 'Marimba Gang', 'Lagu awal game'], ['kopi', 'Kopi Sore', 'Lo-fi pelan'], ['taman', 'Tepi Danau', 'Gitar dan seruling'], ['malam', 'Kota Tertidur', 'Tenang, untuk malam'], ['semangat', 'Semangat Kerja', 'Ukulele dan tepuk tangan'], ['hujan', 'Hujan di Jendela', 'Piano'], ['kotak', 'Kotak Musik', 'Waltz kecil']]
export const songName = (p: string) => SONGS.find(s => s[0] === p)?.[1] ?? 'Marimba Gang'
let now: 'marimba' | Song = 'marimba', deck: { s: AudioBufferSourceNode; g: GainNode } | null = null, since = -99, marim: GainNode | null = null, wish = 0
export const playing = () => now
/** What fits right now. */
function fit(): 'marimba' | Song {
  const st = useStore.getState(), g = st.g; if (st.screen !== 'game' || !g) return 'kotak'; const h = (g.minutes / 60) % 24, dark = h < 5.5 || h >= 19; if (g.weather === 'rain' || g.weather === 'lebat') return 'hujan'; if (isKafe(g.place)) return 'kopi'; if (dark) return 'malam'; if (g.place === 'taman' || g.place === 'petshop') return 'taman'; if (g.place === 'kota' || g.place === 'mall') return 'semangat'; if (st.panel === 'computer' || h >= 15.5) return 'kopi'; return 'marimba'
}
const ROLL: ('marimba' | Song)[] = ['marimba', 'kopi', 'taman', 'semangat', 'kotak', 'malam', 'hujan']
export function tuneIn(force = false) {
  if (!ctx) return; const p = (cfg().song ?? 'suasana') as Pick, t = ctx.currentTime; let want: 'marimba' | Song = now
  if (p === 'suasana') { const f = fit(); if (f !== now && (force || t - since > (now === 'kotak' ? 4 : 35))) want = f } else if (p === 'acak') { if (force || t - since > 170) want = ROLL[(ROLL.indexOf(now) + 1 + Math.floor(Math.random() * (ROLL.length - 1))) % ROLL.length] } else want = p
  if (want === now && (want === 'marimba' || deck)) return; now = want; since = t; const id = ++wish
  if (deck) { const o = deck; deck = null; o.g.gain.setTargetAtTime(0, t, 0.8); o.s.stop(t + 4) } marim?.gain.setTargetAtTime(want === 'marimba' ? 1 : 0, t, 0.8); if (want === 'marimba') { next = Math.max(next, t + 0.6); return }
  void file('lagu_' + want).then(b => { if (id !== wish) return; const s = spin(b, S.lagu[want as Song]), g = ctx!.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(0.62, ctx!.currentTime, 1.1); s.connect(g).connect(music); s.start(0, 0.15); deck = { s, g }; for (const k of [...files.keys()]) if (k.startsWith('lagu_') && k !== 'lagu_' + want) files.delete(k) }).catch(() => { if (id === wish) { now = 'marimba'; marim?.gain.setTargetAtTime(1, ctx!.currentTime, 0.5) } })
}
// the first song: a slow marimba and pad over four chords, never quite the same twice
let next = 0, beatNo = 0
const CH = [[53, 57, 60, 64], [50, 57, 60, 65], [55, 58, 62, 65], [48, 55, 60, 64]], PENTA = [65, 67, 69, 72, 74, 77]
function schedule() {
  if (!ctx || document.hidden || ctx.state !== 'running') { if (ctx) next = Math.max(next, ctx.currentTime + 0.1); return } if (!marim) { marim = ctx.createGain(); marim.gain.value = 1; marim.connect(music) } tuneIn(since < -9)
  if (now !== 'marimba') { next = Math.max(next, ctx.currentTime + 0.4); return }
  while (next < ctx.currentTime + 0.4) {
    const beat = 0.36, bar = Math.floor(beatNo / 8) % 4, k = beatNo % 8, c = CH[bar], s = Math.sin(beatNo * 12.9898) * 43758.5453, r = s - Math.floor(s), m = 0.22
    if (k === 0) { c.forEach((n, i) => note(next + i * 0.03, n, 2.8, 0.16 * m, 'triangle', marim!, 700)); note(next, c[0] - 12, 1.6, 0.34 * m, 'sine', marim, 400) } if (k === 4) note(next, c[0] - 5, 1, 0.2 * m, 'sine', marim, 400); if (r > 0.42) note(next + (k % 2 ? 0.05 : 0), PENTA[Math.floor(r * 997) % 6], 0.9, 0.2 * m, 'sine', marim); next += beat; beatNo++
  }
}
/** Test hook. */
export const graph = () => ({ ctx, out: out as AudioNode, sprite: !!sprite, now, deck: !!deck, loops: [...loops].map(([k, l]) => [k, +l.v.toFixed(2), !!l.s] as const) })

/** A short tune on the piano or the guitar, one of a few written for this game. Returns how long it lasts. */
const LAGU = [[60, 64, 67, 72, 71, 67, 64, 67, 69, 65, 62, 65, 64, 60], [67, 69, 71, 74, 71, 69, 67, 64, 62, 64, 67, 69, 67], [62, 66, 69, 74, 73, 69, 66, 69, 71, 67, 64, 67, 66, 62]]
export function mainkan(k: 'piano' | 'gitar'): number { const l = LAGU[Math.floor(Math.random() * LAGU.length)], j = k === 'piano' ? 0.27 : 0.31, all = [...l, ...l.slice(0, 7), l[0] + 12]; if (ctx) { const t = ctx.currentTime + 0.9; all.forEach((n, i) => { note(t + i * j, n, k === 'piano' ? 0.9 : 0.7, 0.3, k === 'piano' ? 'triangle' : 'sawtooth', sfx, k === 'piano' ? 2600 : 1300); if (i % 4 === 0) { note(t + i * j, n - 12, 1.3, 0.2, 'triangle', sfx, 1400); note(t + i * j + j * 2, n - 5, 0.9, 0.12, 'triangle', sfx, 1400) } }) } return all.length * j + 1.3 }
/** The sound of being under way, until the returned function is called: an engine that hums, tyres and wind, or footsteps. */
export function mesin(k: 'kaki' | 'dibonceng' | 'penumpang' | 'sepeda' | 'motor' | 'mobil'): () => void {
  if (!ctx) return () => {}; if (k === 'kaki') { let i = 0; const t = setInterval(() => clip((['tanah1', 'tanah2', 'tanah3'] as const)[i++ % 3], 0.5), 340); return () => clearInterval(t) }
  const c = ctx, t = c.currentTime, g = c.createGain(), halus = k === 'sepeda', dalam = k === 'mobil' || k === 'penumpang'; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(halus ? 0.16 : dalam ? 0.2 : 0.26, t + 0.5); g.connect(sfx)
  const s = breath(), f = c.createBiquadFilter(), w = c.createGain(); f.type = 'bandpass'; f.frequency.value = dalam ? 240 : 620; f.Q.value = 0.6; w.gain.value = dalam ? 0.5 : 0.35; s.connect(f).connect(w).connect(g); s.start(); const os: OscillatorNode[] = []
  if (!halus) for (const [n, v] of [[1, 0.34], [2.01, 0.16]] as const) { const o = c.createOscillator(), l = c.createBiquadFilter(), a = c.createGain(), d = dalam ? 44 : 62; o.type = 'sawtooth'; o.frequency.setValueAtTime(d * 0.6 * n, t); o.frequency.linearRampToValueAtTime(d * 1.25 * n, t + 1.1); o.frequency.linearRampToValueAtTime(d * 0.95 * n, t + 1.5); o.frequency.linearRampToValueAtTime(d * 1.3 * n, t + 4); l.type = 'lowpass'; l.frequency.value = dalam ? 170 : 330; a.gain.value = v; o.connect(l).connect(a).connect(g); o.start(); os.push(o) }
  return () => { const e = c.currentTime; g.gain.cancelScheduledValues(e); g.gain.setValueAtTime(g.gain.value, e); g.gain.linearRampToValueAtTime(0, e + 0.35); s.stop(e + 0.4); os.forEach(o => o.stop(e + 0.4)) }
}
