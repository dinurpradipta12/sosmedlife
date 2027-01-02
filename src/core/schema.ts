import { z } from 'zod'
/** Runtime validation for every editable content file. The dev editor and the tests both use these. */
const num = z.number(), str = z.string(), opt = <T extends z.ZodType>(t: T) => t.optional()

export type Cond =
  | { type: 'count'; stat: string; gte: number } | { type: 'sewa'; part: number } | { type: 'tim'; gte: number }
  | { type: 'quota'; gte: number }
  | { type: 'always' } | { type: 'flag'; flag: string } | { type: 'notFlag'; flag: string } | { type: 'met'; npc: string } | { type: 'notMet'; npc: string }
  | { type: 'questDone'; quest: string } | { type: 'task'; task: string; in: string[] } | { type: 'stat'; stat: 'reputation' | 'level' | 'money' | 'chapter'; gte: number }
  | { type: 'skill'; skill: string; gte: number } | { type: 'portfolio'; gte: number } | { type: 'needBelow'; need: string; lt: number } | { type: 'time'; from: number; to: number }
  | { type: 'income'; gte: number } | { type: 'weekday'; in: number[] } | { type: 'rel'; npc: string; gte: number } | { type: 'all'; of: Cond[] } | { type: 'any'; of: Cond[] }
export const cond: z.ZodType<Cond> = z.lazy(() => z.discriminatedUnion('type', [
  z.object({ type: z.literal('count'), stat: str, gte: num }), z.object({ type: z.literal('sewa'), part: num }), z.object({ type: z.literal('tim'), gte: num }), z.object({ type: z.literal('quota'), gte: num }), z.object({ type: z.literal('always') }), z.object({ type: z.literal('flag'), flag: str }), z.object({ type: z.literal('notFlag'), flag: str }), z.object({ type: z.literal('met'), npc: str }), z.object({ type: z.literal('notMet'), npc: str }),
  z.object({ type: z.literal('questDone'), quest: str }), z.object({ type: z.literal('task'), task: str, in: z.array(str) }), z.object({ type: z.literal('stat'), stat: z.enum(['reputation', 'level', 'money', 'chapter']), gte: num }),
  z.object({ type: z.literal('skill'), skill: str, gte: num }), z.object({ type: z.literal('portfolio'), gte: num }), z.object({ type: z.literal('needBelow'), need: str, lt: num }), z.object({ type: z.literal('time'), from: num, to: num }),
  z.object({ type: z.literal('income'), gte: num }), z.object({ type: z.literal('weekday'), in: z.array(num) }), z.object({ type: z.literal('rel'), npc: str, gte: num }), z.object({ type: z.literal('all'), of: z.array(cond) }), z.object({ type: z.literal('any'), of: z.array(cond) })
])) as z.ZodType<Cond>

export const effect = z.discriminatedUnion('type', [
  z.object({ type: z.literal('plan'), id: str, hours: num, or: opt(str), odds: opt(num) }), z.object({ type: z.literal('game'), id: str, ok: str, no: str }), z.object({ type: z.literal('viral'), id: str }), z.object({ type: z.literal('reda') }), z.object({ type: z.literal('owe'), set: opt(num), pay: opt(num) }), z.object({ type: z.literal('sewa'), do: z.enum(['bayar', 'separuh', 'tempo', 'ibu']) }), z.object({ type: z.literal('lepas'), id: str }), z.object({ type: z.literal('tim'), do: z.enum(['gaji', 'mood', 'keluar', 'semua']), add: opt(num) }),
  z.object({ type: z.literal('sehat'), do: z.enum(['nilai', 'kena', 'pingsan']), id: opt(z.enum(['maag', 'angin', 'leher', 'lelah', 'tipes'])), add: opt(num) }), z.object({ type: z.literal('hapus'), flag: str }), z.object({ type: z.literal('ingat'), who: str }), z.object({ type: z.literal('flag'), flag: str }), z.object({ type: z.literal('xp'), add: num }), z.object({ type: z.literal('reputation'), add: num }), z.object({ type: z.literal('need'), need: str, add: num }),
  z.object({ type: z.literal('rel'), npc: str, add: num }), z.object({ type: z.literal('skill'), skill: str, add: num }), z.object({ type: z.literal('message'), from: str, text: str }), z.object({ type: z.literal('task'), task: str }),
  z.object({ type: z.literal('time'), add: num }), z.object({ type: z.literal('quota'), add: num }), z.object({ type: z.literal('woe'), id: str, hours: num.positive() }), z.object({ type: z.literal('boss'), do: z.enum(['hire', 'point', 'skip', 'done']), add: opt(num) }), z.object({ type: z.literal('chapter'), to: num }), z.object({ type: z.literal('deal'), project: str, fee: num }), z.object({ type: z.literal('weather'), value: str }), z.object({ type: z.literal('money'), add: num, label: str })
])
export type Effect = z.infer<typeof effect>

