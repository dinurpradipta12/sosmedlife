/** A cafe can carry a sponsor's name for a while. Every sentence that mentions it follows, and the old name comes back afterwards. */
import { C } from './content'
import { KAFE } from './kafe'
const now: Record<string, string> = Object.fromEntries(Object.entries(KAFE).map(([k, v]) => [k, v.own])); let marks: { o: Record<string, unknown>; k: string; t: string }[] | null = null
export const cafe = (place = 'cafe') => now[place]
export function nameCafe(name: string | null, place = 'cafe') {
  const n = name?.trim() || KAFE[place].own; if (n === now[place]) return; now[place] = n; const own = Object.entries(KAFE)
  if (!marks) { marks = []; const seen = new Set<unknown>(), walk = (o: unknown) => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); for (const [k, v] of Object.entries(o)) if (typeof v === 'string') { if (own.some(([, c]) => v.includes(c.own))) marks!.push({ o: o as Record<string, unknown>, k, t: v }) } else walk(v) }; walk(C) }
  for (const m of marks) m.o[m.k] = own.reduce((t, [p, c]) => t.replaceAll(c.own, now[p]), m.t)
}
