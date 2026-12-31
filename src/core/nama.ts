/** The cafe can carry a sponsor's name for a while. Every sentence that mentions it follows, and the old name comes back afterwards. */
import { C } from './content'
const OWN = 'Kopi Tepi Gang'; let now = OWN, marks: { o: Record<string, unknown>; k: string; t: string }[] | null = null
export const cafe = () => now
export function nameCafe(name: string | null) {
  const n = name?.trim() || OWN; if (n === now) return; now = n
  if (!marks) { marks = []; const seen = new Set<unknown>(), walk = (o: unknown) => { if (!o || typeof o !== 'object' || seen.has(o)) return; seen.add(o); for (const [k, v] of Object.entries(o)) if (typeof v === 'string') { if (v.includes(OWN)) marks!.push({ o: o as Record<string, unknown>, k, t: v }) } else walk(v) }; walk(C) }
  for (const m of marks) m.o[m.k] = m.t.replaceAll(OWN, n)
}
