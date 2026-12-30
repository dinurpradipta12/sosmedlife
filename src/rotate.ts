/** Phones always play in landscape. Held upright, the game is turned on its side, and typing never turns it back: fields use the game's own keyboard.
 *  Small screens also see the whole layout drawn a little smaller, so more of the world fits.
 *  Everything below keeps the rest of the code unaware: events, rectangles and sizes are reported in layout units, as if the screen really were that wide. */
let on = false, k = 1
const subs = new Set<() => void>()
/** Layout height phones are designed for. A shorter screen is scaled to match. */
const TALL = 510
export const isPhone = () => matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) < 600
export const rotated = () => on, scale = () => k
export const vw = () => (on ? innerHeight : innerWidth) / k, vh = () => (on ? innerWidth : innerHeight) / k
export const onScreen = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const isField = (t: EventTarget | null): t is HTMLInputElement | HTMLTextAreaElement => t instanceof HTMLElement && t.matches('input:not([type=range],[type=checkbox],[type=radio]),textarea')
function layout() {
  const root = document.getElementById('root'); if (!root) return; const html = document.documentElement, phone = isPhone(); on = phone && innerWidth < innerHeight; const h = on ? innerWidth : innerHeight; k = phone ? Math.max(0.68, Math.min(1, h / TALL)) : 1
  html.classList.toggle('rot', on); html.classList.toggle('phone-size', phone); html.style.setProperty('--k', String(k)); const plain = !on && k === 1
  root.style.width = plain ? '' : `${vw()}px`; root.style.height = plain ? '' : `${vh()}px`; root.style.transform = plain ? '' : on ? `translateX(${innerWidth}px) rotate(90deg) scale(${k})` : `scale(${k})`; subs.forEach(f => f())
}
export function startRotation() {
  const rect = Element.prototype.getBoundingClientRect, at = document.elementFromPoint.bind(document)
  Element.prototype.getBoundingClientRect = function (this: Element) { const r = rect.call(this); return on ? new DOMRect(r.top / k, (innerWidth - r.right) / k, r.height / k, r.width / k) : k === 1 ? r : new DOMRect(r.left / k, r.top / k, r.width / k, r.height / k) }
  document.elementFromPoint = (x, y) => (on ? at(innerWidth - y * k, x * k) : at(x * k, y * k))
  const turn = (e: Event) => { if (!on && k === 1) return; const m = e as MouseEvent, x = (on ? m.clientY : m.clientX) / k, y = (on ? innerWidth - m.clientX : m.clientY) / k; Object.defineProperty(e, 'clientX', { value: x }); Object.defineProperty(e, 'clientY', { value: y }) }
  for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click', 'dblclick', 'wheel', 'contextmenu']) addEventListener(t, turn, { capture: true, passive: true })
  // the system keyboard would force the phone upright, so fields never ask for it
  const quiet = (e: Event) => { if (isField(e.target) && isPhone()) { e.target.inputMode = 'none'; e.target.readOnly = true } }
  addEventListener('pointerdown', quiet, true); addEventListener('touchstart', quiet, { capture: true, passive: true }); addEventListener('focusin', quiet, true)
  addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 120)); layout()
  // where the browser allows it, go full screen and lock to landscape for real
  const real = () => { removeEventListener('pointerup', real); if (!isPhone() || matchMedia('(display-mode:fullscreen)').matches || !document.fullscreenEnabled || document.fullscreenElement) return; void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape')).catch(() => {}) }
  addEventListener('pointerup', real)
}
