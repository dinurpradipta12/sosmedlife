import { PetModel } from './pet'
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { C, PROPS } from '../core/content'
import type { Environment, KosPlan } from '../core/schema'
import { buildRoom, floorOf, panes } from './kamar'
import { pemandangan } from './pemandangan'
import { alam, alamGround } from './alam'
import { matte, props } from './assets'
const paint = (g: THREE.BufferGeometry, hex: string) => { const c = new THREE.Color(hex), n = g.getAttribute('position').count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3); g.setAttribute('color', new THREE.BufferAttribute(a, 3)); g.deleteAttribute('uv'); return g }
export const box = (x: number, y: number, z: number, w: number, h: number, d: number, c: string) => paint(new THREE.BoxGeometry(w, h, d).translate(x, y, z), c)
export function canvas(w: number, h: number, f: (c: CanvasRenderingContext2D) => void) { const e = document.createElement('canvas'); e.width = w; e.height = h; f(e.getContext('2d')!); const t = new THREE.CanvasTexture(e); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t }
let seed = 1; const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }

function floorTexture(env: Environment) {
  const [W, D] = env.size, S = 110; seed = 7
  if (env.ground === 'tile') return canvas(W * S * 0.7, D * S * 0.7, c => { const t = 54; for (let j = 0; j * t < D * S; j++) for (let i = 0; i * t < W * S; i++) { c.fillStyle = (i + j) % 2 ? '#f7ede2' : '#eddccb'; c.fillRect(i * t, j * t, t, t); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(i * t + 4, j * t + 4, t - 8, 3) } })
  return canvas(W * S, D * S, c => { const base = new THREE.Color(env.floor); const pw = 46; for (let y = 0; y < D * S; y += pw) { let x = -rnd() * 200; while (x < W * S) { const l = 190 + rnd() * 150, k = 0.94 + rnd() * 0.1; c.fillStyle = '#' + base.clone().multiplyScalar(k).getHexString(); c.fillRect(x, y, l, pw); c.fillStyle = 'rgba(90,50,30,.20)'; c.fillRect(x, y, 2, pw); c.fillRect(x, y, l, 2); x += l } } })
}
const EXT = 9
/** How much further out the backdrop stands around a place larger than the usual 23 by 13. */
const spread = (env: Environment) => [Math.max(0, (env.size[0] - 25) / 2), Math.max(0, (env.size[1] - 13) / 2)]
function groundTexture(env: Environment) {
  const W = env.size[0] + EXT * 2, D = env.size[1] + EXT * 2, PX = W > 50 ? 2048 : 1408, S = PX / W, X = (x: number) => (x + W / 2) * S, Z = (z: number) => (z + D / 2) * S, oz = spread(env)[1]; seed = 11
  if (env.ground === 'pantai' || env.ground === 'bukit') return alamGround(env, canvas, rnd)
  if (env.ground === 'plaza') return canvas(1408, D * S, c => { c.fillStyle = '#e3cfb2'; c.fillRect(0, 0, 1408, D * S); const t = 0.8 * S; for (let j = 0; j * t < D * S; j++) for (let i = -1; i * t < 1408; i++) { c.fillStyle = ['#f3e3c8', '#eed9ba', '#f7ead3', '#ead2b2'][Math.floor(rnd() * 4)]; c.beginPath(); c.roundRect(i * t + (j % 2) * t * 0.5 + 1.5, j * t + 1.5, t - 3, t - 3, 5); c.fill() } for (const [r, col] of [[3.9, '#d9a98a'], [3.55, '#f5e6cd'], [2.6, '#e9c9a4']] as const) { c.fillStyle = col; c.beginPath(); c.arc(X(0), Z(1.7), r * S, 0, 7); c.fill() } c.strokeStyle = 'rgba(150,110,80,.35)'; c.lineWidth = 2; for (let k = 0; k < 24; k++) { const a = (k / 24) * 6.283; c.beginPath(); c.moveTo(X(Math.cos(a) * 1.4), Z(1.7 + Math.sin(a) * 1.4)); c.lineTo(X(Math.cos(a) * 3.9), Z(1.7 + Math.sin(a) * 3.9)); c.stroke() } c.fillStyle = '#b9afb4'; c.fillRect(0, Z(7.2), 1408, 3 * S); c.fillStyle = '#fff3dc'; for (let i = 0; i < 40; i++) c.fillRect(i * 44, Z(8.65), 24, 4); c.fillStyle = '#f1e3cb'; c.fillRect(0, Z(6.7), 1408, 0.5 * S); c.fillStyle = '#b7d98f'; c.fillRect(0, Z(10.2), 1408, 9 * S); c.fillRect(0, 0, 1408, Z(-7.4)) })
  return canvas(PX, D * S, c => {
    c.fillStyle = env.floor; c.fillRect(0, 0, PX, D * S)
    for (let i = 0; i < 90 * PX / 1408; i++) { c.fillStyle = i % 2 ? 'rgba(146,196,104,.55)' : 'rgba(190,220,140,.45)'; c.beginPath(); c.ellipse(rnd() * PX, rnd() * D * S, 26 + rnd() * 50, 18 + rnd() * 34, rnd() * 3, 0, 7); c.fill() }
    for (let i = 0; i < 1500 * PX / 1408; i++) { const x = rnd() * PX, y = rnd() * D * S, r = 1.6 + rnd() * 1.7; c.fillStyle = rnd() > 0.5 ? 'rgba(112,166,82,.55)' : 'rgba(208,232,158,.6)'; for (const a of [0, 2.1, 4.2]) { c.beginPath(); c.arc(x + Math.cos(a) * r, y + Math.sin(a) * r, r, 0, 7); c.fill() } }
    const strip = (k: number, col: string) => { c.strokeStyle = col; c.lineCap = 'round'; for (const [x1, z1, x2, z2, w] of env.paths ?? []) { c.lineWidth = (w + k) * S; c.beginPath(); c.moveTo(X(x1), Z(z1)); c.lineTo(X(x2), Z(z2)); c.stroke() } }
    strip(0.34, '#9cc173'); strip(0.12, '#d9b98a'); strip(0, '#ecd3a5')
    for (const [x1, z1, x2, z2, w] of env.paths ?? []) { const L = Math.hypot(x2 - x1, z2 - z1), n = Math.round(L * w * 3.2); for (let i = 0; i < n; i++) { const t = rnd(), o = (rnd() - 0.5) * w * 0.82, x = x1 + (x2 - x1) * t - ((z2 - z1) / L) * o, z = z1 + (z2 - z1) * t + ((x2 - x1) / L) * o; c.fillStyle = ['#f6e4c0', '#e2c594', '#f1dab0'][i % 3]; c.beginPath(); c.ellipse(X(x), Z(z), (0.1 + rnd() * 0.12) * S, (0.07 + rnd() * 0.07) * S, rnd() * 3, 0, 7); c.fill() } }
    c.fillStyle = '#f4e6bd'; c.fillRect(0, Z(7.1 + oz), PX, 0.5 * S); c.fillStyle = '#86cbd8'; c.fillRect(0, Z(7.5 + oz), PX, 2.6 * S); c.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 46; i++) { c.beginPath(); c.ellipse(rnd() * PX, Z(7.8 + rnd() * 2 + oz), 16 + rnd() * 18, 1.8, 0, 0, 7); c.fill() } c.fillStyle = '#9cc173'; c.fillRect(0, Z(10.1 + oz), PX, 9 * S)
  })
}
export interface BuiltWorld { group: THREE.Group; walls: { side: string; obj: THREE.Object3D }[]; chair: THREE.Object3D | null; cat: PetModel | null; fruit: THREE.Object3D | null; /** Moving parts, such as escalator steps. */ live?: (dt: number) => void; /** The lift cabin. */ lift?: THREE.Object3D; dispose: () => void; triangles: number }
/** Loads the models that are baked at runtime, only when something in the list needs them. */
export async function need(ids: string[]) {
  const P = await props(), miss = ids.filter(p => !P.has(p)); if (!miss.length) return P
  const [{ TOWN }, { MALL }, { PETSHOP }, { bake, reseed }, { LUAR }, { KAFE_PROPS }, { RS_PROPS }, { RUMAH_PROPS }] = await Promise.all([import('./town/town'), import('./town/mall'), import('./town/petshop'), import('./town/kit'), import('./town/luar'), import('./town/kafe'), import('./town/rs'), import('./town/rumah')]); for (const p of miss) if (!P.has(p)) { const f = TOWN[p] ?? MALL[p] ?? PETSHOP[p] ?? LUAR[p] ?? KAFE_PROPS[p] ?? RS_PROPS[p] ?? RUMAH_PROPS[p]; if (f) { reseed(77); P.set(p, bake(f)); await new Promise(r => setTimeout(r)) } } return P
}
export async function buildWorld(id: string, env: Environment & { plan?: KosPlan; house?: string; chair?: { prop: string; x: number; z: number; r: number } }, slots: Record<string, string | null>, flags: Record<string, number>, wall?: string): Promise<BuiltWorld> {
  const P = await need(env.placements.map(p => p.prop).filter((p): p is string => !!p)), group = new THREE.Group(), own: { dispose(): void }[] = [], buckets: Record<string, THREE.BufferGeometry[]> = { main: [], n: [], s: [], e: [], w: [], hang: [], far: [] }; let tris = 0
  const inst = (prop: string, x: number, y: number, z: number, r: number) => P.get(prop)!.clone().applyMatrix4(new THREE.Matrix4().makeRotationY((r * Math.PI) / 180).setPosition(x, y, z))
  const single = (prop: string, x: number, y: number, z: number, r: number) => { const m = new THREE.Mesh(P.get(prop)!, matte); m.position.set(x, y, z); m.rotation.y = (r * Math.PI) / 180; m.castShadow = m.receiveShadow = true; group.add(m); return m }
  let chair: THREE.Object3D | null = null, cat: PetModel | null = null, fruit: THREE.Object3D | null = null
  for (const p of env.placements) { const prop = p.prop ?? C.items.find(i => i.id === slots[p.slot!])?.prop; if (!prop || !P.has(prop) || (p.unlessFlag && p.unlessFlag in flags)) continue; buckets[p.wall ?? (p.hang ? 'hang' : 'main')].push(inst(prop, p.x, p.y ?? 0, p.z, p.r)) }
  const [W, D] = env.size
  if (env.chair) chair = single(env.chair.prop, env.chair.x, 0, env.chair.z, env.chair.r)
  const floor = env.indoor ? new THREE.PlaneGeometry(W, D) : new THREE.PlaneGeometry(W + EXT * 2, D + EXT * 2); floor.rotateX(-Math.PI / 2); const plan = env.plan, ft = plan ? floorOf(plan.pattern, W, D, env.floor) : env.indoor ? floorTexture(env) : groundTexture(env), fm = new THREE.MeshLambertMaterial({ map: ft }), fl = new THREE.Mesh(floor, fm); fl.receiveShadow = true; group.add(fl); own.push(floor, ft, fm)
  let live: BuiltWorld['live'], lift: BuiltWorld['lift']
  if (env.up) { const { buildMall } = await import('./mall'); const m = buildMall(buckets, env, fm); group.add(...m.add); own.push({ dispose: m.dispose }); live = m.live; lift = m.lift }
  else if (plan) {
    buildRoom(buckets, plan, W, D, id === 'room' && wall ? wall : env.wall!); const z = plan.zone, gl = panes(plan, W, D); if (gl) { group.add(gl); own.push({ dispose: () => gl.children.forEach(c => ((c as THREE.Mesh).geometry.dispose(), ((c as THREE.Mesh).material as THREE.Material).dispose())) }) }
    if (z) { const [a, b, c, d] = z.rect, zg = new THREE.PlaneGeometry(c - a, d - b).rotateX(-Math.PI / 2).translate((a + c) / 2, 0.006, (b + d) / 2), zt = floorOf(z.pattern, c - a, d - b, '#c9765a'), zm = new THREE.MeshLambertMaterial({ map: zt }), m = new THREE.Mesh(zg, zm); m.receiveShadow = true; group.add(m); own.push(zg, zt, zm) }
    for (const q of plan.petak?.rooms ?? []) { const [a, b, c, d] = q.rect, zg = new THREE.PlaneGeometry(c - a, d - b).rotateX(-Math.PI / 2).translate((a + c) / 2, 0.006, (b + d) / 2), zt = floorOf(q.pattern, c - a, d - b, q.color), zm = new THREE.MeshLambertMaterial({ map: zt }), m = new THREE.Mesh(zg, zm); m.receiveShadow = true; group.add(m); own.push(zg, zt, zm) }
    const up = plan.up ?? 0; buckets.main.push(box(0, -0.12, 0, W + 0.3, 0.22, D + 0.3, plan.walls === 'polos' ? '#a894b6' : plan.walls === 'cat' ? '#a59c8e' : '#b98a62'))
    if (up) { const c = plan.walls === 'kayu' ? '#d9b48c' : '#efe6da', hh = up - 0.12; buckets.main.push(box(0, -0.23 - hh / 2, 0, W + 0.1, hh, D + 0.1, c)); for (let f = 0; f * 2.6 < up - 0.1; f++) { const y = -0.23 - 1.25 - f * 2.6; for (let x = -W / 2 + 0.9; x < W / 2 - 0.4; x += 1.55) for (const s of [-1, 1]) buckets.main.push(box(x, y, s * (D / 2 + 0.06), 0.86, 1.05, 0.05, '#fffaf0'), box(x, y, s * (D / 2 + 0.085), 0.7, 0.88, 0.04, '#8fb9c6')); for (let z = -D / 2 + 0.9; z < D / 2 - 0.4; z += 1.5) for (const s of [-1, 1]) buckets.main.push(box(s * (W / 2 + 0.06), y, z, 0.05, 1.05, 0.86, '#fffaf0'), box(s * (W / 2 + 0.085), y, z, 0.04, 0.88, 0.7, '#8fb9c6')); buckets.main.push(box(0, -0.3 - f * 2.6, 0, W + 0.34, 0.1, D + 0.34, plan.walls === 'kayu' ? '#8a5a3c' : '#c9a27e')) } }
  } else if (env.indoor) {
    const H = 2.35, t = 0.12, wc = (id === 'room' && wall) || env.wall!, low = '#' + new THREE.Color(wc).lerp(new THREE.Color(id === 'room' ? '#b9cfa9' : '#8fae84'), 0.75).getHexString(), S: [string, number, number, number, number][] = [['n', 0, -D / 2 - t / 2, W + t * 2, t], ['s', 0, D / 2 + t / 2, W + t * 2, t], ['w', -W / 2 - t / 2, 0, t, D], ['e', W / 2 + t / 2, 0, t, D]]
    for (const [k, x, z, w, d] of S) { const nx = k === 'e' ? -1 : k === 'w' ? 1 : 0, nz = k === 's' ? -1 : k === 'n' ? 1 : 0; buckets[k].push(box(x, H / 2, z, w, H, d, wc), box(x + nx * 0.012, 0.36, z + nz * 0.012, w, 0.72, d, low), box(x + nx * 0.022, 0.735, z + nz * 0.022, w, 0.045, d, '#fff6e2'), box(x + nx * 0.022, 0.05, z + nz * 0.022, w, 0.1, d, '#fff6e2'), box(x, H + 0.02, z, w + 0.02, 0.05, d + 0.04, '#fff6e2')) }
    buckets.main.push(box(0, -0.12, 0, W + 0.3, 0.22, D + 0.3, '#b98a62'))
  } else if (env.ground === 'pantai' || env.ground === 'bukit') { seed = 5; const a = alam(env, buckets.far, inst, rnd); group.add(...a.add); own.push(a); live = a.live }
  else {
    // backdrop: a ring of trees beyond the fence, merged into the same draw call
    if (id === 'kota') { seed = 9; const col = ['#e9dfe6', '#dfe6ec', '#f2e4d8', '#dce9e6']; for (let i = 0; i < 17; i++) { const x = -25.4 + i * 3.2, h = 6 + rnd() * 6, z = -11.4 - rnd() * 3; buckets.far.push(box(x, h / 2, z, 2.7, h, 2.4, col[i % 4])); for (let f = 1; f < h - 0.6; f += 1) buckets.far.push(box(x, f, z + 1.21, 2.1, 0.42, 0.04, '#b9d0da')) } }
    seed = 5; const [ox, oz] = spread(env), more = Math.round(ox / 1.075); if (id !== 'kota') for (let i = -more; i < 15 + more; i++) buckets.far.push(inst(['tree', 'banana', 'tree', 'palm'][(i + 40) % 4], -15 + i * 2.15 + rnd(), 0, -6.6 - oz - rnd() * 2.2, rnd() * 360)); for (let i = -Math.round(ox / 1.4); i < 12 + Math.round(ox / 1.4); i++) buckets.far.push(inst(['tree', 'bush', 'tree'][(i + 30) % 3], -15 + i * 2.8 + rnd(), 0, 11 + oz + rnd() * 2, rnd() * 360)); for (const sx of [-1, 1]) for (let i = 0; i < 5 + Math.round(oz / 1.2); i++) buckets.far.push(inst(i % 2 ? 'tree' : 'bush', sx * (12.4 + ox * 1.12 + rnd() * 2), 0, -4.5 - oz + i * 2.4, rnd() * 360))
    if (id === 'kota') { const cv = document.createElement('canvas'); cv.width = 768; cv.height = 192; const x = cv.getContext('2d')!; x.fillStyle = '#ff6a2b'; x.beginPath(); x.roundRect(4, 4, 760, 184, 48); x.fill(); x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '600 104px Fredoka, sans-serif'; x.fillText('Ruang Sosmed', 384, 131); const tx = new THREE.CanvasTexture(cv), sm = new THREE.MeshLambertMaterial({ map: tx, transparent: true }), sg = new THREE.PlaneGeometry(2.04, 0.51); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; const s = new THREE.Mesh(sg, sm); s.position.set(6.3, 2.96, -2.47); group.add(s); own.push(tx, sm, sg) }
    if (id === 'gang') { cat = new PetModel('kucing', 'oranye'); cat.group.position.set(1.1, 0, -2.25); cat.group.rotation.y = 0.7; group.add(cat.group); fruit = single('mango_fruit', -9.3, 0, -7.4, 0) }
  }
  const walls: BuiltWorld['walls'] = [], view = env.placements.find(p => p.prop?.startsWith('jendela_')); if (view) { const v = pemandangan(view.prop!.slice(8) as 'kota', view.x, -D / 2 + 0.014); group.add(v.obj); walls.push({ side: 'n', obj: v.obj }); own.push(v); live = v.live }
  for (const [k, gs] of Object.entries(buckets)) { if (!gs.length) continue; for (const g of gs) if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()]); const g = mergeGeometries(gs)!; gs.forEach(x => x.dispose()); const m = new THREE.Mesh(g, matte); m.castShadow = k === 'main' || k === 'block'; m.receiveShadow = true; group.add(m); own.push(g); tris += g.index!.count / 3; if (k !== 'main' && k !== 'far') walls.push({ side: k, obj: m }) }
  if (env.indoor) for (const p of (await (await import('./yard')).yard(id, env.size, env.house, plan)).parts) { group.add(p.obj); if (p.side) walls.push(p) }
  return { group, walls, chair, cat, fruit, live, lift, triangles: tris, dispose: () => { own.forEach(o => o.dispose()); cat?.dispose(); group.removeFromParent() } }
}
/** Tall solids the camera must not enter. */
export function occluders(env: Environment) { return env.indoor ? [] : env.placements.filter(p => ['house_kos', 'cafe_building', 'warung', 'player_house_bare', 'content_shop_bare', 'cafe_house_bare', 'mall_front', 'agency_office', 'creative_hub', 'waterfall', 'petshop_front', 'kafe_kota_front', 'kafe_taman_front', 'kafe_pantai_front'].includes(p.prop ?? '')).map(p => { const m = PROPS[p.prop!]; return { x0: p.x + m[0], x1: p.x + m[3], z0: p.z + m[2], z1: p.z + m[5], h: m[4] } }) }
