/** Photos for the phone apps. Every picture is taken inside the game's own world, on demand, and kept in memory. */
import * as THREE from 'three'
import { C } from '../core/content'
import type { Look } from '../core/schema'
import type { Pic } from '../core/social'
import { matte, props } from './assets'
import { need } from './world'
import { Character } from './character'
import type { Mood } from './face'
type Put = [string, number, number, number, number, number?]
interface Place { name: string; sky: string; floor: string; wall?: string; put: Put[] }
/** [asset, x, z, turn in degrees, scale, y] */
export const PLACES: Record<string, Place> = {
  kota: { name: 'Pusat kota', sky: '#cfe8f2', floor: '#f1dfc0', put: [['mall_front', 0.4, -8.5, 0, 1], ['fountain', -1.3, -2.9, 0, 0.8], ['tree_pink', -1.7, -2.6, 0, 0.7], ['tree_green', 2, -3, 40, 0.75], ['lamp_lantern', 1.05, -1.5, 0, 0.75]] },
  gang: { name: 'Gang Kenanga', sky: '#d8ecee', floor: '#d9cdbb', put: [['warung', -1.5, -3.2, 14, 1], ['house_kos', 3.4, -5.6, -14, 1], ['mango_tree', 1.6, -2.4, 0, 0.8], ['pot_plants', 0.95, -1.1, 0, 1], ['scooter', -1.25, -1.15, 60, 0.9]] },
  taman: { name: 'Taman', sky: '#d5ecf0', floor: '#b7d98f', put: [['tree_pink', -1.8, -2.3, 0, 0.85], ['tree_orange', 2.1, -2.8, 0, 0.85], ['tree_green', 0.2, -4.4, 0, 1.1], ['hydrangea', 1, -0.9, 0, 0.9], ['bush_pink', -1.05, -0.9, 0, 0.9], ['bench', 0, -1.5, 0, 0.95], ['flower_white', 0.65, -0.3, 0, 1]] },
  kafe: { name: 'Kafe', sky: '#f0dcc4', floor: '#c79468', wall: '#f0dcc4', put: [['counter', -0.9, -1.6, 0, 1], ['espresso', -0.9, -1.6, 0, 1, 0.74], ['menu_board', 0.55, -2.1, 0, 1, 1.35], ['cafe_table', 1.35, -1, 0, 1], ['pendant', 0.75, -1.2, 0, 1, 2.1], ['pendant', -0.8, -1.2, 0, 1, 2.1]] },
  mall: { name: 'Mal Nayanika', sky: '#f6e8dc', floor: '#f3e7dc', wall: '#f6e8dc', put: [['shop_fashion', -1.5, -1.2, 0, 1], ['planter_big', 1.5, -0.9, 0, 1], ['photo_booth', 1.7, -1.6, 0, 1]] },
  kamar: { name: 'Kamar kos', sky: '#f3e2c4', floor: '#d8a877', wall: '#f3e2c4', put: [['desk', 0.75, -1.65, 0, 1], ['laptop_old', 0.75, -1.6, 0, 1, 0.563], ['window', 0.75, -2.05, 0, 1, 1.36], ['shelf', -0.95, -1.8, 0, 1], ['plant', -1.6, -1.1, 0, 1]] }
}
export const POSES: [string, string][] = [['wave', 'Menyapa'], ['cheer', 'Semangat'], ['thumbsUp', 'Jempol'], ['happy', 'Lompat senang'], ['present', 'Memperkenalkan'], ['talk', 'Bercerita'], ['holdCamera', 'Memotret'], ['phone', 'Main HP'], ['frustrated', 'Pusing'], ['idle', 'Berdiri santai']]
export const MOODS: [string, string][] = [['happy', 'Senang'], ['wink', 'Kedip'], ['surprised', 'Kaget'], ['think', 'Mikir'], ['sad', 'Sedih'], ['neutral', 'Datar']]
export async function buildPlace(id: string): Promise<THREE.Group> {
  const p = PLACES[id] ?? PLACES.kota, P = await props(), g = new THREE.Group(); if (p.put.some(q => !P.has(q[0]))) { const [{ TOWN }, { MALL }, { bake }] = await Promise.all([import('./town/town'), import('./town/mall'), import('./town/kit')]); for (const q of p.put) if (!P.has(q[0])) { const f = TOWN[q[0]] ?? MALL[q[0]]; if (f) P.set(q[0], bake(f)) } } const flat = (c: string) => new THREE.MeshLambertMaterial({ color: c })
  const fl = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), flat(p.floor)); g.add(fl); if (p.wall) { const w = new THREE.Mesh(new THREE.PlaneGeometry(12, 5), flat(p.wall)); w.position.set(0, 2.5, -2.12); g.add(w); const l = new THREE.Mesh(new THREE.PlaneGeometry(12, 0.75), flat('#c4d0a6')); l.position.set(0, 0.375, -2.11); g.add(l) }
  for (const [n, x, z, r, s, y] of p.put) { const geo = P.get(n); if (!geo) continue; const m = new THREE.Mesh(geo, matte); m.position.set(x, y ?? 0, z); m.rotation.y = (r * Math.PI) / 180; m.scale.setScalar(s); g.add(m) }
  g.userData.sky = p.sky; return g
}
export const lookOf = (id: string | undefined, me: Look): Look => (id && id !== 'me' ? (C.looks[id] as Look) ?? C.npcs.find(n => n.id === id)?.look ?? me : me)
type Size = 'square' | 'tall' | 'face'
const cache = new Map<string, string>(), places = new Map<string, Promise<THREE.Group>>(); let gl: THREE.WebGLRenderer | null = null, queue: Promise<unknown> = Promise.resolve()
export const lights = () => { const s = new THREE.DirectionalLight('#fff5e6', 1.5); s.position.set(1.5, 4, 4); return [new THREE.HemisphereLight('#fffaf4', '#e9c6ac', 2.1), s] }
const quote = async (p: Pic, w: number, h: number) => { await document.fonts?.load('600 40px Fredoka').catch(() => {}); const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d')!, base = p.tint ?? '#75587f', ls = (p.words ?? '').split('\n'); x.fillStyle = base; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.1)'; for (const [a, b, r] of [[0.92, 0.1, 0.3], [0.05, 0.95, 0.36]]) { x.beginPath(); x.arc(w * a, h * b, w * r, 0, 7); x.fill() } x.fillStyle = '#fff8e6'; x.font = `600 ${w * 0.4}px Fredoka, sans-serif`; x.fillText('\u201C', w * 0.07, w * 0.4); const f = Math.min(w * 0.125, (w * 0.84) / Math.max(...ls.map(l => l.length)) / 0.52); x.font = `600 ${f}px Fredoka, sans-serif`; ls.forEach((l, i) => x.fillText(l, w * 0.09, h * 0.52 + i * f * 1.2)); return new Promise<string>(r => c.toBlob(b => r(b ? URL.createObjectURL(b) : ''), 'image/webp', 0.9)) }
/** Time of day for pictures: warm late sun, blue night with lamplight, soft morning. */
const MOODY: Record<string, { sky: string; key: string; k: number; top: string; low: string; amb: number; from: [number, number, number] }> = { sore: { sky: '#ffc796', key: '#ff9d57', k: 2.4, top: '#ffd9b8', low: '#d98f7d', amb: 1.35, from: [-4, 1.8, 2] }, malam: { sky: '#333c66', key: '#ffc27a', k: 1.7, top: '#7f8fd0', low: '#3c3558', amb: 1.0, from: [1.6, 2.2, 2.4] }, pagi: { sky: '#e3f1ee', key: '#fff0c4', k: 1.9, top: '#f4fbff', low: '#d9e2bc', amb: 1.9, from: [4, 2.4, 2] } }
const film = (from: HTMLCanvasElement) => { const w = from.width, c = document.createElement('canvas'); c.width = w; c.height = from.height; const x = c.getContext('2d')!; x.fillStyle = '#f7f0e0'; x.fillRect(0, 0, w, c.height); const m = w * 0.075; x.filter = 'sepia(.38) contrast(1.06) saturate(.85)'; x.drawImage(from, m, m, w - m * 2, w * 0.74 , m, m, w - m * 2, w * 0.74); x.filter = 'none'; x.fillStyle = '#8a6f5c'; x.font = `600 ${w * 0.055}px Fredoka, sans-serif`; x.fillText('Bahari, rol 212', m, w * 0.92); return c }
async function take(p: Pic, me: Look, size: Size): Promise<string> {
  const w = size === 'face' ? 144 : size === 'tall' ? 360 : 440, h = size === 'tall' ? 640 : w, view = size === 'square' ? p.view : undefined; if (view === 'quote') return quote(p, w, h); gl ??= new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); gl.toneMapping = THREE.NoToneMapping; gl.setPixelRatio(1); gl.setSize(w, h, false)
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(24, w / h, 0.1, 40); const mood = size !== 'face' && p.light ? MOODY[p.light] : null; if (mood) { const s = new THREE.DirectionalLight(mood.key, mood.k); s.position.set(...mood.from); scene.add(new THREE.HemisphereLight(mood.top, mood.low, mood.amb), s) } else scene.add(...lights()); let c: Character | null = null, c2: Character | null = null; const spin = [...JSON.stringify(p)].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7) / 2 ** 32
  if (size === 'face' || view === 'close' || view === 'flat' || view === 'row') scene.background = new THREE.Color(size === 'face' ? p.place ?? '#f6dcb8' : p.tint ?? '#f6dcb8')
  else { const id = p.place ?? 'kota', g = await (places.get(id) ?? places.set(id, buildPlace(id)).get(id)!); scene.add(g); const sky = mood && !PLACES[id]?.wall ? mood.sky : g.userData.sky; scene.background = new THREE.Color(sky); if (!PLACES[id]?.wall) scene.fog = new THREE.Fog(sky, 7, 20) }
  if (view === 'flat' || view === 'row') {
    const P = await need(p.items ?? []), n = (p.items ?? []).length, flat = view === 'flat', pad = new THREE.Mesh(new THREE.PlaneGeometry(30, 30).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ color: p.tint ?? '#e8b06a' })); scene.add(pad)
    ;(p.items ?? []).forEach((id, i) => { const geo = P.get(id); if (!geo) return; const m = new THREE.Mesh(geo, matte), b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3()), k = (flat ? 0.62 : 0.78) / Math.max(s.x, s.y, s.z), a = (i / n) * 6.283 + spin * 6; m.scale.setScalar(k); m.rotation.y = flat ? a : 0.35; if (flat) m.position.set(i ? Math.cos(a) * 0.55 : 0, -b.min.y * k, i ? Math.sin(a) * 0.55 : 0); else m.position.set((i - (n - 1) / 2) * 0.8, -b.min.y * k, 0); scene.add(m) }); if (flat) { cam.position.set(0, 4.3, 1.15); cam.lookAt(0, 0.1, 0) } else { cam.fov = n > 3 ? 32 : 26; cam.updateProjectionMatrix(); cam.position.set(0, 1.35, 5); cam.lookAt(0, 0.32, 0) }
  } else if (view === 'scene') { const a = (spin - 0.5) * 0.7; cam.fov = 36; cam.updateProjectionMatrix(); cam.position.set(Math.sin(a) * 6.4, 1.7 + spin, 5.6); cam.lookAt(0, 1.05, -2); if (p.item) { const m = new THREE.Mesh((await need([p.item])).get(p.item)!, matte); m.position.set(0.35, 0, 1.6); m.rotation.y = -0.5; m.scale.setScalar(1.3); scene.add(m) } }
  else if (p.item) { const m = new THREE.Mesh((await props()).get(p.item)!, matte), b = new THREE.Box3().setFromObject(m), s = b.getSize(new THREE.Vector3()), k = 1.15 / Math.max(s.x, s.y, s.z); m.scale.setScalar(k); m.position.set(0, 0, 0.5); m.rotation.y = 0.4; scene.add(m); const y = (s.y * k) / 2; cam.position.set(0.5, y + 0.7, 4.3); cam.lookAt(0, y, 0.5) }
  else {
    c = new Character(); await c.setLook({ ...lookOf(p.who, me), ...(size === 'face' ? { hand: undefined } : {}) }); c.play(p.pose ?? 'idle', 0); c.mood = (p.mood as Mood) ?? 'neutral'; for (let i = 0; i < 24; i++) c.update(1 / 30); c.group.rotation.y = view === 'back' ? Math.PI - 0.25 : 0.18 + (view || size !== 'square' ? 0 : (spin - 0.5) * 0.7); scene.add(c.group); if (view === 'duo') { c2 = new Character(); await c2.setLook(lookOf(p.who2, me)); c2.play(spin > 0.5 ? 'thumbsUp' : 'wave', 0); c2.mood = 'happy'; for (let i = 0; i < 20; i++) c2.update(1 / 30); c.group.position.x = -0.42; c2.group.position.set(0.42, 0, -0.08); c2.group.rotation.y = -0.2; scene.add(c2.group) } const H = c.group.children.length ? (AGE_H[c.look.age ?? 'adult'] ?? 1) : 1
    if (size === 'face') { cam.position.set(0, 1.3 * H, 2.75); cam.lookAt(0, 1.24 * H, 0) } else if (size === 'tall') { cam.position.set(0.1, 1.05, 5.4); cam.lookAt(0, 0.92, 0) } else if (view === 'close') { cam.position.set(0.25, 1.32 * H, 2.35); cam.lookAt(0, 1.2 * H, 0) } else if (view === 'low') { cam.fov = 38; cam.updateProjectionMatrix(); cam.position.set(0.5, 0.22, 2.7); cam.lookAt(0, 0.95 * H, 0) } else if (view === 'back') { cam.position.set(-0.7, 1.5, 5.6); cam.lookAt(0.25, 1.05, -1) } else if (view === 'duo') { cam.position.set(0, 1.15, 4.6); cam.lookAt(0, 0.92, 0) } else { const a = (spin - 0.5) * 0.9, d = 3.6 + spin * 1.3; cam.position.set(Math.sin(a) * d, (1 + spin * 0.4) * H, Math.cos(a) * d); cam.lookAt((spin - 0.5) * 0.4, (0.98 - spin * 0.12) * H, 0) }
  }
  gl.render(scene, cam); const blob = await new Promise<Blob | null>(r => (view === 'film' ? film(gl!.domElement) : gl!.domElement).toBlob(r, 'image/webp', 0.84)); c?.dispose(); c2?.dispose(); for (const o of [...scene.children]) scene.remove(o)
  return blob ? URL.createObjectURL(blob) : ''
}
const AGE_H: Record<string, number> = { child: 0.76, teen: 0.92, elder: 0.93 }
const keyOf = (p: Pic, me: Look, size: Size) => size + JSON.stringify(p) + (p.who === 'me' || (!p.who && !p.item) ? JSON.stringify(me) : '')
export const photoNow = (p: Pic, me: Look, size: Size) => cache.get(keyOf(p, me, size))
/** Pictures are taken one at a time so a feed never stalls the frame. */
export function photo(p: Pic, me: Look, size: Size, wanted: () => boolean = () => true): Promise<string> {
  const k = keyOf(p, me, size), hit = cache.get(k); if (hit) return Promise.resolve(hit)
  const job = queue.then(async () => { const h = cache.get(k); if (h) return h; if (!wanted()) return ''; const u = await take(p, me, size); cache.set(k, u); if (cache.size > 160) { const o = cache.keys().next().value!; URL.revokeObjectURL(cache.get(o)!); cache.delete(o) } await new Promise(r => setTimeout(r)); return u }); queue = job.catch(() => {}); return job
}

