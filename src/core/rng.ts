/** Seeded RNG. State is a plain number stored in the save, so every run can be replayed. */
export function next(state: number): [number, number] {
  const s = (state + 0x6d2b79f5) | 0
  let t = Math.imul(s ^ (s >>> 15), 1 | s)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, s]
}
export function roll(g: { rng: number }): number { const [v, s] = next(g.rng); g.rng = s; return v }
export function pickWeighted<T extends { weight: number }>(g: { rng: number }, xs: T[]): T | undefined {
  const total = xs.reduce((a, x) => a + x.weight, 0)
  if (!total) return undefined
  let r = roll(g) * total
  for (const x of xs) { r -= x.weight; if (r <= 0) return x }
  return xs[xs.length - 1]
}
/** Order-independent hash roll for things that must not disturb the main stream. */
export function hashRoll(seed: number, key: string): number {
  let h = seed | 0
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619)
  return next(h)[0]
}
export function shuffled<T>(xs: T[], seed: number, key: string): T[] {
  return xs.map((x, i) => [hashRoll(seed, key + i), x] as const).sort((a, b) => a[0] - b[0]).map(x => x[1])
}
