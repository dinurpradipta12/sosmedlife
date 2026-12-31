/** What meeting a real friend in town is worth. Small on purpose, and once a day for each kind, so it stays about the company. */
import * as E from './engine'
export type Ajak = 'wfc' | 'kolab' | 'jalan'
export const AJAK: Record<Ajak, { label: string; ask: string; place: string; icon: string; gain: string }> = {
  wfc: { label: 'WFC bareng', ask: 'WFC bareng di kafe, yuk!', place: 'cafe', icon: 'gig', gain: 'Fokus dan suasana hati naik, +12 XP' },
  kolab: { label: 'Kolaborasi konten', ask: 'Bikin konten bareng di taman gang, yuk!', place: 'gang', icon: 'camera', gain: '+12 pengikut, +15 XP' },
  jalan: { label: 'Jalan ke Taman Danau', ask: 'Jalan santai ke Taman Danau, yuk!', place: 'taman', icon: 'tree', gain: 'Sosial dan suasana hati naik banyak' }
}
/** Seconds side by side before it counts. */
export const LAMA = 40
export const sudah = (g: E.GameState, k: Ajak) => (g.stats['bareng:' + k] ?? 0) >= E.day(g.minutes)
export function selesai(g: E.GameState, k: Ajak, name: string): boolean {
  if (sudah(g, k)) { E.toast(g, `Seru bareng ${name}! Bonus hari ini sudah diambil.`); return false }
  g.stats['bareng:' + k] = E.day(g.minutes); const up = (n: 'mood' | 'social', v: number) => { g.needs[n] = Math.min(100, g.needs[n] + v) }
  if (k === 'wfc') { up('mood', 8); up('social', 14); E.addSkill(g, 'strategi', 6); E.addXp(g, 12) } else if (k === 'kolab') { up('mood', 6); up('social', 10); g.social.accounts.find(a => a.kind === 'pribadi')!.base += 12; E.addXp(g, 15) } else { up('mood', 16); up('social', 20); E.addXp(g, 6) }
  E.toast(g, `${AJAK[k].label} bareng ${name} selesai. ${AJAK[k].gain}.`, 'good'); E.update(g); return true
}
