/** Everything on wheels in the world: the player and a few regulars at the skatepark, how their bodies move, and what they wear. Also the umbrellas. */
import * as THREE from 'three'
import { create } from 'zustand'
import { mesin, play } from '../audio'
import { C } from '../core/content'
import * as Cu from '../core/cuaca'
import * as E from '../core/engine'
import * as Gr from '../core/gear'
import * as L from '../core/luncur'
import { buildGrid, isFree, nearestFree, type Grid } from '../core/nav'
import { hashRoll } from '../core/rng'
import type { Look } from '../core/schema'
import { useStore } from '../store'
import { matte } from './assets'
import { Character } from './character'
import type { Mood } from './face'
import type { Stage } from './stage'
import { bake } from './town/kit'
import { BARANG, GELADAK, SEPATU } from './town/skate'
const V = THREE.Vector3, Q = THREE.Quaternion, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), geo = new Map<string, THREE.BufferGeometry>(), X = new V(1, 0, 0), Y = new V(0, 1, 0), Z = new V(0, 0, 1)
const buat = (k: string, c: string) => { let g = geo.get(k + c); if (!g) { g = bake(() => BARANG[k](c)); geo.set(k + c, g) } const m = new THREE.Mesh(g, matte); m.castShadow = true; return m }
/** What the buttons and the score read, ten times a second. */
export const useLuncur = create<{ on: L.Jenis | null; udara: boolean; skor: number; kombo: string[]; poin: number; kali: number; sesi: number | null; hasil: { skor: number; rekor: boolean } | null }>(() => ({ on: null, udara: false, skor: 0, kombo: [], poin: 0, kali: 1, sesi: null, hasil: null }))
const DUDUK = -0.36, STANCE = -1.22
/** Board or skates, helmet and pads on one body, and the pose that goes with them. */
class Badan {
  private papan: THREE.Mesh | null = null; private kaki: THREE.Mesh[] = []; private helm: THREE.Mesh | null = null; private deker: THREE.Mesh[] = []; private rest: THREE.Quaternion | null = null; private ank = 0.07; private naik = 0; private fase = 0; private lentur = 0; private t = 0; private siap = false; private jongkok = 0; private rebah = false
  constructor(private c: Character, private root: THREE.Object3D, private jenis: L.Jenis, w: { alat: string; helm?: string; deker?: string }) {
    if (jenis === 'papan') this.papan = buat('papan', w.alat); else this.kaki = [buat('sepatu', w.alat), buat('sepatu', w.alat)]; if (w.helm) this.helm = buat('helm', w.helm); if (w.deker) this.deker = [0, 1, 2, 3].map(() => buat('deker', w.deker!)); for (const m of this.semua) { m.visible = false; root.add(m) }
  }
  private get semua() { return [this.papan, ...this.kaki, this.helm, ...this.deker].filter(m => m !== null) }
  lepas() { for (const m of this.semua) m.removeFromParent(); const c = this.c; c.footTargets = null; c.handTargets = null; c.selonjor = false; c.lookAt = null; c.group.rotation.set(0, c.group.rotation.y, 0) }
  pose(s: L.Luncur, dt: number, diam = false) {
    const c = this.c; if (!c.ready) return; this.t += dt; const j = this.jenis, papan = j === 'papan', jatuh = s.jatuh > 0, g = c.group, dek = papan ? GELADAK : SEPATU
    if (!this.siap) { this.siap = true; c.footTargets = null; c.handTargets = null; c.play('idle', 0); g.rotation.set(0, 0, 0); g.position.set(s.x, s.y, s.z); c.update(0.4); g.updateMatrixWorld(true); this.ank = c.bones.get('footL')!.getWorldPosition(new V()).y - s.y; this.rest = c.bones.get('head')!.getWorldQuaternion(new Q()).invert(); for (const m of this.semua) m.visible = true }
    // the slope under the wheels, or the arc through the air
    const lereng = s.udara ? (s.pipa ? Math.max(-1.05, Math.min(1.05, s.vy * 0.34)) : Math.max(-0.25, Math.min(0.3, s.vy * 0.09))) : s.rel || jatuh ? 0 : Math.atan(s.s * Math.cos(wrap(s.rot - s.dir))); this.naik += (lereng - this.naik) * Math.min(1, dt * 14)
    const q = new Q().setFromAxisAngle(Y, s.rot).multiply(new Q().setFromAxisAngle(X, -this.naik)).multiply(new Q().setFromAxisAngle(Z, -s.miring * (papan ? 0.5 : 0.25))), dasar = new V(s.x, s.y, s.z), k = s.trik?.k ?? 0, id = s.trik?.t.id, lonjak = Math.sin(Math.PI * Math.min(1, k)), dunia = (x: number, y: number, z: number) => new V(x, y, z).applyQuaternion(q).add(dasar)
    if (jatuh) { // sits down hard, then gets up
      if (!this.rebah) { this.rebah = true; c.footTargets = null; c.handTargets = null; c.selonjor = true; c.play('seatedIdle', 0.08); c.mood = 'sad' as Mood } const bangun = s.jatuh < 0.3, h = Math.min(1, this.lentur += dt * 3.4); if (bangun && c.selonjor) { c.selonjor = false; c.play('idle', 0.25) }
      g.position.set(s.x, s.y + (bangun ? DUDUK * Math.max(0, s.jatuh / 0.3) * 0.4 : DUDUK + Math.sin(h * Math.PI) * 0.16), s.z); g.quaternion.copy(new Q().setFromAxisAngle(Y, s.rot)).multiply(new Q().setFromAxisAngle(X, (1 - h) * 0.9)); c.update(dt)
      if (this.papan) { this.papan.position.set(s.x + Math.cos(s.rot) * 0.5 * h, s.y + 0.02, s.z - Math.sin(s.rot) * 0.5 * h); this.papan.quaternion.setFromAxisAngle(Y, s.rot + 1.1 * h).multiply(new Q().setFromAxisAngle(Z, Math.PI * h)); if (h > 0.9) this.papan.position.y = s.y + GELADAK } this.pasang(c, true); return }
    if (this.rebah) { this.rebah = false; this.lentur = 0; c.selonjor = false; c.play('idle', 0.15) }
    c.mood = (s.kombo.nama.length || s.udara ? 'happy' : 'neutral') as Mood; const laju = Math.min(1, s.u / 5), kayuh = !s.udara && !s.rel && s.dorong > 0 ? s.dorong : 0
    const ingin = s.udara ? 0.05 + lonjak * 0.04 + (id === 'grab' ? lonjak * 0.1 : 0) : s.rel ? 0.1 : 0.045 + laju * 0.035 + s.mendarat * 0.12 + Math.min(0.06, Math.abs(s.s) * 0.04); this.jongkok += (ingin - this.jongkok) * Math.min(1, dt * 16); this.fase += dt * (papan ? 0 : 3 + laju * 4.4)
    const dorong = papan && kayuh ? Math.sin(Math.PI * Math.max(0, Math.min(1, (kayuh - 0.12) / 0.6))) : 0, putar = id === 'putar' ? Math.PI * 2 * k : id === 'putar2' ? -Math.PI * 2 * k : 0, hadap = (papan ? STANCE + dorong * 0.75 : 0) + putar
    const qb = q.clone().multiply(new Q().setFromAxisAngle(Y, hadap)); if (!papan) qb.multiply(new Q().setFromAxisAngle(X, 0.05 + laju * 0.13)); let at = dunia(0, dek - this.jongkok + (id === 'split' ? lonjak * 0.1 : 0), 0)
    if (id === 'salto') { const pus = dunia(0, 0.62, 0), r = new Q().setFromAxisAngle(new V(1, 0, 0).applyQuaternion(q), -Math.PI * 2 * k); at = at.sub(pus).applyQuaternion(r).add(pus); qb.premultiply(r) }
    g.position.copy(at); g.quaternion.copy(qb); g.updateMatrixWorld(true); const lokal = (x: number, y: number, z: number) => new V(x, y, z).applyQuaternion(qb).add(at), a = this.ank
    if (papan) {
      const naik = id && id !== 'grab' ? lonjak * 0.1 : 0, depan = dunia(0, dek + a + naik, 0.185), belakang = dunia(-0.2 * dorong, (dek + a) * (1 - dorong) + a * dorong + naik, -0.185 + dorong * (0.3 - 0.75 * Math.max(0, Math.min(1, (kayuh - 0.12) / 0.6)))); c.footTargets = [depan, belakang]
      const b = this.papan!; b.position.copy(dunia(0, (id && id !== 'grab' ? lonjak * 0.05 : 0), 0)); b.quaternion.copy(q); if (id && id !== 'grab' && k < 1) { b.position.copy(dunia(0, 0.07, 0)); if (id === 'flip' || id === 'heel' || id === 'tre') b.quaternion.multiply(new Q().setFromAxisAngle(Z, (id === 'heel' ? -1 : 1) * Math.PI * 2 * k)); if (id === 'shove' || id === 'tre') b.quaternion.premultiply(new Q().setFromAxisAngle(new V(0, 1, 0).applyQuaternion(q), Math.PI * 2 * k)); b.position.add(new V(0, -0.07, 0).applyQuaternion(b.quaternion)) }
      c.handTargets = diam && s.u < 0.1 ? null : id === 'grab' ? [lokal(0.3, 0.78, 0), lokal(-0.08, 0.3 + (1 - lonjak) * 0.3, 0.2)] : [lokal(0.36, 0.6 + laju * 0.06 + (s.udara ? 0.1 : 0) + Math.sin(this.t * 3) * 0.015, 0.04), lokal(-0.36, 0.6 + laju * 0.04 + (s.udara ? 0.12 : 0) - Math.sin(this.t * 3) * 0.015, 0.04)]
    } else {
      const jalan = kayuh ? 1 : 0, w = Math.sin(this.fase), l = Math.max(0, w) * jalan, r = Math.max(0, -w) * jalan, lebar = id === 'split' ? lonjak * 0.24 : 0, tarik = id === 'salto' ? lonjak * 0.16 : id === 'grab' ? lonjak * 0.12 : 0, gaya = jalan ? 0 : 0.055 * laju
      const kL = lokal(0.088 + l * 0.15 + lebar, this.jongkok + a + l * 0.02 + tarik + lebar * 0.4, 0.02 + gaya - l * 0.19), kR = lokal(-0.088 - r * 0.15 - lebar, this.jongkok + a + r * 0.02 + tarik + lebar * 0.4, 0.02 - gaya - r * 0.19); c.footTargets = [kL, kR]
      for (const [i, p] of [kL, kR].entries()) { const m = this.kaki[i], y = (i ? -1 : 1) * (0.1 + (i ? r : l) * 0.45 + lebar * 1.2); m.quaternion.copy(qb).multiply(new Q().setFromAxisAngle(X, jalan ? -0.05 - laju * 0.13 : 0)).multiply(new Q().setFromAxisAngle(Y, y)); m.position.copy(p).add(new V(0, -a - dek, 0.01).applyQuaternion(m.quaternion)) }
      const ay = jalan * w * 0.16; c.handTargets = s.u < 0.1 && !s.udara ? null : s.udara ? [lokal(0.36, 0.78, 0.02), lokal(-0.36, 0.78, 0.02)] : [lokal(0.27, 0.52 + Math.abs(ay) * 0.3, 0.06 - ay), lokal(-0.27, 0.52 + Math.abs(ay) * 0.3, 0.06 + ay)]
    }
    const d = new V(Math.sin(s.rot), 0.1, Math.cos(s.rot)).multiplyScalar(3).add(g.position); d.y += 0.9; c.lookAt = id === 'salto' ? null : d; if (c.current !== 'idle') c.play('idle', 0.15); c.update(dt); this.pasang(c, false)
  }
  private pasang(c: Character, jatuh: boolean) {
    c.group.updateMatrixWorld(true); if (this.helm) { const h = c.bones.get('head')!, q = h.getWorldQuaternion(new Q()).multiply(this.rest!); this.helm.quaternion.copy(q); this.helm.position.copy(h.getWorldPosition(new V())).add(new V(0, 0.3, 0.005).applyQuaternion(q)) }
    const yaw = c.group.getWorldQuaternion(new Q()), f = new V(0, 0, 1).applyQuaternion(yaw); for (const [i, n] of ['calfL', 'calfR', 'forearmL', 'forearmR'].entries()) { const m = this.deker[i]; if (!m) return; const p = c.bones.get(n)!.getWorldPosition(new V()); m.position.copy(p).addScaledVector(f, i < 2 ? (jatuh ? 0.02 : 0.052) : -0.03); m.quaternion.copy(yaw); m.scale.setScalar(i < 2 ? 1 : 0.8); if (i > 1) m.rotateY(Math.PI) }
  }
}
interface Bot { s: L.Luncur; c: Character; b: Badan; j: L.Jenis; tuju: number; rute: [number, number][]; macet: number }
/** Laps of the regulars: over the box, past the pipes, along the front. */
const RUTE: [number, number][][] = [[[-9.6, 5.9], [-4, 7.2], [1.2, 4.6], [6, 3], [10.4, 2.4], [9.7, -3.6], [4.6, -3.2], [-1.2, -1], [-2.2, 3]], [[9.7, -6.9], [9.7, -3], [4.6, -7], [4.4, -3], [-1.4, 1.2], [-3, 7.3], [5.6, 7], [11, 6.2], [11.4, -2]]]
export class Seluncur {
  me: L.Luncur | null = null; private jenis: L.Jenis = 'papan'; private badan: Badan | null = null; private arena: L.Arena | null = null; private tempat = ''; private bots: Bot[] = []; private tekan = { lompat: false, trik: false }; private was = { a: false, b: false }; private suara: (() => void) | null = null; private detik = 0; private kabar = 0; sesi: { sisa: number; awal: number } | null = null; private polos = false
  constructor(private st: Stage) {}
  lompat() { this.tekan.lompat = true } trik() { this.tekan.trik = true }
  bisa() { const s = this.st, p = s.player; return s.ready && !!s.env && !s.env.indoor && !p.seated && !s.santai && !s.lahan.peg && !s.langit && (!p.steps.length || !!p.path.length) }
  private siapkan() { const s = this.st; if (this.tempat === s.envId && this.arena) return; this.tempat = s.envId; const e = s.env, ada = e.placements.some(p => L.bentuk(p.prop)), g: Grid = ada ? buildGrid({ ...e, placements: e.placements.filter(p => !L.bentuk(p.prop)) }, {}) : s.grid; this.arena = { ...L.medan(e), bebas: (x, z) => isFree(g, x, z), cengkeram: 1 } }
  naik(): boolean {
    const g = useStore.getState().g!, j = Gr.jenis(g), p = this.st.player; if (!j || this.me || !this.bisa()) return false; this.st.cancel(); this.siapkan(); this.jenis = j; const w = Gr.lihat(g), helm = Gr.dipakai(g, 'helm') ? w.punya.helm : undefined, f = nearestFree(this.st.grid, p.pos.x, p.pos.z); p.pos.x = f[0]; p.pos.z = f[1]; void p.c.equip(); this.me = L.baru(f[0], f[1], p.rot, this.arena!.H(f[0], f[1]))
    if (helm && (g.look.hat ?? 'none') !== 'none') { this.polos = true; void p.c.setLook({ ...g.look, hat: 'none' }) } this.badan = new Badan(p.c, this.st.scene, j, { alat: w.punya[j]!, helm, deker: Gr.dipakai(g, 'deker') ? w.punya.deker : undefined }); play(j === 'papan' ? 'place' : 'kain'); useLuncur.setState({ on: j, skor: 0, kombo: [], poin: 0, kali: 1, hasil: null }); return true
  }
  turun() {
    const m = this.me; if (!m) return; if (this.sesi) this.selesai(); this.me = null; this.badan?.lepas(); this.badan = null; this.suara?.(); this.suara = null; const p = this.st.player, f = nearestFree(this.st.grid, m.x, m.z); p.pos.set(f[0], 0, f[1]); p.rot = m.rot; p.idle = 'idle'; p.mood = 'neutral'; p.c.mood = 'neutral'; p.c.play('idle', 0.2); this.st.held3 = null; if (this.polos) { this.polos = false; void p.c.setLook(this.st.g.look) } useLuncur.setState({ on: null, udara: false, kombo: [], poin: 0 })
  }
  mulai() { if (this.me) { this.me.skor = 0; this.me.kombo = { nama: [], poin: 0, sisa: 0 }; this.sesi = { sisa: 75, awal: 0 }; play('open'); useLuncur.setState({ sesi: 75, skor: 0, hasil: null }) } }
  private selesai() { const m = this.me; this.sesi = null; if (!m) return; const n = L.kali(m), poin = Math.round(m.kombo.poin) * n, skor = m.skor + poin; if (poin) useStore.getState().mut(g => Gr.catat(g, [{ k: 'kombo', n, poin }])); m.kombo = { nama: [], poin: 0, sisa: 0 }; m.skor = 0; let r = { rekor: false }; useStore.getState().mut(g => { r = Gr.sesi(g, skor) }); play(r.rekor ? 'good' : 'stamp'); useLuncur.setState({ sesi: null, hasil: { skor, rekor: r.rekor } }) }
  /** A new place: off the wheels, and the regulars come along or stay behind. */
  pindah() { this.turun(); for (const b of this.bots) { b.b.lepas(); b.c.dispose() } this.bots = []; this.arena = null; this.tempat = '' }
  /** Takes over from walking. True while riding. */
  update(dt: number, kx: number, kz: number, sibuk: boolean): boolean {
    const s = this.st, st = useStore.getState(), g = st.g!; if (s.envId === 'skatepark' || this.me) { this.siapkan(); this.arena!.cengkeram = Cu.hujan(g) ? (g.weather === 'lebat' ? 0.55 : 0.75) : 1 } this.regulars(dt, g)
    const m = this.me; if (!m) { this.tekan = { lompat: false, trik: false }; return false } if (s.env.indoor || s.player.seated || s.player.path.length || s.player.steps.length) { this.turun(); return false }
    const a = s.keys.has(' '), b = s.keys.has('j') || s.keys.has('f'); if (a && !this.was.a) this.tekan.lompat = true; if (b && !this.was.b) this.tekan.trik = true; this.was = { a, b }; const y = s.cam.yaw, n = sibuk ? 0 : 1, l = Math.max(1, Math.hypot(kx, kz)), ix = (n * (kx * Math.cos(y) + kz * Math.sin(y))) / l, iz = (n * (-kx * Math.sin(y) + kz * Math.cos(y))) / l
    // somebody bumped into them a little
    const p = s.player, dx = p.pos.x - m.x, dz = p.pos.z - m.z; if (!m.udara && !m.rel && Math.hypot(dx, dz) < 0.3 && this.arena!.bebas(p.pos.x, p.pos.z) && Math.abs(this.arena!.H(p.pos.x, p.pos.z) - m.y) < 0.06) { m.x = p.pos.x; m.z = p.pos.z }
    L.langkah(m, this.jenis, { ix, iz, lompat: this.tekan.lompat && !sibuk, trik: this.tekan.trik && !sibuk }, this.arena!, dt, Gr.lama(g)); this.tekan = { lompat: false, trik: false }
    // on a wet street a sharp turn at speed slides away
    if (g.weather === 'lebat' && !m.udara && !m.rel && m.jatuh <= 0 && m.u > 4.2 && Math.abs(m.miring) > 0.2 && Math.random() < dt * 0.9) { m.jatuh = Gr.lama(g); m.kombo = { nama: [], poin: 0, sisa: 0 }; m.kejadian.push({ k: 'jatuh' }) }
    p.pos.x = m.x; p.pos.z = m.z; p.rot = m.rot; s.held3 = m.y; for (const e of m.kejadian) { if (e.k === 'lompat') play('loncat'); else if (e.k === 'mendarat') play('ketuk'); else if (e.k === 'darat') play('pilih'); else if (e.k === 'rel') play('saklar'); else if (e.k === 'terbang') play('kain'); else if (e.k === 'dorong') play('tanah2'); else if (e.k === 'bentur') play('place'); else if (e.k === 'jatuh') { play('dug'); st.mut(x => Gr.jatuh(x)) } else if (e.k === 'kombo' && e.poin! >= 150) play(e.n! > 1 ? 'good' : 'coin') }
    const penting = m.kejadian.filter(e => ['darat', 'rel', 'terbang', 'kombo'].includes(e.k)); if (penting.length && s.envId === 'skatepark') st.mut(x => Gr.catat(x, penting)); if (m.u > 0.4) this.detik += dt; if (this.detik > 5) { const d = this.detik; this.detik = 0; st.mut(x => { Gr.meluncur(x, d); if (x.place === 'skatepark') Gr.catat(x, []) }) }
    const bunyi = m.u > 0.9 && !m.udara && m.jatuh <= 0; if (bunyi && !this.suara) this.suara = mesin('sepeda'); else if (!bunyi && this.suara) { this.suara(); this.suara = null }
    if (this.sesi && !sibuk) { this.sesi.sisa -= dt; if (this.sesi.sisa <= 0) this.selesai() } if ((this.kabar += dt) > 0.09) { this.kabar = 0; useLuncur.setState({ udara: m.udara, skor: m.skor, kombo: m.kombo.nama, poin: Math.round(m.kombo.poin), kali: L.kali(m), sesi: this.sesi ? Math.ceil(this.sesi.sisa) : null }) }
    return true
  }
  pose(dt: number) { if (this.me) this.badan?.pose(this.me, dt, true) }
  private regulars(dt: number, g: E.GameState) {
    const h = E.hour(g.minutes), ada = this.st.envId === 'skatepark' && !Cu.hujan(g) && h >= 7 && h < 21, mau = ada ? (this.st.low ? 1 : 2) : 0; while (this.bots.length > mau) { const b = this.bots.pop()!; b.b.lepas(); b.c.dispose() }
    if (this.bots.length < mau && this.arena) { const i = this.bots.length, j: L.Jenis = i ? 'roda' : 'papan', c = new Character(), r = RUTE[i], s = L.baru(...r[0], 0); void c.setLook({ ...(C.looks[['Fajar', 'Gita'][i]] as Look), hat: 'none', ...(i ? { topColor: '#f0a0ac' } : { topColor: '#6fa3ad' }) }); this.st.scene.add(c.group); this.bots.push({ s, c, j, b: new Badan(c, this.st.scene, j, { alat: ['#f2c14e', '#b58ac9'][i], helm: ['#4c4658', '#f2c14e'][i], deker: '#8fc3b4' }), tuju: 1, rute: r, macet: 0 }) }
    for (const b of this.bots) { const s = b.s, [x, z] = b.rute[b.tuju], d = Math.hypot(x - s.x, z - s.z), me = this.st.player.pos, dekat = Math.hypot(me.x - s.x, me.z - s.z), k = dekat < 1.1 && (me.x - s.x) * Math.sin(s.dir) + (me.z - s.z) * Math.cos(s.dir) > 0 ? 0 : 0.72; if (d < 0.9 || (b.macet += dt) > 5) { b.tuju = (b.tuju + 1) % b.rute.length; b.macet = 0 } const acak = Math.random(); L.langkah(s, b.j, { ix: ((x - s.x) / (d || 1)) * k, iz: ((z - s.z) / (d || 1)) * k, lompat: acak < dt * 0.3 && s.u > 2, trik: s.udara && !s.trik && s.lamaUdara < 0.14 && Math.random() < dt * 9 }, this.arena!, dt); b.b.pose(s, dt) }
  }
}
// ------------------------------------------------------------ umbrellas
const PAYUNG = ['#e5735a', '#f2c14e', '#6fa3cf', '#7fb35a', '#b58ac9']
/** Holds an umbrella over this body, or puts it away. Call right before the body is drawn. */
export class Payung {
  private m = new Map<Character, { o: THREE.Mesh; c: string; n: number }>()
  pakai(c: Character, on: boolean, warna: string | number, dt: number) {
    let p = this.m.get(c); const col = typeof warna === 'number' ? PAYUNG[Math.floor(hashRoll(warna, 'py') * 5)] : warna; if (!on && !p) return; if (on && (!p || p.c !== col)) { p?.o.removeFromParent(); p = { o: buat('payung', col), c: col, n: 0 }; this.m.set(c, p); c.group.add(p.o) } if (!p) return
    p.n = Math.max(0, Math.min(1, p.n + (on ? dt * 4 : -dt * 6))); if (!on && p.n <= 0) { p.o.removeFromParent(); this.m.delete(c); if (c.handTargets) c.handTargets = null; return }
    const t = (this.ay += dt * 0.5), k = p.n * (2 - p.n); p.o.position.set(0.14, 1.66, 0.1); p.o.rotation.set(0.04 + Math.sin(t) * 0.01, 0, 0.1); p.o.scale.set(0.15 + 0.85 * k, 1, 0.15 + 0.85 * k); c.group.updateMatrixWorld(true); c.handTargets = [c.group.localToWorld(new V(0.235, 0.7, 0.13)), null]
  }
  private ay = 0
}
