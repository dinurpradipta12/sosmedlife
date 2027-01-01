import type { ReactNode } from 'react'
import { PROPS } from '../core/content'
import { partition } from '../core/room'
import type { Environment, KosPlan } from '../core/schema'
const S = '#6b4a3a', W = { stroke: S, strokeWidth: 0.045, strokeLinejoin: 'round' as const }
const R = (x: number, z: number, w: number, d: number, f: string, r = 0.06) => <rect x={x - w / 2} y={z - d / 2} width={w} height={d} rx={Math.min(r, w / 2, d / 2)} fill={f} {...W} />
const O = (x: number, z: number, r: number, f: string) => <circle cx={x} cy={z} r={r} fill={f} {...W} />
/** Every kind of furniture as it looks from straight above. */
function top(id: string, w: number, d: number): ReactNode {
  if (/^bed/.test(id)) return <>{R(0, 0, w, d, '#b9784a')}{R(0, 0.03, w - 0.1, d - 0.12, '#fff6e6', 0.1)}{R(0, d * 0.16, w - 0.06, d * 0.62, id === 'bed' ? '#86a874' : '#c79ad0', 0.1)}{R(0, -d / 2 + 0.3, w * 0.66, 0.28, '#fffdf5', 0.12)}</>
  if (/desk/.test(id)) return R(0, 0, w, d, '#d99a5c'); if (/^laptop/.test(id)) return <>{R(0, -0.05, w, 0.09, '#5b5566', 0.02)}{R(0, 0.06, w, 0.15, '#cfd6dd', 0.03)}</>
  if (id === 'monitor') return R(0, 0, w, 0.12, '#4c4658', 0.03); if (id === 'mic') return O(0, 0, 0.08, '#4c4658')
  if (/^chair/.test(id)) return <>{R(0, 0, w, d, id === 'chair' ? '#c98d55' : '#7f8fb5', 0.1)}{R(0, -d / 2 + 0.05, w * 0.9, 0.09, '#8a5a3a', 0.04)}</>
  if (id === 'wardrobe') return <>{R(0, 0, w, d, '#c07f49')}<path d={`M0 ${-d / 2}V${d / 2}`} {...W} />{O(-0.07, d / 2 - 0.07, 0.025, '#ffd766')}{O(0.07, d / 2 - 0.07, 0.025, '#ffd766')}</>
  if (/shelf/.test(id)) return <>{R(0, 0, w, d, '#a96b3c')}{['#e8836b', '#86a874', '#7fb2d6', '#ffd766', '#b79ad6'].map((c, i) => <rect key={c} x={-w / 2 + 0.06 + (i * (w - 0.12)) / 5} y={-d / 2 + 0.05} width={(w - 0.16) / 5} height={d - 0.1} fill={c} />)}</>
  if (id === 'kitchenette') return <>{R(0, 0, w, d, '#8fae84')}{R(0, 0, w - 0.08, d - 0.1, '#f1dfc2')}{O(-w * 0.22, 0, 0.13, '#4c4658')}{O(-w * 0.22, 0, 0.07, '#f0924a')}{R(w * 0.22, 0, 0.3, 0.22, '#b8d3da', 0.05)}</>
  if (id === 'dispenser') return <>{R(0, 0, w, d, '#f4ede2')}{O(0, 0, 0.1, '#7cc3dc')}</>; if (id === 'f_fridge') return <>{R(0, 0, w, d, '#a9bd8c', 0.1)}<path d={`M${-w / 2 + 0.05} ${d / 2 - 0.12}H${w / 2 - 0.05}`} {...W} /></>
  if (id === 'rug') return <>{O(0, 0, w / 2, '#f3cf9b')}{O(0, 0, w / 3, '#e8a878')}</>; if (id === 'rug_batik') return <>{R(0, 0, w, d, '#f0924a', 0.04)}{R(0, 0, w - 0.2, d - 0.2, '#fbe9cb', 0.02)}{[-0.5, 0, 0.5].map(x => <path key={x} d={`M${x} -.2V.2M${x - 0.2} 0H${x + 0.2}`} stroke="#8f6f9c" strokeWidth="0.09" />)}</>
  if (id === 'f_sofa') return <>{R(0, 0, w, d, '#f3e3cb', 0.14)}{R(-w * 0.2, 0.08, w * 0.38, d * 0.62, '#fffaf0', 0.1)}{R(w * 0.2, 0.08, w * 0.38, d * 0.62, '#fffaf0', 0.1)}</>
  if (id === 'f_beanbag') return <>{O(0, 0, w / 2, '#f0a17e')}{O(0, -0.12, w / 3.4, '#f7bd9f')}</>; if (id === 'f_pouf') return R(0, 0, w, d, '#8fae84', 0.18); if (id === 'cushion') return R(0, 0, w, d, '#e8a3a3', 0.1)
  if (/^p_sekat/.test(id)) { const k: Record<string, string> = { p_sekat_papan: '#f6e6c8', p_sekat_kisi: '#d9a066', p_sekat_rak: '#a96b3c', p_sekat_anyam: '#e8c594', p_sekat_tirai: '#f4c9b8' }; return id === 'p_sekat_lengkung' ? <>{R(-w / 2 + 0.13, 0, 0.26, 0.12, '#f6e6c8', 0.02)}{R(w / 2 - 0.13, 0, 0.26, 0.12, '#f6e6c8', 0.02)}</> : R(0, 0, w, Math.max(0.1, d), k[id] ?? '#f6e6c8', 0.02) }
  if (/^p_tv/.test(id)) return <>{R(0, 0, w, Math.max(0.1, d), '#3a3646', 0.03)}<path d={`M${-w / 2 + 0.06} ${d / 2}H${w / 2 - 0.06}`} stroke="#7fb2d6" strokeWidth="0.06" /></>
  if (id === 'p_sofa_tunggal') return <>{R(0, 0, w, d, '#9fbd92', 0.14)}{R(0, 0.06, w * 0.6, d * 0.66, '#b5cfa9', 0.1)}</>; if (id === 'p_akuarium') return R(0, 0, w, d, '#8fd3e2', 0.04); if (id === 'p_meja_makan') return <>{R(0, 0, w, d, '#d9a066', 0.08)}{R(0, 0, 0.36, d, '#f6dfae', 0.02)}</>
  if (/table|stool/.test(id)) return <>{O(0, 0, w / 2, '#d99a5c')}{id !== 'stool' && O(0.08, -0.05, 0.08, '#fffaf0')}</>
  if (/plant|monstera|hydrangea|sunflower|tulips/.test(id)) { const r = Math.min(0.42, Math.max(w, d) / 2.4), c = /hydrangea/.test(id) ? '#8fa6e0' : /sunflower/.test(id) ? '#ffcf4d' : /tulips/.test(id) ? '#f08ba0' : '#6fa95c'; return <>{[0, 72, 144, 216, 288].map(a => <ellipse key={a} cx="0" cy={-r * 0.55} rx={r * 0.36} ry={r * 0.55} transform={`rotate(${a})`} fill={c} {...W} />)}{O(0, 0, r * 0.25, '#c9774a')}</> }
  if (/lamp/.test(id)) return <>{O(0, 0, 0.36, 'rgba(255,223,130,.45)')}{O(0, 0, 0.2, '#ffe39a')}</>; if (id === 'fan') return <>{O(0, 0, 0.2, '#f4ede2')}<path d="M0-.14V.14M-.14 0H.14" {...W} /></>
  if (id === 'ringlight') return <>{O(0, 0, 0.19, '#fffaf0')}{O(0, 0, 0.09, '#d8c9b2')}</>; if (id === 'camera_kit') return <>{R(0, 0, 0.26, 0.18, '#4c4658')}{O(0, 0.1, 0.07, '#8fcdec')}</>
  if (id === 'window') return R(0, 0, w, 0.16, '#a9ddee', 0.03); if (id === 'door') return <>{R(0, 0, w, 0.16, '#5e8a5f', 0.03)}</>
  if (/counter/.test(id)) return <>{R(0, 0, w, d, '#8fae84')}{R(0, 0, w - 0.1, d - 0.12, '#d99a5c')}</>; if (/banner|poster|board|string|clock/.test(id)) return R(0, 0, w, 0.09, /string/.test(id) ? '#ffd766' : '#b5713f', 0.03)
  return R(0, 0, w, d, '#cf9a66')
}
const FLAT = /^rug/
/** Floor plan of an indoor place, drawn from what is really standing there. */
export function Plan({ env }: { env: Environment & { plan?: KosPlan; chair?: { prop: string; x: number; z: number; r: number } } }) {
  const [W0, D0] = env.size, plan = env.plan, all = [...env.placements.filter(p => p.prop && !p.hang), ...(env.chair ? [{ ...env.chair, y: undefined, wall: undefined }] : [])].sort((a, b) => rank(a) - rank(b))
  return <><rect x={-W0 / 2} y={-D0 / 2} width={W0} height={D0} fill="none" stroke="#fff6e2" strokeWidth="0.26" />{env.up && <><rect x={-W0 / 2} y={-D0 / 2} width={W0} height={D0 / 2 + env.up.z} fill="#e3d6ec" /><rect x={env.up.lift[0] - 0.85} y={env.up.lift[1] - 0.75} width={1.7} height={1.5} fill="#9a84c0" />{env.up.lanes.map(l => <g key={l.x}>{Array.from({ length: 10 }, (_, i) => <rect key={i} x={l.x - 0.5} y={l.to + i * 0.59} width={1} height={0.36} fill="#8d8494" />)}</g>)}</>}{plan?.petak && <>{plan.petak.rooms.map((q, i) => <rect key={i} x={q.rect[0]} y={q.rect[1]} width={q.rect[2] - q.rect[0]} height={q.rect[3] - q.rect[1]} fill={q.color} />)}{plan.petak.sekat.map((s, i) => <line key={'s' + i} x1={s.ax === 'x' ? s.at : s.a} x2={s.ax === 'x' ? s.at : s.b} y1={s.ax === 'x' ? s.a : s.at} y2={s.ax === 'x' ? s.b : s.at} stroke="#8a5a3c" strokeWidth="0.12" />)}</>}{plan?.zone && <><rect x={plan.zone.rect[0]} y={plan.zone.rect[1]} width={plan.zone.rect[2] - plan.zone.rect[0]} height={plan.zone.rect[3] - plan.zone.rect[1]} fill={plan.zone.glass ? '#c2946a' : '#d58668'} />{partition(plan.zone, plan.size).map((s, i) => <line key={i} x1={s.ax === 'x' ? s.at : s.a} x2={s.ax === 'x' ? s.at : s.b} y1={s.ax === 'x' ? s.a : s.at} y2={s.ax === 'x' ? s.b : s.at} stroke={plan.zone!.glass ? '#8fc0d0' : '#a8683a'} strokeWidth="0.12" />)}</>}{plan?.block && R((plan.block.rect[0] + plan.block.rect[2]) / 2, (plan.block.rect[1] + plan.block.rect[3]) / 2, plan.block.rect[2] - plan.block.rect[0], plan.block.rect[3] - plan.block.rect[1], '#b5d3d0')}{all.map((p, i) => { const m = PROPS[p.prop!]; if (!m) return null; const w = m[3] - m[0], d = m[5] - m[2]; return <g key={i} transform={`translate(${p.x} ${p.z}) rotate(${-p.r}) translate(${(m[0] + m[3]) / 2} ${p.wall ? 0.02 : (m[2] + m[5]) / 2})`}>{top(p.prop!, w, d)}</g> })}</>
}
const rank = (p: { prop?: string; y?: number; wall?: string }) => (FLAT.test(p.prop!) ? 0 : p.y && !p.wall ? 2 : 1)
