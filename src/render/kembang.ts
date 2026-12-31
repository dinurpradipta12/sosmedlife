/** Fireworks. The whole show follows from its start time, so every player sees the same rocket at the same moment without a single message being sent. */
import * as THREE from 'three'
import { letus, ledak } from '../audio'
const RISE = 1.35, LIFE = 3.4, N = 124, ECHO = 3, MAX = 20 * ECHO
interface Shell { t: number; x: number; y: number; z: number; r: number; kind: 0 | 1 | 2 | 3 | 4; a: THREE.Color; b: THREE.Color; seed: number }
const COL = ['#ff3b2e', '#ffc21f', '#2fb8ff', '#ff4fb4', '#3dff66', '#9a5cff', '#ff8a1f', '#fff1c4']
const rng = (s: number) => () => { s = (s * 16807) % 2147483647; return s / 2147483647 }
/** Every rocket of a show of this many seconds: a gentle start, small salvos, and everything at once in the last twenty seconds. */
export function program(secs: number, seed = 2027): Shell[] {
  const R = rng(seed), out: Shell[] = [], add = (t: number, big = false) => { const a = Math.floor(R() * COL.length); out.push({ t, x: (R() - 0.5) * 54, y: 13 + R() * 11, z: -34 - R() * 9, r: (big ? 11.5 : 7) + R() * 3.4, kind: Math.floor(R() * 5) as Shell['kind'], a: new THREE.Color(COL[a]), b: new THREE.Color(COL[(a + 1 + Math.floor(R() * (COL.length - 1))) % COL.length]), seed: 1 + Math.floor(R() * 1e6) }) }
  for (const q of [0, 0.18, 0.36]) add(q, true); let t = 2.6; while (t < secs - 20) { const salvo = R() < 0.16; for (let k = 0; k < (salvo ? 5 : 1); k++) add(t + k * 0.22, salvo && k === 4); t += (salvo ? 2.6 : 0.85) + R() * 1.15 } for (t = Math.max(t, secs - 20); t < secs - 2; t += 0.24 + R() * 0.16) add(t, R() < 0.3); return out.sort((p, q) => p.t - q.t)
}
export class Kembang {
  readonly group = new THREE.Group(); private geo = new THREE.BufferGeometry(); private pos = new Float32Array(MAX * N * 3); private col = new Float32Array(MAX * N * 3); private mat: THREE.PointsMaterial; private tex: THREE.CanvasTexture; private stars: THREE.Points; private sm: THREE.PointsMaterial; private list: Shell[] = []; private key = 0; private last = 0; private dirs = new Map<number, Float32Array>()
  /** How bright the sky is lit right now, and in which colour. */
  glow = 0; tint = new THREE.Color('#ffffff')
  constructor() {
    const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d')!, g = x.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, '#fff'); g.addColorStop(0.28, 'rgba(255,255,255,.9)'); g.addColorStop(0.6, 'rgba(255,255,255,.22)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); this.tex = new THREE.CanvasTexture(c)
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3)); this.geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3)); this.mat = new THREE.PointsMaterial({ size: 1.5, map: this.tex, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }); const p = new THREE.Points(this.geo, this.mat); p.frustumCulled = false; p.renderOrder = 3
    const R = rng(99), n = 420, s = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const a = R() * 6.283, h = 5 + R() ** 1.4 * 46; s.set([Math.cos(a) * 56, h, Math.sin(a) * 56], i * 3) } const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.BufferAttribute(s, 3)); this.sm = new THREE.PointsMaterial({ size: 0.42, map: this.tex, color: '#fff6dc', transparent: true, opacity: 0, depthWrite: false, fog: false }); this.stars = new THREE.Points(sg, this.sm); this.stars.frustumCulled = false; this.group.add(this.stars, p); this.group.visible = false
  }
  private dir(s: Shell) {
    let d = this.dirs.get(s.seed); if (d) return d; d = new Float32Array(N * 4); const R = rng(s.seed); for (let i = 0; i < N; i++) { let v = 0.86 + R() * 0.2, x, y, z; if (s.kind === 1) { const a = (i / N) * 6.283, tilt = 0.5 + (s.seed % 7) * 0.12; x = Math.cos(a); y = Math.sin(a) * Math.cos(tilt); z = Math.sin(a) * Math.sin(tilt); if (i % 4 === 0) { v *= 0.42 } } else if (s.kind === 4) { const a = (i / N) * 6.283; x = (16 * Math.sin(a) ** 3) / 17; y = (13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)) / 17; z = (R() - 0.5) * 0.12; v = 0.9 } else { const u = 1 - (2 * (i + 0.5)) / N, q = Math.sqrt(1 - u * u), a = i * 2.39996; x = Math.cos(a) * q; y = u; z = Math.sin(a) * q; if (s.kind === 2 && i % 2) v *= 0.55 } d.set([x * v, y * v, z * v, R()], i * 4) } this.dirs.set(s.seed, d); if (this.dirs.size > 40) this.dirs.delete(this.dirs.keys().next().value!); return d
  }
  /** t is seconds since the first rocket; null when no show is near. night 0 to 1 fades the stars in. */
  update(t: number | null, secs: number, night: number, loud: number) {
    this.sm.opacity = night * 0.85; const on = t !== null && t > 0 && t < secs + 4; this.group.visible = on || night > 0.03; this.glow *= 0.92; if (!on) { if (this.last) { this.last = 0; this.geo.setDrawRange(0, 0) } return }
    if (this.key !== secs) { this.key = secs; this.list = program(secs); this.last = 0 } const P = this.pos, C = this.col; let n = 0
    if (!this.last || t - this.last > 2 || t < this.last) this.last = t - 0.02
    for (const s of this.list) {
      const u = t - s.t; if (u < 0) break; if (u > RISE + LIFE) continue; if (s.t > this.last && s.t <= t) letus(loud); const boom = s.t + RISE; if (boom > this.last && boom <= t) { ledak(loud * (s.r > 11 ? 1 : 0.72), 0.09, s.kind === 3 || s.kind === 2); this.glow = Math.min(1, this.glow + 0.55); this.tint.copy(s.a) } if (n + N * ECHO > MAX * N) continue
      if (u < RISE) { const k = u / RISE, e = 1 - (1 - k) ** 2; for (let i = 0; i < 10; i++) { const q = Math.max(0, e - i * 0.028), f = (1 - i / 10) * 0.9; P.set([s.x * (0.82 + 0.18 * q) + Math.sin(i * 9 + t * 30) * 0.05, s.y * q, s.z], n * 3); C.set([f, f * 0.78, f * 0.45], n * 3); n++ } continue }
      const v0 = u - RISE, d = this.dir(s), will = s.kind === 3, turn = Math.min(1, v0 / 1.5)
      for (let e = 0; e < ECHO; e++) { const v = v0 - e * (will ? 0.16 : 0.07); if (v < 0) break; const spread = s.r * (1 - Math.exp(-2.3 * v)), fade = Math.max(0, 1 - v0 / LIFE) ** (will ? 0.8 : 1.15) * [1.5, 0.95, 0.5][e], drop = (will ? 1.3 : 0.75) * v * v; for (let i = 0; i < N; i++) { const tw = v0 > 1.3 ? 0.45 + 0.55 * Math.sin(v * 24 + d[i * 4 + 3] * 40) : 1, white = Math.max(0, 1 - v0 * 6), f = fade * tw, two = s.kind === 2 && i % 2 ? 1 : will ? 0 : turn * 0.7, r = will ? 1 : s.a.r + (s.b.r - s.a.r) * two, g = will ? 0.78 : s.a.g + (s.b.g - s.a.g) * two, b = will ? 0.36 : s.a.b + (s.b.b - s.a.b) * two; P[n * 3] = s.x + d[i * 4] * spread; P[n * 3 + 1] = s.y + d[i * 4 + 1] * spread - drop; P[n * 3 + 2] = s.z + d[i * 4 + 2] * spread * 0.5; C[n * 3] = (r + white) * f; C[n * 3 + 1] = (g + white) * f; C[n * 3 + 2] = (b + white) * f; n++ } }
    }
    this.last = t; this.geo.setDrawRange(0, n); this.geo.getAttribute('position').needsUpdate = true; this.geo.getAttribute('color').needsUpdate = true
  }
  dispose() { this.geo.dispose(); this.mat.dispose(); this.tex.dispose(); this.sm.dispose(); this.stars.geometry.dispose(); this.group.removeFromParent() }
}
