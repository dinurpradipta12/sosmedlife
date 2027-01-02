/** Hands on things: take hold of something, push it, pull it, carry it, put it down. On the player's own plot and in the room. Also draws the plot itself, its garden, dust and the night sky. */
import { sudahHujan } from '../core/cuaca'
import * as THREE from 'three'
import { mainkan, play } from '../audio'
import * as E from '../core/engine'
import * as L from '../core/lahan'
import { buildGrid, footprint, isFree, nearestFree, type Grid, type P2 } from '../core/nav'
import * as R from '../core/room'
import type { Spot } from '../core/schema'
import { useStore } from '../store'
import { matte } from './assets'
import type { Stage } from './stage'
import { need } from './world'
const V = THREE.Vector3, rad = (d: number) => (d * Math.PI) / 180, wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a))
type Kotak = [number, number, number, number]
interface Peg { key: string; nama: string; cara: 'dorong' | 'angkat'; kamar: boolean; x: number; z: number; r: number; /** From the player towards the thing. */ n: P2; /** Player, seen from the thing. */ off: P2; grid: Grid; why: string | null; tinggi: number; buku: string; baik: P2 }
export interface Dekat { key: string; nama: string; guna?: L.Guna; kamar: boolean; kotak: Kotak }
interface Debu { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; u: number; s: number; c: THREE.Color }
export class Lahan {
  group = new THREE.Group(); peg: Peg | null = null; /** A shooting star is crossing right now. */ jatuh = 0; private benda = new Map<string, { m: THREE.Mesh; t: L.Taruh; pop: number }>(); private tumbuh = new Map<number, { m: THREE.Mesh; k: string; pop: number }>(); private s: Stage; private sudah = ''; private debu: Debu[] = []; private bulir: THREE.InstancedMesh; private langit: THREE.Group; private meteor: THREE.Mesh; private bulan: THREE.MeshBasicMaterial; private jeda = 3; private t = 0; private bunyi = 0; private condong = 0; private main: { tangan: () => [THREE.Vector3, THREE.Vector3]; sampai: number } | null = null; private alat: Record<string, THREE.Object3D> = {}; private tanah: THREE.Mesh
  constructor(s: Stage) {
    this.s = s; this.bulir = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), new THREE.MeshLambertMaterial({ transparent: true, opacity: 0.85 }), 48); this.bulir.frustumCulled = false; this.bulir.count = 0; this.bulir.setColorAt(0, new THREE.Color('#fff'))
    this.langit = new THREE.Group(); this.bulan = new THREE.MeshBasicMaterial({ color: '#fff3cf', transparent: true, opacity: 0, fog: false }); const b = new THREE.Mesh(new THREE.SphereGeometry(2.6, 28, 20), this.bulan); b.position.set(15, 27, -48)
    this.meteor = new THREE.Mesh(new THREE.ConeGeometry(0.16, 7, 8).translate(0, -3.5, 0), new THREE.MeshBasicMaterial({ color: '#fffbe6', transparent: true, opacity: 0, fog: false, depthWrite: false })); this.langit.add(b, this.meteor); this.langit.visible = false
    this.tanah = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.25, 30).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#fffaf0', transparent: true, opacity: 0.85, depthWrite: false })); this.tanah.visible = false; this.group.add(this.bulir, this.langit, this.tanah); s.scene.add(this.group)
  }
  private get g() { return useStore.getState().g! }
  get disini() { return this.s.envId === 'lahan' }
  private mut(f: (g: E.GameState) => unknown) { useStore.getState().mut(f) }
  // ------------------------------------------------------------ what stands and grows here
  private susun() {
    const g = this.g, k = this.disini ? L.sig(g) : ''; if (k === this.sudah) return; const baru = !this.sudah || !k; this.sudah = k
    if (!k) { for (const o of this.benda.values()) o.m.removeFromParent(); for (const o of this.tumbuh.values()) o.m.removeFromParent(); this.benda.clear(); this.tumbuh.clear(); return }
    const at = L.lihat(g).at; for (const [key, o] of this.benda) if (!(key in at)) { o.m.removeFromParent(); this.benda.delete(key) }
    void need(Object.values(at).map(t => L.barang(t.b).prop)).then(P => { if (!this.disini) return; for (const [key, t] of Object.entries(L.lihat(this.g).at)) { let o = this.benda.get(key); if (!o) { const m = new THREE.Mesh(P.get(L.barang(t.b).prop)!, matte); m.castShadow = m.receiveShadow = true; m.position.set(t.x, 0, t.z); m.rotation.y = rad(t.r); o = { m, t, pop: baru ? 1 : 0 }; this.benda.set(key, o); this.group.add(m); if (!baru) this.puff(t.x, t.z, '#fff6e2', 12) } o.t = t } })
    void import('./town/lahan').then(({ kebun }) => { if (!this.disini) return; const now = L.lihat(this.g).kebun, hari = E.day(this.g.minutes), ada = new Set(now.map(p => p.n)); for (const [n, o] of this.tumbuh) if (!ada.has(n)) { o.m.removeFromParent(); this.tumbuh.delete(n) } for (const p of now) { const j = L.tanaman(p.j), basah = p.siram === hari || sudahHujan(this.g), kk = `${p.tahap}${basah}`; let o = this.tumbuh.get(p.n); if (!o) { const m = new THREE.Mesh(undefined, matte); m.castShadow = m.receiveShadow = true; m.position.set(p.x, 0, p.z); m.rotation.y = (p.n % 7) * 0.9; o = { m, k: '', pop: baru ? 1 : 0 }; this.tumbuh.set(p.n, o); this.group.add(m) } if (o.k !== kk) { if (o.k && o.k[0] !== kk[0]) o.pop = 0.3; o.k = kk; o.m.geometry = kebun(j.bentuk, j.warna, p.tahap, basah) } } })
    if (!this.peg) this.segarkan()
  }
  /** The plan people walk by follows what stands here. */
  private segarkan() { this.s.env = L.env(this.g); this.s.grid = L.grid(this.g) }
  puff(x: number, z: number, c: string, n = 9, y = 0.08) { for (let i = 0; i < n && this.debu.length < 48; i++) { const a = (i / n) * 6.283 + Math.random(), v = 0.5 + Math.random() * 0.6; this.debu.push({ x: x + Math.cos(a) * 0.14, y, z: z + Math.sin(a) * 0.14, vx: Math.cos(a) * v, vy: 0.5 + Math.random() * 0.7, vz: Math.sin(a) * v, t: 0, u: 0.45 + Math.random() * 0.3, s: 0.05 + Math.random() * 0.06, c: new THREE.Color(c) }) } }
  private hujani(x: number, z: number, r: number) { const a = Math.sin(r), b = Math.cos(r); for (let i = 0; i < 3 && this.debu.length < 48; i++) this.debu.push({ x: x + a * 0.5 + (Math.random() - 0.5) * 0.1, y: 0.62, z: z + b * 0.5 + (Math.random() - 0.5) * 0.1, vx: a * 0.5 + (Math.random() - 0.5) * 0.4, vy: 0.2, vz: b * 0.5 + (Math.random() - 0.5) * 0.4, t: 0, u: 0.5, s: 0.022, c: new THREE.Color('#9fdcf2') }) }
  // ------------------------------------------------------------ what is within reach
  /** The nearest thing the player could take hold of, the one in front of them first. */
  dekat(): Dekat | null {
    const s = this.s, p = s.player.pos, rot = s.player.rot, g = this.g, all: Dekat[] = []; if (this.peg || !s.ready || s.player.seated || s.santai) return null
    if (this.disini) for (const [key, t] of Object.entries(L.lihat(g).at)) { const b = L.barang(t.b); all.push({ key, nama: b.name, guna: b.guna, kamar: false, kotak: L.kotak(t.b, t) }) }
    else if (s.envId === 'room' && !s.builder.key) for (const [key, t] of Object.entries(g.room.at)) { if (R.kindOf(key) !== 'floor') continue; all.push({ key, nama: R.nameOf(g, key), kamar: true, kotak: this.kotakKamar(key, t) }) }
    let best: { d: number; o: Dekat } | null = null; for (const o of all) { const [a, b, c, d] = o.kotak, dx = Math.max(a, Math.min(c, p.x)) - p.x, dz = Math.max(b, Math.min(d, p.z)) - p.z, j = Math.hypot(dx, dz); if (j > 0.62) continue; const w = j + (j > 0.02 ? Math.abs(wrap(Math.atan2(dx, dz) - rot)) * 0.12 : 0); if (!best || w < best.d) best = { d: w, o } } return best?.o ?? null
  }
  private kotakKamar(key: string, t: { x: number; z: number; r: number }): Kotak { const [cx, cz, hx, hz, a] = footprint(R.propOf(this.g, key), t.x, t.z, t.r), c = Math.abs(Math.cos(a)), q = Math.abs(Math.sin(a)), w = hx * c + hz * q, d = hx * q + hz * c; return [cx - w, cz - d, cx + w, cz + d] }
  tanamanDekat(): L.Kebun | null { if (!this.disini || this.peg) return null; const q = this.depan(0.35), l = L.lihat(this.g).kebun.map(p => ({ p, d: Math.hypot(p.x - q[0], p.z - q[1]) })).filter(o => o.d < 0.62).sort((a, b) => a.d - b.d); return (l.find(o => o.p.tahap === 3) ?? l[0])?.p ?? null }
  private depan(j: number): P2 { const p = this.s.player; return [p.pos.x + Math.sin(p.rot) * j, p.pos.z + Math.cos(p.rot) * j] }
  /** Where the next seed would go, or why it cannot. */
  lubang(): { at: P2; why: string | null } { const at = L.baris(...this.depan(0.55)); return { at, why: L.bisaGali(this.g, ...at) } }
  // ------------------------------------------------------------ holding
  pegang() {
    const o = this.dekat(), s = this.s, g = this.g; if (!o) return; s.cancel(); const t = o.kamar ? g.room.at[o.key] : L.lihat(g).at[o.key], [a, b, c, d] = o.kotak, kecil = o.kamar ? Math.max(c - a, d - b) < 0.62 && !(R.FIXED[o.key]?.must) && o.key !== 'desk' && o.key !== 'bed' : !!L.barang((t as L.Taruh).b).ringan
    this.peg = { key: o.key, nama: o.nama, cara: kecil ? 'angkat' : 'dorong', kamar: o.kamar, x: t.x, z: t.z, r: t.r, n: [0, 1], off: [0, 0], grid: this.tanpa(o), why: null, tinggi: o.kamar ? R.tinggi(g, o.key) : L.tinggi((t as L.Taruh).b), buku: '', baik: [t.x, t.z] }
    if (!o.kamar) s.env = L.env(g, o.key); this.sisi(); if (o.kamar) s.builder.select(o.key); play(kecil ? 'pick' : 'rumput1')
  }
  private tanpa(o: { key: string; kamar: boolean }) { const g = this.g; if (!o.kamar) return L.grid(g, o.key); const e = R.env(g), q = R.placements(g, { skip: o.key }); return buildGrid({ ...e, placements: [...q.list, ...R.fixtures(g)], chair: o.key === 'desk' ? undefined : e.chair } as Parameters<typeof buildGrid>[0], {}) }
  private kotak(p: Peg): Kotak { return p.kamar ? this.kotakKamar(p.key, p) : L.kotak(L.lihat(this.g).at[p.key].b, p) }
  /** Steps to the nearest side of the thing and squares up to it. */
  private sisi() {
    const p = this.peg!, me = this.s.player, k = this.kotak(p), dx = Math.max(k[0] - me.pos.x, me.pos.x - k[2]), dz = Math.max(k[1] - me.pos.z, me.pos.z - k[3]), cx = (k[0] + k[2]) / 2, cz = (k[1] + k[3]) / 2, J = 0.27, ke = (sx: number, sz: number): P2 => sx ? [sx < 0 ? k[0] - J : k[2] + J, Math.max(k[1] + 0.05, Math.min(k[3] - 0.05, me.pos.z))] : [Math.max(k[0] + 0.05, Math.min(k[2] - 0.05, me.pos.x)), sz < 0 ? k[1] - J : k[3] + J]
    if (p.cara === 'angkat') { me.rot = Math.atan2(cx - me.pos.x, cz - me.pos.z); return } const order: P2[] = dx > dz ? [[me.pos.x < cx ? -1 : 1, 0], [0, me.pos.z < cz ? -1 : 1], [0, me.pos.z < cz ? 1 : -1], [me.pos.x < cx ? 1 : -1, 0]] : [[0, me.pos.z < cz ? -1 : 1], [me.pos.x < cx ? -1 : 1, 0], [me.pos.x < cx ? 1 : -1, 0], [0, me.pos.z < cz ? 1 : -1]]
    const q = order.find(o => isFree(p.grid, ...ke(...o))) ?? order[0], w = ke(...q), f = isFree(p.grid, ...w) ? w : nearestFree(p.grid, ...w); me.pos.set(f[0], 0, f[1]); p.n = [-q[0], -q[1]]; p.off = [f[0] - p.x, f[1] - p.z]; me.rot = Math.atan2(p.n[0], p.n[1])
  }
  private boleh(p: Peg, x: number, z: number): string | null { const g = this.g, t = p.kamar ? R.tidy(g, p.key, { ...g.room.at[p.key], x, z, r: p.r }) : L.rapi({ b: L.lihat(g).at[p.key].b, x, z, r: p.r }), k = `${t.x},${t.z},${t.r}`; if (k === p.buku) return p.why; p.buku = k; return (p.why = p.kamar ? (Math.abs(t.x - x) > 0.06 || Math.abs(t.z - z) > 0.06 ? 'Sudah mentok dinding' : R.problem(g, p.key, t)) : L.halang(g, p.key, t as L.Taruh)) }
  /** Push, pull or shove sideways: the thing and the player move as one. */
  geser(dx: number, dz: number, dt: number) {
    const p = this.peg!, me = this.s.player, v = 0.95 * dt, maju = dx * p.n[0] + dz * p.n[1]; let gerak = false
    for (const [mx, mz] of [[dx, dz], [dx, 0], [0, dz]] as P2[]) { if (Math.hypot(mx, mz) < 0.25) continue; const x = p.x + mx * v, z = p.z + mz * v, px = x + p.off[0], pz = z + p.off[1]; if (this.boleh(p, x, z)) continue; if (!isFree(p.grid, px, pz)) { p.why = 'Tidak ada ruang untukmu'; p.buku = ''; continue } p.x = x; p.z = z; p.why = null; me.pos.x = px; me.pos.z = pz; gerak = true; break }
    me.rot = Math.atan2(p.n[0], p.n[1]); this.condong += ((gerak ? (maju > 0.3 ? 0.26 : maju < -0.3 ? -0.16 : 0.12) : 0.2) - this.condong) * Math.min(1, dt * 9); me.c.play(gerak ? 'walk' : 'idle', 0.16, 0.95); if (gerak && (this.bunyi -= dt) <= 0) { this.bunyi = 0.34; play(p.kamar ? 'laci' : Math.random() < 0.5 ? 'rumput2' : 'rumput3'); if (!p.kamar) this.puff(p.x, p.z, '#d9c79a', 2, 0.04) }
  }
  putar() {
    const p = this.peg; if (!p) return; const r = (p.r + 90) % 360, was = [p.r, p.buku] as const; p.r = r; p.buku = ''
    for (const [dx, dz] of [[0, 0], [0.2, 0], [-0.2, 0], [0, 0.2], [0, -0.2], [0.4, 0], [-0.4, 0], [0, 0.4], [0, -0.4]]) if (p.cara === 'angkat' || !this.boleh(p, p.x + dx, p.z + dz)) { p.x += p.cara === 'angkat' ? 0 : dx; p.z += p.cara === 'angkat' ? 0 : dz; if (p.cara === 'dorong') this.sisi(); play('pick'); return }
    p.r = was[0]; p.buku = was[1]; p.why = 'Tidak muat kalau diputar di sini'; play('warn')
  }
  /** Lets go. False when a carried thing cannot be put down here. */
  lepas(paksa = false): boolean {
    const p = this.peg; if (!p) return true; const s = this.s, g = this.g; let x = p.x, z = p.z
    if (p.cara === 'angkat') { const q = this.depan(0.52); let ok: P2 | null = null; for (let j = 0; j <= 9 && !ok; j++) for (let a = 0; a < (j ? 12 : 1) && !ok; a++) { const c: P2 = [q[0] + Math.sin(a * 0.5236) * j * 0.1, q[1] + Math.cos(a * 0.5236) * j * 0.1]; if (!this.boleh(p, ...c)) ok = c } if (!ok && !paksa) { play('warn'); return false } if (ok) [x, z] = ok; else [x, z] = p.baik }
    this.peg = null; this.condong = 0; s.player.c.handTargets = null
    if (p.kamar) { const t = R.tidy(g, p.key, { ...g.room.at[p.key], x, z, r: p.r }); if (!R.problem(g, p.key, t)) this.mut(q => R.put(q, p.key, t)); s.builder.select(null) }
    else { const t = { b: L.lihat(g).at[p.key].b, x, z, r: p.r }; this.mut(q => { L.pindah(q, p.key, t) }); const o = this.benda.get(p.key), n = L.lihat(this.g).at[p.key]; if (o) o.t = n; this.segarkan(); this.sudah = L.sig(this.g); this.puff(n.x, n.z, '#e9dcb8', 8) }
    const f = nearestFree(p.kamar ? buildGrid({ ...R.env(this.g) } as Parameters<typeof buildGrid>[0], {}) : s.grid, s.player.pos.x, s.player.pos.z); s.player.pos.set(f[0], 0, f[1]); play('place'); return true
  }
  /** Back into the bag, or into the storage of the room. */
  simpan(): string | null { const p = this.peg; if (!p) return null; if (p.kamar) { if (R.FIXED[p.key]?.must || p.key === 'desk' || p.key === 'bed') return 'Barang ini wajib ada di kamar'; this.peg = null; this.condong = 0; this.s.builder.select(null); this.mut(g => R.store(g, p.key)) } else { const o = this.benda.get(p.key); this.peg = null; this.condong = 0; if (o) this.puff(o.m.position.x, o.m.position.z, '#fff6e2', 12); this.mut(g => L.simpan(g, p.key)); this.segarkan() } this.s.player.c.handTargets = null; play('pick'); return null }
  /** From the bag to the ground in front of the player. */
  taruh(id: string): boolean { if (this.peg) this.lepas(true); const r = Math.round((this.s.player.rot * 180) / Math.PI / 90) * 90 + 180; let k: string | null = null; this.s.cancel(); this.mut(g => { k = L.taruh(g, id, this.depan(0.9), r) }); if (!k) { play('warn'); return false } play('place'); this.segarkan(); const p = this.s.player.pos, f = nearestFree(this.s.grid, p.x, p.z); p.set(f[0], 0, f[1]); this.s.emote('interact', 0.9, 'happy'); return true }
  // ------------------------------------------------------------ garden work
  private async bawa(k: 'sekop' | 'gembor') { if (!this.alat[k]) { const t = await import('./town/lahan'), m = new THREE.Mesh(k === 'sekop' ? t.sekop() : t.gembor(), matte), g = new THREE.Group(); m.castShadow = true; m.rotation.set(k === 'sekop' ? 0.35 : 0, 0, Math.PI); m.position.y = k === 'sekop' ? 0.12 : 0.05; g.add(m); this.alat[k] = g } this.s.player.c.hold(this.alat[k]) }
  tanam(id: string): string | null { const { at, why } = this.lubang(), s = this.s, me = s.player; if (why) { play('warn'); return why } s.cancel(); me.rot = Math.atan2(at[0] - me.pos.x, at[1] - me.pos.z); void this.bawa('sekop'); for (let i = 0; i < 2; i++) { me.steps.push(() => { play('dug'); this.puff(at[0], at[1], '#b98a5c', 7); return true }); s.emote('interact', 0.62) } me.steps.push(() => { this.mut(g => { L.tanam(g, id, ...at) }); this.puff(at[0], at[1], '#c9a06a', 10); play('place'); me.c.hold(null); return true }); return null }
  /** Another plot in the same place: start drawing from nothing, things here and there may share a name. */
  ulang() { for (const o of this.benda.values()) o.m.removeFromParent(); for (const o of this.tumbuh.values()) o.m.removeFromParent(); this.benda.clear(); this.tumbuh.clear(); this.peg = null; this.sudah = ''; this.segarkan() }
  siram(beres?: () => void) { const s = this.s, me = s.player; s.cancel(); void this.bawa('gembor'); let t = 0; me.steps.push(() => { me.c.play('present', 0.2); play('tuang'); return true }, dt => { t += dt; if (t > 0.25) this.hujani(me.pos.x, me.pos.z, me.rot); return t > 1.2 }, () => { me.c.hold(null); me.c.play('idle', 0.2); let n = 0; this.mut(g => { if (L.tamu(g)) { L.siramTeman(g); n = 1 } else n = L.siram(g, ...this.depan(0.4)) }); if (n) { play('good'); beres?.() }; return true }) }
  petik(n: number) { const s = this.s, me = s.player, p = L.lihat(this.g).kebun.find(q => q.n === n); if (!p) return; s.cancel(); me.rot = Math.atan2(p.x - me.pos.x, p.z - me.pos.z); s.emote('interact', 0.7, 'happy', () => { let j: L.Jenis | null = null; this.mut(g => { j = L.petik(g, n) }); if (j) { play('pick'); this.puff(p.x, p.z, (j as L.Jenis).warna, 9, 0.35) } }) }
  // ------------------------------------------------------------ using things
  pakai(o: Dekat) {
    const t = L.lihat(this.g).at[o.key], b = t && L.barang(t.b), s = this.s, me = s.player; if (!b?.guna) return; const a = rad(t.r), ke = (x: number, z: number): P2 => [t.x + x * Math.cos(a) + z * Math.sin(a), t.z - x * Math.sin(a) + z * Math.cos(a)], beres = () => this.mut(g => L.pakai(g, b.guna!)), d = b.duduk
    if (b.guna === 'duduk' || b.guna === 'ayun') { const [x, z] = ke(d![0], d![1]), q = nearestFree(s.grid, ...ke(d![0], d![1] + 0.62)); s.useSpot({ id: 'lhn_' + o.key, label: b.name, hit: [x, 0.5, z, 1, 1, 1], at: q, face: t.r, seat: { x, z, r: t.r, pull: 0 }, actions: [] } as Spot, beres); return }
    if (b.guna === 'rebah') { const [x, z] = ke(d![0], d![1]), r = t.r + (b.id === 'hammock' ? 90 : 0); s.walkTo(...nearestFree(s.grid, ...ke(0, 0.7)), () => { s.rest('rebah', { x, z, y: d![2] ?? 0, r }); beres() }); return }
    const k = L.kotak(t.b, t), q = nearestFree(s.grid, ...ke(0, (b.prop === 'l_piano' ? 0.66 : Math.min(1.25, (Math.max(k[2] - k[0], k[3] - k[1]) / 2) * 0.75 + 0.4)))); s.walkTo(...q); me.steps.push(() => { me.rot = Math.atan2(t.x - me.pos.x, t.z - me.pos.z); return true })
    if (b.guna === 'musik') { const piano = b.id === 'piano', lama = mainkan(piano ? 'piano' : 'gitar'); me.steps.push(() => { if (piano) { const f = (i: number, x: number): THREE.Vector3 => { const h = ke(x + Math.sin(this.t * (3.1 + i)) * 0.1, 0.17); return new V(h[0], 0.68 + Math.abs(Math.sin(this.t * (8 + i * 1.7))) * 0.045, h[1]) }; this.main = { tangan: () => [f(0, 0.16), f(1, -0.16)], sampai: this.t + lama } } return true }); s.emote(piano ? 'idle' : 'listen', lama, 'happy', beres); return }
    if (b.guna === 'bintang') { s.emote('interact', 1, 'neutral', () => { beres(); if (L.malam(this.g)) s.tatapLangit(true) }); return }
    const clip: Partial<Record<L.Guna, [string, number, Parameters<Stage['emote']>[2]]>> = { unggun: ['happy', 2.6, 'happy'], baca: ['listen', 3, 'neutral'], olahraga: ['work', 3, 'neutral'], air: ['cheer', 2.2, 'happy'], main: ['cheer', 1.2, 'happy'], ngopi: ['interact', 2.2, 'happy'] }, [c, w, m] = clip[b.guna] ?? ['interact', 1.5, 'happy']
    if (b.guna === 'air') me.steps.push(() => { play('cipak'); this.puff(t.x, t.z, '#bfe9f6', 16, 0.3); return true }); if (b.guna === 'main') me.steps.push(() => { const o2 = this.benda.get(o.key); if (o2) { const r = me.rot, n = { ...t, x: t.x + Math.sin(r) * 1.5, z: t.z + Math.cos(r) * 1.5 }; play('loncat'); this.mut(g => { L.pindah(g, o.key, n) }); this.segarkan() } return true }); if (b.guna === 'ngopi') me.steps.push(() => { play('tuang'); return true }); s.emote(c, w, m, () => { if (b.guna === 'ngopi') play('sruput'); beres() })
  }
  // ------------------------------------------------------------ per frame
  update(dt: number) {
    this.t += dt; const s = this.s, st = useStore.getState(), me = s.player, p = this.peg; this.susun(); if (p && (st.panel || st.talk || st.challenge || st.tidur || (p.kamar ? s.envId !== 'room' : !this.disini))) { if (p.kamar ? s.envId === 'room' : this.disini) this.lepas(true); else { this.peg = null; if (p.kamar) s.builder.select(null) } }
    if (this.main && (this.t > this.main.sampai || !me.steps.length)) { this.main = null }
    if (this.peg) {
      const q = this.peg, f = [Math.sin(me.rot), Math.cos(me.rot)], ty = q.cara === 'angkat' ? 0.34 : 0, x = q.cara === 'angkat' ? me.pos.x + f[0] * 0.42 : q.x, z = q.cara === 'angkat' ? me.pos.z + f[1] * 0.42 : q.z; if (q.cara === 'angkat') { q.x = x; q.z = z } if (q.kamar) s.builder.bawa(x, z, q.r, ty); else { const o = this.benda.get(q.key); if (o) { o.m.position.set(x, o.m.position.y + (ty - o.m.position.y) * Math.min(1, dt * 12), z); o.m.rotation.y += wrap(rad(q.r) - o.m.rotation.y) * Math.min(1, dt * 14) } }
      const jauh = q.cara === 'angkat' ? 0.27 : 0.27, y = q.cara === 'angkat' ? 0.6 : Math.max(0.42, Math.min(0.72, q.tinggi * 0.8)), h = (k: number) => new V(me.pos.x + f[0] * jauh + f[1] * k, y, me.pos.z + f[1] * jauh - f[0] * k); me.c.handTargets = [h(0.13), h(-0.13)]
    } else if (this.main && me.steps.length) me.c.handTargets = this.main.tangan()
    me.c.group.rotation.order = 'YXZ'; me.c.group.rotation.x = this.peg?.cara === 'dorong' ? this.condong : 0
    for (const [k, o] of this.benda) { if (o.pop < 1) { o.pop = Math.min(1, o.pop + dt * 3.2); const e = 1 + Math.sin(o.pop * Math.PI) * 0.22; o.m.scale.set(o.pop ** 0.5 * (2 - e), o.pop ** 0.5 * e, o.pop ** 0.5 * (2 - e)) } if (this.peg?.key === k) continue; const m = o.m, l = Math.min(1, dt * 12); m.position.x += (o.t.x - m.position.x) * l; m.position.z += (o.t.z - m.position.z) * l; m.position.y += (0 - m.position.y) * l; m.rotation.y += wrap(rad(o.t.r) - m.rotation.y) * l }
    for (const o of this.tumbuh.values()) if (o.pop < 1) { o.pop = Math.min(1, o.pop + dt * 2.4); const e = o.pop ** 0.5; o.m.scale.set(e, e * (1 + Math.sin(o.pop * Math.PI) * 0.25), e) }
    const im = this.bulir, d = new THREE.Object3D(); this.debu = this.debu.filter(b => (b.t += dt) < b.u); im.count = this.debu.length; this.debu.forEach((b, i) => { b.vy -= dt * 3; b.x += b.vx * dt; b.y = Math.max(0.03, b.y + b.vy * dt); b.z += b.vz * dt; d.position.set(b.x, b.y, b.z); d.scale.setScalar(b.s * (1 - (b.t / b.u) ** 2)); d.updateMatrix(); im.setMatrixAt(i, d.matrix); im.setColorAt(i, b.c) }); im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true
    const lub = this.disini && this.tunjuk && !this.peg && !me.seated && !me.steps.length ? this.lubang() : null; this.tanah.visible = !!lub; if (lub) { this.tanah.position.set(lub.at[0], 0.025, lub.at[1]); (this.tanah.material as THREE.MeshBasicMaterial).color.set(lub.why ? '#e2604a' : '#fffaf0') }
    // the sky over the plot
    const gelap = this.disini ? s.gelapnya : 0; this.langit.visible = gelap > 0.3; if (!this.langit.visible) { this.jatuh = 0; return } this.langit.position.set(me.pos.x, 0, me.pos.z); const o = (gelap - 0.3) / 0.7 * (this.g.weather !== 'clear' && this.g.weather !== 'panas' ? 0.1 : 1); this.bulan.opacity = o; const mm = this.meteor.material as THREE.MeshBasicMaterial
    if ((this.jeda -= dt) < 0) { this.jeda = (s.langit ? 4 : 9) + Math.random() * 6; this.jatuh = 1.6; this.meteor.position.set((Math.random() - 0.7) * 40, 34 + Math.random() * 8, -44); this.meteor.rotation.set(0, 0, -2.0 - Math.random() * 0.35) } if (this.jatuh > 0) { this.jatuh = Math.max(0, this.jatuh - dt); const r = this.meteor.rotation.z; this.meteor.position.x += -Math.sin(r) * dt * 26; this.meteor.position.y += Math.cos(r) * dt * 26; mm.opacity = Math.min(1, this.jatuh * 2, (1.6 - this.jatuh) * 5) * o } else mm.opacity = 0
  }
  /** Show where the next seed goes. */
  tunjuk = false
}
