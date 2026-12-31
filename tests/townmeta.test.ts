import fs from 'node:fs'
import * as THREE from 'three'
import { expect, it } from 'vitest'
import environments from '../src/content/environments.json'
import items from '../src/content/items.json'
import meta from '../src/content/props-meta.json'
import { bake, reseed } from '../src/render/town/kit'
import { MALL } from '../src/render/town/mall'
import { PETSHOP } from '../src/render/town/petshop'
import { semuaHias } from '../src/core/tema'
import { LUAR } from '../src/render/town/luar'
import { TOWN } from '../src/render/town/town'
/** Footprints for the props that are modelled at runtime. TOWNMETA=1 rewrites the file; otherwise it is checked. */
it('runtime town props have up-to-date footprints', () => {
  const out: Record<string, number[]> = {}, used = new Set([...Object.values(environments).flatMap(e => (e.placements as { prop?: string }[]).map(p => p.prop)), ...semuaHias().map(p => p.prop), ...items.map(i => (i as { prop?: string }).prop)].filter((p): p is string => !!p && !(p in meta)))
  for (const id of [...used].sort()) { const f = TOWN[id] ?? MALL[id] ?? PETSHOP[id] ?? LUAR[id]; expect(f, id).toBeTruthy(); reseed(77); const b = new THREE.Box3().setFromBufferAttribute(bake(f).getAttribute('position') as THREE.BufferAttribute); out[id] = [...b.min.toArray(), ...b.max.toArray()].map(v => +v.toFixed(3) + 0) }
  if (process.env.TOWNMETA) fs.writeFileSync('src/content/props-town.json', JSON.stringify(out)); else expect(JSON.parse(fs.readFileSync('src/content/props-town.json', 'utf8'))).toEqual(out)
})
