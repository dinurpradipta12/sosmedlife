import { files, type ContentSet, type FileName } from './schema'
import chapters from '../content/chapters.json'
import levels from '../content/levels.json'
import skills from '../content/skills.json'
import economy from '../content/economy.json'
import items from '../content/items.json'
import npcs from '../content/npcs.json'
import environments from '../content/environments.json'
import events from '../content/events.json'
import challenges from '../content/challenges.json'
import tasks from '../content/tasks.json'
import projects from '../content/projects.json'
import quests from '../content/quests.json'
import dialogues from '../content/dialogues.json'
import smalltalk from '../content/smalltalk.json'
import looks from '../content/looks.json'
import social from '../content/social.json'
import rintangan from '../content/rintangan.json'
import laptop from '../content/laptop.json'
import cerita from '../content/cerita.json'
import pets from '../content/pets.json'
import adu from '../content/adu.json'
import agensi from '../content/agensi.json'
import atasan from '../content/atasan.json'
import decor from '../content/decor.json'
import edits from '../content/edits.json'
import briefs from '../content/briefs.json'
import ruang from '../content/ruang.json'
import areas from '../content/areas.json'
import town from '../content/props-town.json'
import kos from '../content/kos.json'
import meta from '../content/props-meta.json'

export const RAW: Record<FileName, unknown> = { chapters, levels, skills, economy, items, npcs, environments, events, challenges, tasks, projects, quests, dialogues, smalltalk, looks, social, kos, areas, ruang, decor, briefs, edits, atasan, rintangan, adu, agensi, laptop, pets, cerita }
export const PROPS = { ...town, ...meta } as unknown as Record<string, [number, number, number, number, number, number]>

