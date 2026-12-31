/** When townspeople may speak in the group. Players always come first: residents only fill a silence, a few lines a day, and stay out of it once enough people talk. */
import C from '../src/content/circle.json'
export const LEVEL = C.level, SEPI = 2 * 3600e3, JEDA = 6 * 60e3, SAHUT = 3 * 60e3
const HARI = 864e5, wita = t => Math.floor((t + 8 * 3600e3) / HARI)
/** How many lines residents get today, by how many different players spoke in the last day. */
export const jatah = aktif => (aktif >= 5 ? 0 : aktif >= 3 ? 1 : 4)
export const topik = now => C.topik[((wita(now) * 7) % C.topik.length + C.topik.length) % C.topik.length]
/** `log` holds the latest lines, oldest first: { npc, code, s, at }. Gives back the next resident line, or null for silence. */
export function giliran(now, log) {
  const orang = log.filter(l => !l.npc), warga = log.filter(l => l.npc), last = orang.at(-1), aktif = new Set(orang.filter(l => now - l.at < HARI).map(l => l.code)).size, hari = warga.filter(l => wita(l.at) === wita(now)), t = topik(now), said = t.slice(1).filter(([, s]) => hari.some(l => l.s === s)).length, answered = hari.length - said
  // a question nobody picked up: one resident answers, once, and only a couple of times a day
  if (last && now - last.at >= SAHUT && now - last.at < SEPI && aktif < 3 && answered < 3 && last.s.includes('?') && !(warga.at(-1)?.at > last.at) && new Set(orang.filter(l => now - l.at < 15 * 60e3).map(l => l.code)).size < 2) { const hit = C.sahut.find(([rx]) => new RegExp(rx, 'i').test(last.s)); return hit ? { npc: hit[1], s: hit[2] } : (([npc, s]) => ({ npc, s }))(C.umum[last.at % C.umum.length]) }
  if (last && now - last.at < SEPI) return null
  if (said >= Math.min(jatah(aktif), t.length - 1) || (warga.length && now - warga.at(-1).at < JEDA && said > 0)) return null
  const [npc, s] = t[said + 1]; return { npc, s }
}
