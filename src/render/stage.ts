import * as Ktr from '../core/kantor'
import { Tim } from './tim'
import * as Cu from '../core/cuaca'
import { Payung, Seluncur } from './luncur'
import { vh, vw, isPhone } from '../rotate'
/** Turns GameState + input into motion: walking, sitting, NPC routines, camera. Reads rules from core, never defines them. */
import { speaking } from './speaking'
import * as THREE from 'three'
import { C, PROPS } from '../core/content'
import * as B from '../core/atasan'
import * as E from '../core/engine'
import { Pets } from './pets'
import { gelap, jalan, kini, pertunjukan, useAcara } from '../acara'
import { kunci, suasana } from '../core/tema'
import { halaman, matte } from './assets'
import { Kembang } from './kembang'
import { advance, film, frame, type Film } from './sinema'
import { Crowd } from './crowd'
import { Boards } from './iklan'
import { move, useRoom } from '../net'
import { langkah, target } from '../kurir'
import { buildGrid, findPath, heightAt, isFree, laneAt, nearestFree, type Grid, type P2 } from '../core/nav'
import { spread, withPeople, type Body } from '../core/jarak'
import type { Environment, Look, Spot } from '../core/schema'
import { hashRoll } from '../core/rng'
import { mainkan, play, SONGS, step as footstep } from '../audio'
import { GUNA, KURSI_MAKAN, type Guna } from '../core/perabot'
import * as Tele from '../core/tv'
import { useTv } from '../tv'
import { busy, useStore } from '../store'
import { props } from './assets'
import { Character, HOLD_CLIP } from './character'
import type { Mood } from './face'
import * as U from '../core/rumah'
import * as Kdr from '../core/kendaraan'
import * as Jln from '../core/perjalanan'
import * as R from '../core/room'
import { Builder } from './builder'
import * as Lhn from '../core/lahan'
import { Lahan } from './lahan'
import { Televisi } from './tv'
import { bingkai, FOV, Meja, type Kotak, type Sikap } from './meja'
import { momen } from '../core/cerita'
import { useWfc } from '../wfc'
import { isKafe, KAFE } from '../core/kafe'
import { adIn } from '../sponsor'
import { potongan, pulih } from '../muat'
import { Lens } from './lens'
import { beacon } from './beacon'
import { LIFT } from './mall'
import { need, buildWorld, occluders, type BuiltWorld } from './world'

const rad = (d: number) => (d * Math.PI) / 180, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a)), V = THREE.Vector3
const WALK = 1.25, RUN = 2.75, STAND = 0.265, SILA = -0.36, REBAH = -0.28, SENDER = 0.52
type Step = (dt: number) => boolean
/** Where people gather to look up: how far left and right, and how far back. */
const NONTON: Record<string, [number, number]> = { pantai: [9, -3.2], bukit: [6, -3.6], taman: [6, 3.2], kota: [5, 4.6], gang: [5, 3] }
/** Who works behind the counter and who has the other seats. */
const TAMU: Record<string, string[]> = { kafe_kota: ['Bayu', 'Citra', 'Reza', 'Gita'], kafe_taman: ['Intan', 'Hasan', 'Putri', 'Tante Lis'], kafe_pantai: ['Fajar', 'Dimas', 'Ayu', 'Joni'] }
interface Actor { /** Seconds of movement not yet drawn. */ utang?: number; /** The seat this one sits on or is walking to. */ aim?: { x: number; z: number } | null; c: Character; pos: THREE.Vector3; rot: number; path: P2[]; speed: number; seated: null | { x: number; z: number; r: number; pull: number }; steps: Step[]; idle: string; place: string | null; spot: string | null; mood: Mood; next: number; /** Seconds held up behind somebody. */ jam?: number }
const actor = (): Actor => ({ c: new Character(), pos: new V(), rot: 0, path: [], speed: WALK, seated: null, steps: [], idle: 'idle', place: null, spot: null, mood: 'neutral', next: 8 })
/** Personality shows in how quickly someone moves and what they do when nobody is talking to them. */
const TEMPO: Record<string, number> = { ceria: 1.2, tenang: 0.85, sibuk: 1.1, malu: 0.8 }, HABIT: Record<string, [string, number][]> = { ceria: [['cheer', 1.9], ['wave', 1.5], ['thumbsUp', 1.9]], tenang: [['listen', 2.4]], sibuk: [['interact', 1.4], ['phone', 3]], malu: [['listen', 2]] }

