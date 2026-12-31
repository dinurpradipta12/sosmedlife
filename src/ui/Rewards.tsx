import { useEffect, useRef } from 'react'
import { play } from '../audio'
import * as E from '../core/engine'
import { useStore } from '../store'
import { Icon } from './bits'
const HEAD: Record<string, string> = { chapter: 'Bab baru dimulai', cert: 'Kamu lulus', area: 'Kawasan baru terbuka', quest: 'Misi selesai', badge: 'Pencapaian baru', uang: 'Uang masuk' }
/** One celebration for everything earned in the same moment. Waits until the player is free, then lists each unlock with its icon. */
export function Rewards() {
  const { g, reward, talk, challenge, fade, tidur, pindah, menu, panel, set, mut, open } = useStore(), btn = useRef<HTMLButtonElement>(null), wait = !!(reward || talk || challenge || fade || tidur || pindah || menu || panel === 'end' || panel === 'pause' || panel === 'wardrobe' || panel === 'kamera' || panel === 'decor'), n = g?.rewards?.length ?? 0
  useEffect(() => { if (!n || wait) return; const t = setTimeout(() => { let list: E.Reward[] = []; mut(x => { list = E.takeRewards(x) }); if (list.length) { set({ reward: list }); play(list[0].kind === 'uang' ? 'coin' : 'good') } }, 500); return () => clearTimeout(t) }, [n, wait])  // eslint-disable-line
  useEffect(() => { if (!reward) return; const prev = document.activeElement as HTMLElement | null; btn.current?.focus({ preventScroll: true }); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopImmediatePropagation(); close() } }; addEventListener('keydown', k, true); return () => { removeEventListener('keydown', k, true); prev?.focus?.({ preventScroll: true }) } }, [reward])  // eslint-disable-line
  if (!reward) return null
  const close = () => { play('pick'); set({ reward: null }) }, top = reward[0], lv = top.kind === 'level', cash = top.kind === 'uang' ? reward.filter(r => r.kind === 'uang') : [], sum = cash.reduce((a, r) => a + (r.amount ?? 0), 0), rest = lv ? reward.slice(1) : cash.length ? reward.filter(r => r.kind !== 'uang') : reward, area = reward.find(r => r.kind === 'area'), first = reward.length === 1 && !lv
  return <div className="rw-scrim"><div className="rw-bits" aria-hidden="true">{Array.from({ length: 22 }, (_, i) => <i key={i} style={{ left: `${(i * 37) % 100}%`, animationDelay: `${(i % 7) * 0.09}s`, background: ['#f0924a', '#7ea07a', '#ffdf94', '#d58bc0', '#75587f'][i % 5] }} />)}</div>
    <div className={`reward ${cash.length ? 'solo cash' : rest.length ? '' : 'solo'}`} role="dialog" aria-modal="true" aria-labelledby="rw-t"><header><div className={`rw-badge ${top.kind}`}>{lv ? <b>{g!.level}</b> : <Icon n={top.icon} size={44} />}</div><div><h2 id="rw-t">{lv ? 'Naik level' : HEAD[top.kind]}</h2><p>{lv ? top.note : cash.length ? 'Sudah masuk ke saldomu' : first ? top.name : `${reward.length} hal baru untukmu`}</p></div></header>
      {cash.length > 0 && <div className="struk"><b className="struk-sum">+{E.rupiah(sum)}</b><dl>{cash.map(r => <div key={r.key}><dt>{r.note}{r.label !== 'Uang masuk' && <small>{r.label}</small>}</dt><dd>{E.rupiah(r.amount ?? 0)}</dd></div>)}<div className="struk-now"><dt>Saldo sekarang</dt><dd>{E.rupiah(g!.money)}</dd></div></dl></div>}
      {rest.length > 0 && <ul>{rest.map((r, i) => <li key={r.key} style={{ animationDelay: `${0.12 + i * 0.09}s` }}><i className={r.kind}><Icon n={r.icon} size={28} /></i><small>{r.label}</small><b>{r.name}</b>{r.note && <span>{r.note}</span>}</li>)}</ul>}
      <footer>{area && panel !== 'peta' && <button className="btn" onClick={() => { set({ reward: null }); play('open'); open('peta') }}><Icon n="map" />Buka peta</button>}<button ref={btn} className="btn main" onClick={close}>Lanjut</button></footer></div></div>
}
