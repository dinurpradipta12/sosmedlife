import fs from 'node:fs'
import * as THREE from 'three'
import { it } from 'vitest'
import { hias as hias0, setSuasana } from '../src/core/tema'
import { C } from '../src/core/content'
import { buildGrid, findPath, isFree } from '../src/core/nav'
import { LUAR } from '../src/render/town/luar'
import { bake } from '../src/render/town/kit'
const size = (p: string) => { const b = new THREE.Box3().setFromBufferAttribute(bake(LUAR[p]).getAttribute('position') as THREE.BufferAttribute); return [b.min.x, b.min.z, b.max.x, b.max.z] }
const T = ['tahunbaru', 'imlek', 'ramadan', 'lebaran', 'natal']
const MAU: Record<string, { rentang: number[][]; gapura: number[]; besar: number[]; kecil: number[][] }> = {
  pantai: { rentang: [[-7.4, -2.5, 0], [-0.8, -2.6, 0], [5.4, -2.2, 0], [-18, -2.3, 0]], gapura: [16.6, 8.6, 90], besar: [4.4, 3.6, 0], kecil: [[-3.6, 4.4, 0], [-9, 1.4, 0]] },
  bukit: { rentang: [[-4.6, 4.2, 0], [3.4, 4.2, 0], [4.4, -2.6, 0]], gapura: [10.4, 5.8, 90], besar: [2.2, -0.6, 0], kecil: [[-1.6, 3.4, 0], [7, 2.2, 0]] },
  taman: { rentang: [[-4.6, 3.0, 0], [4.4, 3.0, 0], [-3, -3.6, 0]], gapura: [4, 1.6, 90], besar: [-1, -0.6, 0], kecil: [[3.8, -0.6, 0], [-9.4, 0, 0]] },
  kota: { rentang: [[-4.2, 5.2, 0], [4.2, 5.2, 0], [-8, 0.2, 0], [8, 1, 0]], gapura: [8.4, 2.2, 90], besar: [-3.6, 1.9, 0], kecil: [[3.4, 0.4, 0], [-6, -1.2, 0]] },
  gang: { rentang: [[-6, 0, 0], [6, 0, 0], [0, -4.6, 0], [-9, 5, 0], [9, 5, 0]], gapura: [12, 0, 90], besar: [0, -3.2, 0], kecil: [[3, -4.4, 0], [-4, -4.4, 0]] },
  mall: { rentang: [], gapura: [0, 9, 0], besar: [0, 5.4, 0], kecil: [[4.4, 6.4, 0], [-4.4, 6.4, 0]] } }
const KECIL: Record<string, string> = { tahunbaru: 'peluncur', imlek: 'barongsai', ramadan: 'bedug', lebaran: 'meja_lebaran', natal: 'boneka_salju' }
it('hias', () => {
  const hias: Record<string, Record<string, { placements: object[] }>> = {}, S = Object.fromEntries(T.flatMap(t => [`rentang_${t}`, `gapura_${t}`, `besar_${t}`, KECIL[t]]).map(p => [p, size(p)]))
  for (const t of T) { hias[t] = {}
    for (const [place, m] of Object.entries(MAU)) {
      setSuasana({ tema: null, buka: [], pasar: t === 'ramadan', tahun: 2027 }); const e = hias0(place, C.environments[place]), g = buildGrid(e, {}), out: object[] = [], used: number[][] = [], stay = [...e.spots.map(s => s.at), ...e.spots.filter(s => s.seat).map(s => [s.seat!.x, s.seat!.z]), ...Object.values(e.npcSpots ?? {}).map(s => [s.x, s.z]), ...e.placements.filter(p => p.collide === false && !p.wall && !p.hang).map(p => [p.x, p.z])], path = (x: number, z: number) => (e.paths ?? []).some(([a, b, c, d, w]) => { const l = (c - a) ** 2 + (d - b) ** 2 || 1, k = Math.max(0, Math.min(1, ((x - a) * (c - a) + (z - b) * (d - b)) / l)); return Math.hypot(x - a - (c - a) * k, z - b - (d - b) * k) < w / 2 + 0.1 })
      const stay0 = [...e.spots.map(s => s.at as number[]), ...Object.entries(e.npcSpots ?? {}).filter(([k, q]) => !q.sit && !/^[sw]\d/.test(k)).map(([, q]) => [q.x, q.z])], ok0 = buildGrid(e, {}); for (let i = stay0.length - 1; i >= 0; i--) { const w = findPath(ok0, [e.spawn[0], e.spawn[1]], [stay0[i][0], stay0[i][1]]).at(-1); if (!w || Math.hypot(w[0] - stay0[i][0], w[1] - stay0[i][1]) >= 0.45) stay0.splice(i, 1) }
      const pts = (p: string, x: number, z: number, r: number, posts: boolean) => { const a = (r * Math.PI) / 180, [x0, z0, x1, z1] = S[p], l: number[][] = []; if (posts) for (const s of p.startsWith('gapura') ? [-1.75, 1.75] : [-1.8, 1.8]) for (const q of [-0.2, 0, 0.2]) l.push([s, q]); else for (let i = 0; i <= 4; i++) for (let j = 0; j <= 4; j++) l.push([x0 + ((x1 - x0) * i) / 4, z0 + ((z1 - z0) * j) / 4]); return l.map(([u, v]) => [x + u * Math.cos(a) + v * Math.sin(a), z - u * Math.sin(a) + v * Math.cos(a)]) }
      const find = (p: string, [x, z, r]: number[], posts: boolean) => { for (let k = 0; k < 4200; k++) { const d = Math.sqrt(k) * 0.16, a = k * 2.4, X = +(x + Math.cos(a) * d).toFixed(2), Z = +(z + Math.sin(a) * d).toFixed(2), q = pts(p, X, Z, r, posts); if (q.every(([u, v]) => isFree(g, u, v) && (!path(u, v)) && !(e.up && v < e.up.z + 1) && stay.every(s => Math.hypot(s[0] - u, s[1] - v) > (posts ? 0.62 : 0.5)) && used.every(s => Math.hypot(s[0] - u, s[1] - v) > (posts ? 0.5 : 0.75)))) { if (!posts) { const g2 = buildGrid({ ...e, placements: [...e.placements, ...(out as typeof e.placements), { prop: p, x: X, z: Z, r }] }, {}); if (!stay0.every(t => { const w = findPath(g2, [e.spawn[0], e.spawn[1]], [t[0], t[1]]).at(-1); return w && Math.hypot(w[0] - t[0], w[1] - t[1]) < 0.45 })) continue } used.push(...q); out.push({ prop: p, x: X, z: Z, r, ...(posts ? { collide: false } : {}) }); return } } console.log('tak muat', place, p) }
      find(`besar_${t}`, m.besar, false); if (place !== 'mall') find(`gapura_${t}`, m.gapura, true); for (const q of m.kecil) find(KECIL[t], q, false); for (const q of m.rentang) find(`rentang_${t}`, q, true); hias[t][place] = { placements: out }
    } }
  const old = JSON.parse(fs.readFileSync('src/content/tema.json', 'utf8')); fs.writeFileSync('src/content/tema.json', JSON.stringify({ ...old, hias: { ...hias, ...(old.hias.pasar ? { pasar: old.hias.pasar } : {}) } }))
})
