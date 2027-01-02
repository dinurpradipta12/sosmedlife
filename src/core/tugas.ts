/** What needs doing right now, in one short list: pulled from missions, client work, rent and weekly targets, most urgent first. */
import { C } from './content'
import * as Ag from './agensi'
import * as B from './atasan'
import * as E from './engine'
import * as X from './kasus'
import * as P from './petunjuk'
import * as T from './target'
import * as Tm from './temu'
export type Go = { to: 'laptop' } | { to: 'app'; app: string } | { to: 'mark'; mark: string; app?: string } | { to: 'temu' }
export interface Todo { id: string; icon: string; text: string; from: string; at: number; of: number; prize: string; /** Minutes left, when there is a deadline. */ due?: number; kind: 'misi' | 'kerja' | 'sewa' | 'dinur' | 'target' | 'agensi' | 'temu'; go: Go; tip?: string; /** Where and when, for missions. */ info?: string; /** Can be done right now. */ siap?: boolean }
const STAGE: Partial<Record<E.TaskStatus, [number, string]>> = { assigned: [0, 'Baru masuk'], in_progress: [1, 'Sedang dikerjakan'], revision: [1, 'Minta revisi'] }
export function list(g: E.GameState): Todo[] {
  const out: Todo[] = [], debt = g.stats.debt ?? 0
  if (debt) out.push({ id: 'sewa', kind: 'sewa', icon: 'wallet', text: 'Lunasi tunggakan sewa', from: E.rupiah(debt), at: 0, of: 1, prize: '', due: g.kos.due ? Math.max(0, g.kos.due - g.minutes) : E.DAY, go: { to: 'app', app: 'dompet' } })
  const job = B.waiting(g); if (job) out.push({ id: 'dinur:' + job.kind, kind: 'dinur', icon: 'chat', text: `${B.KIND[job.kind]} bareng Dinur`, from: job.title, at: 0, of: 1, prize: '', due: Math.max(0, 17 * 60 - (g.minutes % E.DAY)), go: { to: 'mark', mark: 'npc:dinur' } })
  for (const { q, step } of E.activeQuest(g)) { if (!step) continue; const xp = q.effects.find(e => e.type === 'xp'), cash = q.effects.find(e => e.type === 'money'); out.push({ id: `misi:${q.id}:${step.id}`, kind: 'misi', icon: 'quest', text: step.text, from: q.title, info: P.singkat(g, P.petunjuk(g, step)), siap: P.petunjuk(g, step).kini, at: g.quests[q.id].step, of: q.steps.length, prize: [xp?.type === 'xp' && `+${xp.add} XP`, cash?.type === 'money' && E.rupiah(cash.add)].filter(Boolean).join(', '), tip: step.tip, go: step.mark ? { to: 'mark', mark: step.mark, app: 'misi' } : { to: 'app', app: 'misi' } }) }
  for (const t of g.tasks) { const s = STAGE[t.status]; if (!s) continue; const d = E.taskDef(t.def); out.push({ id: `kerja:${t.uid}:${t.revisions}`, kind: 'kerja', icon: 'task', text: d.title, from: `${E.clientName(d.client)}, ${s[1].toLowerCase()}`, at: s[0], of: 3, prize: d.reward.money ? E.rupiah(d.reward.money) : `+${d.reward.xp} XP`, due: Math.max(0, t.deadline - g.minutes), go: { to: 'laptop' } }) }
  for (const m of (g.agency?.meja ?? []).slice(0, 4)) out.push({ id: `agensi:${m.id}`, kind: 'agensi', icon: Ag.MEJA[m.kind].icon, text: m.kind === 'cek' ? `Cek ${m.job!.t.toLowerCase()}` : m.kind === 'tanya' ? `Jawab pertanyaan ${m.staff}` : `Temui ${m.client}`, from: g.agency!.name, at: 0, of: 1, prize: m.kind === 'cek' ? E.rupiah(m.job!.fee) : `+${Ag.MEJA[m.kind].xp} XP`, due: Math.max(0, m.at + E.DAY - g.minutes), go: g.place === 'kantorku' ? { to: 'mark', mark: `spot:kantorku:${m.kind === 'rapat' && Ag.buka(g) ? 'sofa' : 'desk'}`, app: 'agensi' } : { to: 'app', app: 'agensi' } })
  if (g.temu) { const t = g.temu, l = Tm.telat(g, t); out.push({ id: `temu:${t.n}`, kind: 'temu', icon: 'chat', text: `Ketemu ${t.client}, jam ${E.clock(t.at)}`, from: C.environments[t.di].name, at: 0, of: 1, prize: 'Honor konsultasi', due: l ? Math.max(0, t.at + Tm.AKHIR - g.minutes) : t.at - g.minutes, go: { to: 'temu' } }) }
  const p = T.prize(g); for (const t of T.list(g)) if (!t.done) out.push({ id: `target:${g.goals!.week}:${t.id}`, kind: 'target', icon: t.icon, text: t.text, from: 'Target minggu ini', at: t.now, of: t.need, prize: `+${p.xp} XP`, go: { to: 'app', app: 'misi' } })
  const rank = (t: Todo) => (t.kind === 'sewa' ? 0 : t.due !== undefined && t.due < 8 * 60 ? 1 : t.kind === 'dinur' || t.kind === 'temu' ? 2 : t.kind === 'misi' && !t.siap ? 4.5 : /^misi:q_(c\d|tari)/.test(t.id) ? 2.5 : t.kind === 'agensi' ? 2.7 : t.kind === 'misi' ? 3 : t.kind === 'kerja' ? 4 : 5)
  return out.map((t, i) => ({ t, i })).sort((a, b) => rank(a.t) - rank(b.t) || (a.t.due ?? 1e9) - (b.t.due ?? 1e9) || a.i - b.i).map(x => x.t)
}
export const left = (m: number) => (m <= 0 ? 'lewat batas' : m < 60 ? `${Math.ceil(m)} menit lagi` : m < 36 * 60 ? `${Math.round(m / 60)} jam lagi` : `${Math.round(m / E.DAY)} hari lagi`)
/** Did it leave the list because it was done, not because it was dropped or a week turned over? */
export function finished(g: E.GameState, id: string): boolean {
  const [k, a, b] = id.split(':'); if (k === 'misi') { const q = g.quests[a]; return !!q && (q.done || C.quests.find(x => x.id === a)!.steps.findIndex(s => s.id === b) < q.step) }
  if (k === 'kerja') { const t = g.tasks.find(x => x.uid === a); return !!t && !STAGE[t.status] && t.quality > 0 } if (k === 'temu') return (g.stats.temu_jadi ?? 0) > 0 && !!g.claimed && g.ledger.some(l => l.key === `temu:${a}`); if (k === 'agensi') return !!g.agency?.beres?.includes(a); if (k === 'sewa') return !(g.stats.debt ?? 0) && !g.over; if (k === 'target') return `${g.goals?.week}` === a && !!g.goals?.done.includes(b); return false
}