/** Single mutable registry so the dev editor can hot-swap validated files. */
export const C = {} as ContentSet
export function applyFile(name: FileName, data: unknown): string[] {
  const r = files[name].safeParse(data)
  if (!r.success) return r.error.issues.map(i => `${i.path.join('.') || name}: ${i.message}`)
  ;(C as Record<string, unknown>)[name] = r.data
  return []
}
for (const k of Object.keys(RAW) as FileName[]) {
  const errs = applyFile(k, RAW[k])
  if (errs.length) throw new Error(`Konten ${k}.json tidak valid:\n${errs.join('\n')}`)
}
/** Cross-file checks zod cannot see. */
export function crossCheck(c: ContentSet = C): string[] {
  const e: string[] = [], T = new Map(c.tasks.map(t => [t.id, t])), S = new Set(c.skills.skills.map(s => s.id)), N = new Set(c.npcs.map(n => n.id))
  for (const t of c.tasks) {
    if (!c.challenges[t.challenge]) e.push(`Tugas ${t.id}: tantangan ${t.challenge} tidak ada`)
    for (const s of Object.keys(t.skills)) if (!S.has(s)) e.push(`Tugas ${t.id}: keahlian ${s} tidak ada`)
    const seen = new Set<string>(), walk = (id: string): void => { if (seen.has(id)) return; seen.add(id); const d = T.get(id); if (!d) { e.push(`Tugas ${t.id}: dependensi ${id} tidak ada`); return } for (const x of d.deps ?? []) { if (x === t.id) e.push(`Tugas ${t.id}: dependensi melingkar`); else walk(x) } }
    ;(t.deps ?? []).forEach(walk)
  }
  for (const p of c.projects) for (const t of p.tasks) if (T.get(t)?.project !== p.id) e.push(`Proyek ${p.id}: tugas ${t} tidak menunjuk balik`)
  for (const [id, d] of Object.entries(c.dialogues)) if (d.npc && !N.has(d.npc)) e.push(`Dialog ${id}: NPC ${d.npc} tidak ada`)
  for (const n of c.npcs) for (const s of n.schedule) if (s.place && !c.environments[s.place]?.npcSpots?.[s.spot ?? '']) e.push(`NPC ${n.id}: tempat ${s.place}/${s.spot} tidak ada`)
  for (const i of c.items) if (i.prop && !PROPS[i.prop]) e.push(`Barang ${i.id}: model ${i.prop} tidak ada`)
  for (const [id, v] of Object.entries(c.environments)) {
    for (const p of v.placements) if (p.prop && !PROPS[p.prop]) e.push(`Lokasi ${id}: model ${p.prop} tidak ada`)
    for (const s of v.spots) if (s.exit && !c.environments[s.exit.to]?.spots.some(x => x.id === s.exit!.spot)) e.push(`Lokasi ${id}: pintu ${s.id} tidak punya tujuan`)
  }
  const A = new Set(c.social.authors.map(a => a.id)); for (const p of [...c.social.lifagram, ...c.social.reads, ...c.social.nyetok, ...c.social.jobs]) if (!A.has(p.by)) e.push(`Unggahan ${p.id}: akun ${p.by} tidak ada`)
  for (const a of c.social.authors) if (a.npc && !N.has(a.npc)) e.push(`Akun ${a.id}: NPC ${a.npc} tidak ada`)
  for (const j of c.social.jobs) if (j.task && !T.get(j.task)?.gig) e.push(`Loker ${j.id}: tugas ${j.task} bukan pekerjaan lepas`)
  for (const p of [...c.social.lifagram, ...c.social.nyetok]) if (p.pic?.item && !PROPS[p.pic.item]) e.push(`Unggahan ${p.id}: model ${p.pic.item} tidak ada`)
  for (const h of c.kos.houses) if (!c.looks[h.mom.look]) e.push(`Kos ${h.id}: tampilan ${h.mom.look} tidak ada`)
  for (const r of c.kos.rooms) for (const i of r.items) if (!c.items.some(x => x.id === i)) e.push(`Kamar ${r.id}: barang ${i} tidak ada`)
  for (const b of [...c.briefs.list, ...c.briefs.daily.map(d => ({ ...d, id: d.title, by: 'nadia', also: undefined }))]) { const v = c.environments[b.place], ok = (key: string) => { const [k, id] = key.split(':'); return k === 'npc' ? c.npcs.some(n => n.id === id && n.schedule.some(s => s.place === b.place)) : k === 'spot' ? v?.spots.some(s => s.id === id) : id === 'cat' ? b.place === 'gang' : v?.placements.some(p => p.prop === id) }; if (!v || !ok(b.subject) || (b.also && !ok(b.also))) e.push(`Misi konten ${b.id}: subjeknya tidak ada di ${b.place}`); if (!c.social.authors.some(a => a.id === b.by)) e.push(`Misi konten ${b.id}: pemberinya tidak dikenal`) }
  for (const l of c.ruang.levels.flatMap(x => x.lessons)) { if (!c.challenges[l.id]) e.push(`Kelas ${l.id}: latihannya tidak ada`); if (!S.has(l.skill)) e.push(`Kelas ${l.id}: keahlian ${l.skill} tidak ada`) }
  for (const s of Object.keys(c.ruang.mentor.tips)) if (!S.has(s)) e.push(`Mentor: keahlian ${s} tidak ada`)
  for (const a of c.atasan.agenda) { if (a.task && !T.has(a.task)) e.push(`Agenda ${a.id}: tugas ${a.task} tidak ada`); for (const w of [a.with, ...a.q.map(q => q.by)]) if (w && !N.has(w)) e.push(`Agenda ${a.id}: NPC ${w} tidak ada`); for (const s of Object.keys(a.skill)) if (!S.has(s)) e.push(`Agenda ${a.id}: keahlian ${s} tidak ada`) }
  const woe = new Set(c.rintangan.list.map(w => w.id)); for (const w of c.rintangan.list) for (const n of Object.values(w.nodes) as { by: string; effects?: { type: string; id: string }[]; options?: { effects?: { type: string; id: string }[] }[] }[]) for (const x of [...(n.effects ?? []), ...(n.options ?? []).flatMap(o => o.effects ?? [])] as unknown as { type: string; id: string; or?: string; ok: string; no: string }[]) {
    for (const t of x.type === 'plan' ? [x.id, x.or] : x.type === 'game' ? [x.ok, x.no] : []) if (t && !woe.has(t)) e.push(`Rintangan ${w.id}: lanjutan ${t} tidak ada`)
    if (x.type === 'game' && !c.challenges[x.id] && !(x.id.replace('adu_', '') in c.adu.games && x.id.startsWith('adu_'))) e.push(`Rintangan ${w.id}: mini-game ${x.id} tidak ada`); if (x.type === 'viral' && !c.rintangan.viral[x.id]) e.push(`Rintangan ${w.id}: unggahan ${x.id} tidak ada`); if (x.type === 'woe' && !c.rintangan.names[x.id]) e.push(`Rintangan ${w.id}: keadaan ${x.id} tidak ada`)
  }
  for (const m of c.laptop.mails) if (m.task && !T.get(m.task)?.gig) e.push(`Email ${m.id}: tugas ${m.task} bukan pekerjaan lepas`)
  for (const p of c.agensi.people) if (!c.looks[p.name]) e.push(`Tim ${p.name}: tampilannya tidak ada`)
  for (const n of [...c.rintangan.cast.teman, ...c.rintangan.cast.klien]) if (!c.looks[n] || !c.social.authors.some(a => a.name === n)) e.push(`Pemeran ${n}: tampilan atau akunnya tidak ada`)
  for (const a of c.areas) if (!a.soon && !c.environments[a.id]) e.push(`Kawasan ${a.id}: tempatnya belum ada`)
  return e
}