const optionRow = z.object({ t: str, v: num.min(0).max(1), f: str }), tagged = optionRow.extend({ tag: str })
const questions = z.array(z.object({ q: str, options: z.array(optionRow).min(2) }).refine(q => q.options.some(o => o.v === 1), 'Tiap pertanyaan butuh satu jawaban bernilai 1'))
const base = { title: str, intro: str, hint: str, pic: opt(str), brand: opt(str) }
export const challenge = z.discriminatedUnion('type', [
  z.object({ type: z.literal('choice'), ...base, questions }),
  z.object({ type: z.literal('sort'), ...base, buckets: z.array(str).min(2), cards: z.array(z.object({ t: str, b: str })).min(3) }),
  z.object({ type: z.literal('write'), ...base, min: num, max: num, placeholder: str, templates: z.array(str), criteria: z.array(z.object({ id: str, label: str, kind: z.enum(['hook', 'any', 'avoid']), words: opt(z.array(str)), need: opt(num), weight: num, good: str, bad: str })) }),
  z.object({ type: z.literal('strategy'), ...base, slots: z.array(z.object({ id: str, label: str, options: z.array(tagged).min(2) })) }),
  z.object({ type: z.literal('script'), ...base, min: num, max: num, order: z.array(str), cards: z.array(z.object({ id: str, t: str, role: str, sec: num, v: num, f: str, pic: opt(str) })) }),
  z.object({ type: z.literal('layout'), ...base, elements: z.array(z.object({ id: str, label: str, kind: z.enum(['title', 'photo', 'text', 'cta', 'logo']), w: num, h: num, pic: opt(str) })), palettes: z.array(z.object({ id: str, name: str, bg: str, fg: str, accent: str })) }),
  z.object({ type: z.literal('schedule'), ...base, days: z.array(str), slots: z.array(str), heat: z.array(z.array(num)), posts: z.array(z.object({ id: str, t: str, window: z.tuple([num, num]), after: opt(str), f: str, pic: opt(str) })) }),
  z.object({ type: z.literal('analytics'), ...base, unit: str, series: z.array(z.object({ name: str, reach: num, action: num, pic: opt(str) })), labels: z.object({ reach: str, action: str }), facts: z.array(str), questions })
])
export type Challenge = z.infer<typeof challenge>
export type ChallengeOf<T extends Challenge['type']> = Extract<Challenge, { type: T }>

