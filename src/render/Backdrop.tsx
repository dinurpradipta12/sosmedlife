import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo } from 'react'
import * as THREE from 'three'
import { matte } from './assets'
import { ball, bake, reseed, slab } from './town/kit'
import { TOWN } from './town/town'
const SKY = '#d3eaf3', FAR = '#e4f1f4'
const ground = () => {
  slab(0, -0.32, -20, 90, 0.3, 70, '#b9dc93'); slab(0, -0.3, -1.6, 40, 0.292, 12, '#f1dfc0')
  for (let r = 0; r < 14; r++) for (let k = -15; k <= 15; k++) if ((r * 7 + k * 5) % 5) slab(k * 0.8 + (r % 2) * 0.4, -0.008, 3.9 - r * 0.8, 0.75, 0.008, 0.75, ['#f3e0bf', '#f9ecd3', '#edd2b4'][Math.abs(r * 3 + k) % 3])
}
const cloud = () => { for (const [x, y, r] of [[0, 0, 1.2], [1.35, -0.2, 0.9], [-1.4, -0.2, 0.95], [0.55, 0.45, 0.8]]) ball(x, y, 0, r, '#ffffff', 0.72, 1.15, 0.6) }
const geos = new Map<string, THREE.BufferGeometry>()
const G = (id: string, f?: () => void) => { let g = geos.get(id); if (!g) { reseed(77); g = bake(f ?? TOWN[id]); geos.set(id, g) } return g }
/** [asset, x, z, turn, scale] */
const SET: [string, number, number, number, number][] = [['cafe_house', -3.6, -8.6, 0.16, 0.92], ['content_shop', 3.9, -8.8, -0.14, 0.92], ['creative_hub', -11, -10.5, 0.3, 0.95], ['agency_office', 11.6, -10.5, -0.3, 0.95], ['tree_pink', -2.5, -4.6, 0.4, 0.95], ['tree_pink', 6.4, -4.8, 2, 1.05], ['tree_green', 2.5, -5.2, 1, 0.85], ['tree_green', -6.8, -5, 3, 1], ['lamp_lantern', 1.45, -2.9, 0, 0.85], ['lamp_lantern', -4.8, -3.2, 0, 0.85], ['bench_cat', -1.75, -2.5, 0.35, 0.8], ['hedge_planter', 2.7, -2.3, -0.2, 0.8], ['hedge_planter', -4.1, -1.9, 0.2, 0.8]]
/** A corner of town behind anyone who is being looked at. Built piece by piece, so the page never freezes. */
export default function Backdrop({ calm = false }: { calm?: boolean }) {
  const root = useMemo(() => new THREE.Group(), []), live = useMemo(() => ({ sway: [] as THREE.Object3D[], sky: [] as THREE.Object3D[], petals: null as THREE.InstancedMesh | null, t: 0 }), []), scene = useThree(s => s.scene)
  useEffect(() => {
    let dead = false; scene.background = new THREE.Color(SKY); scene.fog = new THREE.Fog(FAR, 9, 34)
    const put = (g: THREE.BufferGeometry, x: number, y: number, z: number, r = 0, s = 1) => { const m = new THREE.Mesh(g, matte); m.position.set(x, y, z); m.rotation.y = r; m.scale.setScalar(s); root.add(m); return m }, pg = new THREE.CircleGeometry(0.03, 6), pm = new THREE.MeshBasicMaterial({ color: '#f7b3c2', side: THREE.DoubleSide }), cm = new THREE.MeshBasicMaterial({ color: '#ffffff', fog: false })
    void (async () => {
      put(G('ground', ground), 0, 0, 0); const cl = G('cloud', cloud); for (let k = 0; k < 5; k++) { const o = new THREE.Mesh(cl, cm); o.position.set((k - 2) * 6.5, 6.4 + ((k * 5) % 3) * 1.1, -26); o.scale.setScalar(0.62 + (k % 3) * 0.2); live.sky.push(o); root.add(o) }
      live.petals = new THREE.InstancedMesh(pg, pm, 26); live.petals.frustumCulled = false; root.add(live.petals)
      for (const [id, x, z, r, s] of SET) { await new Promise(r => setTimeout(r)); if (dead) return; const o = put(G(id), x, 0, z, r, s); if (id.startsWith('tree')) live.sway.push(o) }
    })()
    return () => { dead = true; scene.background = null; scene.fog = null; root.clear(); live.sway = []; live.sky = []; pg.dispose(); pm.dispose(); cm.dispose() }
  }, [root, live, scene])
  const d = useMemo(() => new THREE.Object3D(), [])
  useFrame(({ camera }, dt) => {
    const f = scene.fog as THREE.Fog | null; if (f) { f.near = camera.position.z + 4.5; f.far = camera.position.z + 29 }
    const t = calm ? 3 : (live.t += Math.min(dt, 0.06)); live.sway.forEach((o, k) => { o.rotation.z = Math.sin(t * 0.9 + k * 1.3) * 0.016 }); live.sky.forEach((o, k) => { o.position.x = ((((k - 2) * 6.5 + t * 0.16 + 17) % 34) + 34) % 34 - 17 })
    const p = live.petals; if (!p) return; for (let i = 0; i < p.count; i++) { const u = (t * (0.2 + (i % 7) * 0.035) + i * 0.713) % 3; d.position.set(((i * 1.93) % 6) - 3 + Math.sin(t * 0.8 + i) * 0.3, 2.9 - u, -0.6 - ((i * 0.77) % 3)); d.rotation.set(t * 1.3 + i, t + i * 2, i); d.updateMatrix(); p.setMatrixAt(i, d.matrix) } p.instanceMatrix.needsUpdate = true
  })
  return <primitive object={root} />
}
