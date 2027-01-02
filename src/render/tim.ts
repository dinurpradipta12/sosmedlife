/** The team in the agency's office: they arrive at nine, type at their own desks, stretch their legs, and go home at five. A brand may be waiting on the sofa. */
import * as THREE from 'three'
import { C } from '../core/content'
import * as K from '../core/kantor'
import type { Look } from '../core/schema'
import { isTouch } from '../rotate'
import type { Stage } from './stage'
type Orang = Stage['player'] & { nama: string; kursi: string; di: boolean; /** Seconds on their feet. */ luar?: number; /** Their shadow was taken away, on small devices. */ ringan?: boolean }
const TAMU = ['Kak Selly', 'Pak Toni', 'Bu Meri', 'Tante Lis', 'Pak Gunawan', 'Reza']
const SUDUT: [string, number][] = [['interact', 2.2], ['phone', 4], ['listen', 2.4], ['talk', 2.4], ['cheer', 1.8]]
export class Tim {
  orang: Orang[] = []; private kunci = ''; private tamuId = ''; private plat: THREE.Mesh | null = null
  constructor(private st: Stage, private buat: () => Stage['player']) {}
  private kosongkan() { for (const o of this.orang) { o.c.dispose(); o.c.group.removeFromParent() } this.orang = []; this.tamuId = '' }
  private tambah(nama: string, kursi: string, look: Look, hadir: boolean) { const o = Object.assign(this.buat(), { nama, kursi, di: false }) as Orang; void o.c.setLook(look); o.c.group.visible = false; this.st.scene.add(o.c.group); this.orang.push(o); if (hadir) this.taruh(o); return o }
  private q(o: Orang) { return this.st.env.npcSpots![o.kursi] }
  /** Already at their desk when the door opens. */
  private taruh(o: Orang) { const q = this.q(o); o.di = true; o.pos.set(q.x, 0, q.z); o.rot = (q.r * Math.PI) / 180; o.seated = { x: q.x, z: q.z, r: q.r, pull: 0 }; o.steps = []; o.path = []; o.next = 12 + Math.random() * 40; o.c.group.visible = true; o.c.play('seatedIdle', 0) }
  private duduk(o: Orang) { const q = this.q(o), s = this.st, p = s.env.npcSpots![o.kursi].at!; o.steps.push(() => { o.speed = 1.2; o.path = s.lurus(o, p); return true }, () => !o.path.length, s.geser(o, q.x, q.z), ...s.duduki(o, { x: q.x, z: q.z, r: q.r, pull: 0 })) }
  /** Up, and out sideways into the aisle. */
  private bangkit(o: Orang) { const q = this.q(o), s = this.st; return [() => { o.c.handTargets = null; o.c.play('standUp', 0.05); return true }, s.tunggu(0.92), () => { o.seated = null; o.idle = 'idle'; o.c.play('idle', 0.1); return true }, s.geser(o, q.at![0], q.at![1])] }
  private pintu() { return this.st.env.spots.find(s => s.id === 'door')!.at }
  update(dt: number) {
    const s = this.st, g = s.g, kantor = s.envId === 'kantorku'; if (!kantor || !g.agency) { if (this.orang.length) { this.kosongkan(); this.kunci = '' } return }
    const k = K.sidik(g); if (k !== s.sidik || !s.env.npcSpots?.tamu) return; const masuk = K.masuk(g); if (k !== this.kunci) { if (this.kunci && s.envId === 'kantorku' && k.split('|')[0] === this.kunci.split('|')[0]) { const ada = new Set(g.agency.staff.map(x => x.name)); this.orang = this.orang.filter(o => o.kursi === 'tamu' || ada.has(o.nama) || (o.c.dispose(), o.c.group.removeFromParent(), false)) } else this.kosongkan(); this.kunci = k; g.agency.staff.forEach((x, i) => { const o = this.orang.find(q => q.nama === x.name); if (o && o.kursi === `t${i}`) return; if (o) { o.c.dispose(); o.c.group.removeFromParent(); this.orang = this.orang.filter(q => q !== o) } this.tambah(x.name, `t${i}`, C.looks[x.name] as Look, masuk) }) }
    const t = K.tamu(g), id = t?.id ?? ''; if (id !== this.tamuId) { const lama = this.orang.find(o => o.kursi === 'tamu' && o.di); if (lama) lama.di = false; if (t) { const baru = this.tambah(t.client!, 'tamu', C.looks[TAMU[t.n % TAMU.length]] as Look, !this.tamuId && s.baruTiba); if (!baru.di) this.datang(baru) } this.tamuId = id; if (lama) this.pulang(lama) }
    for (const o of [...this.orang]) {
      const kerja = g.agency.staff.find(x => x.name === o.nama), tim = o.kursi !== 'tamu'; if (tim && masuk && !o.di && !o.steps.length) this.datang(o); if (tim && !masuk && o.di && !o.steps.length && !o.path.length) { o.di = false; this.pulang(o) }
      if (!o.ringan && o.c.ready && isTouch()) { o.ringan = true; o.c.group.traverse(m => { m.castShadow = false }) }
      if (!o.c.group.visible) continue; const mau = tim && kerja?.job ? 'typing' : 'seatedIdle'; if (o.seated && !o.steps.length) { o.idle = mau; if (o.c.ready && o.c.current !== mau) o.c.play(mau, 0.25) } o.mood = kerja && kerja.mood < 30 ? 'sad' : 'neutral'
      const soal = tim && !!K.soal(g, o.nama); if (o.seated && !o.steps.length && o.di) { const p = s.player.pos, d = Math.hypot(p.x - o.pos.x, p.z - o.pos.z); o.c.lookAt = d < 1.5 || (soal && d < 4) ? new THREE.Vector3(p.x, 1.2, p.z) : null } else o.c.lookAt = null
      // now and then somebody gets coffee or looks at the board
      if (tim && o.di && o.seated && !o.steps.length && (o.next -= dt) < 0) { o.next = 70 + Math.random() * 110; if (this.orang.some(x => x !== o && x.c.group.visible && !x.seated)) { o.next = 12 + Math.random() * 20; s.gerakkan(o, dt); continue } const ks = Object.entries(s.env.npcSpots!).filter(([n]) => /^k\d/.test(n)).map(([, q]) => q), q = ks[Math.floor(Math.random() * ks.length)], [clip, lama] = SUDUT[Math.floor(Math.random() * SUDUT.length)]; if (!this.orang.some(x => x !== o && Math.hypot(x.pos.x - q.x, x.pos.z - q.z) < 0.8)) { o.steps.push(...this.bangkit(o), () => { o.speed = 1.15; o.path = s.lurus(o, [q.x, q.z]); return true }, () => !o.path.length, s.hadap(o, (q.r * Math.PI) / 180), () => { o.c.play(clip); return true }, s.tunggu(lama), () => { o.idle = 'idle'; o.c.play('idle', 0.2); return true }); this.duduk(o) } }
      // whatever happens, nobody wanders about for long
      o.luar = o.seated ? 0 : (o.luar ?? 0) + dt; if (o.luar > 35) { o.luar = 0; if (o.di) this.taruh(o) }
      s.gerakkan(o, dt)
    }
    if (this.lampu) this.lampu.visible = s.mata
  }
  private datang(o: Orang) { const p = this.pintu(); o.di = true; o.pos.set(p[0], 0, p[1]); o.rot = Math.PI / 2; o.seated = null; o.idle = 'idle'; o.steps = [this.st.tunggu(Math.random() * 3), () => { o.c.group.visible = true; o.c.play('idle', 0); return true }]; o.next = 20 + Math.random() * 40; this.duduk(o) }
  private pulang(o: Orang) { const p = this.pintu(), s = this.st; o.steps = [s.tunggu(Math.random() * 3), ...(o.seated ? this.bangkit(o) : []), () => { o.speed = 1.25; o.path = s.lurus(o, p); return true }, () => !o.path.length, () => { o.c.group.visible = false; if (o.kursi === 'tamu') { o.c.dispose(); o.c.group.removeFromParent(); this.orang = this.orang.filter(x => x !== o) } return true }] }
  // ------------------------------------------------------------ the name on the wall, and over the door in town
  papan(root: THREE.Object3D, place: string) {
    if (place !== 'kantorku' && place !== 'kota') return; const g = this.st.g, ada = K.punya(g), teks = place === 'kantorku' || ada ? K.nama(g) : 'Disewakan', cv = document.createElement('canvas'); cv.width = 1024; cv.height = 212; const x = cv.getContext('2d')!; x.fillStyle = place === 'kota' ? (ada ? '#fffaf0' : '#f2c14e') : '#e5735a'; x.beginPath(); x.roundRect(6, 6, 1012, 200, 58); x.fill(); x.fillStyle = place === 'kota' ? '#4a3a33' : '#fffaf0'; x.textAlign = 'center'; x.textBaseline = 'middle'; let n = 118; do { x.font = `600 ${n}px Fredoka, sans-serif`; n -= 6 } while (x.measureText(teks).width > 930 && n > 40); x.fillText(teks, 512, 112)
    const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 0.207), new THREE.MeshLambertMaterial({ map: tx, transparent: true })); if (place === 'kota') { m.scale.setScalar(2.44); m.position.set(-13.45, 2.14, -3.42) } else { const q = this.st.env.placements.find(p => p.prop === 'kt_papan')!; m.scale.setScalar(2.2); m.position.set(q.x, 2.0, q.z + 0.03) } this.lepas(); this.plat = m; root.add(m); this.lampu = null; if (place === 'kantorku') this.nyalakan(root)
  }
  /** Long ceiling lights, seen when looking out of one's own eyes. */
  private lampu: THREE.Group | null = null
  private nyalakan(root: THREE.Object3D) { const g = new THREE.Group(), badan = new THREE.MeshBasicMaterial({ color: '#fff8e6' }), rangka = new THREE.MeshBasicMaterial({ color: '#d9cdbd' }), [W] = this.st.env.size, l: [number, number][] = W > 11 ? [[-3.5, -0.3], [0.3, -0.3], [4.9, -1.6], [4.7, 1.6], [-3.5, 2.5], [0.3, 2.5]] : [[-1.7, -0.3], [2.9, -0.9], [-1.7, 1.9], [2.9, 1.7]]; for (const [x, z] of l) { const a = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.05, 0.3), rangka), b = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.03, 0.22), badan); a.position.set(x, 2.33, z); b.position.set(x, 2.3, z); g.add(a, b) } g.visible = false; this.lampu = g; root.add(g) }
  private lepas() { const m = this.plat; if (!m) return; const q = m.material as THREE.MeshLambertMaterial; q.map?.dispose(); q.dispose(); m.geometry.dispose(); m.removeFromParent(); this.plat = null }
}
