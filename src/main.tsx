import { stage } from './render/stage'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/nunito'
import '@fontsource/fredoka/500.css'
import '@fontsource/fredoka/600.css'
import './style.css'
import App from './App'
import { useStore } from './store'
import { listenInstall } from './ui/Install'
import { startRotation } from './rotate'
startRotation()
listenInstall()
createRoot(document.getElementById('root')!).render(<App />)
if ('serviceWorker' in navigator && import.meta.env.PROD && self === top) navigator.serviceWorker.register('./sw.js').catch(() => { /* offline play is a bonus */ })
;(window as unknown as { __jp: unknown }).__jp = { store: useStore, stage: () => stage }
