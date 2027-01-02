import fs from 'node:fs'
import * as THREE from 'three'
import { expect, it } from 'vitest'
import environments from '../src/content/environments.json'
import items from '../src/content/items.json'
import meta from '../src/content/props-meta.json'
import { bake, reseed } from '../src/render/town/kit'
import { MALL } from '../src/render/town/mall'
import { KAFE_PROPS } from '../src/render/town/kafe'
import { PETSHOP } from '../src/render/town/petshop'
import { RS_PROPS } from '../src/render/town/rs'
import { semuaHias } from '../src/core/tema'
import { RUMAH_PROPS } from '../src/render/town/rumah'
import { PROP_RUMAH } from '../src/core/rumah'
import { KANTOR_PROPS } from '../src/render/town/kantor'
import { SKATE_PROPS } from '../src/render/town/skate'
import { PASAR_PROPS } from '../src/render/town/pasar'
import { PERABOT_PROPS } from '../src/render/town/perabot'
import { LAHAN_PROPS } from '../src/render/town/lahan'
import { BARANG } from '../src/core/lahan'
import { LUAR } from '../src/render/town/luar'
import { TOWN } from '../src/render/town/town'
/** Footprints for the props that are modelled at runtime. TOWNMETA=1 rewrites the file; otherwise it is checked. */
it('runtime town props have up-to-date footprints', () => {
  const out: Record<string, number[]> = {}, used = new Set([...Object.values(environments).flatMap(e => (e.placements as { prop?: string }[]).map(p => p.prop)), ...semuaHias().map(p => p.prop), ...Object.keys(RUMAH_PROPS), 'kt_kantor', ...PROP_RUMAH(), ...BARANG.map(b => b.prop), ...items.map(i => (i as { prop?: string }).prop)].filter((p): p is string => !!p && !(p in meta)))
  for (const id of [...used].sort()) { const f = TOWN[id] ?? MALL[id] ?? PETSHOP[id] ?? LUAR[id] ?? KAFE_PROPS[id] ?? RS_PROPS[id] ?? RUMAH_PROPS[id] ?? LAHAN_PROPS[id] ?? PERABOT_PROPS[id] ?? PASAR_PROPS[id] ?? SKATE_PROPS[id] ?? KANTOR_PROPS[id]; expect(f, id).toBeTruthy(); reseed(77); const b = new THREE.Box3().setFromBufferAttribute(bake(f).getAttribute('position') as THREE.BufferAttribute); out[id] = [...b.min.toArray(), ...b.max.toArray()].map(v => +v.toFixed(3) + 0) }
  if (process.env.TOWNMETA) fs.writeFileSync('src/content/props-town.json', JSON.stringify(out)); else expect(JSON.parse(fs.readFileSync('src/content/props-town.json', 'utf8'))).toEqual(out)
})
it('papan nama kafe menempel di papan kayu bangunannya', () => {
  const src = fs.readFileSync('src/render/iklan.ts', 'utf8'), [x, , z] = src.match(/gang: \{ slot: 'kafe', x: ([\d.-]+), y: ([\d.-]+), z: ([\d.-]+)/)!.slice(1).map(Number), c = environments.gang.placements.find(p => (p as { prop?: string }).prop === 'cafe_house_bare') as { x: number; z: number }
  expect(Math.abs(x - c.x)).toBeLessThan(0.05); expect(z - c.z).toBeGreaterThan(1.92); expect(z - c.z).toBeLessThan(2.02)
})
