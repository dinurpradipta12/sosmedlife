import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { halaman, luar } from './assets'
import { box, canvas, need } from './world'
import type { KosPlan } from '../core/schema'
export interface Yard { parts: { side: string; obj: THREE.Object3D }[] }
type Put = [prop: string, x: number, z: number, r: number, side?: string, s?: number]
/** What stands around each indoor place. Tall things belong to a side, and that side steps out of the way together with its wall. */
const SCENE: Record<string, Put[]> = {
  room: [
    ['player_house_bare', -8.2, -7.6, 8, 'n'], ['cafe_house_bare', -2.2, -8, 0, 'n'], ['content_shop_bare', 4, -7.8, -6, 'n'], ['tree_pink', 1, -6.2, 40, 'n', 0.8], ['tree_green', -5.4, -5.9, 0, 'n', 0.85], ['tree_orange', 7.6, -5.6, 90, 'n', 0.9], ['lamp_lantern', 2.6, -4, 0, 'n'], ['fence_wood', -5.2, -3.7, 0], ['fence_wood', -3.05, -3.7, 0], ['fence_wood', -0.9, -3.7, 0], ['fence_wood', 1.25, -3.7, 0], ['hydrangea', -1.9, -3.1, 0], ['hydrangea', 0.5, -3.1, 60], ['bush_pink', 3.6, -3.4, 0], ['tulips', -4.4, -3.1, 0],
    ['content_shop_bare', 9.6, 2.6, -90, 'e'], ['player_house_bare', 10, -2.8, -80, 'e'], ['tree_green', 7.2, 0.2, 20, 'e', 0.8], ['scooter_yellow', 5.7, -0.9, 70], ['bicycle_mint', 5.6, 2.9, 95], ['pot_plants', 3.05, 0.55, 90], ['pot_plants', 3.05, 2.35, 90], ['bins', 4.6, -2.7, 0], ['mailbox_red', 5.2, 4.2, -40], ['monstera', 3.1, -1.6, 0],
    ['cafe_house_bare', -12.2, -1.6, 90, 'w'], ['tree_orange', -9, 2.6, 0, 'w', 0.85], ['tree_green', -9, -3.6, 50, 'w', 0.85], ['bed', -5.55, -1.1, 0], ['desk', -3.6, -1.95, 0], ['chair', -3.6, -1.45, 180], ['fan', -4.9, 0.4, 120], ['rug_batik', -4.3, 0.6, 0], ['sunflowers', -7.2, 1.2, 0], ['bush_yellow', -7.5, -1.4, 0],
    ['player_house_bare', -4.5, 10.4, 180, 's'], ['content_shop_bare', 2.4, 10.6, 180, 's'], ['tree_pink', 6.4, 8.8, 0, 's', 0.9], ['tree_green', -8.6, 8.8, 0, 's', 0.9], ['bench', -0.2, 3.35, 180], ['hedge_planter', -5, 4.1, 0], ['tulips', 1.4, 3.7, 0], ['flower_pink', 2.2, 3.9, 0], ['flower_white', -2.2, 3.9, 0]],
  cafe: [
    ['player_house_bare', -6, -8.2, 6, 'n'], ['content_shop_bare', 0.4, -8.4, 0, 'n'], ['player_house_bare', 6.6, -8.2, -8, 'n'], ['tree_pink', -2.8, -6.2, 0, 'n', 0.85], ['tree_green', 3.6, -6.4, 40, 'n', 0.85], ['hedge_planter', -2.4, -3.7, 0], ['hedge_planter', 0.4, -3.7, 0], ['hydrangea', 2.6, -3.6, 0],
    ['content_shop_bare', 9.8, 2.4, -90, 'e'], ['tree_orange', 8, -2.6, 0, 'e', 0.9], ['picnic_table', 5.6, -0.6, 90], ['picnic_table', 5.6, 2.2, 80], ['aboard_cup', 4.6, 3.8, -30], ['lamp_lantern', 7, 1, 0, 'e'],
    ['player_house_bare', -10, 1.4, 90, 'w'], ['tree_green', -7.6, -2.6, 0, 'w', 0.85], ['bicycle_mint', -4.9, 2.3, 90], ['bush_white', -5, -1.8, 0], ['vending', -5.4, 0.2, 90, 'w'],
    ['content_shop_bare', -4.6, 11.2, 180, 's'], ['player_house_bare', 3.6, 11, 180, 's'], ['tree_pink', 8, 9.6, 0, 's', 0.9], ['bench', -2, 4.2, 180], ['tulips', 1.4, 4.2, 0], ['flower_purple', 2.4, 4.4, 0], ['signpost', -5.4, 4.4, 20]],
  petshop: [
    ['tree_pink', -5, -6.4, 0, 'n', 0.9], ['tree_green', 0.6, -7, 40, 'n', 0.95], ['tree_pine', 5.4, -6.6, 0, 'n', 0.9], ['hedge_planter', -2.4, -3.7, 0], ['hedge_planter', 1.6, -3.7, 0], ['tree_green', 8, -2.6, 0, 'e', 0.9], ['tree_pink', 9.4, 3, 30, 'e', 0.9], ['picnic_table', 5.8, 0.2, 90], ['lamp_globe', 5.4, 2.6, 0], ['bike_stand', 6, 4.6, -20],
    ['tree_apple', -8, -2.6, 0, 'w', 0.9], ['tree_green', -9.4, 2.4, 0, 'w', 0.95], ['bush_white', -5, -1.4, 0], ['bush_pink', -5.2, 0.4, 0], ['hydrangea', -4.6, 3.2, 0], ['tree_pink', 8, 9.6, 0, 's', 0.9], ['tree_green', -6, 9.4, 0, 's', 0.9], ['bench_wood', -1.6, 4.2, 180], ['tulips', 1.4, 4.1, 0], ['flower_purple', 2.6, 4.3, 0]],
  rs: [['content_shop_bare', -9, -9.4, 0, 'n'], ['tree_green', -3.4, -8, 0, 'n', 1], ['tree_pink', 2.6, -8.2, 0, 'n', 1], ['player_house_bare', 9, -9.4, 0, 'n'], ['tree_green', -11, -1, 0, 'w', 0.95], ['lamp_double', -7.6, 4, 0], ['hedge_planter', -3, 4.6, 0], ['hedge_planter', 1, 4.6, 0], ['bench_wood', 4.6, 4.7, 180], ['tree_pink', 10.4, -3, 0, 'e', 0.95], ['tree_green', 10.8, 3, 0, 'e', 1]],
  kafe_kota: [['content_shop_bare', -8, -9, 0, 'n'], ['player_house_bare', 0, -9.2, 0, 'n'], ['content_shop_bare', 8, -9, 0, 'n'], ['tree_green', -11.4, -1.4, 0, 'w', 0.95], ['content_shop_bare', -11.6, 4, 90, 'w'], ['tree_pink', 10, -3, 0, 'e', 0.95], ['player_house_bare', 11.6, 3, -90, 'e'], ['hedge_planter', -3, 4.2, 0], ['hedge_planter', 1, 4.2, 0], ['bench_wood', 4.4, 4.3, 180], ['lamp_double', -6.6, 4, 0], ['vending_blue', 6.6, 0.4, -90]],
  kafe_taman: [['tree_pink', -6, -7.4, 0, 'n', 1], ['tree_green', 0, -7.8, 40, 'n', 1], ['tree_autumn', 6, -7.4, 0, 'n', 1], ['tree_green', 10, -1, 0, 'e', 0.95], ['tree_apple', 10.4, 4, 0, 'e', 0.95], ['tree_pink', -10.4, -1.6, 0, 'w', 0.95], ['tree_green', -10.6, 4.4, 0, 'w', 0.95], ['picnic_table', 7.4, 1.4, 80], ['bush_white', 6.6, -2, 0], ['bush_pink', -6.8, -1.4, 0], ['hydrangea', -6.4, 0.6, 0], ['bench_wood', -1.6, 4.6, 180], ['tulips', 1.6, 4.4, 0], ['flower_purple', 3, 4.6, 0], ['lamp_globe', 5.8, 4.2, 0]],
  kafe_pantai: [['palm', -7, -6.4, 0, 'n', 1.2], ['palm', 1, -6.8, 60, 'n', 1.2], ['palm', 7.4, -6.4, 140, 'n', 1.2], ['palm', 9.4, 0, 0, 'e', 1.2], ['palm', 9.8, 4.4, 80, 'e', 1.1], ['palm', -9.6, -1, 200, 'w', 1.2], ['palm', -10, 4.6, 30, 'w', 1.1], ['payung_pantai', 7.6, 1.8, 0], ['jukung', -8, 1.8, 40], ['tikar_pantai', 1.6, 5, 0], ['bush_yellow', 6.6, -2, 0], ['hydrangea', -3.4, 4.4, 0]],
  kantorku: [['player_house_bare', 5, -11, 0, 'n'], ['content_shop_bare', -8, -11, 0, 'n'], ['tree_pink', -2.6, -7.6, 0, 'n', 0.95], ['tree_green', 9.6, -8.4, 0, 'n', 1], ['tree_green', -11, -2.4, 0, 'w', 0.95], ['tree_pink', 10.4, 5, 0, 'e', 0.95], ['hedge_planter', -3, 5.6, 0], ['hedge_planter', 1, 5.6, 0], ['lamp_double', -9.4, 5.6, 0], ['bench_wood', 4.6, 5.9, 180]],
  mall: []
}
const made = new Map<string, Promise<Yard>>()
export const yard = (id: string, size: readonly number[], house = '', plan?: KosPlan) => { const k = id + house; if (house.startsWith('rumah:')) for (const o of made.keys()) if (o !== k && o.startsWith(id + 'rumah:')) made.delete(o); return made.get(k) ?? (made.set(k, make(id, size, plan, house)), made.get(k)!.catch(() => { made.delete(k) }), made.get(k)!) }
/** Things that belong to the neighbour's open room, and things too close to a house without one. */
const NEXT = new Set(['bed', 'desk', 'chair', 'fan', 'rug_batik'])
async function make(id: string, [W, D]: readonly number[], plan?: KosPlan, house = ''): Promise<Yard> {
  if (!SCENE[id] && id !== 'bersama') return { parts: [] }; const up = plan?.up ?? 0, hall = id === 'bersama', next = id === 'room' && (plan?.next ?? true), gx = plan ? W / 2 - 2.6 : 0, gz = plan ? D / 2 - 2.3 : 0, out = (v: number, k: number, edge: number) => (Math.abs(v) > edge ? v + Math.sign(v) * k : v)
  let list = SCENE[hall ? 'room' : id]; if (plan) { const swap = house.length % 3; list = list.filter(l => next || !NEXT.has(l[0])).map((l, i) => { const m = [...l] as unknown as Put; m[1] = out(l[1], gx, 2.55); m[2] = out(l[2], gz, 2.25); if (/^tree_/.test(m[0]) && house !== 'kenanga') m[0] = ['tree_green', 'tree_orange', 'tree_pink'][(i + swap) % 3]; return m }) }
  const P = await need([...new Set(list.map(l => l[0]))]), B: Record<string, THREE.BufferGeometry[]> = { low: [], n: [], s: [], e: [], w: [] }, parts: Yard['parts'] = [], SIZE = 46, S = 1536 / SIZE, X = (v: number) => (v + SIZE / 2) * S
  for (const [p, x, z, r, side = 'low', s = 1] of list) { const g = P.get(p); if (g) B[side].push(g.clone().applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, -0.1 - up, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), (r * Math.PI) / 180), new THREE.Vector3(s, s, s)))) }
  let seed = 3; const R = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }, x0 = W / 2, z0 = D / 2
  const tex = canvas(1536, 1536, c => {
    const rect = (x: number, z: number, w: number, d: number, col: string, r = 0.2) => { c.fillStyle = col; c.beginPath(); c.roundRect(X(x), X(z), w * S, d * S, r * S); c.fill() }
    if (id === 'mall') { for (let i = 0; i < 46; i++) for (let j = 0; j < 46; j++) { c.fillStyle = (i + j) % 2 ? '#efe2d3' : '#e6d5c3'; c.fillRect(i * S, j * S, S, S) } return }
    c.fillStyle = '#b5d88d'; c.fillRect(0, 0, 1536, 1536)
    for (let i = 0; i < 150; i++) { c.fillStyle = i % 2 ? 'rgba(146,196,104,.5)' : 'rgba(202,228,156,.5)'; c.beginPath(); c.ellipse(R() * 1536, R() * 1536, 18 + R() * 40, 12 + R() * 26, R() * 3, 0, 7); c.fill() }
    for (let i = 0; i < 1800; i++) { c.fillStyle = R() > 0.5 ? 'rgba(112,166,82,.5)' : 'rgba(220,238,176,.6)'; c.beginPath(); c.arc(R() * 1536, R() * 1536, 1.4 + R() * 1.5, 0, 7); c.fill() }
    // the lane in front, the path to the door, and a tiled terrace hugging the building
    const lane = z0 + 3; rect(-23, lane - 0.16, 46, 2.5, '#9cc173', 0); rect(-23, lane, 46, 2.2, '#ecd3a5', 0); for (let i = 0; i < 230; i++) { c.fillStyle = ['#f6e4c0', '#e2c594', '#f1dab0'][i % 3]; c.beginPath(); c.ellipse(X(-23 + R() * 46), X(lane + 0.15 + R() * 1.9), 3 + R() * 5, 2 + R() * 3, 0, 0, 7); c.fill() }
    rect(x0 + 0.3, z0 - 1.4, 1.7, 4.8, '#e9cfa2', 0.3); const tx = -x0 - (next ? 4 : 0.7), tw = 2 * x0 + (next ? 5.6 : 2.4); rect(tx - 0.1, -z0 - 0.6, tw + 0.2, 2 * z0 + 1.5, '#b98a62', 0.25); rect(tx, -z0 - 0.5, tw, 2 * z0 + 1.3, '#e8d3b6', 0.2)
    c.strokeStyle = 'rgba(150,110,80,.28)'; c.lineWidth = 1.5; for (let x = tx; x < tx + tw; x += 0.5) { c.beginPath(); c.moveTo(X(x), X(-z0 - 0.5)); c.lineTo(X(x), X(z0 + 0.8)); c.stroke() } for (let z = -z0 - 0.5; z < z0 + 0.8; z += 0.5) { c.beginPath(); c.moveTo(X(tx), X(z)); c.lineTo(X(tx + tw), X(z)); c.stroke() }
  })
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(SIZE, SIZE).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: tex })); ground.position.y = -0.1 - up; ground.receiveShadow = true; parts.push({ side: '', obj: ground }); halaman.add(ground.material)
  if (next) {
    // the room next door, cut open like a doll's house, with the big speaker everybody in the lane knows
    const cx = -4.5 - gx, w = 3.56, wall = '#e6cfd6', low = '#c79fae', t = 0.12
    B.low.push(box(cx, -0.06, 0, w, 0.1, D, '#cf9f74')); for (let i = 1; i < 8; i++) B.low.push(box(cx, -0.008, -D / 2 + (i * D) / 8, w, 0.006, 0.025, '#b88560'))
    B.n.push(box(cx - t / 4, 1.175, -D / 2 - t / 2, w + t / 2, 2.35, t, wall), box(cx, 0.36, -D / 2 + 0.01, w, 0.72, t, low), box(cx - t / 4, 2.37, -D / 2 - t / 2, w + t / 2, 0.05, t + 0.04, '#fff6e2')); B.w.push(box(cx - w / 2 - t / 2, 0.5, 0, t, 1, D, wall), box(cx - w / 2 - t / 2, 1.02, 0, t + 0.04, 0.05, D, '#fff6e2')); B.s.push(box(cx, 0.5, D / 2 + t / 2, w + t, 1, t, wall), box(cx, 1.02, D / 2 + t / 2, w + t, 0.05, t + 0.04, '#fff6e2'))
    for (const dz of [0.95, 1.65]) B.low.push(box(-6 - gx, 0.46, dz, 0.42, 0.92, 0.5, '#3d3540'), box(-5.785 - gx, 0.62, dz, 0.02, 0.32, 0.32, '#8d8494'), box(-5.775 - gx, 0.62, dz, 0.02, 0.14, 0.14, '#f0c35a'), box(-5.785 - gx, 0.24, dz, 0.02, 0.24, 0.24, '#8d8494')); B.low.push(box(-6 - gx, 0.96, 1.3, 0.36, 0.1, 1.3, '#a8683a'), box(-5.98 - gx, 1.06, 1.3, 0.24, 0.12, 0.42, '#c4574a'))
    // laundry day, and sandals by the door
    for (const x of [-3.4, -0.9]) B.low.push(box(x, 0.65, 4 + gz, 0.06, 1.5, 0.06, '#8a5a3c')); B.low.push(box(-2.15, 1.36, 4 + gz, 2.5, 0.015, 0.015, '#fff6e2')); ['#e8a3a3', '#6fa3ad', '#f0c35a', '#fbefd9'].forEach((c, i) => B.low.push(box(-3 + i * 0.56, 1.1, 4 + gz, 0.4, 0.5, 0.03, c), box(-3 + i * 0.56, 1.28, 4 + gz, 0.58, 0.14, 0.03, c)))
    for (const [x, z, c] of [[2.95, 1.2, '#4a6078'], [2.95, 1.36, '#4a6078'], [3.2, 1.75, '#c4574a'], [3.2, 1.9, '#c4574a']] as const) B.low.push(box(x + gx, -0.06, z, 0.26, 0.05, 0.1, c))
  }
  for (const [k, gs] of Object.entries(B)) { if (!gs.length) continue; for (const g of gs) if (!g.index) g.setIndex([...Array(g.getAttribute('position').count).keys()]); const m = new THREE.Mesh(mergeGeometries(gs)!, luar); gs.forEach(g => g.dispose()); m.receiveShadow = true; m.castShadow = k === 'low'; parts.push({ side: k === 'low' ? '' : k, obj: m }) }
  return { parts }
}
