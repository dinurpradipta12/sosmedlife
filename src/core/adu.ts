/** Quick, timed mini-games: what appears, in which order, and how it is scored. The screens live in ui/Adu.tsx. */
import { C } from './content'
import * as E from './engine'
import * as X from './kasus'
import * as A from './agensi'
import { hashRoll, shuffled } from './rng'
import { starsFor, type Result } from './scoring'
export type Game = 'retas' | 'antre' | 'beda' | 'pola' | 'file' | 'tante' | 'tim'
export const GAMES: Game[] = ['retas', 'antre', 'beda', 'pola', 'file', 'tante', 'tim']
export const isAdu = (id: string) => id.startsWith('adu_')
export const gameOf = (id: string) => id.slice(4) as Game
export const def = (k: Game) => C.adu.games[k]
/** Hits carry most of the score, care and speed the rest. Wild tapping costs hits too, so guessing never wins. */
export function tally(k: Game, o: { hit: number; total: number; slip: number; left: number }): Result {
  const rows = def(k).rows, net = Math.max(0, o.hit - o.slip * 0.5) / Math.max(1, o.total), any = o.hit > 0, c = (label: string, score: number, max: number, good: string, bad: string) => ({ label, score: Math.round(Math.max(0, Math.min(1, score)) * max), max, note: score >= 0.8 ? good : bad })
  const criteria = [c(rows[0], net, 70, `${o.hit} dari ${o.total}. Cekatan!`, `${o.hit} dari ${o.total}. Masih ada yang lolos.`), c(rows[1], any ? 1 - o.slip * 0.3 : 0, 20, o.slip ? 'Hampir tanpa salah.' : 'Tidak ada yang keliru.', any ? `${o.slip} kali keliru. Lihat dulu, baru ketuk.` : 'Belum sempat dicoba.'), c(rows[2], any ? o.left / 0.35 : 0, 10, 'Masih ada waktu tersisa.', 'Mepet sekali. Coba lebih cepat sedikit.')]
  const quality = criteria.reduce((a, x) => a + x.score, 0); return { quality, stars: starsFor(quality), criteria }
}
const at = <T,>(xs: T[], seed: number, key: string) => xs[Math.floor(hashRoll(seed, key) * xs.length)]
export interface Visit { foe: boolean; t: string; slot: number }
/** Twenty devices sign in, twelve of them strangers. A slot is never used twice in a row. */
export function visits(seed: number): Visit[] { let last = [-1, -1, -1]; return shuffled([...Array(12).fill(true), ...Array(8).fill(false)] as boolean[], seed, 'v').map((foe, i) => { const free = [...Array(9).keys()].filter(s => !last.includes(s)), slot = at(free, seed, 's' + i); last = [last[1], last[2], slot]; return { foe, slot, t: at(foe ? C.adu.foe : C.adu.own, seed, 'n' + i) } }) }
export const queue = (seed: number) => shuffled(C.adu.posts, seed, 'q')
export const PARTS = ['matahari', 'cangkir', 'judul', 'harga', 'daun', 'bingkai', 'hati', 'uap', 'tombol'] as const
export type Part = (typeof PARTS)[number]
export const changes = (seed: number): Part[] => shuffled([...PARTS], seed, 'b').slice(0, 5)
export type Dir = 'naik' | 'datar' | 'turun'
const DIRS: Dir[] = ['naik', 'datar', 'turun']
/** A repeating rhythm of two to four steps, shown at least twice through, and what comes next. */
export function rhythm(seed: number, i: number): { shown: Dir[]; next: Dir } {
  const p = 2 + Math.min(2, Math.floor(i / 2)); let base: Dir[] = [], k = 0
  do { base = [...Array(p)].map((_, j) => at(DIRS, seed, `r${i}:${j}:${k}`)); k++ } while (new Set(base).size < 2 || (p === 4 && base[0] === base[2] && base[1] === base[3]))
  const n = 2 * p + Math.floor(hashRoll(seed, 'l' + i) * p); return { shown: [...Array(n)].map((_, j) => base[j % p]), next: base[n % p] }
}
export const ROUNDS = 7
export const files = (seed: number) => shuffled(C.adu.files, seed, 'f')
/** The most value that fits in the time left, to compare against. */
export function bestLoad(secs: number) { const b = Array(Math.floor(secs) + 1).fill(0) as number[]; for (const f of C.adu.files) for (let s = b.length - 1; s >= f.s; s--) b[s] = Math.max(b[s], b[s - f.s] + f.v); return b.at(-1)! }
export const talks = (seed: number) => shuffled(C.adu.aunt, seed, 't').map((q, i) => ({ q: q.q, o: shuffled(q.o, seed, 'o' + i) }))
export const CREW = [{ n: 'Intan', s: 'Desain' }, { n: 'Fajar', s: 'Menulis' }, { n: 'Bayu', s: 'Video' }, { n: 'Citra', s: 'Data' }]
export const works = (seed: number) => shuffled([...C.adu.works, ...shuffled(C.adu.works, seed, 'w2').slice(0, 2)], seed, 'w')
/** Ends a game: the story goes on, the team gets its plan for the day, or it was only practice. */
export function finish(g: E.GameState, id: string, how: 'kasus' | 'latihan' | 'agensi', r: Result) {
  const k = 'adu:' + gameOf(id); g.stats[k] = Math.max(g.stats[k] ?? 0, r.quality)
  if (how === 'latihan') { if (r.quality >= 60 && !g.claimed[`${k}:${E.day(g.minutes)}`]) { g.claimed[`${k}:${E.day(g.minutes)}`] = true; E.addXp(g, 6) } }
  else { g.needs.energy = Math.max(0, g.needs.energy - (4) / E.kuat(g)); E.pass(g, 25); E.addSkill(g, how === 'agensi' ? 'strategi' : 'riset', r.quality >= 60 ? 10 : 4); if (r.quality >= 60) E.addXp(g, 12); if (how === 'agensi') A.briefed(g, r.quality); else X.played(g, r.quality) }
  E.update(g)
}
