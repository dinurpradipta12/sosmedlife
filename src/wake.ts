/** Keeps the screen on while the game is open and in view. The phone drops the lock whenever the game is hidden, so it is asked for again on return. */
import { useStore } from './store'
type Lock = { release: () => Promise<void>; addEventListener: (e: 'release', f: () => void) => void }
const api = () => (navigator as unknown as { wakeLock?: { request: (t: 'screen') => Promise<Lock> } }).wakeLock
let lock: Lock | null = null, asking = false
export const canStay = () => !!api()
const wanted = () => useStore.getState().settings.awake !== false
async function hold() {
  if (!wanted() || lock || asking || document.hidden || !api()) return; asking = true
  try { const l = await api()!.request('screen'); lock = l; l.addEventListener('release', () => { if (lock === l) lock = null }); if (!wanted()) { lock = null; await l.release() } } catch { /* low battery or not allowed here: tried again on the next tap */ } finally { asking = false }
}
export function startWake() {
  void hold(); document.addEventListener('visibilitychange', () => { if (!document.hidden) void hold() }); addEventListener('pointerdown', () => void hold(), { passive: true, capture: true }); addEventListener('focus', () => void hold())
  useStore.subscribe((s, p) => { if (s.settings.awake === p.settings.awake) return; if (wanted()) void hold(); else { const l = lock; lock = null; void l?.release() } })
}
