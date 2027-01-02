import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { blip, express, feeling, play, playing, songName } from '../audio'
import { C } from '../core/content'
import * as W from '../core/rintangan'
import { adegan } from '../core/cerita'
import * as Z from '../core/sehat'
import * as X from '../core/kasus'
import * as E from '../core/engine'
import type { Mood } from '../render/face'
import { speaking } from '../render/speaking'
import { stage } from '../render/stage'
import { busy, useStore } from '../store'
import { isTouch, vh, vw } from '../rotate'
import { Pad } from './Pad'
import { Todo } from './Todo'
import * as S from '../core/social'
import { Icon } from './bits'
import { Avatar } from './Shot'
import { MiniMap } from './CityMap'
import { useWhens, unread as online } from '../whens'
import * as O from '../core/obrol'
import { CuacaKecil, NaikRoda, RodaHud } from './Luar'
export const NEEDS: [string, string][] = [['energy', 'Energi'], ['hunger', 'Kenyang'], ['mood', 'Suasana'], ['social', 'Sosial']]
export function Hud() {
  const { g, speed, set, open, panel, talk, challenge, settings, setSettings } = useStore(), wa = useWhens(online), unread = g!.messages.filter(m => !m.read).length + O.baru(g!) + wa, night = E.hour(g!.minutes) >= 18.5 || E.hour(g!.minutes) < 5.5
  if (talk || challenge || panel === 'computer' || panel === 'peta' || panel === 'decor' || panel === 'kamera') return null
  const cap = g!.level >= E.levelCap(g!), xp = cap ? 100 : (g!.xp / E.xpFor(g!.level)) * 100, music = settings.music > 0
  return <div className={`hud ${isTouch() ? 'touch' : ''}`}><button className="me-card" onClick={() => { play('open'); open('profil') }} aria-label={`Profil ${g!.name}, level ${g!.level}. ${NEEDS.map(([k, n]) => `${n} ${Math.round(g!.needs[k])}`).join(', ')}`}>
      <span className="me-face"><Avatar w={S.who(g!, 'me')} s={64} /><em>{g!.level}</em></span><span className="me-id"><b>{g!.name}</b><small>{E.title(g!)}</small><span className="xp" title={cap ? 'Batas level bab ini' : `${Math.round(g!.xp)} dari ${E.xpFor(g!.level)} XP`}><i style={{ width: `${Math.max(4, xp)}%` }} /></span></span>
      <span className="me-needs">{NEEDS.map(([k, n]) => { const v = Math.round(g!.needs[k]); return <span key={k} className={`nd ${k} ${v < 25 ? 'low' : ''}`} title={k === 'energy' ? `Energi ${Math.round(E.tenaga(g!))} dari ${E.maksEnergi(g!)}` : `${n} ${v}`}><Icon n={k} size={20} /><span className="nb"><i style={{ width: `${Math.max(5, v)}%` }} /></span><b>{k === 'energy' ? Math.round(E.tenaga(g!)) : v}</b></span> })}{(() => { const s = Z.of(g!), v = Math.round(s.nilai); return <span className={`nd sehat ${v < 35 || s.sakit.length ? 'low' : ''}`} title={`Kesehatan ${v}`}><Icon n="sakit" size={20} /><span className="nb"><i style={{ width: `${Math.max(5, v)}%` }} /></span><b>{v}</b></span> })()}</span></button>
    <div className={`clock ${night ? 'night' : ''}`}><div><b>{E.clock(g!.minutes)}</b><span>{g!.place === 'bersama' ? 'Waktu berhenti di sini' : `${E.DAYS[E.weekday(g!.minutes)]}, hari ${E.day(g!.minutes)}`}</span></div>{g!.place !== 'bersama' && <CuacaKecil />}{g!.place !== 'bersama' && <div className="speed" role="group" aria-label="Kecepatan waktu">{([[0, 'pause', 'Jeda waktu'], [1, 'play', 'Kecepatan normal'], [3, 'fast', 'Percepat']] as const).map(([v, i, n]) => <button key={v} aria-pressed={speed === v} aria-label={n} title={n} onClick={() => { play('tap'); set({ speed: v }) }}><Icon n={i} size={16} /></button>)}</div>}<button className="tune" aria-pressed={music} aria-label="Musik" title="Musik" onClick={e => { const r = e.currentTarget.getBoundingClientRect(); play('tap'); set({ menu: { x: r.left + r.width / 2, y: r.top, title: music ? songName(playing()) : 'Musik mati', items: [{ label: music ? 'Matikan musik' : 'Nyalakan musik', run: () => setSettings({ music: music ? 0 : 0.35 }) }, { label: 'Ganti lagu', note: `Pilihan: ${songName(settings.song ?? 'suasana')}`, run: () => open('pause', 'suara') }] } }) }}><Icon n={music ? 'note' : 'mute'} size={20} /></button></div>
    {panel !== 'phone' && <><div className="kanan"><button className="wallet" onClick={() => { play('open'); open('phone', 'dompet') }} aria-label="Buka dompet"><Icon n="wallet" size={20} />{E.rupiah(g!.money)}</button>
    <button className="gear round" onClick={() => { play('open'); open('pause') }} aria-label="Jeda dan pengaturan"><Icon n="gear" /></button><button className="gear daya-btn round" onClick={() => { play('open'); open('daya') }} aria-label="Keluar, mulai ulang, atau beri feedback"><Icon n="power" /></button></div><MiniMap /></>}
    {panel !== 'phone' && <button className="cam-btn round" onClick={() => { play('open'); open('kamera') }} aria-label="Buka kamera HP"><Icon n="camera" size={26} /></button>}
    {panel !== 'phone' && g!.place === 'room' && <button className="tata" onClick={() => { play('open'); open('decor') }}><Icon n="sofa" size={24} />Tata kamar</button>}
    {!panel && <NaikRoda />}{!panel && <RodaHud />}
    {!panel && g!.place !== 'room' && <button className="tata pulang" onClick={() => stage?.pulang()} aria-label="Pulang ke kos"><Icon n="home" size={24} />Pulang</button>}
    <Todo />
    {panel !== 'phone' && (W.active(g!).length > 0 || Z.of(g!).sakit.length > 0 || (g!.stats.debt ?? 0) > 0) && <div className="woes">{(g!.stats.debt ?? 0) > 0 && <button className="sewa-chip" onClick={() => { play('open'); open('phone', 'dompet') }}><Icon n="wallet" size={18} /><b>Sewa nunggak</b>{X.daysLeft(g!) > 1 ? `${X.daysLeft(g!)} hari lagi` : 'hari terakhir'}</button>}{Z.of(g!).sakit.map(k => <button key={k.id} className="sewa-chip" onClick={() => { play('open'); open('phone', 'sehat') }}><Icon n="sakit" size={18} /><b>{Z.PENYAKIT[k.id].nama}</b>{k.id === 'tipes' && !k.dokter ? 'segera ke RS' : k.dokter ? 'dalam pemulihan' : 'lihat keadaanmu'}</button>)}{W.active(g!).map(o => { const n = C.rintangan.names[o.id], h = Math.ceil((o.until - g!.minutes) / 60); return <span key={o.id} title={n.d}><Icon n={n.i} size={18} /><b>{n.t}</b>{o.id === 'ngantuk' ? 'tidur dulu, ya' : `${h} jam lagi`}</span> })}</div>}
    {!panel && isTouch() && <Pad />}
    {panel !== 'phone' && <button className="phone-btn" onClick={() => { play('open'); open('phone', '') }} aria-label={`Buka ponsel${unread ? `, ${unread} pesan baru` : ''}`}><Icon n="phone" size={30} />{unread > 0 && <em>{unread}</em>}</button>}</div>
}
export function Toasts() {
  const g = useStore(s => s.g), hold = useStore(s => !!s.challenge), seen = useRef(0), [show, setShow] = useState<E.GameState['toasts']>([])
  useEffect(() => { if (!g || hold) return; let fresh = g.toasts.filter(t => t.id > seen.current); if (!fresh.length) return; seen.current = fresh.at(-1)!.id; const jobs = fresh.filter(t => t.text.startsWith('Tugas baru:')); if (jobs.length > 1) fresh = [...fresh.filter(t => !jobs.includes(t)), { ...jobs[0], text: `${jobs.length} tugas baru di laptop` }]; if (fresh.some(f => f.kind === 'warn')) play('warn'); else if (fresh.some(f => /masuk$/.test(f.text))) play('coin'); else if (fresh.some(f => f.kind === 'good')) play('good'); else if (fresh.some(f => f.text.startsWith('Whensapp,'))) play('pick'); setShow(s => [...s, ...fresh].slice(-4)); for (const f of fresh) setTimeout(() => setShow(s => s.filter(x => x.id !== f.id)), 4600) }, [g, hold])
  const up = useStore(s => !!s.talk)
  if (hold) return null
  return <div className={`toasts ${up ? 'up' : ''}`} role="status">{show.map(t => <p key={t.id} className={t.kind}>{t.text}</p>)}</div>
}
export function ActionMenu() {
  const m = useStore(s => s.menu), set = useStore(s => s.set); const ref = useRef<HTMLDivElement>(null); useEffect(() => { ref.current?.querySelector('button')?.focus({ preventScroll: true }) }, [m]); if (!m) return null; const many = m.items.length > 5, w = many ? 440 : 260, x = Math.max(12, Math.min(vw() - w - 12, m.x - w / 2)), h = Math.min(vh() - 24, 60 + Math.ceil(m.items.length / (many ? 2 : 1)) * 62), y = Math.max(12, Math.min(vh() - h - 12, m.y - h - 14))
  return <div ref={ref} className={`bubble ${many ? 'many' : ''}`} role="menu" aria-label={m.title} style={{ left: x, top: y, width: w, maxHeight: vh() - y - 10 }} onKeyDown={e => e.key === 'Escape' && set({ menu: null })}><h3>{m.title}</h3>{m.items.map(i => <button key={i.label} role="menuitem" disabled={i.disabled} onClick={() => { play('tap'); set({ menu: null }); i.run() }}><b>{i.label}</b>{i.note && <span>{i.note}</span>}</button>)}</div>
}
/** Opens waiting trouble as a conversation, once the player has a free moment. */
export function Trouble() {
  const { g, mut, set, ...s } = useStore(), id = g?.woes?.ask, game = g?.woes?.game, idle = !!game && !id && !busy({ g, mut, set, ...s } as never), free = !!id && !busy({ g, mut, set, ...s } as never) && !s.menu && !g?.rewards?.length
  useEffect(() => { if (!free) return; const t = setTimeout(() => { if (!W.def(id!)) { mut(W.done); return } const cer = adegan(id!); play(cer ? 'open' : 'warn'); const tree = W.talk(useStore.getState().g!, id!); mut(x => E.apply(x, tree.nodes[tree.start].effects)); set({ talk: { id: 'woe', tree, node: tree.start, ...(cer ? { judul: cer.title, kartu: cer.kartu, nada: cer.nada } : {}) } }) }, 900); return () => clearTimeout(t) }, [free, id]) // eslint-disable-line
  useEffect(() => { if (idle) { play('open'); set({ challenge: { kind: 'kasus', id: game!.id } }) } }, [idle, game?.id]) // eslint-disable-line
  return null
}
/** Passers-by without a set voice: from their body and name. */
const VOICE = (id: string) => { const l = C.looks[id] as { base?: string } | undefined, h = [...id].reduce((a, c) => a + c.charCodeAt(0), 0) % 60; return (l?.base === 'masc' ? 155 : 295) + h }
const Portraits = lazy(() => import('../render/Portraits'))
export function Talk() {
  const { talk, g, mut, set } = useStore(), node = talk!.tree.nodes[talk!.node], proj = talk!.scope ? C.projects.find(p => p.id === talk!.scope)! : null, [result, setResult] = useState('')
  const raw = proj ? result || proj.scopeChange!.ask : node.text, text = raw.replaceAll('{name}', g!.name), [n, setN] = useState(0), by = node.by, npc = C.npcs.find(x => x.id === by), mom = C.kos.houses.find(h => h.mom.look === by)?.mom ?? (by === 'rt_laksmi' ? { name: 'Bu Laksmi', look: by, voice: 300 } : undefined), who = by === 'player' ? g!.name : npc?.name ?? mom?.name ?? by, full = n >= text.length, slow = useStore(s => s.settings.reduceMotion)
  const pitch = npc?.voice ?? mom?.voice ?? (by === 'player' ? (g!.look.base === 'masc' ? 215 : 345) : VOICE(by)); useEffect(() => { setN(slow ? text.length : 0); const f = feeling(text, node.mood); if (f) express(f, pitch) }, [text, slow]); useEffect(() => { speaking.on = !full; if (full) return; const t = setTimeout(() => { setN(n + 1); blip(text, n, pitch, node.mood) }, /[.,?!]/.test(text[n - 1] ?? '') ? 110 : 24); return () => { clearTimeout(t); speaking.on = false } }, [n, full, text]) // eslint-disable-line
  const end = () => { const t = talk!; mut(x => { E.finishDialogue(x, t.npc, t.id); if (t.id === 'woe') W.done(x) }); set({ talk: null }); play('close') }
  const to = (id?: string) => { if (!id) return end(); mut(x => E.apply(x, talk!.tree.nodes[id].effects)); set({ talk: { ...talk!, node: id } }) }
  const next = () => { if (!full) return setN(text.length); if (proj) { if (result) end(); return } if (node.options) return; play('tap'); node.next ? to(node.next) : end() }
  const nx = useRef(next); nx.current = next; useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.key === ' ' || e.key === 'Enter') && !(e.target as HTMLElement).closest('.replies button')) { e.preventDefault(); nx.current() } }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [])
  const kepala0 = !!talk!.judul
  const opts = proj ? (result ? null : proj.scopeChange!.options.map(o => ({ t: o.label, ok: true, why: '', run: () => { let r = ''; mut(x => { r = E.resolveScope(x, proj.id, o.id) }); setResult(r); play('tap') } }))) : node.options?.filter(o => o.locked || !kepala0 || !o.require || E.check(g!, o.require)).map(o => { const ok = !o.require || E.check(g!, o.require); return { t: o.t, ok, why: o.locked ?? '', run: () => { play('tap'); mut(x => E.apply(x, o.effects)); to(o.next) } } })
  const spoke = useRef<string | undefined>(undefined); if (npc || C.looks[by]) spoke.current = by; const other = spoke.current ?? talk!.npc ?? Object.values(talk!.tree.nodes).find(x => x.by !== 'player')?.by, look = other ? C.looks[other] : undefined, mine = by === 'player', extra = { anim: node.anim, mood: node.mood as Mood | undefined }
  const kepala = talk!.judul ?? (talk!.id.startsWith('s_') ? C.cerita.warga.find(s => 's_' + s.id === talk!.id)?.title : undefined)
  return <div className={`talk ${talk!.tree.kind ?? ''} ${kepala ? 'cerita' : ''}`} onClick={e => { if (!(e.target as HTMLElement).closest('.replies')) next() }}>{talk!.kartu && talk!.node === talk!.tree.start && <div className="bab-kartu" aria-hidden="true"><b>{talk!.kartu}</b><span>{C.chapters.find(c => talk!.kartu === `Bab ${c.id}`)?.title}</span><i>{talk!.judul}</i></div>}{kepala && <div className="cerita-judul"><Icon n={talk!.nada === 'telepon' ? 'phone' : 'chat'} size={18} />{talk!.nada === 'telepon' ? `Telepon: ${kepala}` : kepala}</div>}{full && opts && <div className="replies">{opts.map((o, i) => <button key={i} disabled={!o.ok} onClick={o.run}>{o.t}{!o.ok && <small>{o.why}</small>}</button>)}</div>}<Suspense fallback={null}><Portraits left={look ? { look, ...(mine ? {} : extra) } : null} right={{ look: g!.look, ...(mine ? extra : {}) }} on={mine ? 'right' : 'left'} /></Suspense><div className="speech" role="dialog" aria-label={`${who} berkata`}><b className={`who ${by === 'player' ? 'me' : ''}`}>{who}</b><p aria-live="polite" aria-label={text}>{text.slice(0, n)}<span className="unsaid">{text.slice(n)}</span></p>{full && !opts && <span className="more" aria-hidden="true" />}</div></div>
}
export { busy }
