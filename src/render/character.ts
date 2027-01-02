import * as THREE from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import type { Look } from '../core/schema'
import { load, loadJson, matte, props } from './assets'
import { drawFace, FH, FW, type FaceState, type Mood } from './face'

export const SKINS = ['#ffe3cf', '#fdd2b3', '#dda578', '#c08457', '#9a6440', '#714730']
/** Skin regions a garment fully covers; hidden so nothing can poke through. */
const LONG = ['torso', 'chest', 'upperarms', 'forearms'], LEGS = ['thighs', 'calves']
const HIDES: Record<string, string[]> = { top_tee: ['torso', 'chest'], top_batik: ['torso'], top_shirt: ['torso', 'upperarms', 'forearms'], top_hoodie: LONG, top_tunic: LONG, top_jacket: ['torso', 'chest', 'upperarms'], top_pinafore: ['torso', 'chest', 'upperarms'], top_rolled: ['torso', 'upperarms'], top_flannel: ['torso', 'upperarms'], top_sweater: ['torso', 'chest', 'upperarms'], top_cardigan: ['torso', 'chest', 'upperarms'], top_grancardi: ['torso', 'chest', 'upperarms'], top_blazer: ['torso', 'chest', 'upperarms'], top_uniform: ['torso'], top_blouse: ['torso', 'upperarms'], top_guard: ['torso', 'upperarms'], top_school: ['torso'], top_dress: ['torso'], shoes_boots: ['feet'],
  bottom_jeans: ['thighs'], bottom_chinos: LEGS, bottom_wide: LEGS, bottom_cargo: ['thighs'], bottom_cuffed: ['thighs'], bottom_slacks: ['thighs'], bottom_knee: [], bottom_pleat: ['thighs'], bottom_plaidskirt: ['thighs'], shoes_kicks: ['feet'], shoes_vkicks: ['feet'], hijab_pashmina: ['neck', 'chest'], hijab_segiempat: ['neck', 'chest'] }
/** Dresses replace the bottom entirely. */
const DRESS = new Set(['pinafore', 'dress'])
/** How freely each hairstyle swings. Styles not listed stay put. */
const SWING: Record<string, number> = { pigtails: 1, ponytail: 1, braid: 0.8, long: 0.7, wavybob: 0.55, momwave: 0.6, bob: 0.4, topbun: 0.3, granbun: 0.15, curls: 0.3, messy: 0.25, quiff: 0.3, wavydad: 0.2 }
const FIXED: Record<string, string> = { c_white: '#fffaf0', c_cream: '#f6e6cb', c_yellow: '#f7c83e', c_orange: '#ee8f3c', c_red: '#de5745', c_brown: '#6d4632', c_coffee: '#7b4a2d', c_dark: '#3a2b28', c_gold: '#d9a441', c_green: '#7f9f52', c_blue: '#5b7fa6', c_pink: '#f4a9a2', c_peach: '#e8b48e', c_taupe: '#8d8177', c_gingham: '#d9aeae', sole: '#fff6e8', button: '#f3e2c0' }
/** Age is body, not just clothes: overall height, head size against it, and how far the back stoops. */
export const AGE: Record<string, { h: number; head: number; stoop: number }> = { child: { h: 0.72, head: 1.16, stoop: 0 }, teen: { h: 0.9, head: 1.05, stoop: 0 }, adult: { h: 1, head: 1, stoop: 0 }, middle: { h: 0.99, head: 1, stoop: 0.03 }, elder: { h: 0.93, head: 1.02, stoop: 0.17 } }
/** Named attachment points. Anything parented here follows the skeleton at every age and in every clip. */
const REST = new THREE.Quaternion()
export const SOCKETS = { handR: 'handR', handL: 'handL', head: 'head', chest: 'chest', back: 'chest', hip: 'pelvis' } as const
export type Socket = keyof typeof SOCKETS
const HELD: Record<string, { at: Socket; pos: [number, number, number]; rot: [number, number, number]; s?: number }> = {
  phone: { at: 'handR', pos: [0, 0.115, 0.055], rot: [0.1, Math.PI, 0] }, takeaway: { at: 'handR', pos: [0, 0.02, 0.06], rot: [0.05, Math.PI, 0] }, mug: { at: 'handR', pos: [0, 0.05, 0.06], rot: [0.05, Math.PI, 0] }, lollipop: { at: 'handR', pos: [0, 0.02, 0.045], rot: [0, Math.PI, 0] }, skewer: { at: 'handR', pos: [0, 0.02, 0.045], rot: [0, Math.PI, 0] }, walkie: { at: 'handR', pos: [0, 0.03, 0.055], rot: [0, Math.PI, 0] },
  phoneLie: { at: 'handR', pos: [-0.055, 0.07, 0.02], rot: [0, -Math.PI / 2, 0] },
  clipboard: { at: 'handL', pos: [0, 0.0, 0.05], rot: [0, Math.PI, 0] }, tablet: { at: 'handL', pos: [0, 0.0, 0.05], rot: [0, Math.PI, 0] }, book: { at: 'handL', pos: [0, 0.0, 0.055], rot: [0, Math.PI, 0] } }
