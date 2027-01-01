/** The glass of a television that is on: one small canvas, painted a dozen times a second, glued to the front of the set. */
import * as THREE from 'three'
import { play } from '../audio'
import { LAYAR } from '../core/perabot'
import * as R from '../core/room'
import * as T from '../core/tv'
import { useStore } from '../store'
import { matikan, useTv } from '../tv'
import { durasi, siaran } from '../ui/siaran'
import type { Stage } from './stage'
const rad = (d: number) => (d * Math.PI) / 180
export class Televisi {
  /** Centre of the screen and the way it faces, while one is on. */
  pusat: { at: THREE.Vector3; r: number } | null = null; readonly gambar = document.createElement('canvas'); lebar = 1; /** The line being spoken. */ sub = ''
  private s: Stage; private tex: THREE.CanvasTexture | null = null; private m: THREE.Mesh | null = null; private tunggu = 0; private dilihat = 0; private acara = ''
  constructor(s: Stage) { this.s = s }
  update(dt: number) {
    const q = useTv.getState(), st = useStore.getState(), g = st.g, ada = !!q.key && !!g && this.s.envId === 'room' && !!g.room.at[q.key]; if (!ada) { if (this.m) this.m.visible = false; this.pusat = null; this.sub = ''; if (q.key) matikan(); if (st.panel === 'tv') st.open(null); return }
    if (!this.m) { this.gambar.width = 640; this.gambar.height = 360; this.tex = new THREE.CanvasTexture(this.gambar); this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter; this.m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: this.tex, fog: false })); this.s.scene.add(this.m) }
    const key = q.key!, p = g!.room.at[key], [w, h, y, z] = LAYAR[R.itemOf(key)], a = rad(p.r), m = this.m, dasar = p.y ?? R.dasar(g!, key, p), nonton = st.panel === 'tv'
    m.visible = !this.s.builder.on && this.s.builder.key === null && !(p.wall && this.s.world?.walls.some(k => k.side === p.wall && !k.obj.visible)); m.position.set(p.x + Math.sin(a) * z, dasar + y, p.z + Math.cos(a) * z); m.rotation.y = a; m.scale.set(w, h, 1); this.lebar = w; this.pusat = { at: m.position, r: a }
    // a programme only counts for whoever really sat through it; with nobody watching it simply starts again
    const k = q.s + q.id; if (k !== this.acara || q.at === 0) { this.acara = k; this.dilihat = 0 } const all = durasi(g!, q.s, q.id)
    if (!q.jeda && !q.habis && !document.hidden) { q.at += dt; if (nonton) this.dilihat += dt; if (all && q.at >= all) { if (nonton) { useTv.setState({ habis: true, at: all - 0.05 }); if (this.dilihat > all * 0.8) { play('good'); st.mut(x => T.selesai(x, q.s, q.id)) } this.dilihat = 0 } else q.at = 0.01 } }
    if (q.habis && !nonton) useTv.setState({ habis: false, at: 0.01 })
    if ((this.tunggu -= dt) > 0) return; this.tunggu = nonton ? 1 / 24 : 1 / 8; if (!m.visible && !nonton) return; this.sub = siaran(this.gambar.getContext('2d')!, g!, q.s, q.id, q.at); this.tex!.needsUpdate = true
  }
}
