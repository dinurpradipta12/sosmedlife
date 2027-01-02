import * as Lhn from './core/lahan'
import { create } from 'zustand'
import * as E from './core/engine'
import type { Dialogue, Look } from './core/schema'
import type { Moda, Rupa, Sopir } from './core/perjalanan'
import { mend, watch } from './core/segel'
import { getKV, loadSlot, saveSlot, setKV } from './db'
export type Screen = 'menu' | 'create' | 'prolog' | 'game' | 'pulang'
export type Panel = 'pantai' | 'agensi' | 'cuaca' | 'gear' | 'tantangan' | 'dapur' | 'kulkas' | 'belanja' | 'tv' | 'konsol' | 'sinema' | 'wadai' | null | 'phone' | 'computer' | 'food' | 'warung' | 'cafe' | 'pujasera' | 'peta' | 'toko' | 'wardrobe' | 'decor' | 'kamera' | 'profil' | 'petshop' | 'pakan' | 'rs' | 'loket' | 'apotek' | 'quests' | 'daya' | 'masukan' | 'gaya' | 'pause' | 'end'
export interface Settings { quality: 'auto' | 'low' | 'high'; music: number; sfx: number; textScale: number; reduceMotion: boolean; contrast: boolean; awake?: boolean; amb?: number; silent?: boolean; song?: string; /** The task list is folded to one line. */ lipat?: boolean; /** Said yes to being seen by others in the shared room. */ ruangOk?: boolean; /** Friends may not visit the plot. */ lahanTutup?: boolean; /** Hold the phone up in both hands instead of beside the scene. */ hpPov?: boolean; /** Switched Whensapp on. */ whensOk?: boolean }
/** A night in progress: from and to in game minutes. */
export interface Night { from: number; to: number; nap: boolean; dream: 'buruk' | 'indah' | null; why: string; day: number }
export interface Trip { ke: string; menit: number; tahap: 'pilih' | 'pesan' | 'naik'; moda?: Moda; rupa?: Rupa; sopir?: Sopir; dari: string; lama?: number }
export interface ActiveTalk { id: string; tree: Dialogue; node: string; npc?: string; scope?: string; /** Story scenes: title, chapter card, and how it reaches the player. */ judul?: string; kartu?: string; nada?: string }
export interface Store {
  screen: Screen; g: E.GameState | null; slot: number; panel: Panel; tab: string; talk: ActiveTalk | null; menu: { x: number; y: number; title: string; items: { label: string; note?: string; disabled?: boolean; run: () => void }[] } | null
  draft: { name: string; handle: string; look: Look; slot: number } | null; petunjuk: string | null; speed: 0 | 1 | 3; fade: string | null; settings: Settings; error: string | null; challenge: { kind: 'task' | 'lesson' | 'kasus' | 'latihan' | 'agensi' | 'main'; id: string } | null
  pindah: { from: string; to: string; term: string } | null; /** A trip: choosing, waiting for the driver, or on the road. */ jalan: Trip | null; /** A ride that still wants its stars, or a meeting in progress. */ kartu: 'nilai' | 'temu' | null; tidur: Night | null; /** Morning light over the lens while the body leaves the bed. */ silau: boolean; reward: E.Reward[] | null; build: { key: string | null; why: string | null; moving: boolean }
  mut: (f: (g: E.GameState) => unknown) => void; set: (p: Partial<Store>) => void; open: (p: Panel, tab?: string) => void; start: (g: E.GameState, slot: number) => void; load: (slot: number) => Promise<string | null>; save: () => Promise<void>; setSettings: (p: Partial<Settings>) => void
}
export const useStore = create<Store>((set, get) => ({
  screen: 'menu', g: null, slot: 1, panel: null, tab: '', talk: null, menu: null, draft: null, petunjuk: null, speed: 1, fade: null, error: null, challenge: null, pindah: null, jalan: null, kartu: null, tidur: null, silau: false, reward: null, build: { key: null, why: null, moving: false },
  settings: { quality: 'auto', music: 0.35, sfx: 0.6, textScale: 1, reduceMotion: false, contrast: false },
  mut: f => { const g = get().g; if (!g) return; mend(g); const mark = sig(g); f(g); mend(g); set({ g: watch({ ...g }) }); if (sig(g) !== mark) queueSave() },
  set: p => set(p), open: (panel, tab) => set({ panel, tab: tab ?? '', menu: null }),
  start: (g, slot) => { Lhn.bertamu(null); set({ g: watch(g), slot, screen: g.over ? 'pulang' : 'game', panel: null, talk: null, menu: null, challenge: null, pindah: null, jalan: null, kartu: null, petunjuk: null, tidur: null, reward: null, speed: 1 }); void get().save() },
  load: async slot => { const r = await loadSlot(slot); if (!r.file) return r.error ?? 'Slot ini kosong'; get().start(r.file.state, slot); return null },
  save: async () => { const { g, slot } = get(); if (g) mend(g); if (g) await saveSlot(slot, g) },
  setSettings: p => { const s = { ...get().settings, ...p }; set({ settings: s }); void setKV('settings', s) }
}))
/** Autosave whenever something meaningful changes, not on every clock tick. */
export const sig = (g: E.GameState) => [g.money, g.level, g.chapter, g.place, g.owned.length, Object.values(g.slots).join(), JSON.stringify(g.room), g.tasks.map(t => t.status + t.clarified).join(), Object.values(g.quests).map(q => q.step).join(), Object.keys(g.flags).length, g.perks.length, g.seen.length, JSON.stringify(g.look), JSON.stringify(g.gaya), g.portfolio.map(p => p.note).join(), g.social.rev, g.wa?.rev, g.woes?.count, g.woes?.ask, g.woes?.plan?.length, g.woes?.game?.id, g.kos.due, !!g.over, g.ngojek?.kali, g.ngojek?.riwayat[0]?.bintang, g.temu?.n, JSON.stringify(g.lahan), JSON.stringify(g.dapur), JSON.stringify(g.gear), (g.basah ?? 0) >= 100, g.cuaca?.w, g.garasi?.pakai, JSON.stringify(g.agency), JSON.stringify(g.plan), JSON.stringify(g.todo), JSON.stringify(g.pets), Object.keys(g.mail?.read ?? {}).length, g.mail?.box.map(m => m.pick).join(), g.goals?.week, g.goals?.done.length, g.rewards?.length, g.album?.length, g.album?.[0]?.id].join('|')
let timer: ReturnType<typeof setTimeout> | undefined
function queueSave() { clearTimeout(timer); timer = setTimeout(() => void useStore.getState().save(), 400) }
void getKV<Settings>('settings').then(s => s && useStore.setState({ settings: { ...useStore.getState().settings, ...s } }))
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => { if (document.hidden && useStore.getState().screen === 'game') void useStore.getState().save() })
export const busy = (s: Store) => !!(s.panel || s.talk || s.challenge || s.fade || s.tidur || s.pindah || s.jalan || s.kartu === 'temu' || s.petunjuk || s.reward)