/** The clip that suits a held item. */
export const HOLD_CLIP = (item?: string) => (!item ? 'idle' : item === 'phone' ? 'phone' : /clipboard|tablet|book/.test(item) ? 'work' : 'hold')
interface Part { geo: THREE.BufferGeometry; mat: string }
/** Limits from the hat sculpts: how far hair may reach in each direction around the head (o = centre, r = millimetres). */
interface Fit { az: number; el: number; skull: number[]; hats: Record<string, { o: [number, number, number]; r: number[] }> }
interface Base { fit: Fit; toModel: THREE.Matrix4; parts: Map<string, Part[]>; root: THREE.Object3D; inverses: THREE.Matrix4[]; names: string[]; clips: THREE.AnimationClip[] }
const bases = new Map<string, Promise<Base>>()
/** Trouser legs and boots were sculpted touching: each side follows its own leg, and nothing stays stretched between the two. */
function pisahKaki(geo: THREE.BufferGeometry, names: string[]) {
  const side = names.map(n => (/^(calf|foot|toe)R/.test(n) ? 2 : /^(calf|foot|toe)L/.test(n) ? -2 : /^thighR/.test(n) ? 1 : /^thighL/.test(n) ? -1 : 0)), j = geo.getAttribute('skinIndex'), w = geo.getAttribute('skinWeight'), ix = geo.index!, n = j.count, at = new Float32Array(n), low = new Uint8Array(n), W = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) { let l = 0, r = 0; for (let a = 0; a < 4; a++) { const s = side[j.getComponent(i, a)], q = (W[i * 4 + a] = w.getComponent(i, a)); if (s > 0) r += q; else if (s < 0) l += q; if (Math.abs(s) === 2 && q > 0.05) low[i] = 1 }
    if (low[i]) for (let a = 0; a < 4; a++) { const s = side[j.getComponent(i, a)]; if (s * (r - l) < 0) W[i * 4 + a] = 0 } at[i] = r - l }
  const keep: number[] = []; for (let t = 0; t < ix.count; t += 3) { const v = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)], a = v.map(i => at[i]); if (v.some(i => low[i]) && Math.min(...a) < 0 && Math.max(...a) > 0) continue; keep.push(...v) }
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); geo.setIndex(keep)
}
/** q and -q are the same turn, but a spline between them passes through nothing and throws the limb around for a frame. Keep every key on the side of the one before it. */
export function searah(clips: THREE.AnimationClip[]) {
  for (const c of clips) for (const t of c.tracks) { if (!t.name.endsWith('.quaternion')) continue; const v = t.values, w = v.length / t.times.length, o = w === 12 ? 4 : 0
    for (let i = w; i < v.length; i += w) { let d = 0; for (let k = 0; k < 4; k++) d += v[i + o + k] * v[i - w + o + k]; if (d < 0) for (let k = 0; k < w; k++) v[i + k] = -v[i + k] } }
  return clips
}
export function loadBase(kind: 'masc' | 'femme'): Promise<Base> {
  let p = bases.get(kind)
  if (!p) {
    p = Promise.all([load('char_' + kind), load('anims_' + kind), loadJson<Fit>('fit_' + kind)]).then(([c, a, fit]) => {
      const parts = new Map<string, Part[]>(); let sk: THREE.Skeleton | null = null
      c.scene.traverse(o => { const m = o as THREE.SkinnedMesh; if (!m.isSkinnedMesh) return; sk ??= m.skeleton; const name = (m.parent && /^(body|hair|hijab|top|bottom|shoes|acc|hat|over|extra)_/.test(m.parent.name) ? m.parent.name : m.name); (parts.get(name) ?? parts.set(name, []).get(name)!).push({ geo: m.geometry, mat: (m.material as THREE.Material).name }) })
      const root = c.scene.getObjectByName('Armature')!, bare = cloneSkinned(root); const kill: THREE.Object3D[] = []; bare.traverse(o => { if ((o as THREE.Mesh).isMesh || o.type === 'Group') kill.push(o) }); kill.forEach(k => k !== bare && k.removeFromParent())
      for (const [n, l] of parts) if (/^(bottom_(?!plea|plaid)|shoes_)/.test(n)) for (const q of l) pisahKaki(q.geo, sk!.bones.map(b => b.name))
      // stored vertices are quantized; this takes them to metres in the bind pose
      bare.updateMatrixWorld(true); const b0 = sk!.bones[0].name, toModel = bare.matrixWorld.clone().invert().multiply(bare.getObjectByName(b0)!.matrixWorld).multiply(sk!.boneInverses[0])
      return { fit, toModel, parts, root: bare, inverses: sk!.boneInverses, names: sk!.bones.map(b => b.name), clips: searah(a.animations) }
    }); p.catch(() => bases.delete(kind)); bases.set(kind, p)
  }
  return p
}
const PATTERNS = new Map<string, THREE.CanvasTexture>()
/** Every fabric is drawn in code. White areas take the garment colour. */
function pattern(name: string) {
  let t = PATTERNS.get(name); if (t) return t; const n = 128, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d')!; x.fillStyle = '#fff'; x.fillRect(0, 0, n, n)
  const petals = (cx: number, cy: number) => { for (let i = 0; i < 4; i++) { x.save(); x.translate(cx, cy); x.rotate(Math.PI / 4 + (i * Math.PI) / 2); x.fillStyle = '#f6dfae'; x.beginPath(); x.ellipse(0, -23, 10.5, 19, 0, 0, 7); x.fill(); x.strokeStyle = '#6b4a3a'; x.lineWidth = 2.4; x.stroke(); x.restore() } }
  if (name === 'batik') { petals(64, 64); for (const a of [0, n]) for (const b of [0, n]) petals(a, b) }
  if (name === 'pat_plaid') { x.fillStyle = 'rgba(30,25,20,.30)'; x.fillRect(0, 14, n, 34); x.fillRect(14, 0, 34, n); x.fillStyle = 'rgba(30,25,20,.16)'; x.fillRect(0, 74, n, 16); x.fillRect(74, 0, 16, n); x.fillStyle = 'rgba(255,250,225,.62)'; x.fillRect(0, 60, n, 3.5); x.fillRect(60, 0, 3.5, n); x.fillRect(0, 108, n, 3.5); x.fillRect(108, 0, 3.5, n) }
  if (name === 'pat_knit') { x.lineWidth = 5; for (let y = -16; y < n + 16; y += 16) for (const cx of [32, 96]) { x.strokeStyle = 'rgba(90,60,45,.17)'; x.beginPath(); x.moveTo(cx - 15, y); x.quadraticCurveTo(cx - 2, y + 4, cx, y + 15); x.quadraticCurveTo(cx + 2, y + 4, cx + 15, y); x.stroke() } x.fillStyle = 'rgba(90,60,45,.10)'; for (const a of [8, 54, 72, 118]) x.fillRect(a, 0, 3.5, n) }
  if (name === 'pat_isle') { x.fillStyle = '#9a6a44'; x.fillRect(0, 12, n, 4); x.fillRect(0, 60, n, 4); for (let i = 0; i < 4; i++) { const a = i * 32 + 16; x.beginPath(); x.moveTo(a, 21); x.lineTo(a + 13, 38); x.lineTo(a, 55); x.lineTo(a - 13, 38); x.fill() } x.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { const a = i * 32 + 16; x.beginPath(); x.moveTo(a, 30); x.lineTo(a + 6, 38); x.lineTo(a, 46); x.lineTo(a - 6, 38); x.fill() } x.fillStyle = '#b98a5c'; for (let i = 0; i < 8; i++) for (const y of [80, 104]) x.fillRect(i * 16 + (y > 90 ? 9 : 2), y, 5, 5) }
  if (name === 'pat_floral') { const fl = (a: number, b: number, r: number, k: string) => { x.fillStyle = '#9db36c'; x.beginPath(); x.ellipse(a + r * 1.5, b + r * 1.1, r * 0.95, r * 0.42, 0.6, 0, 7); x.ellipse(a - r * 1.4, b + r * 1.2, r * 0.9, r * 0.4, -0.7, 0, 7); x.fill(); x.fillStyle = k; for (let i = 0; i < 5; i++) { x.beginPath(); x.arc(a + Math.cos(i * 1.257) * r * 0.75, b + Math.sin(i * 1.257) * r * 0.75, r * 0.56, 0, 7); x.fill() } x.fillStyle = '#f9dc7c'; x.beginPath(); x.arc(a, b, r * 0.4, 0, 7); x.fill() }; fl(32, 30, 12, '#ea8a5c'); fl(92, 58, 10, '#f0a878'); fl(38, 94, 9, '#e58f8a'); fl(102, 108, 8, '#ea8a5c') }
  t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (name === 'batik') t.repeat.set(2, 2); if (name === 'pat_knit' || name === 'pat_floral') t.repeat.set(1.5, 1.5); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2; PATTERNS.set(name, t); return t
}
const patMats = new Map<string, THREE.MeshLambertMaterial>(), patMat = (n: string) => patMats.get(n) ?? patMats.set(n, new THREE.MeshLambertMaterial({ vertexColors: true, map: pattern(n) })).get(n)!
const col = (h: string) => new THREE.Color(h), shade = (h: string, k: number) => { const c = col(h), l = { h: 0, s: 0, l: 0 }; c.getHSL(l); return new THREE.Color().setHSL(l.h, l.s, Math.max(0, Math.min(1, l.l * k))) }
/** Both sides are drawn, so looking up a trouser leg or sleeve shows cloth instead of a gap. */
const bodyMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, shadowSide: THREE.BackSide })

