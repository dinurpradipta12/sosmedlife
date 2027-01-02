import { play } from '../audio'
import { C } from '../core/content'
import * as E from '../core/engine'
import * as S from '../core/social'
import { useStore } from '../store'
import { Bar, Icon, Sheet } from './bits'
import { NEEDS } from './Hud'
import { Avatar } from './Shot'
const TIP: Record<string, string> = { energy: 'Tidur atau rebahan di kasur.', hunger: 'Masak di dapur, atau jajan di kafe dan toko Raka.', mood: 'Jalan-jalan, elus Oyen, atau rapikan kamar.', social: 'Mengobrol dengan tetangga atau balas komentar.' }
const SK: Record<string, string> = { riset: 'search', strategi: 'map', menulis: 'task', desain: 'folio', analitik: 'career', komunikasi: 'chat' }
/** Everything about the player in one place: level, needs, skills and badges. */
export function Profile() {
  const g = useStore(s => s.g)!, open = useStore(s => s.open), cap = g.level >= E.levelCap(g), pts = E.perkPoints(g)
  return <Sheet title="Profilmu" icon="user" wide onClose={() => { play('close'); open(null) }}><div className="pf"><section className="pf-top"><Avatar w={S.who(g, 'me')} s={96} /><div><h3>{g.name}</h3><p>{E.title(g)}, Bab {g.chapter}</p><div className="pf-lv"><b>Level {g.level}</b><Bar v={cap ? 100 : (g.xp / E.xpFor(g.level)) * 100} /></div><p className="soft">{cap ? 'Batas level bab ini. Lanjutkan cerita untuk naik lagi.' : `${Math.ceil(E.xpFor(g.level) - g.xp)} XP lagi ke level ${g.level + 1}.`}{pts > 0 && ` ${pts} poin keahlian bisa dipakai lewat laptop.`}</p></div><dl><div><dt>Reputasi</dt><dd>{g.reputation}</dd></div><div><dt>Karya</dt><dd>{g.portfolio.length}</dd></div></dl></section>
    <section><h4>Kondisi</h4><ul className="pf-needs">{NEEDS.map(([k, n]) => { const v = Math.round(g.needs[k]); return <li key={k} className={`nd ${k} ${v < 25 ? 'low' : ''}`}><Icon n={k} size={30} /><div><b>{n}<em>{k === 'energy' ? `${Math.round(E.tenaga(g))} dari ${E.maksEnergi(g)}` : v}</em></b><span className="nb"><i style={{ width: `${Math.max(3, v)}%` }} /></span>{v < 60 ? <small>{TIP[k]}</small> : k === 'energy' && <small>Tiap naik level, energi maksimalmu bertambah 6</small>}</div></li> })}</ul></section>
    <section><h4>Keahlian</h4><ul className="pf-sk">{C.skills.skills.map(s => { const lv = E.skillLevel(g, s.id), a = E.skillNeed(lv), b = E.skillNeed(lv + 1); return <li key={s.id}><Icon n={SK[s.id]} size={26} /><div><b>{s.name}<em>Level {lv}</em></b><Bar v={((g.skills[s.id] - a) / (b - a)) * 100} /></div></li> })}</ul></section>
    <section><h4>Pencapaian</h4><ul className="pf-ach">{E.ACHIEVEMENTS.map(a => { const ok = g.achievements.includes(a.id); return <li key={a.id} className={ok ? 'got' : ''}><Icon n={ok ? 'trophy' : 'lock'} size={30} />{a.name}</li> })}</ul></section></div></Sheet>
}
