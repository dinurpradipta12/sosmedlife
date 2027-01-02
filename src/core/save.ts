import { C } from './content'
import { VERSION, type GameState } from './engine'
import * as R from './room'
import { newSocial } from './social'
export interface SaveFile { slot: number; savedAt: number; state: GameState; /** Mark over the state, see segel.ts. Older saves and copies from the cloud have none. */ segel?: string }
/** Each migration lifts a save exactly one version. */
const MIGRATIONS: Record<number, (s: any) => any> = {
  1: s => ({ ...s, version: 2, subs: s.subs ?? {}, bag: s.bag ?? {}, stats: s.stats ?? {} }),
  2: s => ({ ...s, version: 3, achievements: s.achievements ?? [], gigs: s.gigs ?? { day: 0, ids: [] }, claimed: Array.isArray(s.claimed) ? Object.fromEntries(s.claimed.map((k: string) => [k, true])) : s.claimed ?? {} }),
  // the cast was redrawn: the cafe owner became Laras, the mentor became Pak Bimo, and outfits got new names
  3: s => {
    const who = (k: string) => (k === 'bimo' ? 'laras' : k === 'sekar' ? 'bimo' : k), id = (k: string) => k.replace(/^(bimo|sekar)(?=_|$)/, m => who(m)), keys = (o: any) => Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [id(k), v]))
    const part: Record<string, string> = { chinos: 'slacks', skirt: 'pleat', sneakers: 'kicks' }, femme = s.look?.base === 'femme', cloth = (v: string) => (femme && v === 'slacks' ? 'cuffed' : femme && v === 'shirt' ? 'rolled' : v), to = (v: string) => cloth(part[v] ?? v), w = s.wardrobe ?? {}, L = s.look
    return { ...s, version: 4, npcs: keys(s.npcs), flags: keys(s.flags), seen: (s.seen ?? []).map(id), messages: (s.messages ?? []).map((m: any) => ({ ...m, from: m.from === 'Pak Bimo' ? 'Kak Laras' : m.from === 'Mbak Sekar' ? 'Pak Bimo' : m.from })),
      look: { ...L, top: to(L.top), bottom: to(L.bottom), shoes: to(L.shoes) }, wardrobe: { ...w, ...Object.fromEntries(['top', 'bottom', 'shoes', 'acc'].map(k => [k, [...new Set((w[k] ?? []).map(to))]])), hat: w.hat ?? ['none'], bag: w.bag ?? ['none'], neck: w.neck ?? ['none'] } }
  },
  // boarding houses to choose from, and a phone with real apps
  4: s => ({ ...s, version: 5, kos: s.kos ?? { id: 'kenanga', room: 'standar', rent: 200000, every: 7 }, social: s.social ?? newSocial(s.handle, s.name) }),
  // furniture has real positions now
  5: s => ({ ...s, version: 6 })
}
export function migrate(raw: unknown): GameState {
  let s = structuredClone(raw) as any
  if (!s || typeof s !== 'object' || typeof s.version !== 'number') throw new Error('Data simpanan tidak dikenali')
  if (s.version > VERSION) throw new Error('Simpanan ini dibuat oleh versi game yang lebih baru')
  while (s.version < VERSION) { const m = MIGRATIONS[s.version]; if (!m) throw new Error('Tidak ada jalur migrasi dari versi ' + s.version); s = m(s) }
  // repair references to content that no longer exists
  const items = new Set(C.items.map(i => i.id)), tasks = new Set(C.tasks.map(t => t.id))
  s.owned = [...new Set((s.owned as string[]).filter(i => items.has(i)))]; for (const k of Object.keys(s.slots)) if (s.slots[k] && !items.has(s.slots[k])) s.slots[k] = null
  for (const [slot, id] of [['laptop', 'laptop_old'], ['desk', 'desk'], ['chair', 'chair'], ['bed', 'bed']]) { if (!s.slots[slot]) s.slots[slot] = id; if (!s.owned.includes(id)) s.owned.push(id) }
  if (!s.room?.at?.desk || !s.room.at.bed) R.fresh(s); else for (const k of Object.keys(s.room.at)) if (!R.FIXED[k] && k !== 'desk' && k !== 'bed' && !s.owned.includes(R.itemOf(k))) delete s.room.at[k]
  // rooms used to look the same in every house: fit the furniture into the real one once
  if (s.kos.id === 'rumah' && !s.rumah?.jadi) s.kos = { id: 'melati', room: 'standar', rent: C.kos.houses[0].rent, every: 7, from: Math.floor(s.minutes / 1440) + 1 }
  if (s.room.plan !== s.kos.id) R.arrange(s)
  // the dining table came without chairs until 2 January 2027: where they do not fit, move it, or put it in storage
  if (!s.flags.meja_kursi && s.room.at.meja_makan) { s.flags.meja_kursi = 1; const t = s.room.at.meja_makan; if (R.problem(s, 'meja_makan', t)) { delete s.room.at.meja_makan; const q = R.room4(s, 'meja_makan', [t.x, t.z]); if (q) s.room.at.meja_makan = q } }
  s.tasks = s.tasks.filter((t: any) => tasks.has(t.def)); s.portfolio = s.portfolio.filter((p: any) => tasks.has(p.task)); s.posts = s.posts.filter((p: any) => tasks.has(p.task))
  for (const n of C.npcs) s.npcs[n.id] ??= { rel: n.startRel, trust: 20, met: false, lastChat: -1440, heard: [] }
  for (const k of C.skills.skills) s.skills[k.id] ??= 0
  if (!C.environments[s.place]) s.place = 'room'
  return s as GameState
}
