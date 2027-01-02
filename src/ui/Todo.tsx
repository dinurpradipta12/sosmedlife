import { useEffect, useRef, useState } from 'react'
import { play } from '../audio'
import * as T from '../core/tugas'
import { useStore } from '../store'
import { Icon } from './bits'
import { goDo } from './interactions'
/** "Task yang perlu dikerjakan": the three most pressing things, each one a way to get there. Finished ones are ticked off before they leave. */
export function Todo() {
  const g = useStore(s => s.g)!, open = useStore(s => s.open), folded = useStore(s => s.settings.lipat ?? false), setSettings = useStore(s => s.setSettings), all = T.list(g), was = useRef<T.Todo[]>(all), [done, setDone] = useState<T.Todo[]>([])
  useEffect(() => { const now = new Set(all.map(t => t.id)), gone = was.current.filter(t => !now.has(t.id) && T.finished(g, t.id)).slice(0, 3); was.current = all; if (!gone.length) return; play('good'); setDone(d => [...d, ...gone]); setTimeout(() => setDone(d => d.filter(x => !gone.includes(x))), 2200) }, [all.map(t => t.id).join()]) // eslint-disable-line
  const rows = [...done.map(t => ({ ...t, ok: true })), ...all.map(t => ({ ...t, ok: false }))].slice(0, 3), hot = (t: T.Todo) => t.due !== undefined && t.due < 8 * 60
  if (!rows.length) return <section className="todo calm" aria-label="Task yang perlu dikerjakan"><header><Icon n="check" size={20} /><b>Semua task beres</b></header></section>
  return <section className={`todo ${folded ? 'fold' : ''}`} aria-label="Task yang perlu dikerjakan"><header><button onClick={() => { play('open'); open('phone', 'misi') }}><Icon n="quest" size={20} /><b>Task yang perlu dikerjakan</b></button><button className="todo-n" aria-expanded={!folded} aria-label={folded ? `Buka daftar, ${all.length} task` : 'Lipat daftar'} onClick={() => { play('tap'); setSettings({ lipat: !folded }) }}>{all.length}<Icon n="up" size={14} /></button></header>
    <ul>{(folded ? rows.slice(0, 1) : rows).map(t => <li key={t.id} className={`${t.kind} ${t.ok ? 'ok' : ''} ${hot(t) ? 'hot' : ''}`}><button disabled={t.ok} title={t.tip} onClick={() => { if (t.kind === 'misi' || t.kind === 'target') { play('open'); useStore.getState().set({ petunjuk: t.id, menu: null }) } else goDo(t.go) }}><i><Icon n={t.ok ? 'check' : t.icon} size={20} /></i><span><b>{t.text}</b><small>{t.ok ? 'Selesai' : t.due !== undefined ? <em>{T.left(t.due)}</em> : <q>{t.info ?? t.from}</q>}{!t.ok && t.prize && <u>{t.prize}</u>}</small>{!t.ok && t.of > 1 && <span className="todo-bar"><s style={{ width: `${Math.max(4, (t.at / t.of) * 100)}%` }} /></span>}</span>{!t.ok && t.of > 1 && t.of < 1000 && <strong>{t.at}/{t.of}</strong>}</button></li>)}</ul>
    {!folded && all.length > 3 && <button className="todo-more" onClick={() => { play('open'); open('phone', 'misi') }}>{all.length - 3} task lagi</button>}</section>
}