let family: { key: string; url: Promise<string> } | null = null
/** Graduation day with Ayah and Ibu: the picture on the laptop's desktop. Parents share the player's skin tone, and it is retaken when the player changes. */
export function familyPhoto(me: Look): Promise<string> {
  const key = JSON.stringify(me); if (family?.key === key) return family.url
  const url = queue.then(async () => {
    const [{ hall, inGown }, { bake }] = await Promise.all([import('./PrologScene'), import('./town/kit')]), W = 1600, H = 900, scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(25, W / H, 0.1, 80); await document.fonts?.load('600 84px Fredoka').catch(() => {})
    gl ??= new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); gl.toneMapping = THREE.NoToneMapping; gl.setPixelRatio(1); gl.setSize(W, H, false); scene.background = new THREE.Color('#cfe8f2'); scene.fog = new THREE.Fog('#cfe8f2', 14, 34); scene.add(...lights()); const P = await need(['tree_pink', 'tree_green', 'hydrangea']), hg = bake(hall); scene.add(new THREE.Mesh(hg, matte))
    for (const [id, x, z, s] of [['tree_pink', -6.4, -4.2, 1.25], ['tree_pink', 6.6, -4.4, 1.3], ['tree_green', -9.2, -6, 1.4], ['tree_green', 9.4, -6, 1.4], ['hydrangea', -2.9, 0.9, 1], ['hydrangea', 2.9, 0.9, 1]] as const) { const m = new THREE.Mesh(P.get(id)!, matte); m.position.set(x, 0, z); m.scale.setScalar(s); m.rotation.y = x; scene.add(m) }
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 180; const x = cv.getContext('2d')!; x.textAlign = 'center'; x.fillStyle = '#46466b'; x.font = '600 84px Fredoka, sans-serif'; x.fillText('Selamat, Wisudawan!', 512, 88); x.fillStyle = '#b8743a'; x.font = '600 44px Fredoka, sans-serif'; x.fillText('Universitas Nayanika, Angkatan 2026', 512, 150); const tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; const sm = new THREE.MeshBasicMaterial({ map: tx, transparent: true }), sg = new THREE.PlaneGeometry(4.3, 0.756), sign = new THREE.Mesh(sg, sm); sign.position.set(0, 2.775, -3.56); scene.add(sign)
    const hue = me.hair && me.hairColor && /^#[0-4]/.test(me.hairColor) ? me.hairColor : '#3d2f2c', dad: Look = { ...(C.looks.hendra as Look), skin: me.skin, hair: 'wavydad', hairColor: hue, acc: 'none', mustache: true, top: 'batik', topColor: '#8a5a3c', innerColor: '#f0d9ae', bottomColor: '#4d4352', body: 0.6, hand: undefined }, mom: Look = { ...(C.looks.Ibu as Look), skin: me.skin, topColor: '#c9876f', innerColor: '#f6e2c6', hijabColor: '#8a5a6a', hand: undefined }
    const cast: [Look, number, number, number, string, Mood][] = [[dad, -0.92, -0.12, 0.16, 'thumbsUp', 'happy'], [inGown(me), 0, 0.1, 0, 'happy', 'happy'], [mom, 0.92, -0.12, -0.16, 'wave', 'happy']], who: Character[] = []
    for (const [l, px, pz, r, clip, mood] of cast) { const c = new Character(); await c.setLook(l); c.play(clip === 'happy' ? 'idle' : clip, 0); c.mood = mood; for (let i = 0; i < 24; i++) c.update(1 / 30); c.group.position.set(px, 0.36, pz); c.group.rotation.y = r; scene.add(c.group); who.push(c) }
    cam.position.set(0, 1.75, 7.4); cam.lookAt(0, 1.5, 0); gl.render(scene, cam); const b = await new Promise<Blob | null>(r => gl!.domElement.toBlob(r, 'image/webp', 0.88)); who.forEach(c => c.dispose()); hg.dispose(); tx.dispose(); sm.dispose(); sg.dispose(); return b ? URL.createObjectURL(b) : ''
  }); const old = family; family = { key, url }; queue = url.catch(() => {}); void url.catch(() => { family = null }); void old?.url.then(u => u && URL.revokeObjectURL(u)); return url
}