export const task = z.object({
  id: str, title: str, kind: str, client: str, project: opt(str), deps: opt(z.array(str)), requiresFlag: opt(str), gig: opt(z.boolean()), brief: str, deliverable: str, challenge: str, skills: z.record(str, num), difficulty: num.min(1).max(5),
  deadlineHours: num.positive(), durationMin: num.positive(), energy: num, approval: z.array(z.enum(['internal', 'client'])).min(1), threshold: num.min(0).max(100), platform: opt(z.enum(['linimasa', 'kilas'])), clarify: opt(z.object({ q: str, a: str })), reward: z.object({ money: num.min(0), xp: num.min(0), reputation: num }), revision: str
}).refine(t => t.deadlineHours * 60 >= t.durationMin * 3, 'Tenggat harus minimal tiga kali durasi pengerjaan')
export type TaskDef = z.infer<typeof task>
export const project = z.object({ id: str, title: str, client: str, baseFee: num, tasks: z.array(str), scopeChange: opt(z.object({ after: str, ask: str, options: z.array(z.object({ id: str, label: str, result: str, fee: num, rel: num, hours: num, energy: opt(num), mood: opt(num), xp: z.record(str, num) })) })) })
export const quest = z.object({ id: str, chapter: num, title: str, desc: str, auto: cond, steps: z.array(z.object({ id: str, text: str, tip: opt(str), mark: opt(str), /** Story scenes that finish this step: place and hours come from them. */ adegan: opt(z.array(str)), /** Screen that finishes it. */ app: opt(str), /** Only on this weekday. */ hari: opt(num), goal: cond })).min(1), effects: z.array(effect) })
const ganti = z.object({ by: str, text: str, mood: opt(str), anim: opt(str), effects: opt(z.array(effect)) })
export const dialogue = z.object({
  kind: opt(str), npc: opt(str), priority: opt(num), cond: opt(cond), once: opt(z.boolean()), special: opt(str), start: str,
  nodes: z.record(str, z.object({ by: str, text: str, mood: opt(str), anim: opt(str), next: opt(str), end: opt(z.boolean()), effects: opt(z.array(effect)), /** Said instead, when this holds. */ alih: opt(z.array(z.object({ cond, ganti }))), options: opt(z.array(z.object({ t: str, next: opt(str), effects: opt(z.array(effect)), require: opt(cond), locked: opt(str) }))) }))
}).superRefine((d, c) => {
  if (!d.nodes[d.start]) c.addIssue({ code: 'custom', message: 'Node awal tidak ada: ' + d.start })
  for (const [id, n] of Object.entries(d.nodes)) {
    for (const t of [n.next, ...(n.options ?? []).map(o => o.next)]) if (t && !d.nodes[t]) c.addIssue({ code: 'custom', message: `${id} menuju node yang tidak ada: ${t}` })
    if (!n.next && !n.options && !n.end) c.addIssue({ code: 'custom', message: `${id} buntu: beri next, options, atau end` })
  }
})
export type Dialogue = z.infer<typeof dialogue>
const scene = z.object({ id: str, title: str, bab: opt(num), di: opt(z.array(str)), from: num, to: num, cond: opt(cond), jeda: opt(num), saat: opt(z.enum(['kursi', 'hujan', 'makan', 'lanjutan', 'sakit', 'rs'])), kartu: opt(str), nada: opt(str), npc: opt(str), weight: num, arc: opt(str), place: opt(str), first: opt(z.boolean()), start: str, nodes: dialogue.shape.nodes }).refine(w => dialogue.safeParse({ start: w.start, nodes: w.nodes }).success, 'Adegan tidak utuh')
export type Scene = z.infer<typeof scene>
export const cerita = z.object({ list: z.array(scene), warga: z.array(scene) })
export const look = z.object({ base: z.enum(['masc', 'femme']), skin: num, hair: opt(str), hairColor: opt(str), hijab: opt(str), hijabColor: opt(str), top: str, topColor: str, bottom: str, bottomColor: str, shoes: str, shoesColor: str, acc: str, accColor: opt(str), eyes: str, brows: str, mouth: str, eyeColor: str, mustache: opt(z.boolean()), chin: opt(z.boolean()), lens: opt(str), freckles: opt(z.boolean()), body: num, innerColor: opt(str), cuffColor: opt(str), hat: opt(str), hatColor: opt(str), over: opt(str), overColor: opt(str), bag: opt(str), bagColor: opt(str), neck: opt(str), neckColor: opt(str), extras: opt(z.array(str)), cane: opt(z.boolean()), nose: opt(str), beard: opt(z.boolean()), age: opt(z.enum(['child', 'teen', 'adult', 'middle', 'elder'])), tall: opt(num), hand: opt(str), lines: opt(z.boolean()) })
export type Look = z.infer<typeof look>
export const npc = z.object({ id: str, name: str, role: str, pronoun: str, personality: str, style: str, competence: num, patience: num, authority: num, budget: num, expectations: num, stress: num, workload: num, startRel: num, voice: num, vibe: opt(z.enum(['ceria', 'tenang', 'sibuk', 'malu'])), look, /** In town only while this holds. */ cond: opt(cond), schedule: z.array(z.object({ from: num, to: num, place: str.nullable(), spot: opt(str), act: str })) })
  .refine(n => n.schedule[0].from === 0 && n.schedule.at(-1)!.to === 24 && n.schedule.every((s, i) => !i || s.from === n.schedule[i - 1].to), 'Jadwal harus menutup 0 sampai 24 tanpa celah')
