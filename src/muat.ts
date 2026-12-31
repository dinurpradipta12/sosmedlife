/** Keeps a new release from breaking a game that is already open. Files a release replaces are gone from the server, so everything the game may need later is loaded once, early. */
import { comeBack } from './ui/Update'
import { useStore } from './store'
const parts = [() => import('./render/town/town'), () => import('./render/town/mall'), () => import('./render/town/petshop'), () => import('./render/town/kit'), () => import('./render/town/luar'), () => import('./render/town/kafe'), () => import('./render/town/rs'), () => import('./render/mall'), () => import('./render/yard'), () => import('./render/Mimpi'), () => import('./render/Balap'), () => import('./render/Tangkap'), () => import('./render/Pancing'), () => import('./render/Portraits'), () => import('./render/PrologScene'), () => import('./render/Backdrop'), () => import('./render/TitleScene'), () => import('./ui/Shot'), () => import('./ambience'), () => import('./db')]
let done = false
/** One after another, so it never gets in the way of the scene being drawn. What fails is simply tried again on the next pass. */
export async function siapkan() { if (done) return; done = true; for (const p of parts) try { await p() } catch { done = false } if (!done) setTimeout(() => void siapkan(), 30000) }
/** A piece of the game's own code could not be fetched. */
export const potongan = (m: unknown) => /dynamically imported module|module script failed|error loading dynamically|preload CSS/i.test(String((m as Error)?.message ?? m))
export const jaringan = (m: unknown) => /^(TypeError: )?(Load failed|Failed to fetch|NetworkError when|The network connection was lost|The Internet connection appears)/i.test(String((m as Error)?.message ?? m))
let going = false
/** Save, reload into the new release, and carry on in the same place. False when that was just tried. */
export async function pulih(): Promise<boolean> {
  if (going) return true; going = true; const s = useStore.getState(); if (s.screen === 'game' && s.g) { useStore.setState({ fade: 'Memuat versi terbaru' }); if (await comeBack()) return true; useStore.setState({ fade: null }); going = false; return false }
  try { if (Date.now() - +(sessionStorage.getItem('chunk') ?? 0) < 60000) { going = false; return false } sessionStorage.setItem('chunk', String(Date.now())) } catch { going = false; return false } location.reload(); return true
}
