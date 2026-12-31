/** Three small goals every week, forever. They keep growing with the chapters, so there is always something next. */
import { rule } from './segel'
import { C } from './content'
import * as E from './engine'
import { shuffled } from './rng'
export interface Goals { week: number; ids: string[]; base: Record<string, number>; done: string[] }
interface Goal { id: string; icon: string; t: (n: number) => string; now: (g: E.GameState) => number; need: (ch: number) => number; when?: (g: E.GameState) => boolean }
const sum = (g: E.GameState, k: string[]) => k.reduce((a, x) => a + (g.stats[x] ?? 0), 0)
const POOL: Goal[] = [
  { id: 'kerja', icon: 'task', t: n => `Selesaikan ${n} pekerjaan`, now: g => g.stats.closed ?? 0, need: c => 1 + Math.min(3, Math.floor(c / 2)) },
  { id: 'cuan', icon: 'wallet', t: n => `Kumpulkan pemasukan ${E.rupiah(n)}`, now: g => g.ledger.reduce((a, l) => a + (l.amount > 0 && !/^(start|modal|ibu)/.test(l.key) ? l.amount : 0), 0), need: c => 250000 + c * 50000 },
  { id: 'unggah', icon: 'camera', t: n => `Unggah ${n} konten dari akunmu`, now: g => g.stats.unggah ?? 0, need: c => 3 + Math.min(4, c >> 1) },
  { id: 'rintangan', icon: 'mood', t: n => `Hadapi ${n} rintangan`, now: g => g.stats.woes ?? 0, need: () => 4 },
  { id: 'dinur', icon: 'chat', t: n => `Selesaikan ${n} agenda bareng Dinur`, now: g => sum(g, ['boss_palugada', 'boss_wfc', 'boss_present', 'boss_pitching']), need: c => 2 + (c > 4 ? 1 : 0), when: g => 'kerja_dinur' in g.flags },
  { id: 'nama', icon: 'star', t: n => `Naikkan reputasi ${n} poin`, now: g => g.reputation, need: c => 3 + Math.floor(c / 3) }]
export const week = (g: E.GameState) => Math.floor(g.minutes / (7 * E.DAY))
export function list(g: E.GameState) { const o = g.goals; if (!o) return []; return o.ids.map(id => { const p = POOL.find(x => x.id === id)!, need = p.need(g.chapter); return { id, icon: p.icon, text: p.t(need), need, now: Math.max(0, Math.min(need, p.now(g) - (o.base[id] ?? 0))), done: o.done.includes(id) } }) }
export const prize = (g: E.GameState) => ({ xp: 30 + g.chapter * 8, reputation: 1 })
export function update(g: E.GameState) {
  if (!('first_income' in g.flags) || g.over) return; const w = week(g)
  if (g.goals?.week !== w) { const pool = shuffled(POOL.filter(p => !p.when || p.when(g)), g.seed, 'minggu' + w).slice(0, 3); const first = !g.goals; g.goals = { week: w, ids: pool.map(p => p.id), base: Object.fromEntries(pool.map(p => [p.id, p.now(g)])), done: [] }; E.toast(g, first ? 'Target mingguan terbuka di aplikasi Misi' : 'Target minggu baru sudah siap di aplikasi Misi') }
  for (const t of list(g)) if (!t.done && t.now >= t.need) { g.goals!.done.push(t.id); g.stats.target = (g.stats.target ?? 0) + 1; const p = prize(g); g.reputation += p.reputation; if (t.id !== 'nama' && 'nama' in g.goals!.base) g.goals!.base.nama += p.reputation; E.addXp(g, p.xp); E.reward(g, { key: 'target:' + t.id, kind: 'quest', icon: t.icon, label: 'Target mingguan', name: t.text, note: `+${p.xp} XP, +1 reputasi` }) }
}
/** After the first two chapters the story moves on by itself whenever its milestones are met. */
export function advance(g: E.GameState) { if (!('slice_complete' in g.flags)) return; while (g.chapter < C.chapters.length && C.chapters[g.chapter - 1].milestones.length && E.chapterReady(g)) { rule(g, () => { g.chapter++ }); const c = C.chapters[g.chapter - 1]; E.reward(g, { key: 'chapter', kind: 'chapter', icon: 'flag', label: `Bab ${c.id} dimulai`, name: c.title, note: c.subtitle }) } }