export type NpcDef = z.infer<typeof npc>
export const item = z.object({ id: str, name: str, cat: z.enum(['alat', 'kamar', 'baju']), price: num.min(0), slot: opt(str), prop: opt(str), kind: opt(z.enum(['floor', 'flat', 'wall', 'desk'])), many: opt(z.boolean()), desc: str, subscription: opt(z.boolean()), base: opt(z.enum(['masc', 'femme'])), wear: opt(z.object({ part: z.enum(['top', 'bottom', 'shoes', 'acc', 'hat', 'bag', 'neck']), value: str })), effect: opt(z.object({ speed: opt(num), speedSkill: opt(z.record(str, num)), comfort: opt(num), sleep: opt(num), cozy: opt(num) })) })
export type ItemDef = z.infer<typeof item>
export const event = z.object({ id: str, title: str, text: str, weight: num.positive(), cond, effects: z.array(effect) })
export const chapter = z.object({ id: num, title: str, subtitle: str, levelCap: num, playable: z.boolean(), milestones: z.array(z.object({ label: str, cond })) })
const placement = z.object({ prop: opt(str), slot: opt(str), x: num, z: num, y: opt(num), r: num, wall: opt(z.enum(['n', 's', 'e', 'w'])), collide: opt(z.boolean()), trunk: opt(num), hang: opt(z.boolean()), /** Drawn by the player's own plot, not by the scenery. */ lepas: opt(z.boolean()), unlessFlag: opt(str) })
export const spot = z.object({ id: str, label: str, hit: z.array(num).length(6), at: z.tuple([num, num]), face: num, spawnFace: opt(num), seat: opt(z.object({ x: num, z: num, r: num, pull: num })), lie: opt(z.object({ x: num, z: num, y: num, r: num })), exit: opt(z.object({ to: str, spot: str })), actions: z.array(str) })
export type Spot = z.infer<typeof spot>
export const environment = z.object({ name: str, indoor: z.boolean(), size: z.tuple([num, num]), wall: opt(str), floor: str, camera: z.object({ dist: num, min: num, max: num, yaw: num, pitch: num, target: z.array(num).length(3) }), spawn: z.array(num).length(3), paths: opt(z.array(z.array(num))), ground: opt(z.enum(['plaza', 'tile', 'pantai', 'bukit', 'beton'])), /** Places nobody can walk, like the sea: x, z and half sizes. */ solids: opt(z.array(z.array(num).length(4))), /** An upper floor: everything north of z stands at height y. Escalators run between `from` below and `to` above; dir -1 goes up. */ up: opt(z.object({ y: num, z: num, lift: z.tuple([num, num]), lanes: z.array(z.object({ x: num, w: num, from: num, to: num, dir: num })) })), iklan: opt(z.array(z.object({ slot: str, x: num, z: num, r: num }))), placements: z.array(placement), spots: z.array(spot), npcSpots: opt(z.record(str, z.object({ x: num, z: num, r: num, sit: opt(z.boolean()), at: opt(z.tuple([num, num])) }))) })
export type Environment = z.infer<typeof environment>
const food = z.object({ id: str, name: str, cost: num.min(0), minutes: opt(num), hunger: num, mood: num, energy: opt(num), item: opt(str), /** Eases this illness. */ obat: opt(str), sehat: opt(num) })
export const economy = z.object({ startMoney: num, rent: z.object({ label: str, amount: num, everyDays: num }), subscriptionDays: num, depositRate: num, latePenalty: num, needs: z.record(str, z.object({ perHour: num, start: num })), minutesPerSecond: num, food: z.array(food), warung: z.array(food), cafe: z.array(food), pujasera: z.array(food), pantai: z.array(food), apotek: z.array(food), kafe_kota: z.array(food), kafe_taman: z.array(food), kafe_pantai: z.array(food) })
export const area = z.object({ id: str, name: str, x: num, y: num, icon: str, desc: str, minutes: num, does: z.array(str), open: opt(cond), need: opt(str), soon: opt(z.boolean()) })
export const levels = z.object({ max: num, base: num, growth: num, linear: num, titles: z.array(z.object({ from: num, title: str })), careers: z.array(z.object({ id: str, title: str, needs: z.record(str, num) })) })
export const skills = z.object({ xpPerLevel: num, maxLevel: num, skills: z.array(z.object({ id: str, name: str, desc: str })), perks: z.array(z.object({ id: str, skill: str, level: num, requires: opt(str), name: str, desc: str, effect: z.object({ hint: opt(z.array(str)), clarify: opt(num), speed: opt(num), satisfaction: opt(num), rel: opt(num), scope: opt(num) }) })) })
export const smalltalk = z.record(str, z.array(z.object({ t: str, mood: opt(str), cond: opt(cond) })))

