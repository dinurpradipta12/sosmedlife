/** Ruang Sosmed: classes in order, one-to-one mentoring, a daily community question, and a certificate. */
import { C } from './content'
import * as E from './engine'
import { hashRoll } from './rng'
export const lessons = () => C.ruang.levels.flatMap(l => l.lessons.map(x => ({ ...x, level: l.id, pro: !!l.pro })))
/** The first ten build the foundation and give the first certificate; the rest are electives, one open per subject. */
export const core = () => lessons().filter(l => !l.pro)
export const lesson = (id: string) => lessons().find(l => l.id === id)
export const passed = (g: E.GameState, id: string) => 'lesson_' + id in g.flags
export const best = (g: E.GameState, id: string) => g.stats['kelas:' + id] ?? 0
export function state(g: E.GameState, id: string): 'lulus' | 'buka' | 'kunci' {
  if (passed(g, id)) return 'lulus'; const me = lesson(id); if (!me) return 'kunci'; const row = me.pro ? lessons().filter(l => l.level === me.level) : core(), i = row.findIndex(l => l.id === id)
  return (!me.pro || core().every(l => passed(g, l.id))) && (i <= 0 || passed(g, row[i - 1].id)) ? 'buka' : 'kunci'
}
export const done = (g: E.GameState) => lessons().filter(l => passed(g, l.id)).length
export const average = (g: E.GameState) => { const x = lessons().filter(l => best(g, l.id) > 0); return x.length ? Math.round(x.reduce((a, l) => a + best(g, l.id), 0) / x.length) : 0 }
/** Learning in the building on the square sticks a little better than learning from bed. */
export const here = (g: E.GameState) => g.place === 'kota'
/** Called after every graded practice. */
export function record(g: E.GameState, id: string, quality: number) { const k = 'kelas:' + id; g.stats[k] = Math.max(g.stats[k] ?? 0, quality); if (core().every(l => passed(g, l.id)) && !('cert_ruang' in g.flags)) { E.setFlag(g, 'cert_ruang'); E.reward(g, { key: 'cert', kind: 'cert', icon: 'learn', label: 'Sertifikat', name: 'Lulus Ruang Sosmed', note: 'Sepuluh kelas selesai' }); E.message(g, 'Ruang Sosmed', `Selamat, ${g.name}! Sertifikatmu sudah terbit. Buka tab Sertifikat untuk melihatnya.`) }
  if (done(g) === lessons().length && !('cert_ahli' in g.flags)) { E.setFlag(g, 'cert_ahli'); E.reward(g, { key: 'cert2', kind: 'cert', icon: 'learn', label: 'Sertifikat lanjutan', name: 'Specialist Ruang Sosmed', note: `Semua ${lessons().length} kelas selesai` }); E.message(g, 'Ruang Sosmed', `Luar biasa, ${g.name}. Semua kelas lanjutan selesai. Sertifikat Specialist sudah terbit.`) } }
export const mentorFree = (g: E.GameState) => !('mentor_first' in g.flags)
export const mentorUsed = (g: E.GameState) => !!g.claimed['mentor:' + E.day(g.minutes)]
/** One session a day. The advice depends on how far the skill has come. */
export function mentor(g: E.GameState, skill: string): string | null {
  const tips = C.ruang.mentor.tips[skill], price = mentorFree(g) ? 0 : C.ruang.mentor.price; if (!tips || mentorUsed(g) || g.needs.energy < 6) return null
  if (price && !E.ledger(g, 'mentor:' + E.day(g.minutes), 'Sesi mentor 1:1', -price)) return null
  g.claimed['mentor:' + E.day(g.minutes)] = true; const tip = tips[E.skillLevel(g, skill) >= 2 ? 1 + (E.day(g.minutes) % (tips.length - 1)) : 0]
  E.setFlag(g, 'mentor_first'); E.addSkill(g, skill, here(g) ? 18 : 14); E.addRel(g, C.ruang.mentor.npc, 2); g.needs.energy = Math.max(0, g.needs.energy - (5) / E.kuat(g)); E.pass(g, 45); E.update(g); return tip
}
export const question = (g: E.GameState) => { const d = E.day(g.minutes), n = C.ruang.daily.length; return { ...C.ruang.daily[(d + Math.floor(hashRoll(g.seed, 'harian') * n)) % n], day: d } }
export const answered = (g: E.GameState) => g.stats['harian:' + E.day(g.minutes)] as number | undefined
export function answer(g: E.GameState, pick: number): boolean { const q = question(g), k = 'harian:' + q.day; if (g.stats[k] !== undefined) return false; for (const o of Object.keys(g.stats)) if (o.startsWith('harian:')) delete g.stats[o]; g.stats[k] = pick; const ok = pick === q.right; if (ok) { E.addXp(g, 6); g.stats.tepat = (g.stats.tepat ?? 0) + 1 } E.addSkill(g, 'riset', ok ? 4 : 2); g.needs.social = Math.min(100, g.needs.social + 3); E.update(g); return ok }
