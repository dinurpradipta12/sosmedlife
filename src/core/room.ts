/** The player's room as a layout: every piece has a place, and the walkable floor, the interaction spots and the minimap all follow from it. */
import { C, PROPS } from './content'
import * as E from './engine'
import { buildGrid, findPath, footprint, isFree, nearestFree, type Grid, type P2 } from './nav'
import type { Environment, Spot } from './schema'
export type Side = 'n' | 'e' | 's' | 'w'
export interface Piece { x: number; z: number; r: number; y?: number; wall?: Side }
export interface Room { at: Record<string, Piece>; more: Record<string, number>; wall?: string; floor?: string }
/** What the room came with. `must` pieces can be moved but never put away. */
export const FIXED: Record<string, { name: string; prop: string; must?: boolean; wall?: boolean }> = { wardrobe: { name: 'Lemari baju', prop: 'wardrobe', must: true }, shelf: { name: 'Rak buku kos', prop: 'shelf', must: true }, kitchen: { name: 'Dapur mini', prop: 'kitchenette', must: true }, dispenser: { name: 'Dispenser', prop: 'dispenser' }, poster: { name: 'Poster lama', prop: 'poster', wall: true } }
export const ROLES = ['desk', 'bed'] as const, SWAP = ['desk', 'bed', 'chair', 'laptop'], ONDESK = ['laptop', 'monitor', 'mic']
const base = () => C.environments.room, rad = (d: number) => (d * Math.PI) / 180
export const itemOf = (key: string) => key.split('#')[0]
const isRole = (k: string) => k === 'desk' || k === 'bed'
/** The model behind a layout key. */
export const propOf = (g: E.GameState, key: string): string => isRole(key) ? E.itemDef(g.slots[key]!).prop! : FIXED[key]?.prop ?? E.itemDef(itemOf(key)).prop!
export const nameOf = (g: E.GameState, key: string): string => isRole(key) ? E.itemDef(g.slots[key]!).name : FIXED[key]?.name ?? E.itemDef(itemOf(key)).name
export const kindOf = (key: string): 'floor' | 'flat' | 'wall' | 'desk' => FIXED[key] ? (FIXED[key].wall ? 'wall' : 'floor') : isRole(key) ? 'floor' : E.itemDef(itemOf(key)).kind ?? 'floor'
/** Things that live on or at the desk are switched on and off, not dragged. */
export const attached = (id: string) => { const i = E.itemDef(id); return i.slot === 'chair' || i.kind === 'desk' }
export const decorItem = (id: string) => { const i = E.itemDef(id); return !!i.prop && !i.subscription && !i.wear }
const local = (p: Piece, lx: number, lz: number): P2 => { const a = rad(p.r); return [p.x + lx * Math.cos(a) + lz * Math.sin(a), p.z - lx * Math.sin(a) + lz * Math.cos(a)] }
/** Copies owned of one item: `rug`, `rug#2`, ... */
export const copies = (g: E.GameState, id: string) => [id, ...Array.from({ length: g.room.more[id] ?? 0 }, (_, i) => `${id}#${i + 2}`)]
export const placed = (g: E.GameState, key: string) => key in g.room.at

/** Leafy and curved things may brush past each other, boxes may not. */
const soft = (prop: string) => (/plant|monstera|hydrangea|sunflower|tulips|lamp|fan|ringlight|camera/.test(prop) ? 0.62 : 0.97)
type Box = [number, number, number, number]
function boxAt(prop: string, p: Piece, k = 1): Box { const [cx, cz, hx, hz] = footprint(prop, p.x, p.z, p.r), a = rad(p.r), c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a)), w = (hx * c + hz * s) * k, d = (hx * s + hz * c) * k; return [cx - w, cz - d, cx + w, cz + d] }
const hits = (a: Box, b: Box) => a[0] < b[2] - 0.01 && a[2] > b[0] + 0.01 && a[1] < b[3] - 0.01 && a[3] > b[1] + 0.01
const chairAt = (desk: Piece): Piece => { const [x, z] = local(desk, 0, 0.62); return { x, z, r: desk.r + 180 } }