const pic = z.object({ who: opt(str), pose: opt(str), mood: opt(str), place: opt(str), item: opt(str), shot: opt(str), q: opt(num), view: opt(z.enum(['flat', 'row', 'back', 'duo', 'quote', 'scene', 'close', 'low', 'film'])), light: opt(z.enum(['pagi', 'sore', 'malam'])), who2: opt(str), items: opt(z.array(str)), words: opt(str), tint: opt(str) }), shot = z.object({ id: str, by: str, t: str, tag: str, pic: opt(pic), sound: opt(str) })
export const social = z.object({
  authors: z.array(z.object({ id: str, handle: str, name: str, followers: num, bio: str, npc: opt(str), color: opt(str) })), lifagram: z.array(shot).min(8), reads: z.array(shot).min(8), nyetok: z.array(shot).min(8),
  jobs: z.array(z.object({ id: str, by: str, app: z.enum(['lifagram', 'reads', 'nyetok']), title: str, pay: str, type: z.enum(['lepas', 'tetap', 'magang']), text: str, need: z.object({ cls: opt(z.boolean()), folio: opt(num), chapter: opt(num) }), task: opt(str), scam: opt(z.boolean()), yes: str, no: str })),
  comments: z.record(str, z.array(str).min(1)), clients: z.record(str, str), letters: z.array(str)
})
const four = z.tuple([num, num, num, num])
/** One boarding room as built: walls, openings, and where everything stands on the first day. */
const plan = z.object({ size: z.tuple([num, num]), yaw: num, up: opt(num), floor: str, pattern: z.enum(['semen', 'tegel', 'herring', 'terazo', 'papan']), walls: z.enum(['cat', 'lis', 'polos', 'bata', 'kayu']), next: z.boolean(), door: z.tuple([z.enum(['n', 'e']), num]), windows: z.array(z.tuple([z.enum(['n', 'e']), num, num])),
  zone: opt(z.object({ rect: four, name: str, pattern: z.enum(['bata', 'dek']), open: z.array(z.enum(['n', 's', 'e', 'w'])), glass: z.boolean(), gap: z.tuple([z.enum(['x', 'z']), num, num]) })), block: opt(z.object({ rect: four, h: num, name: str })),
  /** A house made of petak: floors, inner walls with their doorways, and the sides that are only fenced. */ petak: opt(z.object({ rooms: z.array(z.object({ rect: four, kind: str, name: str, pattern: str, color: str })), sekat: z.array(z.object({ ax: z.enum(['x', 'z']), at: num, a: num, b: num })), pagar: z.array(z.object({ side: z.enum(['n', 's', 'e', 'w']), a: num, b: num })) })),
  place: z.record(str, z.tuple([z.union([z.enum(['n', 'e']), num]), num, num])), extra: z.array(placement), spots: z.array(spot) })
