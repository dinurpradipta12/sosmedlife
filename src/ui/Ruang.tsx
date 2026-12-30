import { useState } from 'react'
import { play } from '../audio'
import { C } from '../core/content'
import * as E from '../core/engine'
import * as K from '../core/ruang'
import * as S from '../core/social'
import { useStore } from '../store'
import { Icon, Stars } from './bits'
import { Foto } from './Foto'
import { Avatar } from './Shot'
const TABS = [['kelas', 'Kelas'], ['mentor', 'Mentor 1:1'], ['komunitas', 'Komunitas'], ['sertifikat', 'Sertifikat']] as const
const starOf = (q: number) => (q >= 92 ? 5 : q >= 78 ? 4 : q >= 62 ? 3 : 2)
/** The learning platform, opened from the laptop, the phone, or its building on the square. */
export function Ruang({ small }: { small?: boolean }) {
  const g = useStore(s => s.g)!, [tab, setTab] = useState<(typeof TABS)[number][0]>('kelas'), [read, setRead] = useState<string | null>(null), n = K.done(g), all = K.lessons().length
  if (read) return <Reader id={read} back={() => setRead(null)} />
  return <div className={`ruang ${small ? 'small' : ''}`}><header className="rs-top"><b className="rs-mark">Ruang<br />Sosmed</b><div><h3>{n === all ? 'Semua kelas lulus' : n ? `Lanjut belajar, ${g.name}` : 'Tidak semua yang main sosmed itu specialist'}</h3><p>{n} dari {all} kelas lulus{K.here(g) ? '. Belajar di sini menempel lebih lama.' : '.'}</p><span className="rs-bar"><i style={{ width: `${(n / all) * 100}%` }} /></span></div></header>
    <div className="rs-tabs" role="tablist">{TABS.map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => { play('tap'); setTab(k) }}>{t}</button>)}</div>
    {tab === 'kelas' ? <Classes open={setRead} /> : tab === 'mentor' ? <Mentor /> : tab === 'komunitas' ? <Community /> : <Certificate />}</div>
}
function Classes({ open }: { open: (id: string) => void }) {
  const g = useStore(s => s.g)!; return <div className="rs-levels">{C.ruang.levels.map(l => <section key={l.id}><h4>{l.name}{l.pro && <small>Lanjutan</small>}</h4><p className="soft">{l.desc}</p>{l.lessons.map(x => { const st = K.state(g, x.id); return <button key={x.id} className={`rs-lesson ${st}`} disabled={st === 'kunci'} onClick={() => { play('open'); open(x.id) }}><i className={C.challenges[x.id].pic ? 'gbr' : ''}><Foto id={C.challenges[x.id].pic} />{st !== 'buka' && <em><Icon n={st === 'lulus' ? 'check' : 'lock'} size={18} /></em>}</i><span><b>{C.challenges[x.id].title}</b><small>{C.skills.skills.find(s => s.id === x.skill)!.name}{st === 'kunci' ? ', lulus kelas sebelumnya dulu' : `, ${x.read.length} halaman lalu praktik`}</small></span>{K.best(g, x.id) > 0 && st === 'lulus' && <Stars n={starOf(K.best(g, x.id))} />}</button> })}</section>)}<p className="soft rs-real">Terinspirasi dari komunitas belajar <a href="https://ruangsosmedid.com" target="_blank" rel="noreferrer">ruangsosmedid.com</a>. Materi di dalam game ditulis khusus untuk game ini.</p></div>
}
function Reader({ id, back }: { id: string; back: () => void }) {
  const { g, set } = useStore(), l = K.lesson(id)!, [i, setI] = useState(0), p = l.read[i], last = i === l.read.length - 1, tired = g!.needs.energy < 6
  return <div className="rs-read"><button className="link" onClick={() => { play('tap'); back() }}><Icon n="back" size={18} />Semua kelas</button><h3>{C.challenges[id].title}</h3><div className="rs-dots" aria-hidden="true">{l.read.map((_, k) => <i key={k} className={k <= i ? 'on' : ''} />)}</div><article key={i} className={p.pic ? 'berfoto' : ''}><Foto id={p.pic} /><div><h4>{p.h}</h4><p>{p.t}</p></div></article>
    <footer>{i > 0 && <button className="btn" onClick={() => { play('tap'); setI(i - 1) }}>Sebelumnya</button>}{last ? <button className="btn main" disabled={tired} onClick={() => { play('open'); set({ challenge: { kind: 'lesson', id } }) }}>{K.passed(g!, id) ? 'Praktik lagi' : 'Mulai praktik'}</button> : <button className="btn main" onClick={() => { play('tap'); setI(i + 1) }}>Lanjut baca</button>}</footer>{last && tired && <p className="soft">Energimu terlalu rendah untuk praktik. Istirahat dulu.</p>}</div>
}
function Mentor() {
  const { g, mut } = useStore(), [say, setSay] = useState<string | null>(null), used = K.mentorUsed(g!), free = K.mentorFree(g!), m = C.npcs.find(n => n.id === C.ruang.mentor.npc)!, poor = !free && g!.money < C.ruang.mentor.price
  return <div className="rs-mentor"><div className="rs-who"><Avatar w={S.who(g!, m.id)} s={64} /><div><h4>{m.name}</h4><p>Sesi 45 menit, satu kali sehari. {free ? 'Sesi pertamamu gratis.' : `${E.rupiah(C.ruang.mentor.price)} per sesi.`}</p></div></div>
    {say ? <blockquote>{say}</blockquote> : used ? <p className="soft">Sesi hari ini sudah selesai. Coba praktikkan dulu, besok kita lanjut.</p> : <><h4>Mau bahas apa?</h4><div className="rs-topics">{C.skills.skills.filter(s => C.ruang.mentor.tips[s.id]).map(s => <button key={s.id} disabled={poor || g!.needs.energy < 6} onClick={() => { let t: string | null = null; mut(x => { t = K.mentor(x, s.id) }); if (t) { play('good'); setSay(t) } else play('warn') }}><b>{s.name}</b><small>Level {E.skillLevel(g!, s.id)}</small></button>)}</div>{poor && <p className="soft">Saldomu belum cukup untuk sesi hari ini.</p>}</>}</div>
}
function Community() {
  const { g, mut } = useStore(), q = K.question(g!), a = K.answered(g!), posts = S.feed(g!, 'reads').filter(p => p.tag === 'belajar' || p.tag === 'loker' && !p.job).slice(0, 4)
  return <div className="rs-com"><section className="rs-q"><h4>Pertanyaan hari ini</h4><p>{q.q}</p>{q.options.map((o, i) => <button key={o} disabled={a !== undefined} className={a === undefined ? '' : i === q.right ? 'right' : i === a ? 'wrong' : ''} onClick={() => { let ok = false; mut(x => { ok = K.answer(x, i) }); play(ok ? 'good' : 'warn') }}>{o}</button>)}{a !== undefined && <p className="rs-why"><b>{a === q.right ? 'Tepat.' : 'Belum tepat.'}</b> {q.why} Besok ada pertanyaan baru.</p>}</section>
    <section><h4>Obrolan anggota</h4>{posts.map(p => { const w = S.who(g!, p.by); return <div key={p.id} className="rs-post"><Avatar w={w} s={36} /><p><b>{w.name}</b>{p.text}<small>{S.ago(g!, p.at)}</small></p></div> })}{!posts.length && <p className="soft">Belum ada obrolan baru hari ini.</p>}</section></div>
}
function Certificate() {
  const g = useStore(s => s.g)!, ok = 'cert_ruang' in g.flags, ahli = 'cert_ahli' in g.flags, left = K.core().filter(l => !K.passed(g, l.id)).length, rest = K.lessons().length - K.done(g)
  return ok ? <div className="rs-cert"><small>Sertifikat di dalam game</small><b className="rs-mark">Ruang<br />Sosmed</b><p>Diberikan kepada</p><h3>{g.name}</h3><p>{ahli ? `atas kelulusan seluruh ${K.lessons().length} kelas sebagai Social Media Specialist` : 'atas kelulusan program dasar Social Media'}, dengan nilai rata-rata {K.average(g)}.</p><footer><span>Hari ke-{E.day(g.flags[ahli ? 'cert_ahli' : 'cert_ruang'])}</span><span>Pak Bimo, mentor</span></footer>{!ahli && <p className="rs-next">{rest} kelas lanjutan lagi untuk sertifikat Specialist.</p>}</div> : <div className="empty-state"><Icon n="trophy" size={40} /><h3>{left} kelas lagi menuju sertifikat</h3><p>Lulus berarti nilai praktik minimal 60. Setiap kelas boleh diulang.</p></div>
}
