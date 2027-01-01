import { useEffect, useState } from 'react'
import { play } from '../audio'
import * as E from '../core/engine'
import { mainLama, sudahDitanya, tandai } from '../masukan'
import { busy, useStore } from '../store'
import { Icon, Sheet } from './bits'
import { FormMasukan } from './FormMasukan'
import { comeBack } from './Update'
/** The power button: leave, start the game afresh, or tell the makers something. */
export function Daya() {
  const { open, save, set } = useStore(), [wait, setWait] = useState(''), close = () => open(null)
  const quit = async () => { play('close'); setWait('Menyimpan...'); await save(); set({ screen: 'menu', panel: null, menu: null, g: null }) }
  const again = async () => { play('close'); setWait('Memuat ulang...'); await save(); if (!(await comeBack())) location.reload() }
  const B = ({ i, t, d, run }: { i: string; t: string; d: string; run: () => void }) => <button className="daya-b" disabled={!!wait} onClick={run}><Icon n={i} size={34} /><span><b>{t}</b><small>{d}</small></span></button>
  return <Sheet title="Mau ke mana?" onClose={close} icon="power"><div className="daya"><B i="save" t="Simpan dan keluar" d="Progres disimpan, lalu kembali ke layar judul" run={() => void quit()} /><B i="turn" t="Mulai ulang game" d="Game dimuat ulang, progresmu tetap ada" run={() => void again()} /><B i="star" t="Beri feedback" d="Nilai game ini dan tulis pesan untuk pembuatnya" run={() => { play('open'); open('masukan', 'game') }} /></div><p role="status" className="soft">{wait}</p></Sheet>
}
export function LembarMasukan() {
  const { g, tab, open } = useStore(), popup = tab === 'popup', [done, setDone] = useState(0), close = () => { play('close'); open(null) }
  return <Sheet title={done ? 'Terima kasih!' : popup ? 'Bagaimana pengalaman kamu memainkan game ini?' : 'Beri feedback'} onClose={close} icon={done ? 'heart' : 'star'}>{done ? <div className="stack fm-done"><p className="lead">{done > 3 ? 'Senang banget kamu menikmatinya.' : 'Masukanmu dibaca satu per satu supaya game ini makin enak.'}</p><button className="btn main" autoFocus onClick={close}>Lanjut main</button></div>
    : <FormMasukan key={tab} asal={popup ? 'popup' : 'game'} singkat={popup} level={g?.level} gday={g ? E.day(g.minutes) : 1} name={g?.name} tap={() => play('tap')} sent={n => { tandai(); play('good'); setDone(n) }} lewat={<button type="button" className="btn" onClick={close}>{popup ? 'Lewati' : 'Batal'}</button>} />}</Sheet>
}
/** Asks for a rating exactly once per player, after a good while of playing and only in a quiet moment. */
const AFTER = 12 * 60
export function Tanya() {
  const quiet = useStore(s => !busy(s) && !s.menu && !s.g?.rewards?.length && !s.g?.woes?.ask && !s.g?.woes?.game), asked = useStore(s => !!s.g?.stats.dinilai), [due, setDue] = useState(false)
  useEffect(() => {
    const w = window as unknown as { __stat?: boolean }; if (asked || sudahDitanya() || self !== top || !import.meta.env.PROD || (/^(localhost|127\.)/.test(location.hostname) && !w.__stat)) return
    let last = Date.now(); const touch = () => { last = Date.now() }; addEventListener('pointerdown', touch, true); addEventListener('keydown', touch, true); const t = setInterval(() => { if (!document.hidden && Date.now() - last < 90000) setDue(mainLama(5) >= AFTER) }, 5000)
    return () => { clearInterval(t); removeEventListener('pointerdown', touch, true); removeEventListener('keydown', touch, true) }
  }, [asked])
  useEffect(() => { if (!due || !quiet || asked || sudahDitanya()) return; const t = setTimeout(() => { tandai(); useStore.getState().mut(g => { g.stats.dinilai = 1 }); play('open'); useStore.getState().open('masukan', 'popup') }, 2500); return () => clearTimeout(t) }, [due, quiet, asked])
  return null
}