/** Passers-by do not wear the same thing every day. */
const KAIN = ['#e9d9c3', '#f0c35a', '#e9803a', '#c4574a', '#e8a3a3', '#b094ae', '#7d6189', '#5a7ba6', '#6fa3ad', '#6f9470', '#4a6078', '#8fc3b4'], harian = (l: Look, n: number): Look => { const c = (k: string) => KAIN[Math.floor(hashRoll(n, k) * KAIN.length)]; return { ...l, topColor: c('a'), bottomColor: hashRoll(n, 'x') < 0.5 ? l.bottomColor : c('b'), ...(l.hijab ? { hijabColor: c('c') } : {}), ...(l.hat && l.hat !== 'none' ? { hatColor: c('d') } : {}) } }
/** Rooms with white light; the others glow warm. */ const TERANG = new Set(['rs', 'petshop']), MALAM = new THREE.Color(), /** How dark the garden gets while the lights are on inside. */ MALAM2 = new THREE.Color('#8088b4')
export class Stage {
  scene = new THREE.Group(); player = actor(); npcs = new Map<string, Actor>(); env!: Environment; envId = ''; grid!: Grid; world: BuiltWorld | null = null; keys = new Set<string>(); /** Where the touch stick points, -1 to 1 each way. Pushed to the edge it runs. */ pad = { x: 0, z: 0 }
  cam = { yaw: 0.5, pitch: 0.7, dist: 8, tYaw: 0.5, tPitch: 0.7, tDist: 8, look: new V(0, 0.6, 0) }; private sun = new THREE.DirectionalLight('#fff', 2); private sky = new THREE.HemisphereLight('#fff', '#fff', 1); private lamps = [new THREE.PointLight('#ffc27a', 0, 7, 1.6), new THREE.PointLight('#ffc27a', 0, 7, 1.6)]; bg = new THREE.Color('#cfe9ec'); fog = new THREE.Fog('#cfe9ec', 22, 44)
  private marker = beacon(); private ring: THREE.Mesh; private rain: THREE.LineSegments; private look = ''; private slots = ''; private sig = ''; private loading = false; private held: Record<string, THREE.Object3D> = {}; private bowl: THREE.Object3D | null = null; private t = 0; private stepT = 0; ready = false; private pendingSpawn: string | null = null; private talkYaw: number | null = null; private chairPull = 0; low = false; builder = new Builder(this); lahan = new Lahan(this); roda = new Seluncur(this); tim = new Tim(this, actor); /** True for the first moments in a place. */ baruTiba = false; /** The team this room was built for. */ sidik = ''; private payung = new Payung(); tv = new Televisi(this); lens = new Lens(this); pets = new Pets(this.scene); crowd = new Crowd(this.scene); boards = new Boards(this.scene); /** Set while the night passes: the light follows this instead of the game clock. */ clock: number | null = null; /** Where the sleeper is on screen, 0 to 1. */ dozing: [number, number] = [0.5, 0.4]; private bedCam = 0; private tread = 0; private again = false
  onReady: (() => void) | null = null
  constructor() {
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024); this.sun.shadow.bias = -0.0012; this.sun.shadow.normalBias = 0.03; this.scene.add(this.sun, this.sun.target, this.sky, ...this.lamps, this.player.c.group)
    this.marker.visible = false; this.scene.add(this.marker)
    this.ring = new THREE.Mesh(new THREE.RingGeometry(0.13, 0.19, 24).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fffaf0', transparent: true, opacity: 0, depthWrite: false })); this.scene.add(this.ring)
    const n = 1800, p = new Float32Array(n * 6); for (let i = 0; i < n; i++) { const x = (Math.random() - 0.5) * 18, y = Math.random() * 8, z = (Math.random() - 0.5) * 15; p.set([x, y, z, x + 0.03, y - 0.34, z], i * 6) } const rg = new THREE.BufferGeometry(); rg.setAttribute('position', new THREE.BufferAttribute(p, 3)); this.rain = new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: '#e6f4f8', transparent: true, opacity: 0.55 })); this.rain.visible = false; this.rain.frustumCulled = false; this.scene.add(this.rain)
    void props().then(P => { const mk = (k: string, f: (m: THREE.Object3D) => void) => { const m = new THREE.Mesh(P.get(k)!, this.world ? (this.world.group.children.find(o => (o as THREE.Mesh).material) as THREE.Mesh).material : new THREE.MeshLambertMaterial({ vertexColors: true })); f(m); const g = new THREE.Group(); g.add(m); this.held[k] = g }; mk('phone', m => { m.position.set(0, 0.115, 0.055); m.rotation.set(0.1, Math.PI, 0) }); mk('mug', m => { m.position.set(0, 0.09, 0.05); m.scale.setScalar(1.1) }) })
  }
  get g() { return useStore.getState().g! }
  /** Big houses are looked at from further away, so the haze starts later too. */
  private kabut() { const e = this.env, k = e.indoor && !e.up ? Math.max(1, e.camera.dist / 10.5) : 1; this.fog.near = e.up ? 24 : e.indoor ? 15 * k * k : 20; this.fog.far = e.up ? 52 : e.indoor ? 31 * k * k : 40 }
  private denah = ''
  private parkiran: THREE.Mesh | null = null
  /** The player's own vehicle, standing by the road near where they arrived. At home it waits in front of the house, or in the carport when there is one. */
  private parkir() {
    this.parkiran?.removeFromParent(); this.parkiran = null; const g = this.g, u = Kdr.aktif(g), at = this.envId === 'room' || g.place === 'room' ? 'room' : g.place; if (!u) return
    const rumah = at === 'room' || at === 'gang', di = g.garasi!.di ?? 'room'; if (rumah ? di !== 'room' && di !== 'gang' : di !== at) return; if (at === 'room' && U.serumah(g) && U.punya(g, 'garasi')) return
    const prop = U.PROP[u.id], world = this.world; void need([prop]).then(P => {
      if (this.world !== world || !world) return; const m = new THREE.Mesh(P.get(prop)!, matte), b = P.get(prop)!; b.computeBoundingBox(); const hx = b.boundingBox!.max.x + 0.1, hz = b.boundingBox!.max.z + 0.1
      if (this.env.indoor) { if (at !== 'room') return; const [W, D] = this.env.size, up = (this.env as R.Shell).plan?.up ?? 0; m.position.set(W / 2 + 1.6, -0.1 - up, D / 2 + 1.5); m.rotation.y = rad(12) }
      else { const s = this.env.spots.find(q => q.id === (at === 'gang' ? 'kosdoor' : 'halte')) ?? this.env.spots.find(q => q.exit) ?? this.env.spots[0], [sx, sz] = s.at; let best: [number, number, number, number] | null = null
        const G = this.grid, luas = () => { const [fx, fz] = nearestFree(G, sx, sz), i0 = Math.floor((fx - G.x0) / G.cell) + Math.floor((fz - G.z0) / G.cell) * G.w, seen = new Uint8Array(G.w * G.h), q = [i0]; seen[i0] = 1; let n = 0; while (q.length) { const k = q.pop()!, i = k % G.w; n++; for (const t of [i ? k - 1 : -1, i < G.w - 1 ? k + 1 : -1, k - G.w, k + G.w]) if (t >= 0 && t < seen.length && !seen[t] && !G.blocked[t]) { seen[t] = 1; q.push(t) } } return n }, semula = luas(), dulu = G.blocked.slice()
        for (let d = 2.1; d < 6.5 && !best; d += 0.35) for (let a = 0; a < 16 && !best; a++) for (const r of [0, 90]) {
          const x = sx + Math.cos(a * 0.3927) * d, z = sz + Math.sin(a * 0.3927) * d, ex = r ? hz : hx, ez = r ? hx : hz; let ok = true; for (let i = -2; i <= 2 && ok; i++) for (let j = -2; j <= 2 && ok; j++) if (!isFree(G, x + (i / 2) * ex, z + (j / 2) * ez)) ok = false; if (!ok || this.env.spots.some(q => Math.abs(q.at[0] - x) < ex + 0.45 && Math.abs(q.at[1] - z) < ez + 0.45)) continue
          // it may stand in the way a little, but never close off a path
          let tutup = 0; for (let j = 0; j < G.h; j++) for (let i = 0; i < G.w; i++) { const cx = G.x0 + (i + 0.5) * G.cell, cz = G.z0 + (j + 0.5) * G.cell, k = j * G.w + i; if (!G.blocked[k] && Math.abs(cx - x) < ex + 0.1 && Math.abs(cz - z) < ez + 0.1) { G.blocked[k] = 1; tutup++ } }
          if (luas() >= semula - tutup - 12) { best = [x, z, r, 0]; break } G.blocked.set(dulu) }
        if (!best) return; m.position.set(best[0], 0, best[1]); m.rotation.y = rad(best[2]) }
      m.castShadow = m.receiveShadow = true; world.group.add(m); this.parkiran = m
    })
  }
  /** Height of the floor here: 0 nearly everywhere, more upstairs in the mall. */
  fy(x: number, z: number) { return this.env?.up ? heightAt(this.env, x, z) : 0 }
  /** Other players can be here: always in the shared living room, elsewhere once connected. */
  get shared() { return this.envId === 'bersama' || (!!this.envId && useRoom.getState().place === this.envId) }
  // ------------------------------------------------------------ scene loading
  async sync(force = false) {
    const g = useStore.getState().g; if (!g) return; if (this.loading) { this.again = true; return }
    const skip = this.builder.key, room = g.place === 'room', slots = (room ? R.sig(g) + (skip ? skip + JSON.stringify(R.placements(g, { skip })) : '') : '') + ('opening_done' in g.flags) + '|' + kunci() + Ktr.sidik(g), look = JSON.stringify(g.look), changed = g.place !== this.envId || (room && (this.env as R.Shell | undefined)?.house?.split(':')[0] !== g.kos.id)
    if (!force && !changed && slots === this.slots && look === this.look) return
    this.loading = true
    try {
      if (look !== this.look) { await this.player.c.setLook(g.look); this.look = look }
      if (changed || force || (skip && this.slots.startsWith('~') ? '~' + JSON.stringify([skip, R.placements(g, { skip }), g.room.wall, g.room.floor]) : slots) !== this.slots) {
        const live: Parameters<typeof buildWorld>[1] = room ? R.env(g) : R.placeEnv(g), view: Parameters<typeof buildWorld>[1] = room && skip ? { ...live, placements: [...R.placements(g, { skip }).list, ...R.fixtures(g)], chair: skip === 'desk' ? undefined : live.chair } : live, w = await buildWorld(g.place, view, g.slots, g.flags, R.wallColor(g)); this.world?.dispose(); this.world = w; this.scene.add(w.group); this.env = live; this.sidik = Ktr.sidik(g); this.tim.papan(w.group, g.place); this.grid = buildGrid(this.env, g.slots); this.parkir(); this.slots = room && skip ? '~' + JSON.stringify([skip, R.placements(g, { skip }), g.room.wall, g.room.floor]) : slots; this.builder.settled(skip)
        if (changed) { const first = !this.envId; this.envId = g.place; this.enter(first); this.placeNpcs(true); this.boards.show(g.place, this.env) }
      }
      // the house itself was rebuilt around them: nobody is left standing in a wall
      const denah = (this.env as R.Shell).house ?? ''; if (!changed && this.denah !== denah && denah.startsWith('rumah:')) { if (!this.player.seated) this.stepOut(); this.placeNpcs(true); this.kabut() } this.denah = denah
      this.ready = true; this.onReady?.()
      this.gagal = 0
    } catch (e) { if (potongan(e) && (await pulih())) return; if (this.gagal++ < 3) { await new Promise(ok => setTimeout(ok, 1200 * this.gagal)); this.again = true; return } useStore.setState({ error: 'Aset 3D gagal dimuat. Periksa koneksi lalu coba lagi. (' + (e as Error).message + ')' }) } finally { this.loading = false; if (this.again) { this.again = false; void this.sync() } }
  }
  /** Tries in a row that failed, usually a connection that dropped for a moment. */
  private gagal = 0
  private enter(first: boolean) {
    if (this.meja) this.pov(false); if (this.hp) this.povHp(false)
    const e = this.env, s = this.pendingSpawn ? e.spots.find(x => x.id === this.pendingSpawn) : null; this.pendingSpawn = null; this.lifting = false; this.held3 = null; const p = this.player; p.path = []; p.steps = []; p.seated = null; this.chairPull = 0; this.santai = null; if (this.world) this.kursi(null); p.c.selonjor = false; p.c.sandar = 0; p.c.lengkung = false; if (p.idle === 'sleep' || p.idle === 'seatedIdle') p.idle = 'idle'
    this.roda.pindah(); this.baruTiba = true; setTimeout(() => { this.baruTiba = false }, 900); if (this.envId === 'kantorku') setTimeout(() => useStore.getState().mut(x => { if (x.place === 'kantorku') Ktr.datang(x) }), 900); const at: P2 = s ? s.at : [e.spawn[0], e.spawn[1]], f = nearestFree(this.grid, ...at); p.pos.set(f[0], 0, f[1]); p.rot = rad(s ? s.spawnFace ?? s.face + 180 : e.spawn[2]); p.c.play('idle', 0); if (Lhn.tamu(this.g)) p.pos.x -= 0.7
    const c = this.cam, k = e.camera; c.tYaw = c.yaw = rad(k.yaw); c.tPitch = c.pitch = rad(k.pitch); c.tDist = c.dist = k.dist * (vw() < vh() ? 1.25 : isPhone() || vw() / vh() < 1.55 ? 1.18 : 1); this.focus(c.look, 1)
    this.kabut()
  }
  // ------------------------------------------------------------ player commands
  cancel() { const p = this.player; if (this.lifting) return; if (this.bebas) this.tatapLangit(false); this.bangun(); p.aim = null; p.path = []; p.steps = []; this.bowl?.removeFromParent(); this.bowl = null; if (p.idle !== 'idle' && !p.seated) p.idle = 'idle' }
  walkTo(x: number, z: number, then?: () => void) {
    if (this.lifting || this.lahan.peg?.cara === 'dorong') return
    this.roda.turun(); const p = this.player; this.cancel(); const go = () => { const path = this.route(p, [x, z]); p.path = path; const far = path.reduce((a, q, i) => a + Math.hypot(q[0] - (i ? path[i - 1][0] : p.pos.x), q[1] - (i ? path[i - 1][1] : p.pos.z)), 0); p.speed = far > 3.4 ? RUN : WALK }
    if (p.seated) p.steps.push(...this.standSteps(p)); p.steps.push(() => { go(); return true }, () => !p.path.length); if (then) p.steps.push(() => { then(); return true })
  }
  private face(a: Actor, to: number): Step { return dt => { const d = wrap(to - a.rot); if (Math.abs(d) < 0.06) { a.rot = to; if (a.c.current === 'turn') a.c.play('idle'); return true } if (Math.abs(d) > 0.7) a.c.play('turn', 0.12); a.rot += Math.sign(d) * Math.min(Math.abs(d), dt * 7); return false } }
  private wait(s: number): Step { let t = 0; return dt => (t += dt) >= s }
  private slide(a: Actor, x: number, z: number, sp = 1): Step { return dt => { const dx = x - a.pos.x, dz = z - a.pos.z, d = Math.hypot(dx, dz); if (a !== this.player && !a.aim && !a.seated && d < 0.9 && (a.jam ?? 0) > 0.3) { a.c.play('idle'); return true } if (d < 0.015) { a.pos.x = x; a.pos.z = z; return true } const to = Math.atan2(dx, dz); a.rot += wrap(to - a.rot) * Math.min(1, dt * 12); a.c.play('walk'); const k = Math.min(d, dt * sp); a.pos.x += (dx / d) * k; a.pos.z += (dz / d) * k; return false } }
  /** Seats tucked under a dining table, and where to step out of them. */ private rapat: { x: number; z: number; keluar: P2 } | null = null
  /** Walk to the stand point, turn, sit with feet planted, then slide the chair in if it rolls. */
  private sitSteps(a: Actor, s: { x: number; z: number; r: number; pull: number }, instant = false): Step[] {
    const r = rad(s.r), fx = Math.sin(r), fz = Math.cos(r), px = s.x - fx * s.pull, pz = s.z - fz * s.pull; let t = 0
    const seat: Step = () => { a.pos.set(px, 0, pz); a.rot = r; a.seated = s; a.c.play('sitDown', 0); return true }
    if (instant) return [() => { a.pos.set(s.x, 0, s.z); a.rot = r; a.seated = s; a.c.play('seatedIdle', 0); a.idle = 'seatedIdle'; return true }]
    if (a === this.player && this.rapat && this.rapat.x === s.x && this.rapat.z === s.z) return [this.face(a, r), this.slide(a, s.x, s.z, 1), this.face(a, r), () => { a.pos.set(s.x, 0, s.z); a.rot = r; a.seated = s; a.idle = 'seatedIdle'; a.c.play('seatedIdle', 0.3); return true }, this.wait(0.35)]
    return [dt => { if (!s.pull) return true; this.chairPull = Math.min(1, this.chairPull + dt * 3); return this.chairPull >= 1 }, this.slide(a, px + fx * STAND, pz + fz * STAND, 0.9), dt => this.face(a, r)(dt), dt => { a.c.play('idle', 0.1); return (t += dt) > 0.12 }, seat, this.wait(1.1), () => { a.c.play('seatedIdle', 0.2); a.idle = 'seatedIdle'; return true },
      dt => { if (!s.pull) return true; this.chairPull = Math.max(0, this.chairPull - dt * 2.2); const k = this.chairPull; a.pos.set(s.x - fx * s.pull * k, 0, s.z - fz * s.pull * k); return k <= 0 }]
  }
  private standSteps(a: Actor): Step[] {
    const s = a.seated!, r = rad(s.r), fx = Math.sin(r), fz = Math.cos(r)
    if (a === this.player && this.rapat && this.rapat.x === s.x && this.rapat.z === s.z) { const [x, z] = this.rapat.keluar; return [() => { a.c.handTargets = null; a.seated = null; a.idle = 'idle'; a.c.play('idle', 0.25); return true }, this.slide(a, x, z, 1.2)] }
    return [dt => { if (!s.pull) return true; a.c.play('seatedIdle'); this.chairPull = Math.min(1, this.chairPull + dt * 2.6); a.pos.set(s.x - fx * s.pull * this.chairPull, 0, s.z - fz * s.pull * this.chairPull); return this.chairPull >= 1 }, () => { a.c.handTargets = null; a.c.play('standUp', 0.05); return true }, this.wait(0.92), () => { a.pos.x += fx * STAND; a.pos.z += fz * STAND; a.seated = null; a.idle = 'idle'; a.c.play('idle', 0); return true },
      ...(s.pull ? [this.slide(a, s.x - fx * s.pull * 0.6 + Math.cos(r) * -0.52, s.z - fz * s.pull * 0.6 + Math.sin(r) * 0.52, 1.1), () => { this.chairPull = 0; const f = nearestFree(this.grid, a.pos.x, a.pos.z); a.pos.set(f[0], 0, f[1]); return true }] : [() => { const f = nearestFree(this.grid, a.pos.x, a.pos.z); if (Math.hypot(f[0] - a.pos.x, f[1] - a.pos.z) > 0.6) return true; a.pos.set(f[0], 0, f[1]); return true }])]
  }
  /** Who has this seat, if anyone: neighbours count from the moment they head for it. */
  seatBy(q: { x: number; z: number }): string | null {
    const on = (a: { x: number; z: number } | null | undefined) => !!a && Math.hypot(a.x - q.x, a.z - q.z) < 0.4
    for (const [id, n] of this.npcs) if (n.place === this.envId && (on(n.seated) || on(n.aim))) return C.npcs.find(x => x.id === id)!.name
    if (this.shared) for (const o of this.crowd.list()) if (o.seated && on(o)) return o.name
    return null
  }
  private taken(q: { x: number; z: number }) { const who = this.seatBy(q); if (!who) return false; useStore.getState().mut(g => E.toast(g, `Kursi ini dipakai ${who}. Pilih kursi lain, ya.`)); return true }
  /** Someone else got there first: get up again. */
  yieldSeat() { const p = this.player; if (!p.seated) return; p.aim = null; p.path = []; p.steps = this.standSteps(p); useStore.setState({ fade: null }); useStore.getState().mut(g => E.toast(g, 'Kursinya keburu dipakai orang lain.')) }
  useSpot(s: Spot, done: () => void) {
    const p = this.player; if (s.seat && p.seated && p.seated.x === s.seat.x && p.seated.z === s.seat.z) { done(); return }
    if (s.seat && this.taken(s.seat)) return
    this.walkTo(s.at[0], s.at[1]); if (s.seat) { const seat = s.seat; p.aim = seat; p.steps.push(() => { if (this.taken(seat)) { p.steps = []; p.aim = null; return false } return true }, ...this.sitSteps(p, seat)) } else p.steps.push(this.face(p, rad(s.face))); p.steps.push(() => { done(); return true })
  }
  spot(id: string) { return this.env.spots.find(s => s.id === id)! }
  emote(anim: string, secs: number, mood: Mood = 'neutral', then?: () => void) { const p = this.player; p.steps.push(() => { p.c.play(anim); p.mood = mood; return true }, this.wait(secs), () => { p.mood = 'neutral'; p.c.play(p.idle); then?.(); return true }) }
  /** Sitting on the sand or lying down: where they were standing before, and how they rest. */
  santai: { kind: 'selonjor' | 'rebah' | 'sender'; at: P2; /** The spot they lie in, such as a hammock. */ spot?: string } | null = null
  /** Stretch out right here, or on this mat. Facing the water unless told otherwise. */
  rest(kind: 'selonjor' | 'rebah' | 'sender', l?: { x: number; z: number; y: number; r: number }, spot?: string) {
    const p = this.player; if ((this.env.indoor && !l) || this.lifting) return; const at: P2 = this.santai?.at ?? [p.pos.x, p.pos.z], q = l ?? { x: p.pos.x, z: p.pos.z, y: 0, r: 180 }; if (p.seated) { p.seated = null; p.aim = null } p.path = []; p.steps = []; this.santai = { kind, at, spot }; const a = rad(q.r), back = kind === 'rebah' ? REBAH : 0
    p.pos.set(q.x + Math.sin(a) * -back, q.y + (kind === 'selonjor' ? SILA : 0), q.z + Math.cos(a) * -back); p.rot = a; p.c.selonjor = kind !== 'rebah'; p.c.lengkung = kind === 'rebah' && q.y > 0.15; p.c.sandar = kind === 'sender' ? SENDER : 0; p.idle = kind === 'rebah' ? 'sleep' : 'seatedIdle'; p.c.play(p.idle, 0.25); p.mood = 'neutral'; this.kursi(kind === 'sender' ? 'pov' : null); if (kind === 'sender') useStore.getState().mut(g => { momen(g, 'kursi') })
  }
  /** Eyes closed for a moment while resting. */
  tidurAyam() { const p = this.player; p.mood = 'closed'; p.steps = [this.wait(2.6), () => { if (this.santai) p.mood = 'neutral'; return true }] }
  /** On a beach chair: through your own eyes, or looking at yourself. */
  kursi(k: 'pov' | 'badan' | null) { const on = k === 'pov', p = this.player; if (useWfc.getState().kursi !== k) useWfc.setState({ kursi: k }); if (this.sandaran === on && !(k === null && this.kamLama)) return; this.sandaran = on; p.c.mataSendiri = on; this.diri(on); p.c.group.visible = true; const c = this.cam
    if (k === 'badan') { const x = p.pos.x, m = this.env.placements.filter(q => q.prop?.startsWith('payung')).sort((q, w) => Math.abs(q.x - x) - Math.abs(w.x - x))[0]; this.kamLama ??= [c.tYaw, c.tPitch, c.tDist]; c.tYaw = c.yaw + wrap(p.rot + (m && m.x > x ? 1.15 : -1.15) - c.yaw); c.tPitch = 0.3; c.tDist = 5.2 } else if (this.kamLama) { const [y, t, d] = this.kamLama; this.kamLama = null; c.yaw = c.tYaw = y; c.pitch = c.tPitch = t; c.dist = c.tDist = d }
  }
  private kamLama: [number, number, number] | null = null; private sandaran = false
  /** Up again, on the nearest free bit of ground. */
  bangun() { const s = this.santai, p = this.player; if (!s) return; this.santai = null; this.kursi(null); p.c.selonjor = false; p.c.sandar = 0; p.c.lengkung = false; const f = nearestFree(this.grid, ...s.at); p.pos.set(f[0], 0, f[1]); p.idle = 'idle'; p.mood = 'neutral'; p.c.play('idle', 0.2) }
  /** Meals go to the dining table when there is one in the room that can be reached, otherwise to the desk. */
  eatAt(done: () => void) {
    const makan = (x: number, z: number) => { void props().then(P => { this.bowl?.removeFromParent(); this.bowl = new THREE.Mesh(P.get('bowl')!, (this.world!.group.children.find(o => o === this.world!.chair) as THREE.Mesh)?.material ?? new THREE.MeshLambertMaterial({ vertexColors: true })); this.bowl.position.set(x, 0.565, z); this.scene.add(this.bowl) }); this.emote('eat', 4.8, 'happy', () => { this.bowl?.removeFromParent(); this.bowl = null; done() }) }
    if (this.keMejaMakan(s => makan(s.x + Math.sin(rad(s.r)) * 0.23, s.z + Math.cos(rad(s.r)) * 0.23))) return
    this.useSpot(this.spot('desk'), () => { const d = this.g.room.at.desk, a = rad(d.r); makan(d.x + Math.sin(a) * 0.25, d.z + Math.cos(a) * 0.25) })
  }
  /** Sit down at the dining table, on the chair that is closest to walk to. False when there is no such table. */
  private keMejaMakan(lalu: (s: { x: number; z: number; r: number; pull: number }) => void): boolean {
    const t = this.envId === 'room' ? this.g.room.at.meja_makan : undefined, p = this.player; if (!t) return false; const a = rad(t.r), ke = (x: number, z: number): P2 => [t.x + x * Math.cos(a) + z * Math.sin(a), t.z - x * Math.sin(a) + z * Math.cos(a)]
    if (p.seated && this.rapat && Math.hypot(p.seated.x - t.x, p.seated.z - t.z) < 0.6) { lalu(p.seated); return true }
    let b: { d: number; at: P2; s: number } | null = null; for (const s of [-1, 1]) for (const [x, z] of [[0, 0.92], [0.5, 0.86], [-0.5, 0.86], [0.85, 0.5], [-0.85, 0.5]]) { const q = ke(x, s * z), at = nearestFree(this.grid, ...q); if (Math.hypot(at[0] - q[0], at[1] - q[1]) > 0.3) continue; const w = this.route(p, at), e = w[w.length - 1] ?? [p.pos.x, p.pos.z], sisa = Math.hypot(e[0] - at[0], e[1] - at[1]); if (sisa > 0.3) continue; let d = Math.abs(x) * 0.1, l: P2 = [p.pos.x, p.pos.z]; for (const q of w) { d += Math.hypot(q[0] - l[0], q[1] - l[1]); l = q } if (!b || d < b.d) b = { d, at, s } }
    if (!b) return false; const [x, z] = ke(0, b.s * KURSI_MAKAN), seat = { x, z, r: t.r + (b.s > 0 ? 180 : 0), pull: 0 }, at = b.at
    this.rapat = { x, z, keluar: at }; this.useSpot({ id: 'prb_meja_makan', label: 'Meja makan', hit: [x, 0.5, z, 1, 1, 1], at, face: seat.r, seat, actions: [] } as Spot, () => lalu(seat)); return true
  }
  lie(done: () => void) { const p = this.player, l = this.spot('bed').lie!; p.steps.push(() => { p.pos.set(l.x, l.y, l.z); p.rot = rad(l.r); p.idle = 'sleep'; p.c.play('sleep', 0); p.mood = 'closed'; return true }, this.wait(1), () => { done(); return true }) }
  /** On the bed, phone held up over the face. */
  lounge() { const p = this.player, l = this.spot('bed').lie!; p.path = []; p.steps.push(() => { p.pos.set(l.x, l.y, l.z); p.rot = rad(l.r); p.idle = 'scroll'; p.c.play('scroll', 0); p.mood = 'neutral'; void p.c.equip('phoneLie'); return true }) }
  /** Up on the roof of the bathroom, book in hand, then down the ladder again. */
  loft(done: () => void) { const p = this.player, b = (this.env as R.Shell).plan.block; if (!b) { done(); return } const [x0, , , z1] = b.rect, back = [p.pos.x, p.pos.z]; p.path = []; p.steps = [() => { p.pos.set(x0 + 0.72, b.h - 0.02, z1 - 0.42); p.rot = rad(10); p.idle = 'seatedIdle'; p.c.play('seatedIdle', 0); p.mood = 'happy'; return true }, this.wait(4.2), () => { p.pos.set(back[0], 0, back[1]); p.idle = 'idle'; p.mood = 'neutral'; p.c.play('idle', 0); done(); return true }] }
  /** The phone panel is open or closed: hold the phone while it is, put it away and stand up after. */
  phone(on: boolean) { const p = this.player; if (on) { if (p.idle !== 'scroll' && !p.seated && !this.santai) { this.cancel(); void p.c.equip('phone') } return } void p.c.equip(undefined); if (p.idle === 'scroll') { p.idle = 'idle'; this.rise() } }
  /** Morning: open the eyes first, look about, then climb out and stretch. */
  wakeUp(nap: boolean, done: () => void) { const p = this.player; p.steps = [this.wait(0.7), () => { p.mood = 'sleepy'; return true }, this.wait(0.35), () => { p.mood = 'neutral'; return true }, this.wait(0.3), () => { p.mood = 'sleepy'; return true }, this.wait(0.45), () => { play('kain2'); useStore.setState({ silau: true }); return true }, this.wait(0.42), () => { const keep: Step[] = p.steps; this.rise(); p.steps = keep; p.mood = 'neutral'; useStore.setState({ silau: false }); return true }, this.wait(0.35), () => { p.c.play('cheer', 0.3); p.mood = nap ? 'neutral' : 'happy'; done(); return true }, this.wait(1.5), () => { p.mood = 'neutral'; p.c.play('idle', 0.3); return true }] }
  rise() { const p = this.player, s = this.spot('bed'); p.idle = 'idle'; p.steps = []; const f = nearestFree(this.grid, ...s.at); p.pos.set(f[0], 0, f[1]); p.rot = rad(90); p.mood = 'neutral'; p.c.play('idle', 0) }
  /** After furnishing: stand somewhere that is still floor. */
  stepOut() { const p = this.player, f = nearestFree(this.grid, p.pos.x, p.pos.z); p.steps = []; p.path = []; this.chairPull = 0; p.pos.set(f[0], 0, f[1]) }
  type(on: boolean) { const p = this.player; if (!p.seated) return; p.idle = on ? 'typing' : 'seatedIdle'; p.c.play(p.idle) }
  leave(s: Spot) { const st = useStore.getState(); play('pintu'); setTimeout(() => play('tutup'), 620); st.set({ fade: C.environments[s.exit!.to].name }); setTimeout(() => { this.pendingSpawn = s.exit!.spot; Lhn.bertamu(null); st.mut(g => { g.place = s.exit!.to; E.pass(g, 5); E.update(g) }); this.arrive(s.exit!.to) }, 380) }
  /** Ride to another part of town. */
  /** Straight home from anywhere: on foot from next door, by ride from farther away. */
  pulang() { const st = useStore.getState(), from = st.g!.place; if (from === 'room' || this.lifting || st.fade) return; this.cancel(); st.set({ menu: null }); this.berangkat('room', ['gang', 'bersama', 'cafe', 'lahan'].includes(from) ? 5 : 15) }
  /** Off to another part of town. With your own vehicle you simply go; otherwise, or when asked, choose how first. */
  berangkat(ke: string, menit?: number, moda?: Jln.Moda | 'pilih') {
    const st = useStore.getState(), g = st.g!, m = menit ?? C.areas.find(x => x.id === ke)?.minutes ?? 10; if (g.place === ke || st.fade || this.lifting) return
    if (m < Jln.DEKAT && !moda) { this.travel(ke, m); return } const p = moda === 'pilih' ? null : moda ? Jln.pilihan(g, m).find(x => x.moda === moda && !x.halang) : Jln.utama(g, m); this.cancel(); this.phone(false); play('open')
    if (!p) { st.set({ panel: null, menu: null, jalan: { ke, menit: m, tahap: 'pilih', dari: g.place } }); return } const ojek = p.moda.startsWith('ngojek')
    st.set({ panel: null, menu: null, kartu: null, jalan: { ke, menit: m, tahap: ojek ? 'pesan' : 'naik', moda: p.moda, rupa: p.rupa, sopir: ojek ? Jln.sopirKe(g) : undefined, dari: g.place, lama: p.menit } }); if (!ojek) this.naik()
  }
  /** Aboard: the scenery starts to roll, and behind it the next place is put up. */
  naik() { const st = useStore.getState(), j = st.jalan; if (!j?.moda || st.fade) return; st.set({ jalan: { ...j, tahap: 'naik' } }); this.travel(j.ke, j.menit, j.moda, j.sopir) }
  travel(to: string, minutes?: number, moda?: Jln.Moda, sopir?: Jln.Sopir) { const st = useStore.getState(), a = C.areas.find(x => x.id === to) ?? { name: C.environments[to].name, minutes: 10 }, menit = minutes ?? a.minutes; if (!moda) play('open'); this.phone(false); st.set({ fade: a.name, panel: null }); setTimeout(() => { this.pendingSpawn = C.environments[to].spots.some(s => s.id === 'halte') ? 'halte' : 'door'; const fresh = st.g!.place !== to; Lhn.bertamu(null); st.mut(g => { g.atap = true; g.place = to; E.pass(g, (moda ? Jln.jalan(g, to, menit, moda, sopir) : null) ?? menit); delete g.atap; E.update(g) }); if (fresh) this.arrive(to); else st.set({ fade: null }) }, 420) }
  /** Lift the curtain only when the new place is really standing. */
  /** To a friend's plot. Nothing there belongs to the player, so only looking, using and watering are possible. */
  kunjungi(k: Lhn.Kunjungan) {
    const st = useStore.getState(); if (!st.g || st.fade || this.lifting) return; if (this.lahan.peg) this.lahan.lepas(true); this.cancel(); this.phone(false); play('open'); st.set({ fade: `Lahan ${k.name}`, panel: null, menu: null })
    setTimeout(() => { const sama = st.g!.place === 'lahan' && this.envId === 'lahan'; Lhn.bertamu(k); this.pendingSpawn = 'kegang'; st.mut(g => { const jauh = E.areaOf(g.place) !== 'gang'; g.place = 'lahan'; g.atap = true; E.pass(g, jauh ? 30 : 10); delete g.atap; E.update(g) }); if (!sama) { this.arrive('lahan'); return } this.pendingSpawn = null; this.lahan.ulang(); const q = this.env!.spots.find(s => s.id === 'kegang')!, p = this.player; p.path = []; p.steps = []; p.seated = null; p.pos.set(q.at[0] - 0.7, 0, q.at[1]); p.rot = 0; setTimeout(() => useStore.setState({ fade: null }), 320) }, 420)
  }
  private arrive(to: string, tries = 0) { if (this.envId === to && !this.loading) { setTimeout(() => useStore.setState({ fade: null }), 220); return } if (!this.loading) void this.sync(); if (tries > 400) { useStore.setState({ fade: null }); return } setTimeout(() => this.arrive(to, tries + 1), 80) }
  /** Where neighbours come from: a door, or the bus stop. */
  private wayIn() { return this.env.spots.find(x => x.exit) ?? this.env.spots.find(x => x.id === 'halte') ?? this.env.spots[0] }
  /** What the minimap needs, straight from the live scene. */
  dots() { return { place: this.envId, me: [this.player.pos.x, this.player.pos.z, this.player.rot] as const, people: [...this.npcs].filter(([, a]) => a.place === this.envId && a.c.group.visible).map(([id, a]) => [id, a.pos.x, a.pos.z] as const), goal: this.marker.visible ? ([this.marker.position.x, this.marker.position.z] as const) : null } }
  /** The person or thing within reach, nearest first. */
  near(): { kind: 'npc'; id: string } | { kind: 'pet'; id: string; name: string } | { kind: 'guest'; id: string; name: string } | { kind: 'spot'; spot: Spot } | null {
    if (!this.ready || !this.env || this.builder.on || this.lens.on) return null; const p = this.player.pos; if (this.lifting) return null; if (this.santai?.spot) return { kind: 'spot', spot: this.spot(this.santai.spot) }; const fl = this.fy(p.x, p.z), same = (x: number, z: number) => Math.abs(this.fy(x, z) - fl) < 1; let best: { d: number; r: NonNullable<ReturnType<Stage['near']>> } | null = null
    for (const [id, n] of this.npcs) { if (n.place !== this.envId || !n.c.group.visible || n.spot === 'leaving' || !same(n.pos.x, n.pos.z)) continue; const d = Math.hypot(n.pos.x - p.x, n.pos.z - p.z) - (n.spot?.startsWith('counter') ? 0.7 : 0); if (d < 1.45 && (!best || d < best.d)) best = { d, r: { kind: 'npc', id } } }
    if (this.shared) for (const q of this.crowd.list()) { if (!same(q.x, q.z)) continue; const d = Math.hypot(q.x - p.x, q.z - p.z) + 0.15; if (d < 1.35 && (!best || d < best.d)) best = { d, r: { kind: 'guest', id: q.id, name: q.name } } }
    for (const s of this.env.spots) { if ((s.seat && this.seatBy(s.seat)) || !same(...s.at)) continue; const d = Math.hypot(s.at[0] - p.x, s.at[1] - p.z) + 0.1; if (d < 1.05 && (!best || d < best.d)) best = { d, r: { kind: 'spot', spot: s } } }
    if (!best) { const q = this.pets.at(p.x, p.z, 1.15); if (q) return { kind: 'pet', id: q.id, name: q.name } }
    return best?.r ?? null
  }
  /** Walk up to a pet and turn to it. */
  toPet(id: string, then: () => void) { const q = this.pets.where(id), p = this.player; if (!q) { then(); return } this.pets.stay(id, 6); const d = Math.hypot(q.x - p.pos.x, q.z - p.pos.z); if (d > 0.95) { const f = nearestFree(this.grid, q.x + ((p.pos.x - q.x) / d) * 0.65, q.z + ((p.pos.z - q.z) / d) * 0.65); this.walkTo(f[0], f[1]) } else this.cancel(); p.steps.push(dt => this.face(p, Math.atan2(q.x - p.pos.x, q.z - p.pos.z))(dt), () => { then(); return true }) }
  /** Walk up to someone in the shared room and face them. */
  toGuest(id: string, then: () => void) { const p = this.player, q = this.crowd.where(id); if (!q) return; const dx = p.pos.x - q.x, dz = p.pos.z - q.z, d = Math.hypot(dx, dz) || 1; if (p.seated && d < 2.5) { then(); return } if (d > 1.15) { const f = nearestFree(this.grid, q.x + (dx / d) * 0.9, q.z + (dz / d) * 0.9); this.walkTo(f[0], f[1]) } else this.cancel(); p.steps.push(dt => { const o = this.crowd.where(id); return !o || this.face(p, Math.atan2(o.x - p.pos.x, o.z - p.pos.z))(dt) }, () => { then(); return true }) }
  petCheer(id: string, a: 'happy' | 'eat' = 'happy') { this.pets.cheer(id, a) }
  talkTo(id: string, open: () => void) {
    const n = this.npcs.get(id); if (!n) return; const p = this.player
    let at: P2; if (n.spot?.startsWith('counter')) at = [n.spot === 'counter' ? 1.0 : 1.55, -0.78]; else { const r = n.rot, d = 0.85, c: P2[] = [[n.pos.x + Math.sin(r) * d, n.pos.z + Math.cos(r) * d], [n.pos.x + Math.sin(r + 1.1) * d, n.pos.z + Math.cos(r + 1.1) * d], [n.pos.x + Math.sin(r - 1.1) * d, n.pos.z + Math.cos(r - 1.1) * d], [n.pos.x + Math.sin(r + 2.2) * d, n.pos.z + Math.cos(r + 2.2) * d], [n.pos.x + Math.sin(r - 2.2) * d, n.pos.z + Math.cos(r - 2.2) * d]]; const open = withPeople(this.grid, this.people(p, n).map(q => ({ ...q, r: 0.6 }))); at = c.find(q => isFree(open, ...q)) ?? c.find(q => isFree(this.grid, ...q)) ?? nearestFree(this.grid, n.pos.x, n.pos.z) }
    if (n.path.length) { n.path = []; n.steps = [] }
    this.walkTo(at[0], at[1]); p.steps.push(dt => { const ok = this.face(p, Math.atan2(n.pos.x - p.pos.x, n.pos.z - p.pos.z))(dt); if (!n.seated && !n.spot?.startsWith('counter')) this.face(n, Math.atan2(p.pos.x - n.pos.x, p.pos.z - n.pos.z))(dt); return ok }, () => { open(); return true })
  }
  // ------------------------------------------------------------ NPCs: schedule decides where, need for company decides greetings
  /** Their usual seat, another free one when the player has it, or standing beside the table when all are full. */
  private freeSpot(g: E.GameState, id: string) {
    const all = this.env.npcSpots!, sp = all[id], me = this.player.seated ?? this.player.aim, guests = this.shared ? this.crowd.list().filter(o => o.seated) : [], mine = (q: { x: number; z: number }) => (!!me && Math.hypot(me.x - q.x, me.z - q.z) < 0.4) || guests.some(o => Math.hypot(o.x - q.x, o.z - q.z) < 0.4); if (!sp.sit || !mine(sp)) return sp
    const due = new Set(C.npcs.map(n => E.npcAt(g, n.id)).filter(s => s.place === this.envId).map(s => s.spot)), alt = Object.entries(all).find(([k, q]) => q.sit && !due.has(k) && !mine(q) && !this.seatBy(q)); if (alt) return alt[1]
    const [x, z] = nearestFree(this.grid, ...(sp.at ?? [sp.x, sp.z])); return { ...sp, x, z, at: [x, z] as [number, number], sit: false }
  }
  /** A neighbour gets up when another player sits on that very seat. */
  private giveWay() { for (const o of this.crowd.list()) if (o.seated && !o.npc) for (const n of this.npcs.values()) if (n.place === this.envId && n.seated && !n.steps.length && Math.hypot(n.seated.x - o.x, n.seated.z - o.z) < 0.4) n.spot = 'pindah' }
  private placeNpcs(instant: boolean) {
    const g = useStore.getState().g; if (!g) return
    for (const def of C.npcs) {
      const s = E.npcAt(g, def.id); let a = this.npcs.get(def.id); const here = s.place === this.envId
      if (!here) { if (a?.place === this.envId && !instant && this.env) { if (a.spot === 'leaving') continue; const door = this.wayIn(); const act = a; act.spot = 'leaving'; act.aim = null; act.steps = act.seated ? this.standSteps(act) : []; act.steps.push(() => { act.path = this.route(act, door.at); act.speed = WALK; return true }, () => !act.path.length, () => { act.place = null; act.spot = null; act.c.group.visible = false; return true }) } else if (a) { a.place = null; a.spot = null; a.aim = null; a.c.group.visible = false } continue }
      if (!a) { a = actor(); this.npcs.set(def.id, a); this.scene.add(a.c.group); void a.c.setLook(def.look) }
      if (a.place === this.envId && a.spot === s.spot && !instant) continue
      const act = a; act.aim = null; const sp = this.freeSpot(g, s.spot!), fresh = instant || act.place !== this.envId; const anim = s.act === 'phone' ? 'phone' : s.act === 'work' ? 'seatedIdle' : s.act === 'item' ? HOLD_CLIP(def.look.hand) : 'idle'
      act.c.group.visible = true; act.place = this.envId; act.spot = s.spot!; act.path = []; act.aim = sp.sit ? { x: sp.x, z: sp.z } : null; const settle: Step = () => { act.idle = sp.sit ? 'seatedIdle' : anim; act.c.hold(!sp.sit && s.act === 'phone' ? this.held.phone?.clone() ?? null : null); void act.c.equip(!sp.sit && s.act === 'item' ? def.look.hand : undefined); act.c.play(act.idle, 0.22, TEMPO[def.vibe ?? 'tenang']); act.next = 6 + Math.random() * 10; return true }
      if (fresh && instant) { act.seated = null; act.steps = []; if (sp.sit) act.steps.push(...this.sitSteps(act, { x: sp.x, z: sp.z, r: sp.r, pull: 0 }, true)); else { act.pos.set(sp.x, 0, sp.z); act.rot = rad(sp.r) } act.steps.push(settle) }
      else {
        if (fresh) { const door = this.wayIn(); act.pos.set(door.at[0], 0, door.at[1]); act.seated = null; act.steps = [] } else act.steps = act.seated ? this.standSteps(act) : []
        act.c.hold(null); const at = sp.at ?? [sp.x, sp.z]; act.steps.push(() => { act.speed = WALK; act.path = this.route(act, at); return true }, () => !act.path.length, ...(sp.sit ? this.sitSteps(act, { x: sp.x, z: sp.z, r: sp.r, pull: 0 }) : [this.slide(act, sp.x, sp.z, 1), this.face(act, rad(sp.r))]), settle)
      }
    }
  }
  // ------------------------------------------------------------ picking
  pick(ray: THREE.Ray): { kind: 'npc'; id: string } | { kind: 'pet'; id: string } | { kind: 'guest'; id: string } | { kind: 'spot'; spot: Spot } | { kind: 'ground'; x: number; z: number } | null {
    let best: { d: number; r: NonNullable<ReturnType<Stage['pick']>> } | null = null; const hit = new V(), b = new THREE.Box3()
    const test = (d: number, r: NonNullable<ReturnType<Stage['pick']>>) => { if (!best || d < best.d) best = { d, r } }
    for (const [id, a] of this.npcs) { if (a.place !== this.envId) continue; const y0 = this.fy(a.pos.x, a.pos.z), h = y0 + (a.seated ? 1.35 : 1.62); b.min.set(a.pos.x - 0.3, y0, a.pos.z - 0.3); b.max.set(a.pos.x + 0.3, h, a.pos.z + 0.3); if (ray.intersectBox(b, hit)) test(hit.distanceTo(ray.origin) - 0.35, { kind: 'npc', id }) }
    if (this.shared) for (const q of this.crowd.list()) { const y0 = this.fy(q.x, q.z); b.min.set(q.x - 0.3, y0, q.z - 0.3); b.max.set(q.x + 0.3, y0 + (q.seated ? 1.35 : 1.62), q.z + 0.3); if (ray.intersectBox(b, hit)) test(hit.distanceTo(ray.origin) - 0.35, { kind: 'guest', id: q.id }) }
    for (const q of this.pets.mine()) { b.min.set(q.x - 0.26, q.y, q.z - 0.26); b.max.set(q.x + 0.26, q.y + 0.7, q.z + 0.26); if (ray.intersectBox(b, hit)) test(hit.distanceTo(ray.origin) - 0.4, { kind: 'pet', id: q.id }) }
    for (const s of this.env.spots) { const [x, y, z, w, h, d] = s.hit; b.min.set(x - w / 2, y - h / 2, z - d / 2); b.max.set(x + w / 2, y + h / 2, z + d / 2); if (ray.intersectBox(b, hit)) test(hit.distanceTo(ray.origin), { kind: 'spot', spot: s }) }
    if (best) return (best as { r: NonNullable<ReturnType<Stage['pick']>> }).r
    const up = this.env.up; if (up && ray.direction.y < -0.01) { const t = (up.y - ray.origin.y) / ray.direction.y, x = ray.origin.x + ray.direction.x * t, z = ray.origin.z + ray.direction.z * t; if (z < up.z && Math.abs(x) < this.env.size[0] / 2 + 1 && z > -this.env.size[1] / 2 - 1) return { kind: 'ground', x, z } }
    if (ray.direction.y < -0.01) { const t = -ray.origin.y / ray.direction.y, x = ray.origin.x + ray.direction.x * t, z0 = ray.origin.z + ray.direction.z * t, z = up ? Math.max(z0, up.z + 0.6) : z0, [W, D] = this.env.size; if (Math.abs(x) < W / 2 + 1 && Math.abs(z) < D / 2 + 1) return { kind: 'ground', x, z } }
    return null
  }
  ping(x: number, z: number) { this.ring.position.set(x, 0.03 + this.fy(x, z), z); (this.ring.material as THREE.MeshBasicMaterial).opacity = 0.9; this.ring.scale.setScalar(0.6) }
  // ------------------------------------------------------------ two floors: escalators, the lift, and shoppers passing through
  /** Carried along by an escalator. True while it does the walking. */
  private ride(a: Actor, dt: number): boolean {
    const l = this.env.up && !a.seated ? laneAt(this.env, a.pos.x, a.pos.z) : null; if (!l) return false
    a.pos.z += l.dir * 0.95 * dt; a.pos.x += (l.x - a.pos.x) * Math.min(1, dt * 5); if (!a.path.length) return false
    while (a.path.length && Math.abs(a.path[0][0] - l.x) < l.w / 2 + 0.1 && a.path[0][1] < l.from + 0.1 && a.path[0][1] > l.to - 0.1) a.path.shift()
    a.rot += wrap((l.dir < 0 ? Math.PI : 0) - a.rot) * Math.min(1, dt * 7); a.c.play('idle', 0.2); return true
  }
  /** Up on the stage in the hall for a short number. */
  perform(done: () => void) { const p = this.player, q = this.env.placements.find(x => x.prop === 'stage_event'); if (!q) { done(); return } const back: P2 = [p.pos.x, p.pos.z]; p.steps.push(() => { p.pos.set(q.x, 0.36, q.z + 0.1); p.rot = 0; p.c.play('present', 0.2); p.mood = 'happy'; play('open'); return true }, this.wait(2.2), () => { p.c.play('talk'); return true }, this.wait(1.8), () => { p.c.play('cheer'); play('good'); return true }, this.wait(1.8), () => { p.pos.set(back[0], 0, back[1]); p.mood = 'neutral'; p.c.play('idle', 0); done(); return true }) }
  /** Step into the cabin, travel, step out on the other floor. */
  useLift(s: Spot, done?: () => void) {
    const up = this.env.up!, down = s.id === 'lift1', out = this.spot(down ? 'lift2' : 'lift1'), cab = this.world!.lift!, [x, z] = up.lift; if (this.lifting) return
    this.useSpot(s, () => {
      const p = this.player, from = down ? 0 : up.y, to = up.y - from; this.lifting = true; let t = 0; play('pick')
      p.steps.push(dt => { const q = from - cab.position.y; cab.position.y += Math.sign(q) * Math.min(Math.abs(q), dt * 4); return Math.abs(q) < 0.01 }, () => { play('pintu'); return true }, dt => { this.held3 = from; return this.slide(p, x, z, 1.3)(dt) }, this.face(p, down ? Math.PI : 0), () => { p.c.play('idle', 0.2); play('tutup'); return true }, this.wait(0.35),
        dt => { t = Math.min(1, t + dt / LIFT.time); const k = t * t * (3 - 2 * t); this.held3 = cab.position.y = from + (to - from) * k; return t >= 1 }, () => { play('good'); return true }, this.wait(0.2), dt => this.slide(p, out.at[0], out.at[1], 1.3)(dt), () => { this.held3 = null; this.lifting = false; p.c.play('idle', 0.2); done?.(); return true })
    })
  }
  private lifting = false; /** Floor height while in the lift, instead of the one on the plan. */ held3: number | null = null
  private guests: Actor[] = []; private rombong = ''
  private penjual: Actor[] = []; private lapak = ''
  /** The people behind the market tables. They go home when it closes. */
  private sellers(dt: number) {
    const l = Object.entries(this.env.npcSpots ?? {}).filter(([k]) => /^[sw]\d/.test(k)).sort(([a], [b]) => a.localeCompare(b)).map(([k, q]) => ({ ...q, tetap: k[0] === 'w' })), key = l.length ? this.envId + l.length : ''; if (key !== this.lapak) { this.lapak = key; for (const a of this.penjual) { a.c.dispose(); a.c.group.removeFromParent() } this.penjual = l.map((q, i) => { const a = actor(); a.pos.set(q.x, 0, q.z); a.rot = rad(q.r); a.next = 2 + i * 1.6; a.spot = q.tetap ? 'tetap' : null; if (this.envId === 'skatepark') { void a.c.setLook({ ...C.looks.Reza, topColor: '#6fa3cf' } as Parameters<Character['setLook']>[0]); this.scene.add(a.c.group); return a } if (this.envId === 'pasar') { void a.c.setLook({ ...C.looks[['Ayu', 'Pak Toni', 'kos_melati', 'Hasan', 'lilis'][i % 5]], ...[{ topColor: '#8fb97a', hijabColor: '#5f8a5a' }, { topColor: '#7fa6d6' }, { topColor: '#f2c96a' }, { topColor: '#d98a72' }, { topColor: '#f0a0ac' }][i % 5] } as Parameters<Character['setLook']>[0]); this.scene.add(a.c.group); return a } if (isKafe(this.envId)) { if (q.sit) { a.seated = { x: q.x, z: q.z, r: q.r, pull: 0 }; a.idle = i === 1 ? 'typing' : 'seatedIdle' } void a.c.setLook(C.looks[TAMU[this.envId][i]] as Parameters<Character['setLook']>[0]); a.c.play(a.idle, 0); this.scene.add(a.c.group); return a } const n = q.tetap ? i - l.findIndex(x => x.tetap) : i; void a.c.setLook({ ...C.looks[(q.tetap ? ['lilis', 'Fajar', 'Bu Meri'] : ['kos_melati', 'Ayu', 'Pak Toni', 'Ayu'])[n]], ...(q.tetap ? [{ topColor: '#e58f8a' }, { topColor: '#8fc3b4' }, { topColor: '#f6cf78' }] : [{ topColor: '#e8c9a0' }, { hijabColor: '#8f7ab0', topColor: '#d9c8ea' }, { topColor: '#7fae8a' }, { hijabColor: '#c9705f', topColor: '#f3dcc0' }])[n] } as Parameters<Character['setLook']>[0]); this.scene.add(a.c.group); return a }) }
    const h = E.hour(this.g.minutes), buka = this.envId === 'pasar' ? h >= 5 && h < 18 : h >= 15 && h < 21; for (const a of this.penjual) { const on = buka || a.spot === 'tetap'; a.c.group.visible = on; if (!on) continue; if (a.seated) { if (a.c.ready && a.c.current !== a.idle) a.c.play(a.idle, 0); a.c.group.visible = !this.mata || Math.hypot(a.pos.x - this.player.pos.x, a.pos.z - this.player.pos.z) > 0.9 } else if (!a.steps.length && (a.next -= dt) < 0) { a.next = 5 + Math.random() * 7; const clip = ['wave', 'talk', 'interact', 'happy'][Math.floor(Math.random() * 4)]; a.steps.push(() => { a.c.play(clip); return true }, this.wait(2), () => { a.c.play('idle', 0.3); return true }) } this.drive(a, dt) }
  }
  private shoppers(dt: number) {
    const spots = Object.entries(this.env.npcSpots ?? {}).filter(([k]) => /^v\d/.test(k)).map(([, q]) => q), ramai = this.envId === 'mall' ? 7 : useAcara.getState().list.some(x => x.tempat === this.envId && jalan(x)) ? 8 : 4; const hari = E.day(this.g.minutes), kunciR = this.envId + ramai; if (this.rombong !== kunciR) { this.rombong = kunciR; for (const a of this.guests) { a.c.dispose(); a.c.group.removeFromParent() } this.guests = [] } if (!spots.length) { if (this.guests.length) { for (const a of this.guests) { a.c.dispose(); a.c.group.removeFromParent() } this.guests = [] } return }
    if (!this.guests.length) for (const [i, k] of ['Dimas', 'Putri', 'Gita', 'Hasan', 'Intan', 'Reza', 'Fajar', 'Ayu'].slice(0, Math.min(ramai, this.low ? 3 : 8)).entries()) { const a = actor(), q = spots[(i * 5 + 1) % spots.length]; a.pos.set(q.x, 0, q.z); a.rot = rad(q.r); a.next = 1 + i * 1.7; void a.c.setLook(harian(C.looks[k] as Look, hari * 7 + i)); this.scene.add(a.c.group); this.guests.push(a) }
    for (const [i, a] of this.guests.entries()) { a.c.group.visible = !(this.g.weather === 'lebat' && !this.env.indoor && i % 2); if (!a.path.length && !a.steps.length && (a.next -= dt) < 0) { a.next = 4 + Math.random() * 9; if (Math.random() < 0.3) { const clip = ['phone', 'talk', 'cheer', 'interact'][Math.floor(Math.random() * 4)]; a.steps.push(() => { a.c.play(clip); return true }, this.wait(2.6), () => { a.c.play('idle', 0.3); return true }) } else { const q = spots[Math.floor(Math.random() * spots.length)]; if (!this.guests.some(o => o !== a && Math.hypot(o.pos.x - q.x, o.pos.z - q.z) < 0.7)) { a.speed = 1.05 + Math.random() * 0.35; a.path = this.route(a, [q.x, q.z]) } } } this.drive(a, dt) }
  }
  // ------------------------------------------------------------ dressed for the day
  private topi = ''; private pakai: THREE.Object3D[] = []
  /** Some neighbours wear something festive. Never over a hat, a hijab or headphones, and never on the player. */
  private hatHour() {
    const t = suasana().tema ?? '', who = [...this.npcs].filter(([, n]) => n.c.group.visible && n.place === this.envId && n.c.ready).map(([k, n]) => [k, n] as const), key = t + '|' + who.map(w => w[0]).join(); if (key === this.topi) return; this.topi = key; for (const o of this.pakai) o.removeFromParent(); this.pakai = []; if (t !== 'natal' && t !== 'tahunbaru') return
    void Promise.all([import('./town/luar'), import('./town/kit')]).then(([{ TOPI }, { bake }]) => { if (this.topi !== key) return; const g = (this.hats[t] ??= bake(TOPI[t])); for (const [id, n] of who) { const l = n.c.look; if (l.hat || l.hijab || l.acc === 'headphones' || (id.charCodeAt(0) + id.length) % 3 === 0) continue; const m = new THREE.Mesh(g, matte); m.position.set(0.04, 0.555, -0.02); m.rotation.z = -0.12; n.c.attach(m, 'head'); this.pakai.push(m) } })
  }
  private hats: Record<string, THREE.BufferGeometry> = {}
  // ------------------------------------------------------------ personal space
  /** Everyone standing or sitting here, without the ones named. */
  private people(...not: Actor[]) { const out: { x: number; z: number; r: number }[] = []; for (const a of [this.player, ...[...this.npcs.values()].filter(n => n.place === this.envId), ...this.guests]) if (!not.includes(a) && !a.path.length) out.push({ x: a.pos.x, z: a.pos.z, r: a.seated ? 0.4 : 0.6 }); if (this.shared) for (const b of this.crowd.list()) out.push({ x: b.x, z: b.z, r: b.seated ? 0.4 : 0.6 }); return out }
  /** A way there that goes around people, or straight through the plan when they fill the only passage. */
  private route(a: Actor, to: P2): P2[] { const from: P2 = [a.pos.x, a.pos.z], fl = this.fy(...to), g = withPeople(this.grid, this.people(a).filter(q => Math.abs(this.fy(q.x, q.z) - fl) < 1 || !this.env.up)), p = findPath(g, from, to), e = p[p.length - 1]; return e && Math.hypot(e[0] - to[0], e[1] - to[1]) < 0.8 ? p : findPath(this.grid, from, to) }
  private apart(dt: number) {
    const all: Body[] = [], back: ((b: Body) => void)[] = [], add = (b: Body, f: (b: Body) => void) => { all.push(b); back.push(f) }
    const one = (a: Actor, stay = false) => { const p = a.pos; if (p.y > 0.05 || (this.env.up && laneAt(this.env, p.x, p.z)) || (a.aim && !a.seated && !a.path.length)) return; const fixed = stay || !!a.seated, walk = a.path.length > 0 || ['walk', 'run'].includes(a.c.current); add({ x: p.x, z: p.z, r: a.seated ? 0.22 : 0.38, head: walk && !fixed ? a.rot : null, fixed, floor: this.fy(p.x, p.z), jam: a.jam }, b => { a.jam = b.jam; if (!fixed) { p.x = b.x; p.z = b.z; a.c.group.position.x = b.x; a.c.group.position.z = b.z } }) }
    const me = this.player; if (!this.lifting && !this.santai && me.idle !== 'sleep' && me.idle !== 'scroll') one(me)
    for (const n of this.npcs.values()) if (n.place === this.envId) one(n, !!n.spot?.startsWith('counter') && !n.path.length)
    for (const a of this.guests) one(a); for (const a of this.tim.orang) if (a.c.group.visible) one(a, true); for (const a of this.penjual) if (a.c.group.visible) one(a, true)
    if (this.shared) for (const b of this.crowd.bodies()) { if (this.env.up && laneAt(this.env, b.x, b.z)) continue; const sit = !['idle', 'walk', 'run', 'phone'].includes(b.p.a); add({ x: b.x, z: b.z, r: sit ? 0.22 : 0.38, head: !sit && ['walk', 'run'].includes(b.c.current) ? b.r : null, fixed: sit, floor: this.fy(b.x, b.z), jam: b.jam }, q => { b.jam = q.jam; if (!sit) { b.x = q.x; b.z = q.z; b.c.group.position.x = q.x; b.c.group.position.z = q.z } }) }
    spread(all, (x, z) => isFree(this.grid, x, z), dt); all.forEach((b, i) => back[i](b)); this.pets.dodge(dt, all, this.grid)
    // still held up after a moment: stop when close enough, otherwise look for another way around
    for (const a of [me, ...this.npcs.values(), ...this.guests]) if (a.path.length && (a.jam ?? 0) > 0.45) { const e = a.path[a.path.length - 1]; a.jam = 0; a.path = Math.hypot(e[0] - a.pos.x, e[1] - a.pos.z) < 0.8 ? [] : this.route(a, e); if (!a.path.length) a.c.play('idle', 0.18) }
  }
  /** During a conversation, whoever stands between the camera and the two speakers is not drawn. */
  private clearView(camera: THREE.Camera) {
    if (this.film || this.mata) return; const st = useStore.getState(), id = st.talk?.npc ?? null, n = id ? this.npcs.get(id) : undefined, on = !!n && n.place === this.envId, c = camera.position, l = this.cam.look, dx = l.x - c.x, dz = l.z - c.z, d = Math.hypot(dx, dz) || 1
    const show = (x: number, z: number) => { if (!on) return true; const t = ((x - c.x) * dx + (z - c.z) * dz) / d, s = Math.abs((x - c.x) * dz - (z - c.z) * dx) / d; return t < -0.4 || t > d - 0.25 || s > 0.55 + t * 0.32 }
    for (const [k, a] of this.npcs) if (a.place === this.envId) a.c.group.visible = k === id || show(a.pos.x, a.pos.z); for (const a of this.guests) a.c.group.visible = show(a.pos.x, a.pos.z); for (const b of this.crowd.bodies()) b.c.group.visible = show(b.x, b.z)
  }
  private papanMeja = new WeakMap<object, number>()
  /** How high the table in front of this seat is, or 0 when there is none. */
  private tinggiMeja(s: { x: number; z: number; r: number }) {
    let y = this.papanMeja.get(s); if (y !== undefined) return y; y = 0; const r = rad(s.r), x = s.x + Math.sin(r) * 0.36, z = s.z + Math.cos(r) * 0.36
    for (const p of this.env.placements) { const b = PROPS[p.prop ?? '']; if (!b || p.wall || /chair|stool|sofa|bench|rug/.test(p.prop!)) continue; const a = rad(p.r), dx = x - p.x, dz = z - p.z, lx = dx * Math.cos(a) - dz * Math.sin(a), lz = dx * Math.sin(a) + dz * Math.cos(a), naik = (p.y ?? 0) - this.fy(s.x, s.z), top = naik + b[4]; if (lx > b[0] && lx < b[3] && lz > b[2] && lz < b[5] && top > 0.42 && top < 0.72 && Math.abs(naik) < 0.05) y = Math.max(y, top) }
    this.papanMeja.set(s, y); return y
  }
  /** Sitting at a table: hands rest on top of it instead of passing underneath. */
  private diMeja(a: Actor): [THREE.Vector3, THREE.Vector3] | null {
    const y = a.seated && a.c.current === 'seatedIdle' ? this.tinggiMeja(a.seated) : 0; if (!y) return null
    const fx = Math.sin(a.rot), fz = Math.cos(a.rot), at = (side: number, f: number) => new V(a.pos.x + fx * f + fz * side, y + 0.066 + this.fy(a.pos.x, a.pos.z), a.pos.z + fz * f - fx * side); return [at(0.115, 0.29), at(-0.115, 0.275)]
  }
  // ------------------------------------------------------------ per frame
  /** What the office team needs of the walking and sitting above. */
  rute(a: Actor, to: P2) { return this.route(a, to) } duduki(a: Actor, s: { x: number; z: number; r: number; pull: number }) { return this.sitSteps(a, s) } berdiri(a: Actor) { return this.standSteps(a) } hadap(a: Actor, r: number) { return this.face(a, r) } tunggu(s: number) { return this.wait(s) } geser(a: Actor, x: number, z: number) { return this.slide(a, x, z, 1.1) } /** Straight by the floor plan: nobody in the office can be in the way for good. */ lurus(a: Actor, to: P2) { return findPath(this.grid, [a.pos.x, a.pos.z], to) } gerakkan(a: Actor, dt: number) { this.drive(a, dt) }
  private drive(a: Actor, dt: number) {
    if (a.steps.length) { if (a.steps[0](dt)) a.steps.shift() }
    if (this.ride(a, dt)) { /* the steps do the work */ } else if (a.path.length) {
      const [x, z] = a.path[0], dx = x - a.pos.x, dz = z - a.pos.z, d = Math.hypot(dx, dz), to = Math.atan2(dx, dz), off = Math.abs(wrap(to - a.rot)); a.rot += wrap(to - a.rot) * Math.min(1, dt * 11)
      const sp = a.speed * (off > 1.2 ? 0.25 : 1), k = Math.min(d, sp * dt); if (d > 1e-4) { a.pos.x += (dx / d) * k; a.pos.z += (dz / d) * k } if (d - k < 0.03) { a.path.shift(); if (!a.path.length) { a.c.play(a.idle === 'seatedIdle' || a.idle === 'typing' ? 'idle' : a.idle, 0.18) } }
      if (a.path.length) a.c.play(a.speed > 2 ? 'run' : 'walk', 0.16, a.speed > 2 ? a.speed / 2.15 : a.speed / 1.0)
    }
    a.c.group.position.copy(a.pos); a.c.group.position.y += a === this.player && this.held3 !== null ? this.held3 : this.fy(a.pos.x, a.pos.z); a.c.group.rotation.y = a.rot; a.c.mood = a.mood; if (a !== this.player) a.c.handTargets = this.diMeja(a); this.teduh(a, dt)
    // people out of view, or far off, do not need every frame: they catch up with one longer step
    if (a !== this.player) { const jarak = a.pos.distanceTo(this.player.pos), luar = !this.terlihat(a.pos); a.utang = (a.utang ?? 0) + dt; if (a.utang < (luar ? 0.3 : this.hemat > 0 && jarak > 4 ? 0.05 : jarak > 7 ? 0.03 : 0)) return; dt = Math.min(a.utang, 0.35); a.utang = 0 }
    a.c.update(dt)
  }
  /** Rain outside: umbrellas go up, for the player who owns one and for the neighbours. */
  private teduh(a: Actor, dt: number) { const g = this.g, me = a === this.player, on = !this.env.indoor && Cu.hujan(g) && !a.seated && !(me && (this.santai || this.hp || this.lahan.peg || !Cu.berpayung(g))) && /^(idle|walk|run|phone|talk|listen|wave|turn|exhausted)$/.test(a.c.current); this.payung.pakai(a.c, on, me ? g.gear?.punya.payung ?? '' : (this.nomor.get(a) ?? (this.nomor.set(a, this.nomor.size + 1), this.nomor.size)), dt) }
  private nomor = new Map<Actor, number>()
  private focus(out: THREE.Vector3, k: number) {
    if (this.builder.on) { out.lerp(new V(0, 0.35, 0), k); return }
    const e = this.env, p = this.player.pos, st = useStore.getState(), t = new V(); if (e.indoor) { t.fromArray(e.camera.target); const tall = vw() < vh(); const near = st.panel === 'phone'; t.x += p.x * (near ? 0.95 : tall ? 0.85 : e.size[0] > 8 ? 0.8 : 0.35); t.z += p.z * (near ? 0.8 : tall ? 0.7 : e.size[0] > 8 ? 0.6 : 0.3) } else t.set(p.x, 0.75, p.z); const fl = this.held3 ?? this.fy(p.x, p.z); if (e.up) t.set(p.x * 0.94, 0.75 + fl, Math.min(p.z, e.size[1] / 2 - 4))
    const n = st.talk?.npc ? this.npcs.get(st.talk.npc) : null; if (n && n.place === this.envId) t.set((p.x + n.pos.x) / 2, 0.55 + fl, (p.z + n.pos.z) / 2); out.lerp(t, k)
  }
  /** The least a frame needs when something in `update` went wrong: people stand where they are, in the light, in view. */
  /** 0 full, 1 shadows refreshed less often, 2 no shadows and fewer passers-by. */ hemat = 0
  /** Plain round shadows under everyone's feet, for when the real ones are off. */
  private tapak = (() => { const m = new THREE.InstancedMesh(new THREE.CircleGeometry(0.3, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#3d2c20', transparent: true, opacity: 0.3, depthWrite: false }), 40); m.frustumCulled = false; m.visible = false; m.count = 0; return m })()
  private jejak() { const on = this.hemat > 1; this.tapak.visible = on; if (!on) return; if (!this.tapak.parent) this.scene.add(this.tapak); const m = new THREE.Matrix4(); let n = 0; const satu = (x: number, y: number, z: number) => { if (n < 40) this.tapak.setMatrixAt(n++, m.makeTranslation(x, y + 0.035, z)) }; for (const a of [this.player, ...this.npcs.values(), ...this.guests]) if (a.c.group.visible && (a === this.player || a.place === this.envId || this.guests.includes(a))) satu(a.pos.x, this.fy(a.pos.x, a.pos.z), a.pos.z); for (const b of this.crowd.bodies()) if (b.c.group.visible) satu(b.x, this.fy(b.x, b.z), b.z); this.tapak.count = n; this.tapak.instanceMatrix.needsUpdate = true }
  private bidang = new THREE.Frustum(); private bola = new THREE.Sphere(new V(), 1.5)
  private terlihat(p: THREE.Vector3) { this.bola.center.set(p.x, p.y + 0.9, p.z); return this.bidang.intersectsSphere(this.bola) }
  darurat(dt: number, camera: THREE.PerspectiveCamera) { if (!this.ready || !this.world || !this.g) return; try { for (const a of [this.player, ...this.npcs.values()]) { a.c.group.position.set(a.pos.x, this.fy(a.pos.x, a.pos.z), a.pos.z); a.c.update(dt) } this.light(this.g); this.camera(dt, camera) } catch { /* the next frame tries again */ } }
  update(dt: number, camera: THREE.PerspectiveCamera) {
    if (!this.ready || !this.world) return; const st = useStore.getState(), g = st.g; if (!g) return; this.t += dt; this.low = this.hemat > 1; this.bidang.setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); this.world.live?.(dt); this.shoppers(dt); this.sellers(dt); this.tim.update(dt); const p = this.player; if (p.aim && !p.steps.length && !p.seated) p.aim = null
    // keyboard: camera-relative
    const kx = this.pad.x + (this.keys.has('d') || this.keys.has('arrowright') ? 1 : 0) - (this.keys.has('a') || this.keys.has('arrowleft') ? 1 : 0), kz = this.pad.z + (this.keys.has('s') || this.keys.has('arrowdown') ? 1 : 0) - (this.keys.has('w') || this.keys.has('arrowup') ? 1 : 0)
    const meluncur = this.roda.update(dt, kx, kz, busy(st)); if (meluncur) this.stepT = 0; else if ((kx || kz) && (!busy(st) || (this.film && st.panel === 'sinema')) && !this.lifting) {
      if (this.bebas) this.tatapLangit(false); const kaki = this.lahan.peg?.grid ?? this.grid
      if (this.lahan.peg?.cara === 'dorong') { const y = this.cam.yaw, dx = kx * Math.cos(y) + kz * Math.sin(y), dz = -kx * Math.sin(y) + kz * Math.cos(y), l = Math.hypot(dx, dz); this.lahan.geser(dx / l, dz / l, dt); this.stepT = 0.12 }
      else if (p.seated) { if (!p.steps.length) p.steps.push(...this.standSteps(p)) }
      else if (!p.steps.length || p.path.length) { this.cancel(); if (st.menu) st.set({ menu: null }); const y = this.cam.yaw, dx = kx * Math.cos(y) + kz * Math.sin(y), dz = -kx * Math.sin(y) + kz * Math.cos(y), l = Math.hypot(dx, dz), run = !this.lahan.peg && (this.keys.has('shift') || Math.hypot(this.pad.x, this.pad.z) > 0.88), sp = (run ? RUN : 1.7) * dt; p.rot += wrap(Math.atan2(dx, dz) - p.rot) * Math.min(1, dt * 12); const nx = p.pos.x + (dx / l) * sp, nz = p.pos.z + (dz / l) * sp; if (isFree(kaki, nx, nz)) { p.pos.x = nx; p.pos.z = nz } else if (isFree(kaki, nx, p.pos.z)) p.pos.x = nx; else if (isFree(kaki, p.pos.x, nz)) p.pos.z = nz; p.c.play(run ? 'run' : 'walk', 0.15, run ? 1.25 : 1.6); this.stepT = 0.12 }
    } else if (this.stepT > 0) { this.stepT -= dt; if (this.stepT <= 0 && !p.path.length && !p.steps.length) p.c.play(p.idle) }
    if (!meluncur && !p.steps.length && !p.path.length && !p.seated && !st.talk && !this.santai && this.stepT <= 0 && p.idle !== 'scroll' && p.idle !== 'sleep') { p.idle = st.panel === 'phone' ? 'phone' : g.needs.energy < 18 ? 'exhausted' : 'idle'; if (p.c.current !== p.idle) p.c.play(p.idle, 0.3); p.mood = g.needs.energy < 22 ? 'sleepy' : g.needs.mood < 22 ? 'sad' : 'neutral' }
    // hands stay on the keyboard whatever the desk or body
    if (p.idle === 'typing' && p.seated && p.c.current === 'typing' && !p.steps.length) { const w = Math.sin(this.t * 13) * 0.006, v = Math.sin(this.t * 13 + 2.2) * 0.006, s = p.seated, r = rad(s.r), fx = Math.sin(r) * 0.29, fz = Math.cos(r) * 0.29, sx = Math.cos(r) * 0.095, sz = -Math.sin(r) * 0.095; p.c.handTargets = [new V(s.x + fx + sx, 0.63 + w, s.z + fz + sz), new V(s.x + fx - sx, 0.63 + v, s.z + fz - sz)] } else p.c.handTargets = this.diMeja(p)
    this.lahan.update(dt); if (meluncur) this.roda.pose(dt); else this.drive(p, dt); if ((p.c.current === 'walk' || p.c.current === 'run') && (this.tread -= dt) <= 0) { const run = p.c.current === 'run', path = (this.env.paths ?? []).some(([a, b, c, d, w]) => { const l = Math.hypot(c - a, d - b) || 1, k = Math.max(0, Math.min(1, ((p.pos.x - a) * (c - a) + (p.pos.z - b) * (d - b)) / (l * l))); return Math.hypot(p.pos.x - a - (c - a) * k, p.pos.z - b - (d - b) * k) < w / 2 }); this.tread = run ? 0.27 : 0.4; footstep(this.env.indoor ? 'lantai' : this.env.ground || path ? 'tanah' : 'rumput', run) }
    langkah(dt, p.pos.x, p.pos.z, g.place); this.pets.update(dt, g, this.envId, this.grid, this.env, p.pos, p.rot); this.placeNpcs(false)
    this.boards.update(p.pos.x, p.pos.z); const hall = this.shared; if (hall) this.crowd.jaring = (x, z) => this.env.spots.find(q => q.lie && q.actions.includes('baring') && Math.hypot(q.lie.x - x, q.lie.z - z) < 0.6)?.lie?.y ?? 0; this.crowd.update(dt, hall, this.envId === 'bersama', this.grid, p.pos, (x, z) => this.fy(x, z)); if (hall) { this.giveWay(); move(p.pos.x, p.pos.z, wrap(p.rot), this.santai?.kind ?? (p.seated ? 'seatedIdle' : st.panel === 'phone' ? 'phone' : 'idle')); p.c.talking = Date.now() - (useRoom.getState().said.me?.at ?? 0) < 1200 }
    for (const [id, n] of this.npcs) {
      if (n.place !== this.envId) continue; const near = Math.hypot(n.pos.x - p.pos.x, n.pos.z - p.pos.z) < 2.2, on = st.talk?.npc === id
      n.c.lookAt = near || on ? new V(p.pos.x, 1.2 + this.fy(p.pos.x, p.pos.z), p.pos.z) : null
      if (on) { const node = st.talk!.tree.nodes[st.talk!.node], me = node.by === id; n.c.talking = me && speaking.on; n.mood = me ? (node.mood as Mood) ?? 'neutral' : 'neutral'; if (!n.seated && !n.steps.length) n.c.play(me ? node.anim ?? (node.mood === 'happy' ? 'talk' : 'talk') : 'listen'); p.c.talking = node.by === 'player' && speaking.on; p.c.lookAt = new V(n.pos.x, 1.2 + this.fy(n.pos.x, n.pos.z), n.pos.z); if (!p.seated && !p.steps.length) p.c.play(me ? 'listen' : 'talk') }
      else { n.c.talking = false; if (n.mood !== 'neutral') n.mood = 'neutral'; if (!n.steps.length && !n.path.length && ['talk', 'listen', 'happy', 'wave'].includes(n.c.current)) n.c.play(n.idle); if (near && g.npcs[id].met && /^(idle|hold|work|phone)$/.test(n.idle) && !n.steps.length && !n.path.length && !(n as { waved?: number }).waved) { (n as { waved?: number }).waved = 1; n.steps.push(() => { n.c.play('wave'); return true }, this.wait(1.5), () => { n.c.play(n.idle); return true }) } if (!near && Math.hypot(n.pos.x - p.pos.x, n.pos.z - p.pos.z) > 5) (n as { waved?: number }).waved = 0 }
      if (!on && n.idle === 'idle' && !n.steps.length && !n.path.length && (n.next -= dt) < 0) { const h = HABIT[C.npcs.find(d => d.id === id)?.vibe ?? 'tenang'], [clip, s] = h[Math.floor(Math.random() * h.length)]; n.next = 9 + Math.random() * 12; n.steps.push(() => { n.c.play(clip); return true }, this.wait(s), () => { n.c.play(n.idle); return true }) }
      this.drive(n, dt)
    }
    this.apart(dt); this.hatHour()
    if (!st.talk) { if (!this.shared) p.c.talking = false; if (!meluncur) p.c.lookAt = null; if (['listen', 'talk'].includes(p.c.current) && !p.steps.length) p.c.play(p.idle) }
    if (this.world.chair) { const c = (this.env as ReturnType<typeof R.env>).chair, a = rad(g.room.at.desk.r), fx = Math.sin(a), fz = Math.cos(a), k = p.seated?.pull ? 0.02 : this.chairPull * 0.28; if (c) this.world.chair.position.set((p.seated?.pull ? p.pos.x : c.x) + fx * k, 0, (p.seated?.pull ? p.pos.z : c.z) + fz * k) }
    this.builder.update(dt)
    this.world.cat?.update(dt, 0); if (this.world.fruit) this.world.fruit.visible = E.mangoReady(g)
    this.markers(g); this.light(g); this.sky3(dt); const rm = this.ring.material as THREE.MeshBasicMaterial; if (rm.opacity > 0) { rm.opacity = Math.max(0, rm.opacity - dt * 2); this.ring.scale.addScalar(dt * 1.4) }
    const deras = g.weather === 'lebat'; this.rain.geometry.setDrawRange(0, deras ? 3600 : 1100); (this.rain.material as THREE.LineBasicMaterial).opacity = deras ? 0.8 : 0.6; this.rain.visible = Cu.hujan(g) && !this.env.indoor; if (this.rain.visible) { const a = this.rain.geometry.getAttribute('position') as THREE.BufferAttribute; const n = deras ? 3600 : 1100, v = dt * (deras ? 14 : 9), pj = deras ? 0.52 : 0.34; for (let i = 0; i < n; i += 2) { let y = a.getY(i) - v; if (y < 0.3) y += 8; a.setY(i, y); a.setY(i + 1, y - pj) } a.needsUpdate = true; this.rain.position.set(p.pos.x, 0, p.pos.z) }
    this.tv.update(dt); this.camera(dt, camera); this.clearView(camera); this.jejak()
  }
  // ------------------------------------------------------------ looking up at the sky
  /** The player is watching the fireworks: the camera drops behind them and tilts up, and the clock stands still. */
  langit = false; private up = 0; kembang = new Kembang(); private tonton = 0
  /** Stars, without any show: stays until the player has had enough. */
  private bebas = false
  tatapLangit(on: boolean) { this.bebas = on; this.langit = on; if (on && !this.santai && !this.player.seated) this.player.rot = Math.PI }
  get gelapnya() { return this.dark }
  tatap(on: boolean) { this.langit = on; useAcara.setState({ langit: on }); if (on) for (const a of [...(this.santai ? [] : [this.player]), ...this.guests]) if (!a.seated && !a.path.length && !a.steps.length) a.rot = Math.PI }
  private sky3(dt: number) {
    const x = pertunjukan(), here = !!x && x.tempat === this.envId && !this.env.indoor, t = x ? (kini() - x.f) / 1000 : null; if (!this.kembang.group.parent) this.scene.add(this.kembang.group)
    if (here && t! > -11 && t! < x.menit * 60 && this.tonton !== x.f && !busy(useStore.getState())) { this.tonton = x.f; this.tatap(true); const z = NONTON[this.envId], p = this.player; if (z && !p.seated && !this.santai && Math.abs(p.pos.z - z[1]) > 0.8) { const f = nearestFree(this.grid, (Math.random() - 0.5) * 2 * z[0], z[1]); this.walkTo(f[0], f[1]); p.steps.push(this.face(p, Math.PI)) } } if (this.langit && !this.bebas && (!here || t! > x.menit * 60 + 3)) this.tatap(false)
    const n = this.env.indoor ? 0 : this.dark; this.kembang.group.position.set(this.player.pos.x * 0.7, 0, Math.max(-9, Math.min(4, this.player.pos.z - 0.7))); this.kembang.update(here ? t : null, x ? x.menit * 60 : 0, n, here ? 0.85 : 0); if (this.kembang.glow > 0.02) { this.sky.intensity += this.kembang.glow * 0.9; this.sky.color.lerp(this.kembang.tint, this.kembang.glow * 0.22) }
    const pekat = this.film ? 1 : this.up; if (pekat > 0 && !this.env.indoor) this.bg.lerp(new THREE.Color('#151a40'), pekat * 0.85 * this.dark); this.up += ((this.langit ? 1 : 0) - this.up) * (1 - Math.exp(-dt * 2.6)); if (this.up < 0.002 && !this.langit) this.up = 0
  }
  private dark = 0
  /** The film being shot, with its own camera. */
  film: Film | null = null
  rekam(on: boolean) { this.film = on ? film() : null; if (on && this.langit) this.tatap(false); if (on) this.phone(false) }
  // ------------------------------------------------------------ working from a cafe
  private meja: Meja | null = null; private kotak: Kotak | null = null; private lirik = { x: 0, y: 0, tx: 0, ty: 0 }; private plafon: THREE.Mesh | null = null; sikap: Sikap = 'santai'; /** The usable screen, told where to be on every frame. */ kaca: ((r: Kotak) => void) | null = null
  get kerja() { return !!this.meja }
  private hp = false
  /** Seeing through the player's own eyes, whatever is in their hands. */
  get mata() { return !!(this.meja || this.hp || this.sandaran) }
  /** Indoors a ceiling appears, and the player's own body and chair step out of the way. */
  private diri(on: boolean) {
    this.lirik = { x: 0, y: 0, tx: 0, ty: 0 }; this.player.c.group.visible = !on; if (this.world?.chair) this.world.chair.visible = !on; if (!on || !this.env.indoor || this.world?.lift) { if (this.plafon) this.plafon.visible = false; return }
    if (!this.plafon) { this.plafon = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: '#f6ead6' })); this.scene.add(this.plafon) } const [W, D] = this.env.size; this.plafon.scale.set(W, 1, D); this.plafon.position.y = 2.36; this.plafon.visible = true
  }
  /** Look out of your own eyes, laptop in front of you, or go back to seeing yourself. */
  pov(on: boolean) {
    this.meja?.dispose(); this.meja = null; this.kotak = null; this.sikap = 'santai'; const k = KAFE[this.envId] ?? null; if (!on || !(k || this.envId === 'room' || this.envId === 'kantorku')) { this.diri(false); return }
    this.diri(true); this.meja = new Meja(this.g.look, k, this.g.slots.laptop === 'laptop_pro', k && adIn(k.slot)); this.scene.add(this.meja.group)
  }
  /** The same eyes, with the phone in both hands. */
  povHp(on: boolean) { this.hp = on; if (this.meja) return; if (!on && this.sandaran) { this.player.c.group.visible = true; return } this.diri(on) }
  makan() { this.meja?.makan() }
  /** Eyes at chest height, turned by however far the player looks around. */
  private pandang(dt: number, camera: THREE.PerspectiveCamera, mundur: number, tunduk: number) {
    const p = this.player, l = this.lirik, q = 1 - Math.exp(-dt * 7); l.x += (l.tx - l.x) * q; l.y += (l.ty - l.y) * q; if (camera.view?.enabled) camera.clearViewOffset(); if (camera.fov !== FOV) { camera.fov = FOV; camera.updateProjectionMatrix() } const s = p.seated, b = s ? rad(s.r) : p.rot, a = b + l.x, sway = Math.sin(this.t * 0.9) * 0.004, pit = tunduk + l.y + sway, y = p.pos.y + (s ? 1.08 : 1.16) + sway
    camera.position.set(p.pos.x - Math.sin(b) * mundur, y, p.pos.z - Math.cos(b) * mundur); camera.lookAt(camera.position.x + Math.sin(a) * Math.cos(pit), y + Math.sin(pit), camera.position.z + Math.cos(a) * Math.cos(pit)); p.c.group.visible = false; for (const w of this.world!.walls) w.obj.visible = true; return q
  }
  ketuk() { this.meja?.ketuk() }
  gelas() { if (this.meja) this.meja.minum = true }
  toleh(dx: number, dy: number) { const l = this.lirik; l.tx = Math.max(-1.9, Math.min(1.9, l.tx + dx * 0.0045)); l.ty = Math.max(-0.5, Math.min(0.45, l.ty + dy * 0.0035)) }
  /** Lying back on the chair: the legs stay in view, and the sky is one glance up. */
  private bersandar(dt: number, camera: THREE.PerspectiveCamera) {
    this.pandang(dt, camera, 0, this.langit ? 0.3 : this.hp ? 0 : -0.16); const p = this.player, e = p.c.mata(new THREE.Vector3()), a = p.rot, l = camera.getWorldDirection(new THREE.Vector3()); camera.position.set(e.x + Math.sin(a) * 0.05, e.y + 0.16, e.z + Math.cos(a) * 0.05); camera.lookAt(camera.position.clone().add(l)); p.c.group.visible = !this.hp
  }
  private duduk(dt: number, camera: THREE.PerspectiveCamera) {
    const W = vw(), H = vh(); if (this.meja) { const to = bingkai(this.sikap, W, H); if (this.sikap === 'lihat' && (this.envId === 'room' || this.envId === 'kantorku')) to.y = H * 1.5; if (this.sikap !== 'lihat') this.lirik.tx = this.lirik.ty = 0; const q = this.pandang(dt, camera, 0.32, -0.07); if (!this.kotak) this.kotak = { ...to, y: H * 1.02 }; const r = this.kotak; for (const k of ['x', 'y', 'w', 'h'] as const) r[k] += (to[k] - r[k]) * q; this.meja.place(dt, camera, r, W, H); this.kaca?.(r) }
    else if (this.sandaran) this.bersandar(dt, camera)
    else this.pandang(dt, camera, 0, -0.1)
    if (this.shared) { camera.updateMatrixWorld(); this.crowd.project(camera, this.player.pos, true) }
  }
  /** One frame of film: the camera move, and walls out of the way as usual. */
  private shoot(dt: number, camera: THREE.PerspectiveCamera) {
    const f = this.film!, p = this.player, low = !!this.santai || !!p.seated, fl = this.fy(p.pos.x, p.pos.z), pos = new V(), aim = new V(); advance(f, dt); const fov = frame(f, p.pos.x, p.pos.z, (this.santai?.kind === 'rebah' ? 0.42 : low ? 0.95 : 1.28) + fl, p.rot, low, pos, aim); if (this.env.indoor) { const [W, D] = this.env.size; pos.x = Math.max(-W / 2 + 0.2, Math.min(W / 2 - 0.2, pos.x)); pos.z = Math.max(-D / 2 + 0.2, Math.min(D / 2 - 0.2, pos.z)) }
    if (camera.view?.enabled) camera.clearViewOffset(); camera.position.copy(pos); camera.lookAt(aim); if (Math.abs(camera.fov - fov) > 0.01) { camera.fov = fov; camera.updateProjectionMatrix() } this.cam.yaw = this.cam.tYaw = Math.atan2(pos.x - aim.x, pos.z - aim.z); for (const w of this.world!.walls) w.obj.visible = true
    // nobody stands in the lens
    const near = (x: number, z: number) => Math.hypot(x - pos.x, z - pos.z) > 0.95; for (const n of this.npcs.values()) if (n.place === this.envId) n.c.group.visible = near(n.pos.x, n.pos.z); for (const a of this.guests) a.c.group.visible = near(a.pos.x, a.pos.z); for (const b of this.crowd.bodies()) b.c.group.visible = near(b.x, b.z); if (this.shared) { camera.updateMatrixWorld(); this.crowd.project(camera, p.pos, low) }
  }
  private aside = 0; private lift = 0
  /** Through the watcher's eyes, leaning in a little, with the set in the upper middle. */
  private depanTv(dt: number, camera: THREE.PerspectiveCamera) {
    const q = this.tv.pusat!, me = this.player.pos, fx = Math.sin(q.r), fz = Math.cos(q.r), dx = me.x - q.at.x, dz = me.z - q.at.z, d = Math.max(0.4, dx * fx + dz * fz), s = dx * fz - dz * fx, besar = this.tv.lebar / 0.96, jauh = Math.max(1.0, Math.min(d - 0.3, 1.75 * besar)) * (vw() < vh() ? 1.5 : 1), sisi = Math.max(-0.35, Math.min(0.35, s)), ke = new V(q.at.x + fx * jauh + fz * sisi * 0.8, q.at.y + 0.16, q.at.z + fz * jauh - fx * sisi * 0.8)
    this.tvCam ??= camera.position.clone(); this.tvCam.lerp(ke, 1 - Math.exp(-dt * 4)); if (camera.view?.enabled) camera.clearViewOffset(); if (camera.fov !== 32) { camera.fov = 32; camera.updateProjectionMatrix() } camera.position.copy(this.tvCam); camera.lookAt(q.at.x, q.at.y - 0.13 * besar, q.at.z); this.player.c.group.visible = jauh < d - 0.2
    const ux = camera.position.x - q.at.x, uz = camera.position.z - q.at.z, l = Math.hypot(ux, uz) || 1, X = ux / l, Z = uz / l; for (const w of this.world!.walls) { const a = w.side; w.obj.visible = !(a === 'n' ? Z < -0.12 : a === 's' ? Z > 0.12 : a === 'e' ? X > 0.12 : a === 'w' ? X < -0.12 : a === 'block' ? Z < -0.12 || X > 0.12 : false) }
  }
  private tvCam: THREE.Vector3 | null = null
  /** Whatever stands in the room and can be used, near enough to reach. */
  alat(): { key: string; id: string; guna: Guna }[] {
    if (this.envId !== 'room' || !this.ready || this.builder.on || this.lahan.peg || this.santai) return []; const g = this.g, p = this.player.pos, l: { j: number; key: string; id: string; guna: Guna }[] = []
    for (const [key, t] of Object.entries(g.room.at)) { const id = R.FIXED[key] ? '' : R.itemOf(key), k = GUNA[id]; if (!k) continue; const j = Math.hypot(t.x - p.x, t.z - p.z) - (k.guna === 'tv' ? 0.75 : k.guna === 'duduk' ? 0 : 0.25); if (this.player.seated ? (k.guna !== 'tv' || j > 3.6) && (k.guna !== 'makan' || j > 0.45) : j > (k.guna === 'makan' ? 0.95 : 0.85)) continue; l.push({ j, key, id, guna: k.guna }) } l.sort((a, b) => a.j - b.j); return l.filter((o, i) => l.findIndex(q => q.guna === o.guna) === i).slice(0, 2).map(({ key, id, guna }) => ({ key, id, guna }))
  }
  private dudukDi(key: string, beres: () => void) { const g = this.g, t = g.room.at[key], [sx, sz] = GUNA[R.itemOf(key)].duduk!, a = rad(t.r), ke = (x: number, z: number): P2 => [t.x + x * Math.cos(a) + z * Math.sin(a), t.z - x * Math.sin(a) + z * Math.cos(a)], [x, z] = ke(sx, sz); this.useSpot({ id: 'prb_' + key, label: R.nameOf(g, key), hit: [x, 0.5, z, 1, 1, 1], at: nearestFree(this.grid, ...ke(sx, sz + 0.66)), face: t.r, seat: { x, z, r: t.r, pull: 0 }, actions: [] } as Spot, beres) }
  /** Take a seat that looks at the set, or stand in front of it when there is none. */
  nonton(key: string) {
    const g = this.g, t = g.room.at[key], a = rad(t.r), fx = Math.sin(a), fz = Math.cos(a), buka = () => { useTv.setState({ key, jeda: false }); useStore.getState().open('tv') }; if (this.player.seated) { buka(); return } let b: { d: number; k: string } | null = null
    for (const [k, p] of Object.entries(g.room.at)) { if (R.FIXED[k] || GUNA[R.itemOf(k)]?.guna !== 'duduk') continue; const dx = t.x - p.x, dz = t.z - p.z, d = Math.hypot(dx, dz), r = rad(p.r); if (d < 0.8 || d > 5 || (-dx * fx - dz * fz) / d < 0.35 || (dx * Math.sin(r) + dz * Math.cos(r)) / d < 0.35) continue; if (!b || d < b.d) b = { d, k } }
    if (b) { this.dudukDi(b.k, buka); return } this.walkTo(...nearestFree(this.grid, t.x + fx * 1.5, t.z + fz * 1.5)); this.player.steps.push(dt => this.face(this.player, Math.atan2(t.x - this.player.pos.x, t.z - this.player.pos.z))(dt), () => { buka(); return true })
  }
  pakaiAlat(o: { key: string; id: string; guna: Guna }) {
    const st = useStore.getState(), g = this.g, t = g.room.at[o.key], a = rad(t.r), depan = (d: number) => { this.walkTo(...nearestFree(this.grid, t.x + Math.sin(a) * d, t.z + Math.cos(a) * d)); this.player.steps.push(dt => this.face(this.player, Math.atan2(t.x - this.player.pos.x, t.z - this.player.pos.z))(dt)) }
    if (o.guna === 'tv') this.nonton(o.key); else if (o.guna === 'duduk') this.dudukDi(o.key, () => {}); else if (o.guna === 'makan') { if (!this.keMejaMakan(() => st.open('dapur'))) st.mut(x => E.toast(x, 'Kursinya terhalang. Geser sedikit mejanya', 'warn')) } else if (o.guna === 'konsol') { const tv = Tele.tvDekat(g, t.x, t.z); if (!tv) { st.mut(x => E.toast(x, 'Konsolnya butuh TV. Beli dan taruh TV di kamar dulu', 'warn')); return } st.open('konsol') }
    else if (o.guna === 'kulkas') { depan(0.72); this.player.steps.push(() => { play('lemari'); this.player.c.play('interact', 0.15); st.open('kulkas'); return true }) } else if (o.guna === 'cermin') { depan(0.75); this.player.steps.push(() => { st.open('gaya'); return true }) } else if (o.guna === 'ikan') { depan(0.6); this.emote('interact', 1.2, 'happy', () => { play('pick'); st.mut(x => Tele.kecil(x, 'ikan')) }) }
    else if (o.guna === 'gitar') { depan(0.65); this.player.steps.push(() => { const l = mainkan('gitar'); this.emote('listen', l, 'happy', () => st.mut(x => Tele.kecil(x, 'gitar'))); return true }) } else { const l = SONGS.filter(s => s[0] !== 'acak'), i = l.findIndex(s => s[0] === (st.settings.song ?? 'suasana')), n = l[(i + 1) % l.length]; play('tap'); st.setSettings({ song: n[0], ...(st.settings.music ? {} : { music: 0.35 }) }); st.mut(x => { E.toast(x, `Memutar ${n[1]}`); Tele.kecil(x, 'lagu') }) }
  }
  private camera(dt: number, camera: THREE.PerspectiveCamera) {
    if (useStore.getState().panel === 'tv' && this.tv.pusat) { this.depanTv(dt, camera); return } if (this.tvCam) { this.tvCam = null; this.player.c.group.visible = true }
    if (this.lens.on) { this.lens.place(dt, camera); return } if (this.film) { this.shoot(dt, camera); return } if (this.mata) { this.duduk(dt, camera); return } const fov = 32 + this.up * 20; if (camera.fov !== fov) { camera.fov = fov; camera.clearViewOffset(); camera.updateProjectionMatrix() }
    const c = this.cam, e = this.env.camera, st = useStore.getState(), k = 1 - Math.exp(-dt * 9), talk = !!st.talk?.npc, n = talk ? this.npcs.get(st.talk!.npc!) : undefined
    // conversation framing: a three-quarter view from whichever side shows the other person's face
    if (n && this.talkYaw === null) { this.talkYaw = c.tYaw; const p = this.player.pos, a = Math.atan2(p.x - n.pos.x, p.z - n.pos.z), f = n.seated || n.spot?.startsWith('counter') ? n.rot : a, best = [a + 1.05, a - 1.05].sort((x, y) => Math.cos(y - f) - Math.cos(x - f) || Math.cos(y) - Math.cos(x))[0]; c.tYaw = c.yaw + wrap(best - c.yaw) }
    if (!talk && this.talkYaw !== null) { c.tYaw = c.yaw + wrap(this.talkYaw - c.yaw); this.talkYaw = null }
    if (this.env.up) c.tYaw = Math.max(-1, Math.min(1, wrap(c.tYaw)))
    c.tPitch = Math.max(rad(16), Math.min(rad(68), c.tPitch)); c.tDist = Math.max(e.min, Math.min(e.max * (this.builder.on ? 1.25 : isPhone() || vw() / vh() < 1.55 ? 1.2 : 1), c.tDist))
    if (st.tidur && !this.bedCam) { this.bedCam = c.tDist; c.tDist = Math.max(e.min, c.tDist * 0.72) } else if (!st.tidur && this.bedCam) { c.tDist = this.bedCam; this.bedCam = 0 }
    c.yaw += (c.tYaw - c.yaw) * k; c.pitch += ((talk ? rad(20) : c.tPitch) - c.pitch) * k; c.dist += ((talk ? 4.4 : c.tDist) - c.dist) * (1 - Math.exp(-dt * 5)); this.focus(c.look, 1 - Math.exp(-dt * 6))
    const dir = new V(Math.sin(c.yaw) * Math.cos(c.pitch), Math.sin(c.pitch), Math.cos(c.yaw) * Math.cos(c.pitch)); let d = c.dist
    // collision: pull in before entering a building
    for (const o of occluders(this.env)) for (let t = 0.6; t < d; t += 0.25) { const x = c.look.x + dir.x * t, y = c.look.y + dir.y * t, z = c.look.z + dir.z * t; if (x > o.x0 - 0.15 && x < o.x1 + 0.15 && z > o.z0 - 0.15 && z < o.z1 + 0.15 && y < o.h) { d = Math.max(1.6, t - 0.3); break } }
    // with the phone open the view slides aside, so the character stays visible next to it
    this.lift += ((this.builder.on ? 1 : 0) - this.lift) * (1 - Math.exp(-dt * 6)); this.aside += ((st.panel === 'phone' && vw() > vh() ? 1 : 0) - this.aside) * (1 - Math.exp(-dt * 6)); if (this.aside > 0.002 || this.lift > 0.002) camera.setViewOffset(vw(), vh(), Math.round(this.aside * Math.min(vw() * 0.2, 230)), Math.round(this.lift * vh() * 0.07), vw(), vh()); else if (camera.view?.enabled) camera.clearViewOffset()
    camera.position.copy(c.look).addScaledVector(dir, d); const aim = new V(c.look.x, c.look.y + (talk ? 0.15 : 0), c.look.z); if (this.up > 0) { const p = this.player.pos, q = this.up * this.up * (3 - 2 * this.up); if (this.langit) c.tYaw = c.yaw - wrap(c.yaw); camera.position.lerp(new V(p.x * 0.97, 2.3, p.z + 5.6), q); aim.lerp(new V(p.x * 0.8, 9.6, p.z - 26), q) } camera.lookAt(aim)
    if (this.shared) { camera.updateMatrixWorld(); this.crowd.project(camera, this.player.pos, !!this.player.seated) }
    if (st.tidur) { camera.updateMatrixWorld(); const q = new V(this.player.pos.x, this.player.pos.y + 0.75, this.player.pos.z).project(camera); this.dozing = [(q.x + 1) / 2, (1 - q.y) / 2] }
    for (const w of this.world!.walls) { const s = w.side, hide = s === 'n' ? dir.z < -0.12 : s === 's' ? dir.z > 0.12 : s === 'e' ? dir.x > 0.12 : s === 'w' ? dir.x < -0.12 : s === 'block' ? dir.z < -0.12 || dir.x > 0.12 : c.pitch > rad(58); w.obj.visible = !hide }
  }
  private markers(g: E.GameState) {
    const drop = target(); if (drop && this.envId === 'gang') { const m = this.marker; m.visible = true; m.position.set(drop.x, 2 + Math.sin(this.t * 3) * 0.08, drop.z); m.userData.spin(this.t); return }
    const qs = E.activeQuest(g).filter(x => x.step?.mark), here = B.waiting(g) && this.npcs.get('dinur')?.place === this.envId, q = here ? { step: { mark: 'npc:dinur' } } : qs[0], m = this.marker; m.visible = false; const st = useStore.getState(); if (!q || busy(st) || this.lens.on) return; const [k, a, b] = q.step.mark!.split(':'); let at: THREE.Vector3 | null = null; const exitTo = (place: string | null) => { if (!place) return; const s = this.env.spots.find(x => x.exit?.to === place) ?? this.env.spots.find(x => x.exit?.to === 'gang'); if (s) at = new V(s.hit[0], s.hit[1] + s.hit[4] / 2 + 0.25, s.hit[2]) }
    if (k === 'npc') { const n = this.npcs.get(a); if (n?.place === this.envId) at = new V(n.pos.x, (n.seated ? 1.62 : 1.9) + this.fy(n.pos.x, n.pos.z), n.pos.z); else exitTo(E.npcAt(g, a).place) } else if (a === this.envId) { const s = this.spot(b); at = new V(s.hit[0], s.hit[1] + s.hit[4] / 2 + 0.3, s.hit[2]) } else exitTo(a)
    if (at) { m.visible = true; m.position.copy(at); m.position.y += 0.06 + Math.sin(this.t * 3) * 0.05; m.userData.spin(this.t) }
  }
  private redup = 1; private tempatRedup = ''; private kilat = 0
  /** A new place starts in its own light instead of fading into it. */ baruDi() { const b = this.tempatRedup !== this.envId; this.tempatRedup = this.envId; return b }
  private light(g: E.GameState) {
    const st = useStore.getState()
    const h = this.envId === 'mall' ? 12 : gelap(this.envId) ? 21 : E.hour(this.clock ?? g.minutes), d = Math.max(0, Math.min(1, h < 12 ? (h - 5.2) / 1.8 : (18.8 - h) / 1.8)), dusk = Math.max(0, 1 - Math.abs(h - 17.7) / 1.6) + Math.max(0, 1 - Math.abs(h - 6.1) / 1.1), inn = this.env.indoor, gelapnya = ({ mendung: 0.8, rain: 0.64, lebat: 0.42, panas: 1.14 } as Record<string, number>)[g.weather] ?? 1; this.redup += (gelapnya - this.redup) * 0.1; if (this.baruDi()) this.redup = gelapnya; const rain = this.redup
    this.dark = 1 - d; const sun = new THREE.Color('#fff1d6').lerp(new THREE.Color('#ffb070'), Math.min(1, dusk) * 0.8).lerp(new THREE.Color('#8fa5dc'), 1 - d); if (rain < 1) sun.lerp(new THREE.Color('#b9cbe6'), (1 - rain) * 1.3); this.sun.color.copy(sun); this.sun.intensity = (0.6 + d * (inn ? 1.65 : 2.3)) * rain
    /** Every room has its ceiling lights on after dark, until the player sleeps. */ const nyala = inn && this.envId !== 'mall' && !st.tidur
    if (inn) { MALAM.setRGB(1, 1, 1).lerp(MALAM2, nyala ? 1 - d : 0); for (const m of halaman) m.color.copy(MALAM) }
    this.sky.color.set('#fff6e8').lerp(new THREE.Color('#a9b1e2'), (1 - d) * (nyala ? 0.3 : 1)); const kantor = this.envId === 'kantorku'; this.sky.groundColor.set(kantor ? '#f2e0cb' : inn ? '#d6a985' : '#a8c487').lerp(new THREE.Color('#6a6288'), (1 - d) * (nyala ? 0.3 : 1)); this.sky.intensity = (1.55 + d * 0.35) * (kantor ? (this.mata ? 1.3 : 1.12) : inn ? 1.05 : 1) * (rain < 1 ? 0.72 + rain * 0.28 : 1); if (g.weather === 'lebat' && !st.settings.reduceMotion) { if ((this.kilat -= 0.016) < -9 - Math.random() * 500) this.kilat = 0.22; if (this.kilat > 0) this.sky.intensity += Math.sin((this.kilat / 0.22) * Math.PI) * 0.9 }
    if (st.tidur) { const n = 1 - (1 - d) * 0.42; this.sun.intensity *= n; this.sky.intensity *= n }
    const a = rad(-38 + (h - 12) * 5), roomy = !!this.env.up, t = roomy ? new V(this.player.pos.x, this.held3 ?? this.fy(this.player.pos.x, this.player.pos.z), this.player.pos.z) : inn ? new V(0, 0, 0) : this.player.pos; this.sun.position.set(t.x + Math.sin(a) * 7 + 2, 9 + t.y, t.z + 6); this.sun.target.position.set(t.x, t.y, t.z); const s = this.sun.shadow.camera, r = inn && !roomy ? 5 : 8.5; if (s.right !== r) { s.left = s.bottom = -r; s.right = s.top = r; s.far = 26; s.updateProjectionMatrix() }
    this.bg.set(this.envId === 'mall' ? '#efe2d3' : inn ? '#dcebc6' : '#bfe5ee').lerp(new THREE.Color('#f7c79c'), Math.min(1, dusk) * (inn ? 0.25 : 0.55)).lerp(new THREE.Color(inn ? '#4a4560' : '#3b426b'), 1 - d).lerp(new THREE.Color('#a9b4be'), rain < 1 && !inn ? (1 - rain) * 1.15 * d : 0).lerp(new THREE.Color('#ffe9b8'), rain > 1 && !inn ? 0.3 * d : 0).multiplyScalar(rain < 1 ? 0.9 + (rain - 0.5) * 0.2 : 1); this.fog.color.copy(this.bg); if (!inn && !this.env.up) { this.fog.near = 20 - (1 - Math.min(1, rain)) * 14; this.fog.far = 44 - (1 - Math.min(1, rain)) * 14 }
    const lk = this.envId === 'room' ? Object.keys(g.room.at).find(k => /^lamp_/.test(k)) : undefined, lampAt = lk ? g.room.at[lk] : null, on = 1 - d; const posts = this.env.placements.filter(p => /^lamp_(lantern|globe|double)|api_unggun/.test(p.prop ?? '')).sort((a, b) => Math.hypot(a.x - t.x, a.z - t.z) - Math.hypot(b.x - t.x, b.z - t.z)).slice(0, 2).map(p => [p.x, 1.9, p.z] as [number, number, number]), L: [number, number, number][] = kantor ? (this.env.size[0] > 11 ? [[-3.2, 1.75, 0.2], [3.6, 1.75, 0]] : [[-1.7, 1.75, 0.2], [2.9, 1.75, 0.1]]) : this.envId === 'cafe' ? [[-1.75, 1.7, 0.35], [2.1, 1.7, 0.9]] : this.envId === 'mall' ? [[-3.4, 2, 0.6], [3.4, 2, 0.6]] : posts.length > 1 ? posts : [this.envId === 'room' ? [g.room.at.desk.x, 1.5, g.room.at.desk.z + 0.67] : [0.45, 1.5, -1.3], lampAt ? [lampAt.x, 1.2, lampAt.z + 0.1] : [1.2, 1.7, 0.6]]; this.lamps.forEach((l, i) => { l.position.set(...L[i]); l.color.set(kantor ? '#fff0d4' : '#ffc27a'); l.distance = kantor ? 11 : 7; l.intensity = (kantor ? (this.mata ? 0.8 : 0.4) + on * 0.75 : on) * (inn ? 5 : 9) * (st.tidur ? 0.06 : 1); l.decay = 1.6; if (nyala && !kantor && !(i && lampAt)) { const w = this.env.size[0]; l.position.set(lampAt ? 0 : (i ? 1 : -1) * w * 0.25, 2.9, 0.3); l.color.set(TERANG.has(this.envId) ? '#fff1dc' : '#ffdcae'); l.distance = w * 0.7 + 5; l.decay = 1; l.intensity = on * (lampAt ? 4.5 : 3.6) } })
  }
  dispose() { this.kembang.dispose(); this.world?.dispose(); this.player.c.dispose(); for (const n of this.npcs.values()) n.c.dispose(); this.npcs.clear() }
}
/** Shared flag: is text currently being typed out in the dialogue box? */
export { speaking }
export let stage: Stage | null = null
export const setStage = (s: Stage | null) => { stage = s }
