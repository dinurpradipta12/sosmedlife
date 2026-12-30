import { useStore } from './store'
/** All sound is synthesised with Web Audio: no audio files to license or download. */
let ctx: AudioContext | null = null, music: GainNode, sfx: GainNode, next = 0, step = 0, timer = 0
export function unlock() {
  if (ctx) { void ctx.resume(); return }
  try { ctx = new AudioContext() } catch { return }
  music = ctx.createGain(); sfx = ctx.createGain(); music.connect(ctx.destination); sfx.connect(ctx.destination); levels(); next = ctx.currentTime + 0.3; timer = window.setInterval(schedule, 120)
}
export function levels() { if (!ctx) return; const s = useStore.getState().settings; music.gain.setTargetAtTime(s.music * 0.22, ctx.currentTime, 0.1); sfx.gain.setTargetAtTime(s.sfx * 0.5, ctx.currentTime, 0.05) }
useStore.subscribe((s, p) => { if (s.settings !== p.settings) levels() })
const hz = (n: number) => 440 * 2 ** ((n - 69) / 12)
function note(t: number, n: number, d: number, v: number, type: OscillatorType, out: AudioNode, cut = 2200) {
  const o = ctx!.createOscillator(), a = ctx!.createGain(), f = ctx!.createBiquadFilter(); o.type = type; o.frequency.value = hz(n); f.type = 'lowpass'; f.frequency.value = cut
  a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(v, t + 0.012); a.gain.exponentialRampToValueAtTime(0.0008, t + d); o.connect(f).connect(a).connect(out); o.start(t); o.stop(t + d + 0.05)
}
// a slow marimba-and-pad loop over four chords; the melody is picked from a pentatonic scale
const CH = [[53, 57, 60, 64], [50, 57, 60, 65], [55, 58, 62, 65], [48, 55, 60, 64]], PENTA = [65, 67, 69, 72, 74, 77]
function schedule() {
  if (!ctx || document.hidden) { if (ctx) next = Math.max(next, ctx.currentTime + 0.1); return }
  while (next < ctx.currentTime + 0.4) {
    const beat = 0.36, bar = Math.floor(step / 8) % 4, k = step % 8, c = CH[bar], s = Math.sin(step * 12.9898) * 43758.5453, r = s - Math.floor(s)
    if (k === 0) { c.forEach((n, i) => note(next + i * 0.03, n, 2.8, 0.16, 'triangle', music, 700)); note(next, c[0] - 12, 1.6, 0.34, 'sine', music, 400) }
    if (k === 4) note(next, c[0] - 5, 1, 0.2, 'sine', music, 400)
    if (r > 0.42) note(next + (k % 2 ? 0.05 : 0), PENTA[Math.floor(r * 997) % 6], 0.9, 0.2, 'sine', music)
    next += beat; step++
  }
}
export type Sfx = 'tap' | 'open' | 'close' | 'good' | 'warn' | 'coin' | 'stamp' | 'place' | 'pick' | 'step'
export function play(s: Sfx) {
  if (!ctx) return; const t = ctx.currentTime, n = (d: number, p: number, l = 0.15, v = 0.4, ty: OscillatorType = 'sine') => note(t + d, p, l, v, ty, sfx, 3200)
  switch (s) { case 'tap': n(0, 76, 0.07, 0.25); break; case 'open': n(0, 67); n(0.06, 72); n(0.12, 76, 0.2); break; case 'close': n(0, 72); n(0.06, 67, 0.16); break; case 'good': [72, 76, 79, 84].forEach((p, i) => n(i * 0.08, p, 0.35, 0.4)); break; case 'warn': n(0, 60, 0.2, 0.4, 'triangle'); n(0.13, 56, 0.3, 0.4, 'triangle'); break; case 'coin': n(0, 88, 0.1); n(0.07, 93, 0.35); break; case 'stamp': n(0, 40, 0.18, 0.9, 'triangle'); n(0.01, 52, 0.08, 0.5, 'square'); break; case 'place': n(0, 62, 0.08, 0.4, 'triangle'); break; case 'pick': n(0, 74, 0.06, 0.3, 'triangle'); break; case 'step': n(0, 45, 0.05, 0.12, 'triangle') }
}
/** Soft syllable blip per letter while someone talks. */
export function blip(ch: string, base: number) { if (!ctx || !/[a-z]/i.test(ch)) return; const v = 'aiueo'.includes(ch.toLowerCase()); if (!v) return; note(ctx.currentTime, 12 * Math.log2((base * (1 + ((ch.toLowerCase().charCodeAt(0) * 7) % 9) / 40)) / 440) + 69, 0.075, 0.28, 'triangle', sfx, 1800) }
