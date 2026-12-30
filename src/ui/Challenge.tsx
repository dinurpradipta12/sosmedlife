import { useState } from 'react'
import { play } from '../audio'
import { C } from '../core/content'
import * as E from '../core/engine'
import * as X from '../core/kasus'
import type { Answer, Result } from '../core/scoring'
import { useStore } from '../store'
import { Bar, Icon, Stars } from './bits'
import { Foto } from './Foto'
import { Choice, Layout, Schedule, Script, Sort, Strategy, Write } from './Workspaces'
/** One shell for every mini-game: brief, workspace, then a rubric result with the client step. */
export function ChallengeView() {
  const { g, challenge, mut, set } = useStore(), task = challenge!.kind === 'task' ? g!.tasks.find(t => t.uid === challenge!.id)! : null, def = task && E.taskDef(task.def), id = def ? def.challenge : challenge!.id, ch = C.challenges[id]
  const [ans, setAns] = useState<{ a: Answer; ready: boolean } | null>(task?.answer ? { a: task.answer, ready: true } : null), [res, setRes] = useState<Result | null>(task?.status === 'internal_review' ? task.result : null), [round, setRound] = useState(0), [help, setHelp] = useState(false)
  const hint = E.hasHint(g!, ch.type), kasus = challenge!.kind === 'kasus', exit = () => { play('close'); if (kasus) mut(x => X.played(x, 0)); set({ challenge: null }) }
  const show = !!ch.pic && (kasus || (ch.type !== 'write' && ch.type !== 'layout'))
  const submit = () => { if (!ans) return; let r: Result | null = null; mut(x => { r = task ? E.submit(x, task.uid, ans.a) : kasus ? E.finishCase(x, id, ans.a) : E.finishLesson(x, id, ans.a) }); setRes(r); play('stamp'); setTimeout(() => play(r!.stars >= 3 ? 'good' : 'warn'), 260); document.querySelector('.work-body')?.scrollTo(0, 0) }
  const W = { choice: Choice, analytics: Choice, sort: Sort, write: Write, strategy: Strategy, script: Script, layout: Layout, schedule: Schedule }[ch.type] as React.ComponentType<Record<string, unknown>>
  return <div className="work" role="dialog" aria-modal="true" aria-label={ch.title}>
    <header className="work-head"><button className="round" onClick={exit} aria-label="Kembali"><Icon n="back" /></button><div><h2>{ch.title}</h2><p>{def ? `${def.kind} untuk ${E.clientName(def.client)}` : kasus ? 'Hasilnya menentukan kelanjutan cerita' : 'Ruang Sosmed, praktik kelas'}</p></div></header>
    <div className="work-body">
      {!res ? <>
        <div className={`brief ${kasus ? 'kasus' : ''} ${show ? 'berfoto' : ''}`}>{show && <Foto id={ch.pic} />}<div><p className="intro">{ch.intro}</p>{def && <blockquote><b>{E.clientName(def.client)}</b>{def.brief}{task!.clarified && def.clarify && <span className="clar">{def.clarify.a}</span>}</blockquote>}{task?.status === 'in_progress' && task.revisions > 0 && <p className="fix"><b>Catatan revisi {task.revisions}</b>{task.feedback}</p>}
          {(hint || help) ? <p className="tip"><Icon n="bulb" />{ch.hint}</p> : <button className="link" onClick={() => { setHelp(true); play('tap') }}><Icon n="bulb" size={18} />Minta petunjuk</button>}</div></div>
        <W key={round} plain={kasus} ch={ch} hint={hint} seed={g!.seed} init={ans?.a ?? null} onChange={(a: Answer, ready: boolean) => setAns({ a, ready })} />
      </> : <Verdict r={res} lesson={!task} kasus={kasus} />}
    </div>
    <footer className="work-foot">{!res ? <><span className="soft">{task ? `Perkiraan ${E.workMinutes(g!, def!)} menit, energi ${E.workEnergy(g!, def!)}` : kasus ? '25 menit, energi 4. Butuh nilai 60 untuk berhasil' : '35 menit, energi 5'}</span><button className="btn main" disabled={!ans?.ready} onClick={submit}>Selesaikan</button></>
      : task ? <><button className="btn" onClick={() => { mut(x => E.rework(x, task.uid)); setRes(null); setRound(round + 1); play('tap') }}>Perbaiki dulu</button><button className="btn main" onClick={() => { mut(x => E.sendToClient(x, task.uid)); play('good'); set({ challenge: null }) }}>Kirim ke klien</button></>
        : <>{kasus ? <button className="btn main" onClick={exit}>{res.quality >= 60 ? 'Lanjutkan cerita' : 'Hadapi akibatnya'}</button> : res.quality < 60 ? <button className="btn main" onClick={() => { setRes(null); setRound(round + 1) }}>Coba lagi</button> : <button className="btn main" onClick={exit}>Lanjut</button>}</>}</footer>
  </div>
}
export function Verdict({ r, lesson, kasus }: { r: Result; lesson: boolean; kasus?: boolean }) {
  const word = r.stars >= 5 ? 'Istimewa' : r.stars === 4 ? 'Mantap' : r.stars === 3 ? 'Layak kirim' : r.stars === 2 ? 'Perlu dirapikan' : 'Ulangi, yuk'
  return <div className="verdict"><div className={`stamp s${r.stars}`}><span>{word}</span><Stars n={r.stars} /><b>{r.quality}</b></div><div><h3>{kasus ? (r.quality >= 60 ? 'Berhasil!' : 'Belum berhasil') : lesson ? 'Hasil latihan' : 'Cek mandiri sebelum dikirim'}</h3>{!lesson && <p className="soft">Ini penilaian kualitas. Selera klien bisa berbeda, tapi hasil rapi memperbesar peluang disetujui.</p>}<ul className="rubric">{r.criteria.map((c, i) => <li key={i}><div><b>{c.label}</b><Bar v={(c.score / c.max) * 100} tone={c.score / c.max >= 0.8 ? 'good' : c.score / c.max >= 0.5 ? 'mid' : 'low'} /></div><p>{c.note}</p></li>)}</ul></div></div>
}