export type KosPlan = z.infer<typeof plan>
export const kos = z.object({
  houses: z.array(z.object({ id: str, name: str, tag: str, desc: str, rent: num, mom: z.object({ name: str, look: str, voice: num }), wall: str, house: str, pros: z.array(str), cons: z.array(str), effect: z.object({ sleep: opt(num), speed: opt(num), mood: opt(num) }), greet: str, after: str, level: opt(num), plan })).min(2),
  rooms: z.array(z.object({ id: str, name: str, desc: str, mult: num, items: z.array(str) })), terms: z.array(z.object({ id: str, name: str, days: num, mult: num }))
})
export const ruang = z.object({
  levels: z.array(z.object({ id: str, name: str, desc: str, pro: opt(z.boolean()), lessons: z.array(z.object({ id: str, skill: str, read: z.array(z.object({ h: str, t: str, pic: opt(str) })).min(1) })).min(1) })),
  mentor: z.object({ npc: str, price: num, tips: z.record(str, z.array(str).min(1)) }), daily: z.array(z.object({ q: str, options: z.array(str).min(2), right: num, why: str }).refine(d => d.right < d.options.length, 'Jawaban benar di luar pilihan')).min(3)
})
const lightZ = z.enum(['pagi', 'siang', 'sore', 'malam'])
export const briefs = z.object({ list: z.array(z.object({ id: str, by: str, title: str, ask: str, kind: z.enum(['foto', 'video']), place: str, subject: str, pay: num.positive(), caption: str, light: opt(lightZ), secs: opt(num), also: opt(str), me: opt(z.boolean()) })), daily: z.array(z.object({ place: str, subject: str, title: str })).min(1), dailyPay: num, names: z.record(str, str) })
const tones = z.enum(['bri', 'con', 'sat', 'warm']), editBase = { id: str, by: str, title: str, ask: str, pay: num.positive(), caption: str }
export const edits = z.object({
  photo: z.array(z.object({ ...editBase, pic, base: opt(z.object({ bri: opt(num), con: opt(num), sat: opt(num), warm: opt(num) })), checks: z.array(z.object({ t: str, k: opt(tones), min: opt(num), max: opt(num), ratio: opt(z.enum(['1:1', '4:5', '9:16', '16:9'])), text: opt(z.string()) })) })),
  video: z.array(z.object({ ...editBase, checks: z.array(z.object({ t: str, clips: opt(num), secs: opt(z.tuple([num, num])), title: opt(z.boolean()), fade: opt(z.boolean()), look: opt(str), place: opt(str) })) }))
})
const swatch = z.object({ id: str, name: str, color: str, price: num.min(0) })
export const decor = z.object({ walls: z.array(swatch), floors: z.array(swatch) })
export const agenda = z.object({
  id: str, kind: z.enum(['palugada', 'wfc', 'present', 'pitching']), title: str, invite: str, open: str, close: str, minutes: num, pay: num.min(0), energy: num, mood: opt(num), skill: z.record(str, num), task: opt(str), with: opt(str), cond: opt(cond),
  q: z.array(z.object({ by: str, t: str, o: z.array(z.object({ t: str, v: num.min(0).max(1), r: str })).min(2) }).refine(q => q.o.some(o => o.v === 1), 'Tiap pertanyaan butuh satu jawaban bernilai 1'))
})
export type Agenda = z.infer<typeof agenda>
export const atasan = z.object({ wage: num, agenda: z.array(agenda).min(8) })
const app = z.object({ lifagram: num, reads: num, nyetok: num })
export const rintangan = z.object({
  names: z.record(str, z.object({ t: str, d: str, i: str })), cast: z.object({ teman: z.array(str).min(1), klien: z.array(str).min(1) }), rest: z.record(str, num),
  viral: z.record(str, z.object({ app: z.enum(['lifagram', 'reads']), by: str, tag: str, text: str, calm: opt(z.boolean()), pic: opt(pic) })), quota: z.object({ open: app, post: num, daily: num, wifi: z.array(str), packs: z.array(z.object({ id: str, name: str, add: num.positive(), price: num.positive() })).min(1), gift: num }),
  list: z.array(z.object({ id: str, title: str, place: opt(str), from: num, to: num, cond: opt(cond), weight: num.positive(), arc: opt(str), first: opt(z.boolean()), start: str, nodes: z.record(str, z.any()) }).refine(w => dialogue.safeParse({ start: w.start, nodes: w.nodes }).success, 'Dialog rintangan tidak utuh')).min(6)
})
const aduGame = z.object({ title: str, icon: str, secs: num.positive(), intro: str, how: str, rows: z.array(str).length(3) }), tb = z.array(z.object({ t: str, b: str })).min(8), SKILL = z.enum(['Desain', 'Menulis', 'Video', 'Data'])
export const adu = z.object({
  games: z.object({ retas: aduGame, antre: aduGame, beda: aduGame, pola: aduGame, file: aduGame, tante: aduGame, tim: aduGame }), own: z.array(str).min(2), foe: z.array(str).min(2), posts: tb, works: tb,
  files: z.array(z.object({ n: str, s: num.positive(), v: num.min(0).max(5) })).min(6), aunt: z.array(z.object({ q: str, o: z.array(z.object({ t: str, v: num.min(0).max(1) })).length(3) })).min(4)
})
const soal = z.object({ t: str, o: z.array(z.object({ t: str, v: num.min(0).max(2), r: str })).length(3) })
export const agensi = z.object({
  open: num.positive(), offices: z.array(z.object({ name: str, cap: num.positive(), cost: num.min(0), rent: num.min(0) })).min(1), people: z.array(z.object({ name: str, skill: SKILL, trait: str })).min(4),
  clients: z.array(str).min(3), works: z.array(z.object({ t: str, skill: SKILL, units: num.positive() })).min(4),
  /** What lands on the player's own desk: work to check, questions from the team, brands that want to meet. */
  meja: z.object({ cek: z.record(SKILL, z.array(soal).min(2)), tanya: z.array(soal).min(3), rapat: z.array(soal).min(3) })
})
export const laptop = z.object({ mails: z.array(z.object({ id: str, from: str, addr: str, subject: str, body: str, task: opt(str), replies: z.array(z.object({ t: str, r: str, effects: z.array(effect) })).min(2) })).min(8), ideas: z.record(z.enum(['Edukasi', 'Hiburan', 'Promosi', 'Komunitas']), z.array(str).min(2)) })
export const pets = z.object({ food: z.array(z.object({ id: str, name: str, n: num.positive(), price: num.positive() })).min(1), kinds: z.array(z.object({ id: str, name: str, price: num.positive(), desc: str, appetite: num.positive(), gift: z.record(str, num), names: z.array(str).min(1), colors: z.array(z.object({ id: str, name: str, a: str, b: str, e: str })).min(1) })).min(3) })
export const files = {
  chapters: z.array(chapter), levels, skills, economy, items: z.array(item), npcs: z.array(npc), environments: z.record(str, environment), events: z.array(event),
  challenges: z.record(str, challenge), tasks: z.array(task), projects: z.array(project), quests: z.array(quest), dialogues: z.record(str, dialogue), smalltalk, looks: z.record(str, look), social, kos, areas: z.array(area), ruang, decor, briefs, edits, atasan, rintangan, adu, agensi, laptop, pets, cerita
}
export type FileName = keyof typeof files
export type ContentSet = { [K in FileName]: z.infer<(typeof files)[K]> }