type Live = Environment & { chair?: { prop: string; x: number; z: number; r: number } }
let memo: { sig: string; env: Live } | null = null
export const sig = (g: E.GameState) => JSON.stringify([g.room.at, g.room.wall, g.room.floor, g.slots.desk, g.slots.bed, g.slots.chair, g.slots.laptop, g.slots.monitor, g.slots.mic])
/** Everything standing in the room, as ordinary placements. `only` keeps one piece, `skip` leaves one out. */
export function placements(g: E.GameState, o: { only?: string; skip?: string | null } = {}) {
  const out: Environment['placements'] = [], put = (key: string, p: Piece) => { const prop = propOf(g, key), k = kindOf(key); out.push({ prop, x: p.x, z: p.z, r: p.r, ...(p.y !== undefined ? { y: p.y } : {}), ...(k === 'wall' ? { wall: p.wall ?? 'n', collide: false } : k === 'flat' ? { collide: false } : {}) }) }
  let chair: Live['chair']
  for (const [key, p] of Object.entries(g.room.at)) {
    if ((o.only && o.only !== key) || o.skip === key) continue; put(key, p)
    if (key !== 'desk') continue; const y = PROPS[propOf(g, 'desk')][4], on = (slot: string, lx: number, lz: number, r: number) => { const id = g.slots[slot]; if (!id) return; const [x, z] = local(p, lx, lz); out.push({ prop: E.itemDef(id).prop!, x, z, y, r: p.r + r, collide: false }) }
    on('laptop', 0, 0.12, 0); on('monitor', -0.45, -0.07, 14); on('mic', 0.41, 0.11, 0); if (g.slots.chair) chair = { prop: E.itemDef(g.slots.chair).prop!, ...chairAt(p) }
  }
  return { list: out, chair }
}
/** The room as an environment: floor plan, colours, and spots that follow the furniture. */
export function env(g: E.GameState): Live {
  const s = sig(g); if (memo?.sig === s) return memo.env
  const b = base(), { list, chair } = placements(g), door = b.placements.filter(p => p.prop === 'window' || p.prop === 'door'), e: Live = { ...b, floor: C.decor.floors.find(f => f.id === g.room.floor)?.color ?? b.floor, placements: [...list, ...door], spots: [], chair }
  const grid = buildGrid(e, {}), from: P2 = b.spots.find(x => x.id === 'door')!.at; e.spots = b.spots.map(x => follow(g, x, grid, from) ?? x); memo = { sig: s, env: e }; return e
}
export const wallColor = (g: E.GameState) => C.decor.walls.find(w => w.id === g.room.wall)?.color ?? E.kosHouse(g).wall
const SPOTS: Record<string, { key: string; ways: P2[] }> = {
  desk: { key: 'desk', ways: [[0.55, 0.87], [-0.55, 0.87], [0.75, 1.05], [-0.75, 1.05], [0, 1.2], [0.95, 0.4], [-0.95, 0.4]] }, bed: { key: 'bed', ways: [[0.78, 0.54], [-0.78, 0.54], [0.78, -0.2], [-0.78, -0.2], [0, 1.3], [0.9, 0.9], [-0.9, 0.9]] },
  kitchen: { key: 'kitchen', ways: [[0, 0.6], [0.25, 0.6], [-0.25, 0.6]] }, wardrobe: { key: 'wardrobe', ways: [[-0.1, 0.58], [0.15, 0.6], [-0.25, 0.62]] }, shelf: { key: 'shelf', ways: [[0, 0.52], [0.2, 0.52], [-0.2, 0.52]] }
}
const reach = (grid: Grid, from: P2, to: P2) => { if (!isFree(grid, ...to)) return false; const a = nearestFree(grid, ...from); return Math.hypot(a[0] - to[0], a[1] - to[1]) < 0.2 || findPath(grid, from, to).length > 0 }
function follow(g: E.GameState, s: Spot, grid: Grid, from: P2): Spot | null {
  const d = SPOTS[s.id], p = d && g.room.at[d.key]; if (!p) return s.id === 'door' ? s : null
  const at = d.ways.map(w => local(p, ...w)).find(w => reach(grid, from, w)); if (!at && s.id in SPOTS) return null
  const b = boxAt(propOf(g, d.key), p), was = s.hit, round = (v: number) => Math.round(v * 1000) / 1000
  return { ...s, at: [round(at![0]), round(at![1])], face: s.id === 'desk' ? s.face + p.r : s.id === 'bed' ? (Math.atan2(p.x - at![0], p.z - at![1]) * 180) / Math.PI : 180 + p.r, hit: [(b[0] + b[2]) / 2, was[1], (b[1] + b[3]) / 2, Math.max(0.5, b[2] - b[0]), was[4], Math.max(0.5, b[3] - b[1])],
    ...(s.seat ? { seat: { ...s.seat, ...xz(local(p, 0, 0.48)), r: p.r + 180 } } : {}), ...(s.lie ? { lie: { ...s.lie, ...xz(local(p, 0, 0.22)), r: p.r } } : {}) }
}
const xz = ([x, z]: P2) => ({ x, z })
/** Where the wall is, and which way things on it face. */
export const WALL: Record<Side, number> = { n: 0, e: -90, s: 180, w: 90 }
export function onWall(prop: string, wall: Side, along: number, y: number): Piece {
  const [W, D] = base().size, m = PROPS[prop], half = (m[3] - m[0]) / 2, len = (wall === 'n' || wall === 's' ? W : D) / 2 - half - 0.06, t = Math.max(-len, Math.min(len, along)), h = Math.max(0.35 - m[1], Math.min(2.28 - m[4], y)), off = 0.03
  return { wall, r: WALL[wall], y: h, x: wall === 'e' ? W / 2 - off : wall === 'w' ? -W / 2 + off : t, z: wall === 'n' ? -D / 2 + off : wall === 's' ? D / 2 - off : t }
}
const ACCESS: Record<string, string> = { desk: 'meja', bed: 'kasur', kitchen: 'dapur', wardrobe: 'lemari', shelf: 'rak buku' }
/** Null when the piece fits there, otherwise the reason in plain words. */
export function problem(g: E.GameState, key: string, p: Piece): string | null {
  const [W, D] = base().size, prop = propOf(g, key), kind = kindOf(key)
  if (kind === 'wall') {
    const flat = (q: Piece, m: number[]) => { const c = q.wall === 'n' || q.wall === 's' ? q.x : q.z; return [c + m[0], (q.y ?? 0) + m[1], c + m[3], (q.y ?? 0) + m[4]] as Box }, me = flat(p, PROPS[prop])
    for (const q of base().placements) if ((q.prop === 'window' || q.prop === 'door') && q.wall === p.wall && hits(me, flat(q as Piece, PROPS[q.prop]))) return q.prop === 'door' ? 'Menutupi pintu' : 'Menutupi jendela'
    for (const [k, q] of Object.entries(g.room.at)) if (k !== key && kindOf(k) === 'wall' && q.wall === p.wall && hits(me, flat(q, PROPS[propOf(g, k)]))) return `Menimpa ${nameOf(g, k).toLowerCase()}`
    return null
  }
  const me = boxAt(prop, p, kind === 'flat' ? 0.9 : soft(prop)); if (me[0] < -W / 2 || me[2] > W / 2 || me[1] < -D / 2 || me[3] > D / 2) return 'Keluar dari kamar'
  if (kind === 'flat') return null
  const mine: Box[] = [me], chair = E.itemDef(g.slots.chair!).prop!; if (key === 'desk') { const c = boxAt(chair, chairAt(p), 0.8); if (c[0] < -W / 2 || c[2] > W / 2 || c[1] < -D / 2 || c[3] > D / 2) return 'Tidak ada ruang untuk kursi'; mine.push(c) }
  if (mine.some(m => hits(m, [1.85, 1.1, W / 2, 1.8]))) return 'Menghalangi pintu'
  for (const [k, q] of Object.entries(g.room.at)) { if (k === key || kindOf(k) !== 'floor') continue; const pr = propOf(g, k), b = boxAt(pr, q, soft(pr)); if (mine.some(m => hits(m, b))) return `Menabrak ${nameOf(g, k).toLowerCase()}`; if (k === 'desk' && hits(me, boxAt(chair, chairAt(q), 0.8))) return 'Menabrak kursi' }
  // everyone still has to be able to walk to the things they use
  const t: E.GameState = { ...g, room: { ...g.room, at: { ...g.room.at, [key]: p } } }, grid = buildGrid({ ...base(), placements: placements(t).list }, {}), from = base().spots.find(x => x.id === 'door')!.at
  if (!isFree(grid, ...from)) return 'Menghalangi pintu'
  for (const [id, s] of Object.entries(SPOTS)) { const q = t.room.at[s.key]; if (q && !s.ways.some(w => reach(grid, from, local(q, ...w)))) return `Jalan ke ${ACCESS[id]} tertutup` }
  return null
}
const snap = (v: number) => Math.round(v * 20) / 20
export const tidy = (g: E.GameState, key: string, p: Piece): Piece => { if (kindOf(key) === 'wall') return onWall(propOf(g, key), p.wall ?? 'n', snap(p.wall === 'e' || p.wall === 'w' ? p.z : p.x), snap(p.y ?? 1.5)); const [W, D] = base().size, b = boxAt(propOf(g, key), { ...p, x: 0, z: 0 }, kindOf(key) === 'flat' ? 0.9 : soft(propOf(g, key))), c = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v)); return { ...p, x: c(snap(p.x), -W / 2 - b[0] + 0.005, W / 2 - b[2] - 0.005), z: c(snap(p.z), -D / 2 - b[1] + 0.005, D / 2 - b[3] - 0.005) } }
/** A free place for something new: its usual corner first, then the nearest gap that works. */
export function room4(g: E.GameState, key: string, near: P2 = [0, 0.4]): Piece | null {
  const id = itemOf(key), item = FIXED[key] ? null : isRole(key) ? null : E.itemDef(id), d = base().placements.find(p => (item?.slot && p.slot === item.slot) || (FIXED[key] && p.prop === FIXED[key].prop)), first: Piece | null = d ? (d.wall ? { x: d.x, z: d.z, y: d.y, r: WALL[d.wall], wall: d.wall } : { x: d.x, z: d.z, r: d.r }) : null
  if (first) { const t = tidy(g, key, first); if (!problem(g, key, t)) return t }
  if (kindOf(key) === 'wall') { for (const w of ['n', 'w', 'e'] as Side[]) for (const y of [1.5, 1.85, 1.1]) for (let i = 0; i <= 20; i++) { const p = onWall(propOf(g, key), w, (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.25, y); if (!problem(g, key, p)) return p } return null }
  const [W, D] = base().size, spots: P2[] = []; for (let x = -W / 2 + 0.2; x < W / 2; x += 0.25) for (let z = -D / 2 + 0.2; z < D / 2; z += 0.25) spots.push([x, z]); spots.sort((a, b) => Math.hypot(a[0] - near[0], a[1] - near[1]) - Math.hypot(b[0] - near[0], b[1] - near[1]))
  for (const [x, z] of spots) for (const r of [0, 90, 180, 270]) { const p = tidy(g, key, { x, z, r }); if (!problem(g, key, p)) return p }
  return null
}
const touch = (g: E.GameState) => { g.room = { ...g.room, at: { ...g.room.at } }; for (const s of new Set(C.items.map(i => i.slot).filter((x): x is string => !!x && !SWAP.includes(x) && !ONDESK.includes(x)))) { const k = Object.keys(g.room.at).find(k => !FIXED[k] && !isRole(k) && E.itemDef(itemOf(k)).slot === s); g.slots[s] = k ? itemOf(k) : null } g.slots = { ...g.slots } }
const owns = (g: E.GameState, key: string) => !!FIXED[key] || isRole(key) || (g.owned.includes(itemOf(key)) && copies(g, itemOf(key)).includes(key))
export function put(g: E.GameState, key: string, p: Piece): boolean { if (!owns(g, key) || problem(g, key, p)) return false; g.room.at[key] = p; touch(g); return true }
export function store(g: E.GameState, key: string): boolean { if (isRole(key) || FIXED[key]?.must || !(key in g.room.at)) return false; delete g.room.at[key]; touch(g); return true }
/** Swap the bed, desk, chair or laptop, or switch a desk gadget on and off. */
export function use(g: E.GameState, id: string): string | null {
  const i = E.itemDef(id), s = i.slot!; if (!g.owned.includes(id)) return 'Belum dimiliki'
  if (!SWAP.includes(s)) { g.slots[s] = g.slots[s] === id ? null : id; touch(g); return null }
  const old = g.slots[s]; if (old === id) return null; g.slots[s] = id; if (s === 'desk' || s === 'bed') { const p = tidy(g, s, g.room.at[s]), why = problem(g, s, p); if (why) { g.slots[s] = old; return why } g.room.at[s] = p } else if (s === 'chair') { const why = problem(g, 'desk', g.room.at.desk); if (why) { g.slots[s] = old; return why } } touch(g); return null
}
/** Put a newly bought thing into the room; it waits in storage when there is no gap. */
export function unpack(g: E.GameState, id: string, key = id): boolean { if (!decorItem(id)) return false; if (attached(id) || SWAP.includes(E.itemDef(id).slot ?? '')) { if (g.slots[E.itemDef(id).slot!] !== id) return use(g, id) === null; return true } const p = room4(g, key); if (!p) return false; g.room.at[key] = p; touch(g); return true }
export function buyMore(g: E.GameState, id: string): string | null { const i = E.itemDef(id), n = g.room.more[id] ?? 0; if (!i.many || !g.owned.includes(id) || n >= 5 || !E.ledger(g, `buy:${id}:${g.counter++}`, i.name, -i.price)) return null; g.room.more = { ...g.room.more, [id]: n + 1 }; return `${id}#${n + 2}` }
export const worth = (id: string) => Math.round((E.itemDef(id).price * 0.5) / 1000) * 1000
export const sellable = (g: E.GameState, key: string) => !FIXED[key] && !isRole(key) && E.itemDef(itemOf(key)).price > 0
/** Sells one copy for half the price. The highest-numbered copy goes, so the names stay in order. */
export function sell(g: E.GameState, key: string): number {
  if (!sellable(g, key) || !owns(g, key)) return 0; const id = itemOf(key), last = copies(g, id).at(-1)!, w = worth(id); if (key !== last) { if (g.room.at[last]) g.room.at[key] = g.room.at[last]; else delete g.room.at[key] } delete g.room.at[last]
  if (g.room.more[id]) g.room.more = { ...g.room.more, [id]: g.room.more[id] - 1 }; else { g.owned = g.owned.filter(x => x !== id); const s = E.itemDef(id).slot; if (s && g.slots[s] === id) g.slots[s] = null } touch(g); E.ledger(g, `sell:${id}:${g.counter++}`, `Jual ${E.itemDef(id).name}`, w); return w
}
export function paint(g: E.GameState, part: 'wall' | 'floor', id: string): boolean { const p = (part === 'wall' ? C.decor.walls : C.decor.floors).find(x => x.id === id)!, k = `paint:${part}:${id}`; if (!g.claimed[k]) { if (!E.ledger(g, k, `Cat ${p.name}`, -p.price)) return false; g.claimed[k] = true } g.room = { ...g.room, [part]: id }; return true }
/** The layout every room starts with; older saves keep whatever they had on display. */
export function fresh(g: E.GameState) {
  const b = base().placements, find = (f: (p: (typeof b)[number]) => boolean) => { const p = b.find(f)!; return { x: p.x, z: p.z, r: p.r, ...(p.wall ? { wall: p.wall, y: p.y } : {}) } as Piece }
  g.room = { more: {}, at: { desk: find(p => p.slot === 'desk'), bed: find(p => p.slot === 'bed'), ...Object.fromEntries(Object.entries(FIXED).map(([k, f]) => [k, find(p => p.prop === f.prop)])) } }
  for (const [s, id] of Object.entries(g.slots)) if (id && !SWAP.includes(s) && !ONDESK.includes(s)) { const p = room4(g, id); if (p) g.room.at[id] = p } touch(g)
}
export const shown = (g: E.GameState) => [...new Set([...['laptop', 'monitor', 'mic', 'desk', 'chair', 'bed'].map(s => g.slots[s]).filter((x): x is string => !!x), ...Object.keys(g.room.at).filter(k => !FIXED[k] && !isRole(k)).map(itemOf)])]