export class Character {
  /** Legs out on the sand instead of hanging from a chair. */ selonjor = false; /** Lying in a hammock, bent the way the cloth hangs. */ lengkung = false; /** Leaning back against a beach chair, in radians. */ sandar = 0; /** Seen through this person's own eyes, so the head stays out of the picture. */ mataSendiri = false; readonly group = new THREE.Group(); private base!: Base; private skeleton!: THREE.Skeleton; private meshes: THREE.Mesh[] = []; mixer!: THREE.AnimationMixer; private actions = new Map<string, THREE.AnimationAction>(); current = ''
  private canvas = document.createElement('canvas'); private tex = new THREE.CanvasTexture(this.canvas); private faceMat = new THREE.MeshLambertMaterial({ map: this.tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 })
  private face: FaceState = { mood: 'neutral', blink: false, talk: 0 }; private drawn = ''; private nextBlink = 2; look!: Look; ready = false; mood: Mood = 'neutral'; talking = false; private headYaw = 0; lookAt: THREE.Vector3 | null = null; bones = new Map<string, THREE.Bone>(); private held: THREE.Object3D | null = null; triangles = 0; private disposed = false
  /** World-space wrist targets; set while typing so hands stay on the keyboard for any body or desk. */
  handTargets: [THREE.Vector3 | null, THREE.Vector3 | null] | null = null; private kind = ''; private cane: THREE.Object3D | null = null
  /** Reference sheets only: build just these named meshes, for example ['hat_beret']. */
  solo: string[] | null = null; private item: THREE.Object3D | null = null; private itemName = ''; private wish: string | null = null; private pure = new Map<string, THREE.Quaternion>()
  constructor() { this.canvas.width = FW; this.canvas.height = FH; this.tex.flipY = false; this.tex.colorSpace = THREE.SRGBColorSpace; this.tex.anisotropy = 4 }
  async setLook(L: Look) {
    const b = await loadBase(L.base); if (this.disposed) return
    this.look = L
    if (this.kind !== L.base) {
      this.kind = L.base; this.base = b; this.group.clear(); this.meshes = []; const root = cloneSkinned(b.root); this.group.add(root); this.bones.clear(); root.traverse(o => { if ((o as THREE.Bone).isBone) this.bones.set(o.name, o as THREE.Bone) })
      // one extra bone at the crown lets loose hair trail behind the head
      const crown = new THREE.Bone(), hb = this.bones.get('head')!, hi = b.inverses[b.names.indexOf('head')]; crown.name = 'hair'; crown.position.set(0, 0.36, 0); hb.add(crown); this.bones.set('hair', crown)
      this.skeleton = new THREE.Skeleton([...b.names.map(n => this.bones.get(n)!), crown], [...b.inverses, new THREE.Matrix4().makeTranslation(0, -0.36, 0).multiply(hi)]); this.mixer = new THREE.AnimationMixer(root); this.actions.clear(); this.bobot.clear()
      for (const c of b.clips) { const a = this.mixer.clipAction(c); if (['sitDown', 'standUp'].includes(c.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true } this.actions.set(c.name, a) }
      const cur = this.current || 'idle'; this.current = ''; this.play(cur, 0)
      if (this.held) this.hold(this.held)
      if (this.cane) this.group.add(this.cane)
    }
    this.rebuild(); this.drawn = ''; this.ready = true
    const a = AGE[L.age ?? 'adult'], H = a.h * (L.tall ?? 1); this.root().scale.setScalar(H)
    if (!this.solo) { if (L.cane && !this.cane) { const P = await props(); if (!this.disposed && this.look.cane) this.setCane(new THREE.Mesh(P.get('cane')!, matte)) } else if (!L.cane) this.setCane(null); await this.equip(this.wish === null ? L.hand : this.wish || undefined) }
  }
  private root() { return this.bones.get('root')!.parent! }
  /** Parent any object to a named attachment point. Returns a function that takes it off again. */
  attach(o: THREE.Object3D, at: Socket) { this.bones.get(SOCKETS[at])!.add(o); return () => { o.removeFromParent() } }
  /** Put a handheld prop in the hand it belongs to, or pass nothing to empty the hands. */
  async equip(name?: string) {
    this.wish = name ?? ''; if (!this.bones.size) return
    if ((name ?? '') === this.itemName && this.item?.parent) return
    this.item?.removeFromParent(); this.item = null; this.itemName = name ?? ''; const d = name ? HELD[name] : undefined; if (!d) return
    const g = (await props()).get(name === 'phoneLie' ? 'phone' : name!); if (!g || this.disposed || this.itemName !== name) return
    const m = new THREE.Mesh(g, matte); m.position.set(...d.pos); m.rotation.set(...d.rot); m.scale.setScalar(d.s ?? 1); m.castShadow = true; this.item = m; this.attach(m, d.at)
  }
  private rebuild() {
    const L = this.look, P = this.base.parts, dress = DRESS.has(L.top), on: string[] = [`top_${L.top}`, `shoes_${L.shoes}`]; if (!dress) on.push(`bottom_${L.bottom}`); else if (L.shoes !== 'boots') on.push('extra_socks')
    const hj = !!L.hijab && P.has('hijab_' + L.hijab), hat = (!hj || L.hat === 'toga') && L.hat && L.hat !== 'none' ? L.hat : ''
    if (hj) on.push('hijab_' + L.hijab); else if (L.hair && P.has('hair_' + L.hair)) on.push('hair_' + L.hair)
    if (hat) on.push('hat_' + hat); if (L.over) on.push('over_' + L.over); if (L.bag && L.bag !== 'none') on.push('extra_' + L.bag); if (L.neck && L.neck !== 'none' && !hj) on.push('extra_' + L.neck); if (L.nose && L.nose !== 'button') on.push('extra_nose_' + L.nose); if (L.beard) on.push('extra_beard'); for (const e of L.extras ?? []) if (!(hj && /pearl|daisyear/.test(e))) on.push('extra_' + e)
    if (L.acc !== 'none' && !(L.acc === 'headphones' && (hj || hat))) on.push('acc_' + L.acc)
    const worn = on.filter(n => P.has(n)), hide = new Set([...worn.flatMap(n => HIDES[n] ?? []), ...(hj || (/^(bob|long)$/.test(L.hair ?? '') && !this.solo) ? ['ears'] : [])]), names = [...[...P.keys()].filter(n => n.startsWith('body_') && n !== 'body_face' && !hide.has(n.slice(5))), ...worn]
    this.fitTo = hat ? 'hat_' + hat : on.includes('acc_headphones') ? 'acc_headphones' : ''
    if (this.solo) names.splice(0, names.length, ...this.solo.filter(n => P.has(n) && n !== 'body_face'))
    const skin = col(SKINS[L.skin] ?? SKINS[2]), tone = (name: string, mat: string): THREE.Color => {
      if (mat === 'skin') return skin; if (mat === 'hair') return col(L.hairColor ?? '#3a2a26').multiplyScalar(1.22); if (FIXED[mat] && !(mat === 'sole' && L.shoes === 'loafers')) return col(FIXED[mat]); if (mat === 'inner') return col(L.innerColor ?? '#f8ead2')
      const main = name.startsWith('top') ? L.topColor : name.startsWith('bottom') ? L.bottomColor : name.startsWith('shoes') ? L.shoesColor : name.startsWith('hijab') ? L.hijabColor ?? '#7d6189' : name.startsWith('hat') ? L.hatColor ?? '#ecdcc8' : name.startsWith('over') ? L.overColor ?? '#6d4632' : name === 'extra_headset' ? L.neckColor ?? '#f3e9dc' : L.neck && name === 'extra_' + L.neck && L.neckColor ? L.neckColor : /bag|satchel|backpack|towel|scarf/.test(name) ? L.bagColor ?? '#e6d5b8' : L.accColor ?? '#3a2b28'
      if (mat === 'cuff') return col(L.cuffColor ?? '#cfc3a4'); if (mat === 'accent') return name.startsWith('acc') ? col(main) : name === 'over_cafe' ? col('#8a5a3c') : shade(main, name.startsWith('top') || name.startsWith('bottom') ? 0.88 : 0.76); return col(main)
    }
    type Src = { geo: THREE.BufferGeometry; c: THREE.Color; hair?: boolean }; const solid: Src[] = [], pats = new Map<string, Src[]>()
    for (const n of names) for (const p of P.get(n)!) { const pat = p.mat === 'batik' || p.mat.startsWith('pat_'), k = p.mat; const c = pat && k === 'pat_knit' && n === 'top_pinafore' ? col(L.innerColor ?? '#f8ead2') : tone(n, p.mat); if (pat) (pats.get(k) ?? pats.set(k, []).get(k)!).push({ geo: p.geo, c }); else solid.push({ geo: p.geo, c, hair: n.startsWith('hair_') }) }
    for (const m of this.meshes) { m.removeFromParent(); if (m.userData.own) m.geometry.dispose() } this.meshes = []; this.triangles = 0
    const add = (g: THREE.BufferGeometry, m: THREE.Material, own: boolean, shadow = true) => { const s = new THREE.SkinnedMesh(g, m); s.bind(this.skeleton, new THREE.Matrix4()); s.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.8, 0), 1.9); s.castShadow = shadow; s.userData.own = own; this.group.add(s); this.meshes.push(s); this.triangles += (g.index?.count ?? 0) / 3 }
    if (solid.length) add(this.merge(solid, false), bodyMat, true)
    for (const [k, src] of pats) add(this.merge(src, true), patMat(k), true)
    if (this.solo && !this.solo.includes('body_face')) return
    const f = P.get('body_face')![0].geo; add(f, this.faceMat, false, false); this.meshes.at(-1)!.renderOrder = 2
  }
  /** Bakes tint and body shape into one geometry, so a dressed character is 2-3 draw calls. */
  private merge(src: { geo: THREE.BufferGeometry; c: THREE.Color; hair?: boolean }[], uv: boolean) {
    const n = src.reduce((a, s) => a + s.geo.getAttribute('position').count, 0), pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), cl = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4), uvs = uv ? new Float32Array(n * 2) : null, idx: number[] = []; let o = 0
    for (const { geo, c, hair } of src) {
      const p = geo.getAttribute('position'), q = geo.getAttribute('normal'), k = geo.getAttribute('color'), j = geo.getAttribute('skinIndex'), w = geo.getAttribute('skinWeight'), t = geo.getAttribute('uv'), mo = geo.morphAttributes.position?.[0], b = this.look.body
      for (let i = 0; i < p.count; i++) {
        const v = (o + i) * 3; pos[v] = p.getX(i) + (mo ? mo.getX(i) * b : 0); pos[v + 1] = p.getY(i) + (mo ? mo.getY(i) * b : 0); pos[v + 2] = p.getZ(i) + (mo ? mo.getZ(i) * b : 0); nor[v] = q.getX(i); nor[v + 1] = q.getY(i); nor[v + 2] = q.getZ(i)
        cl[v] = (k ? k.getX(i) : 1) * c.r; cl[v + 1] = (k ? k.getY(i) : 1) * c.g; cl[v + 2] = (k ? k.getZ(i) : 1) * c.b
        const s = (o + i) * 4; let sum = 0; for (let a = 0; a < 4; a++) { si[s + a] = j.getComponent(i, a); sum += sw[s + a] = w.getComponent(i, a) } for (let a = 0; a < 4; a++) sw[s + a] /= sum || 1
        if (uvs && t) { uvs[(o + i) * 2] = t.getX(i); uvs[(o + i) * 2 + 1] = t.getY(i) }
      }
      const ix = geo.index!; if (hair) this.dressHair(pos, nor, si, sw, o, p.count, ix); for (let i = 0; i < ix.count; i++) idx.push(ix.getX(i) + o); o += p.count
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(cl, 3)); g.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); g.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); if (uvs) g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2)); g.setIndex(idx); return g
  }
  private fitTo = ''; private swing = { x: 0, z: 0, vx: 0, vz: 0, px: NaN, py: 0, pz: 0, yaw: 0 }
  /** Tucks hair under whatever is worn on the head, then hands the loose ends to the swinging bone. */
  private dressHair(pos: Float32Array, nor: Float32Array, si: Uint16Array, sw: Float32Array, o: number, n: number, ix: THREE.BufferAttribute) {
    const F = this.base.fit, hat = F.hats[this.fitTo], M = this.base.toModel, back = M.clone().invert(), v = new THREE.Vector3(), O = new THREE.Vector3(...(hat ?? Object.values(F.hats)[0]).o), at = (T: number[], a: number, e: number) => T[Math.min(F.el - 1, e) * F.az + (a % F.az)] / 1000, mix = (T: number[], a: number, e: number, x: number, y: number) => (at(T, a, e) * (1 - x) + at(T, a + 1, e) * x) * (1 - y) + (at(T, a, e + 1) * (1 - x) + at(T, a + 1, e + 1) * x) * y
    if (hat) {
      const moved = new Uint8Array(n)
      for (let i = 0; i < n; i++) {
        const k = (o + i) * 3; v.set(pos[k], pos[k + 1], pos[k + 2]).applyMatrix4(M).sub(O); const r = v.length(), A = (((Math.atan2(v.x, v.z) / (Math.PI * 2)) + 1) % 1) * F.az, E = ((Math.asin(v.y / r) * 180) / Math.PI + 60) / 150 * (F.el - 1); if (E < 0) continue
        const a = Math.floor(A), e = Math.floor(E), skin = mix(F.skull, a, e, A - a, E - e), lim = Math.max(mix(hat.r, a, e, A - a, E - e), skin + 0.007)
        const soft = Math.max(lim * 0.9, Math.min(r, skin)); if (r <= soft) continue; const to = soft + (lim - soft) * (1 - Math.exp(-(r - soft) / (lim - soft))); if (r - to < 0.0004) continue
        v.multiplyScalar(to / r).add(O).applyMatrix4(back); pos[k] = v.x; pos[k + 1] = v.y; pos[k + 2] = v.z; moved[i] = 1
      }
      const N = new Float32Array(n * 3), p = (i: number, t: THREE.Vector3) => t.fromArray(pos, (o + i) * 3), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
      for (let t = 0; t < ix.count; t += 3) { const i = [ix.getX(t), ix.getX(t + 1), ix.getX(t + 2)]; if (!moved[i[0]] && !moved[i[1]] && !moved[i[2]]) continue; p(i[0], a); p(i[1], b).sub(a); p(i[2], c).sub(a); b.cross(c); for (const j of i) { N[j * 3] += b.x; N[j * 3 + 1] += b.y; N[j * 3 + 2] += b.z } }
      for (let i = 0; i < n; i++) if (moved[i]) { a.fromArray(N, i * 3); if (a.lengthSq() > 0) a.normalize().toArray(nor, (o + i) * 3) }
    }
    const free = SWING[this.look.hair ?? ''] ?? 0; if (!free) return; const head = this.base.names.indexOf('head'), H = this.base.names.length
    for (let i = 0; i < n; i++) {
      v.fromArray(pos, (o + i) * 3).applyMatrix4(M).sub(O); const w = Math.min(1, Math.max(0, (Math.hypot(v.x, v.y * 0.8, v.z) - 0.27) / 0.26)) * Math.min(1, Math.max(0, (0.24 - v.y) / 0.3)) * free; if (w <= 0) continue
      const s = (o + i) * 4; let q = -1, z = 0; for (let a = 0; a < 4; a++) { if (si[s + a] === head && sw[s + a] > 0) q = a; if (sw[s + a] < sw[s + z]) z = a } if (q < 0 || z === q || sw[s + z] > 0.001) continue
      si[s + z] = H; sw[s + z] = sw[s + q] * w; sw[s + q] *= 1 - w
    }
  }
  /** A damped spring: hair lags when the head moves or turns, then settles. */
  private swingHair(dt: number) {
    const b = this.bones.get('hair'), hd = this.bones.get('head'); if (!b || !hd || !SWING[this.look.hair ?? '']) return; const s = this.swing; hd.updateWorldMatrix(true, false)
    const e = hd.matrixWorld.elements, k = Math.hypot(e[0], e[1], e[2]) || 1, yaw = Math.atan2(e[8], e[10]), first = Number.isNaN(s.px), dx = first ? 0 : (e[12] - s.px) / k, dy = first ? 0 : (e[13] - s.py) / k, dz = first ? 0 : (e[14] - s.pz) / k; let dw = first ? 0 : yaw - s.yaw; dw = Math.atan2(Math.sin(dw), Math.cos(dw)); s.px = e[12]; s.py = e[13]; s.pz = e[14]; s.yaw = yaw
    if (dt <= 0 || Math.abs(dx) + Math.abs(dy) + Math.abs(dz) > 0.5) return; const h = Math.min(dt, 0.05), c = Math.cos(yaw), n = Math.sin(yaw), side = (dx * c - dz * n) / dt, fwd = (dx * n + dz * c) / dt, t = performance.now() / 1000
    const tx = Math.max(-0.3, Math.min(0.3, fwd * 0.16 + (dy / dt) * 0.10)) + Math.sin(t * 1.3) * 0.012, tz = Math.max(-0.3, Math.min(0.3, -side * 0.16 - (dw / dt) * 0.045)) + Math.sin(t * 0.9 + 1) * 0.014
    s.vx += ((tx - s.x) * 90 - s.vx * 9) * h; s.vz += ((tz - s.z) * 90 - s.vz * 9) * h; s.x = Math.max(-0.35, Math.min(0.35, s.x + s.vx * h)); s.z = Math.max(-0.35, Math.min(0.35, s.z + s.vz * h)); b.rotation.set(s.x, 0, s.z)
  }
  /** Neutral A-pose: the exact bind pose the rig was built in. */
  bind() { this.mixer?.stopAllAction(); this.bobot.clear(); this.current = 'apose'; this.base.root.traverse(o => { const b = this.bones.get(o.name); if (b) { b.position.copy(o.position); b.quaternion.copy(o.quaternion); b.scale.copy(o.scale) } }) }
  play(name: string, fade = 0.22, speed = 1) {
    if (name === 'apose') { if (this.skeleton) this.bind(); else this.current = 'apose'; return }
    const a = this.actions.get(name); if (!a) return; a.timeScale = speed; if (this.current === name) return
    // picked up again while still fading out: carry on from there, so quick taps never make the legs jump
    const w = this.bobot; if (!(w.get(name)! > 0) || a.loop === THREE.LoopOnce) { a.reset(); a.timeScale = speed; w.set(name, 0) } a.enabled = true; a.play(); this.current = name; this.laju = fade > 0 ? 1 / fade : Infinity; this.timbang(0)
  }
  private bobot = new Map<string, number>(); private laju = Infinity
  /** Every clip's share of the pose slides towards all or nothing. */
  private timbang(dt: number) {
    const k = this.laju === Infinity ? 1 : this.laju * dt; for (const [n, w] of this.bobot) { const a = this.actions.get(n); if (!a) { this.bobot.delete(n); continue } const q = n === this.current ? Math.min(1, w + k) : Math.max(0, w - k); if (!q && n !== this.current) { a.stop(); this.bobot.delete(n) } else { this.bobot.set(n, q); a.setEffectiveWeight(q) } }
  }
  duration(name: string) { return this.actions.get(name)?.getClip().duration ?? 1 }
  /** Walking stick: follows the right hand but always stands upright. */
  setCane(o: THREE.Object3D | null) { this.cane?.removeFromParent(); this.cane = o; if (o) this.group.add(o) }
  /** Where the eyes are right now. */
  mata(v: THREE.Vector3) { this.group.updateWorldMatrix(true, true); return this.bones.get('head')!.getWorldPosition(v) }
  hold(o: THREE.Object3D | null) { this.held?.removeFromParent(); this.held = o; const h = this.bones.get('handR'); if (o && h) h.add(o) }
  update(dt: number) {
    if (!this.ready) return
    // additive layers (look-at, stoop) are removed before the mixer runs, so they never pile up on a held pose
    for (const m of [this.pure, this.asli]) for (const [n, q] of m) this.bones.get(n)?.quaternion.copy(q)
    this.asli.clear()
    if (this.current !== 'apose') { this.timbang(dt); this.mixer.update(dt) }
    for (const n of ['spine', 'head']) this.pure.set(n, (this.pure.get(n) ?? new THREE.Quaternion()).copy(this.bones.get(n)!.quaternion))
    // sitting on the ground: the chair pose with the legs stretched out and the back leaning a little
    if (this.lengkung) { for (const n of ['calfL', 'calfR', 'thighL', 'thighR', 'spine', 'head']) this.pure.set(n, (this.pure.get(n) ?? new THREE.Quaternion()).copy(this.bones.get(n)!.quaternion)); for (const s of ['L', 'R']) { this.bones.get('calf' + s)!.quaternion.slerp(REST, 0.9); this.bones.get('thigh' + s)!.rotateX(0.62) } this.bones.get('spine')!.rotateX(0.3) } else if (this.selonjor) { for (const n of ['calfL', 'calfR', 'thighL', 'thighR']) this.pure.set(n, (this.pure.get(n) ?? new THREE.Quaternion()).copy(this.bones.get(n)!.quaternion)); for (const s of ['L', 'R']) this.bones.get('calf' + s)!.quaternion.slerp(REST, this.sandar ? 1 : 0.86); if (this.sandar) for (const s of ['L', 'R']) this.bones.get('thigh' + s)!.rotateX(-0.1); this.bones.get('spine')!.rotateX(-0.2 - this.sandar); this.bones.get('head')!.rotateX(-0.12 + this.sandar * 0.75) } else for (const n of ['calfL', 'calfR', 'thighL', 'thighR']) this.pure.delete(n)
    const age = AGE[this.look.age ?? 'adult']; this.bones.get('head')!.scale.setScalar(this.mataSendiri ? 0.001 : age.head)
    if (age.stoop && this.current !== 'apose' && this.current !== 'sleep') { this.bones.get('spine')!.rotateX(age.stoop); this.bones.get('head')!.rotateX(-age.stoop * 0.75) }
    // look-at: a gentle additive head turn
    const head = this.bones.get('head')!; let yaw = 0
    if (this.lookAt) { const p = this.group.worldToLocal(this.lookAt.clone()); yaw = Math.max(-0.95, Math.min(0.95, Math.atan2(p.x, p.z))); if (p.z < -0.2) yaw *= 0.4 }
    this.headYaw += (yaw - this.headYaw) * Math.min(1, dt * 6); if (Math.abs(this.headYaw) > 0.002) head.rotateY(this.headYaw)
    this.swingHair(dt)
    if (this.cane) { const h = this.bones.get('handR')!; h.updateWorldMatrix(true, false); const w = this.group.worldToLocal(h.getWorldPosition(new THREE.Vector3())); this.cane.position.set(w.x - 0.02, 0, w.z + 0.035); this.cane.scale.y = Math.max(0.6, (w.y + 0.0) / 0.625); this.cane.visible = w.y > 0.3 && w.y < 1 }
    if (this.handTargets) this.tuju = this.handTargets; this.raih = Math.max(0, Math.min(1, this.raih + (this.handTargets ? dt * 5 : -dt * 7))); if (this.footTargets) { this.group.updateMatrixWorld(true); this.kayuh('L', this.footTargets[0]); this.kayuh('R', this.footTargets[1]) }
    if (this.raih > 0 && this.tuju) { this.ingat('upperarm', 'forearm', 'hand'); this.group.updateMatrixWorld(true); if (this.tuju[0]) this.reach('L', this.tuju[0]); if (this.tuju[1]) this.reach('R', this.tuju[1]) }
    this.nextBlink -= dt; if (this.nextBlink < -0.11) this.nextBlink = 1.8 + Math.random() * 3.4
    const t = this.talking ? Math.max(0, Math.sin(performance.now() / 62) * 0.6 + Math.sin(performance.now() / 37) * 0.4) : 0; this.face = { mood: this.mood, blink: this.nextBlink < 0, talk: Math.round(t * 3) / 3 }
    const key = `${this.mood}${this.face.blink}${this.face.talk}`; if (key !== this.drawn) { this.drawn = key; drawFace(this.canvas.getContext('2d')!, this.look, this.face); this.tex.needsUpdate = true }
  }
  /** World-space ankle targets, for pedals. */
  footTargets: [THREE.Vector3, THREE.Vector3] | null = null; /** What the clip itself asked for, put back before the next frame. */ private asli = new Map<string, THREE.Quaternion>()
  private ingat(...names: string[]) { for (const n of names) for (const s of ['L', 'R']) if (!this.asli.has(n + s)) this.asli.set(n + s, this.bones.get(n + s)!.quaternion.clone()) }
  /** Two-bone leg: the ankle goes to the pedal and the knee always bends forwards. */
  private kayuh(side: 'L' | 'R', goal: THREE.Vector3) {
    this.ingat('thigh', 'calf', 'foot'); const th = this.bones.get('thigh' + side)!, ca = this.bones.get('calf' + side)!, fo = this.bones.get('foot' + side)!, H = th.getWorldPosition(new THREE.Vector3()), K = ca.getWorldPosition(new THREE.Vector3()), F = fo.getWorldPosition(new THREE.Vector3()), keep = fo.getWorldQuaternion(new THREE.Quaternion()), l1 = H.distanceTo(K), l2 = K.distanceTo(F), v = goal.clone().sub(H), d = Math.max(Math.abs(l1 - l2) + 0.01, Math.min((l1 + l2) * 0.995, v.length())), u = v.normalize(), front = new THREE.Vector3(0, 0, 1).applyQuaternion(this.group.getWorldQuaternion(new THREE.Quaternion())), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), pole = front.addScaledVector(u, -front.dot(u)).normalize(), knee = H.clone().addScaledVector(u, a).addScaledVector(pole, Math.sqrt(Math.max(0, l1 * l1 - a * a)))
    const aim = (b: THREE.Object3D, from: THREE.Vector3, now: THREE.Vector3, to: THREE.Vector3) => { const q = new THREE.Quaternion().setFromUnitVectors(now.clone().sub(from).normalize(), to.clone().sub(from).normalize()), w = b.getWorldQuaternion(new THREE.Quaternion()).premultiply(q); b.quaternion.copy(b.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(w)); b.updateMatrixWorld(true) }
    aim(th, H, K, knee); ca.getWorldPosition(K); fo.getWorldPosition(F); aim(ca, K, F, H.addScaledVector(u, d)); fo.quaternion.copy(ca.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(keep))
  }
  /** How far the hands have come towards their targets, so they travel there instead of jumping. */ private raih = 0; private tuju: [THREE.Vector3 | null, THREE.Vector3 | null] | null = null
  /** Runtime two-bone IK correction (CCD, two passes, capped) on top of the baked clip. */
  private reach(side: 'L' | 'R', goal: THREE.Vector3) {
    const up = this.bones.get('upperarm' + side)!, lo = this.bones.get('forearm' + side)!, ha = this.bones.get('hand' + side)!, h = new THREE.Vector3(), j = new THREE.Vector3(), keep = ha.getWorldQuaternion(new THREE.Quaternion())
    ha.getWorldPosition(h); if (h.distanceTo(goal) > 0.5) return; const k = this.raih, target = h.clone().lerp(goal, k * k * (3 - 2 * k))
    for (let i = 0; i < 3; i++) for (const b of [lo, up]) { ha.getWorldPosition(h); b.getWorldPosition(j); const q = new THREE.Quaternion().setFromUnitVectors(h.sub(j).normalize(), target.clone().sub(j).normalize()), w = b.getWorldQuaternion(new THREE.Quaternion()).premultiply(q), pq = b.parent!.getWorldQuaternion(new THREE.Quaternion()).invert(); b.quaternion.copy(pq.multiply(w)); b.updateMatrixWorld(true) }
    ha.quaternion.copy(lo.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(keep))
  }
  dispose() { this.disposed = true; for (const m of this.meshes) if (m.userData.own) m.geometry.dispose(); this.tex.dispose(); this.faceMat.dispose(); this.group.removeFromParent() }
}
