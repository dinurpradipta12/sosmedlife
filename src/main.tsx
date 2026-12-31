import { stage } from './render/stage'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/nunito'
import '@fontsource/fredoka/500.css'
import '@fontsource/fredoka/600.css'
import './style.css'
import App from './App'
import { useStore } from './store'
import { guard } from './core/segel'
import { listenInstall } from './ui/Install'
import { startCloud } from './cloud'
import { beginSponsors } from './iklan/misi'
import { startAcara } from './acara'
import { startStat } from './stat'
import { startWake } from './wake'
import { startRotation } from './rotate'
// a release can replace files while the game is open: fetch the new page once instead of failing
addEventListener('vite:preloadError', () => { try { const t = +(sessionStorage.getItem('chunk') ?? 0); if (Date.now() - t < 60000) return; sessionStorage.setItem('chunk', String(Date.now())) } catch { return } location.reload() })
startRotation()
listenInstall()
void startCloud()
startStat()
beginSponsors()
startAcara()
startWake()
createRoot(document.getElementById('root')!).render(<App />)
if ('serviceWorker' in navigator && import.meta.env.PROD && self === top) navigator.serviceWorker.register('./sw.js').catch(() => { /* offline play is a bonus */ })
// test handles exist only on a developer's own machine, never on the live site
const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname); guard(!local)
if (local) (window as unknown as { __jp: unknown }).__jp = { guard, act: (id: string) => import('./ui/interactions').then(m => m.interact(stage!.spot(id), innerWidth / 2, innerHeight / 2)), whens: () => import('./whens'), kurir: () => import('./kurir'), sponsor: () => import('./sponsor'), acara: () => import('./acara'), store: useStore, laptop: () => import('./ui/interactions').then(m => m.openComputer()), stage: () => stage, audio: () => import('./audio'), room: () => import('./core/room'), net: () => import('./net'), fresh: () => import('./core/engine').then(E => E.newGame({ name: 'Tes', handle: 'tes', look: E.DEFAULT_LOOK })) }