/** Draws any small scene on a see-through background, in turn with the other pictures. */
export const lukis = (w: number, h: number, make: (s: THREE.Scene) => THREE.Camera): Promise<string> => { const job = queue.then(async () => { gl ??= new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); gl.toneMapping = THREE.NoToneMapping; gl.setPixelRatio(1); gl.setSize(w, h, false); gl.setClearColor(0, 0); const s = new THREE.Scene(); s.add(...lights()); gl.render(s, make(s)); const b = await new Promise<Blob | null>(r => gl!.domElement.toBlob(r, 'image/png')); return b ? URL.createObjectURL(b) : '' }); queue = job.catch(() => {}); return job }

/** The player as a flat cut-out for the 2D games: one picture per pose, seen from the side and a little from the front. */
export const POSE = ['diam0', 'diam1', 'lari0', 'lari1', 'lari2', 'lari3', 'lari4', 'lari5', 'lari6', 'lari7', 'lompat', 'jatuh', 'aduh', 'senang0', 'senang1', 'depan'] as const
export type Pose = (typeof POSE)[number]
export const SW = 200, SH = 240
export function lembar(me: Look): Promise<Record<Pose, HTMLCanvasElement>> {
  const job = queue.then(async () => {
    gl ??= new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); gl.toneMapping = THREE.NoToneMapping; gl.setPixelRatio(1); gl.setSize(SW, SH, false); gl.setClearColor(0, 0)
    const scene = new THREE.Scene(), cam = new THREE.OrthographicCamera(-0.82, 0.82, 1.9, -0.068, 0.1, 20), c = new Character(), out = {} as Record<Pose, HTMLCanvasElement>; cam.position.set(0, 0, 6); scene.add(...lights(), c.group); await c.setLook({ ...me, hand: undefined, cane: undefined })
    const snap = (k: Pose, clip: string, t: number, yaw: number, mood: Mood = 'neutral') => { c.current = ''; c.mixer.stopAllAction(); c.play(clip, 0); c.mood = mood; c.update(t + 1e-4); c.group.rotation.y = yaw; gl!.render(scene, cam); const v = document.createElement('canvas'); v.width = SW; v.height = SH; v.getContext('2d')!.drawImage(gl!.domElement, 0, 0); out[k] = v }
    const S = 1.12, T = c.duration('run'); snap('diam0', 'idle', 0, 0.95); snap('diam1', 'idle', 1, 0.95); for (let i = 0; i < 8; i++) snap(`lari${i}` as Pose, 'run', (T * i) / 8, S); snap('lompat', 'cheer', 0.4, 0.95, 'happy'); snap('jatuh', 'happy', 0.5, 0.95, 'surprised'); snap('aduh', 'frustrated', 0.3, 0.7, 'sad'); snap('senang0', 'happy', 0.1, 0.4, 'happy'); snap('senang1', 'happy', 0.5, 0.4, 'happy'); snap('depan', 'cheer', 0.4, 0, 'happy')
    c.dispose(); return out
  }); queue = job.catch(() => {}); return job
}
