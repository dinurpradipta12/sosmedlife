import { expect, test } from 'vitest'
import * as THREE from 'three'
import environments from '../src/content/environments.json'
import { searah } from '../src/render/character'
test('a limb never flips between two keys of a spline', () => {
  const q = (s: number, a: number) => { const v = [Math.sin(a), 0, 0, Math.cos(a)].map(x => x * s); return [0, 0, 0, 0, ...v, 0, 0, 0, 0] }, t = new THREE.QuaternionKeyframeTrack('thighR.quaternion', [0, 1, 2], [...q(1, 0.1), ...q(-1, 0.2), ...q(1, 0.3)])
  searah([new THREE.AnimationClip('walk', 2, [t])]); const v = t.values; for (const i of [1, 2]) { let d = 0; for (let k = 4; k < 8; k++) d += v[i * 12 + k] * v[(i - 1) * 12 + k]; expect(d).toBeGreaterThan(0.9) }
})
test('no tree crown stands in front of an ad board', () => {
  for (const [id, e] of Object.entries(environments) as [string, { iklan?: { slot: string; x: number; z: number }[]; placements: { prop?: string; x: number; z: number }[] }][]) for (const a of e.iklan ?? []) { const w = a.slot.endsWith('1') && id !== 'mall' && id !== 'taman' ? 1.15 : 0.45
    const hit = e.placements.filter(p => p.prop?.startsWith('tree_') && p.z > a.z - 1.3 && p.z < a.z + 3.2 && Math.abs(p.x - a.x) < w + 1.4 && p.z + 1.4 > a.z); expect(hit, `${id} ${a.slot}`).toEqual([]) }
})
