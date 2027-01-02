import { siapkan } from './muat'
import { useWfc } from './wfc'
import { Kursi, selesaiWfc, Wfc } from './ui/Wfc'
import { Component, lazy, Suspense, useEffect, useState, type ReactNode } from 'react'
import { unlock } from './audio'
import { onProgress } from './render/assets'
import { stage } from './render/stage'
import { denyut, GameCanvas } from './render/GameCanvas'
import { onScreen, vh } from './rotate'
import { C } from './core/content'
import { useStore } from './store'
import { ChallengeView } from './ui/Challenge'
import { Desktop } from './ui/Desktop'
import { Creator } from './ui/Creator'
import { CityMap } from './ui/CityMap'
import { MejaAsuransi, Rs } from './ui/Sehat'
import { ActionMenu, Hud, Talk, Toasts, Trouble as Trouble2 } from './ui/Hud'
import { Menu } from './ui/Menu'
import { Ending, Food, MallShop, Pause } from './ui/Panels'
import { Gaya } from './ui/Gaya'
import { Daya, LembarMasukan, Tanya } from './ui/Daya'
import { Phone } from './ui/Phone'
import { Build } from './ui/Build'
import { Kamera } from './ui/Kamera'
import { Chase } from './ui/Chase'
import { Keys } from './ui/Keys'
import { Update } from './ui/Update'
import { Rewards } from './ui/Rewards'
import { Profile } from './ui/Profile'
import { Prolog } from './ui/Prolog'
import { Adu } from './ui/Adu'
import { isAdu } from './core/adu'
import { isFun } from './core/hiburan'
import { isDream } from './core/mimpi'
import { Mimpi } from './ui/Mimpi'
import { Tidur } from './ui/Tidur'
import { Aksi } from './ui/Aksi'
import { PetFood, PetShop } from './ui/Hewan'
import { IklanCard } from './ui/Iklan'
import { useAcara } from './acara'
import { Sinema } from './ui/Sinema'
import { Pasar } from './ui/Pasar'
import { AcaraHost } from './ui/Acara'
import { Bersama } from './ui/Bersama'
import { Kurir, Shift } from './ui/Sampingan'
import { Capit } from './ui/Capit'
import { tamu as tamuDi } from './core/lahan'
import { useWhens } from './whens'
import { WhensHost } from './ui/Whensapp'
import { Pindahan } from './ui/Kos'
import { AjakTemu, Perjalanan } from './ui/Jalan'
import { KartuPetunjuk } from './ui/Petunjuk'
import { Tangan } from './ui/Lahan'
import { PanelAgensi } from './ui/Agensi'
import { PanelCuaca, PanelGear, PanelTantangan } from './ui/Luar'
import { Belanja, Dapur, Kulkas } from './ui/Dapur'
import { Konsol, Tv } from './ui/Tv'
import { Pulang } from './ui/Pulang'
const Editor = import.meta.env.DEV ? lazy(() => import('./dev/Editor')) : null
class Boundary extends Component<{ children: ReactNode }, { e: Error | null }> { state = { e: null as Error | null }; static getDerivedStateFromError(e: Error) { return { e } } render() { return this.state.e ? <Trouble text={`Ada yang macet: ${this.state.e.message}`} /> : this.props.children } }
const Trouble = ({ text }: { text: string }) => <div className="trouble"><h2>Sebentar, ada kendala</h2><p>{text}</p><button className="btn main" onClick={() => location.reload()}>Muat ulang</button></div>
function Game() {
  const { panel, talk, challenge, fade, g, tidur, pindah, silau } = useStore(), kafe = useWfc(s => !!s.sesi), kursi = useWfc(s => s.kursi), hpPov = useStore(s => !!s.settings.hpPov), whens = useStore(s => !!s.settings.whensOk), teman = useWhens(w => (w.state === 'on' && Object.keys(w.friends).length ? w.me : '')), tutup = useStore(s => !!s.settings.lahanTutup), tuan = g ? tamuDi(g)?.code ?? (tutup ? '' : teman) : '', langit = useAcara(s => s.langit), [ready, setReady] = useState(false), [p, setP] = useState(0)
  useEffect(() => { if (kafe && panel !== 'computer') selesaiWfc() }, [kafe, panel])
  useEffect(() => onProgress(setP), []); useEffect(() => { const t0 = Date.now(), i = setInterval(() => { if (stage?.ready && (denyut.n > 1 || Date.now() - t0 > 12000)) { setReady(true); setTimeout(() => void siapkan(), 1500); clearInterval(i) } }, 100); return () => clearInterval(i) }, [])
  useEffect(() => { if (g && 'slice_complete' in g.flags && !g.seen.includes('ending') && !panel && !talk && !challenge) { useStore.getState().mut(x => { x.seen.push('ending') }); useStore.getState().open('end') } }, [g, panel, talk, challenge])
  useEffect(() => { if (g?.over && !talk && !challenge) { void useStore.getState().save(); useStore.setState({ screen: 'pulang', panel: null, menu: null, reward: null }) } }, [g, talk, challenge])
  return <><GameCanvas />{!ready && <div className="loading"><Chase /><span className="bar"><i style={{ width: `${Math.max(6, p * 100)}%` }} /></span></div>}{ready && <>{tidur ? <Tidur /> : pindah ? <Pindahan /> : langit || panel === 'sinema' || panel === 'tv' || (panel === 'phone' && hpPov) || (kursi === 'pov' && !panel) ? null : <Hud />}{kursi && !panel && !talk && !tidur && <Kursi />}<Perjalanan /><KartuPetunjuk />{!panel && !talk && !challenge && !fade && !tidur && !pindah && !useStore.getState().jalan && !useStore.getState().kartu && <><AjakTemu />{(g?.place === 'lahan' || g?.place === 'room') && !langit && <Tangan key={g.place} />}</>}<AcaraHost /><WhensHost /><Kurir />{g && (g.place === 'bersama' || (whens && g.place in C.environments && g.place !== 'room' && g.place !== 'kantorku' && (g.place !== 'lahan' || tuan))) && <Bersama key={g.place + (g.place === 'lahan' ? tuan : '')} place={g.place} tuan={tuan} />}<IklanCard /><div className={`silau ${silau ? 'on' : ''}`} aria-hidden="true" /><ActionMenu />{talk && <Talk />}{panel === 'phone' && <Phone />}{panel === 'computer' && !challenge && (kafe ? <Wfc /> : <Desktop />)}{(panel === 'food' || panel === 'warung' || panel === 'cafe' || panel === 'pujasera' || panel === 'pantai' || panel === 'apotek') && <Food where={panel} />}{(panel === 'wardrobe' || panel === 'gaya') && <Gaya />}{panel === 'kamera' && <Kamera />}{panel === 'decor' && <Build />}{panel === 'peta' && <CityMap />}{panel === 'toko' && <MallShop />}{panel === 'sinema' && <Sinema />}{panel === 'tv' && <Tv />}{panel === 'dapur' && <Dapur />}{panel === 'agensi' && <PanelAgensi key={useStore.getState().tab} buka={useStore.getState().tab} />}{panel === 'cuaca' && <PanelCuaca />}{panel === 'gear' && <PanelGear toko={useStore.getState().tab === 'toko'} />}{panel === 'tantangan' && <PanelTantangan />}{panel === 'kulkas' && <Kulkas />}{panel === 'belanja' && <Belanja key={useStore.getState().tab} id={useStore.getState().tab} />}{panel === 'konsol' && <Konsol />}{panel === 'wadai' && <Pasar id={useStore.getState().tab} />}{panel === 'rs' && <Rs />}{panel === 'loket' && <MejaAsuransi />}{panel === 'petshop' && <PetShop />}{panel === 'pakan' && <PetFood />}{panel === 'pause' && <Pause />}{panel === 'daya' && <Daya />}{panel === 'masukan' && <LembarMasukan />}<Tanya />{panel === 'profil' && <Profile />}{panel === 'end' && <Ending />}{challenge && (challenge.id === 'capit' ? <Capit /> : challenge.id.startsWith('shift_') ? <Shift key={challenge.id} /> : isDream(challenge.id) ? <Mimpi key={challenge.id} /> : isFun(challenge.id) ? <Aksi key={challenge.id} /> : isAdu(challenge.id) ? <Adu key={challenge.id} /> : <ChallengeView key={challenge.id} />)}<Toasts /><Rewards /><Trouble2 /></>}<div className={`fade ${fade ? 'on' : ''}`} aria-hidden={!fade}><p>{fade}</p></div></>
}
export default function App() {
  const { screen, settings, error } = useStore(), [ed, setEd] = useState(location.hash === '#editor')
  useEffect(() => { const h = () => setEd(location.hash === '#editor'); addEventListener('hashchange', h); addEventListener('pointerdown', unlock); return () => { removeEventListener('hashchange', h); removeEventListener('pointerdown', unlock) } }, [])
  useEffect(() => { const r = document.documentElement; const size = () => { const h = vh(); r.style.fontSize = `${16 * settings.textScale * (h < 400 ? 0.82 : h < 540 ? 0.9 : h < 600 ? 0.94 : 1)}px` }; size(); r.dataset.motion = settings.reduceMotion ? 'less' : ''; r.dataset.contrast = settings.contrast ? 'high' : ''; return onScreen(size) }, [settings])
  if (ed && Editor) return <Suspense><Editor /></Suspense>
  return <Boundary>{error && <Trouble text={error} />}{screen === 'menu' ? <Menu /> : screen === 'create' ? <Creator /> : screen === 'prolog' ? <Prolog />  : screen === 'pulang' ? <Pulang /> : <Game />}<Keys /><Update /></Boundary>
}
