/** Phones always play in landscape. Held upright, the game is turned on its side, and typing never turns it back: fields use the game's own keyboard.
 *  Small screens also see the whole layout drawn a little smaller, so more of the world fits.
 *  Everything below keeps the rest of the code unaware: events, rectangles and sizes are reported in layout units, as if the screen really were that wide. */
let on = false, k = 1, probe: HTMLElement | null = null
/** Real screen size, measured from a hidden full-screen box: unlike innerWidth it ignores zoom and the system keyboard. */
const SW = () => size()[0], SH = () => size()[1]
/** Installed on an iPhone, the page is told a height that leaves out the status bar even when no bar is shown, which left an empty strip at the bottom. The screen itself knows better. */
function size(): [number, number] {
  let w = probe?.offsetWidth || innerWidth, h = probe?.offsetHeight || innerHeight; const app = (navigator as { standalone?: boolean }).standalone === true
  if (app) { const wide = w > h, a = Math.max(screen.width, screen.height), b = Math.min(screen.width, screen.height), fw = wide ? a : b, fh = wide ? b : a; if (Math.abs(fw - w) < 2 && fh > h && fh - h < 100) h = fh; else if (Math.abs(fh - h) < 2 && fw > w && fw - w < 100) w = fw }
  return [w, h]
}
const subs = new Set<() => void>()
/** Layout height phones are designed for. A shorter screen is scaled to match. */
const TALL = 510
export const isTouch = () => matchMedia('(pointer:coarse)').matches
export const isPhone = () => matchMedia('(pointer:coarse)').matches && Math.min(SW(), SH()) < 600
export const rotated = () => on, scale = () => k
export const vw = () => (on ? SH() : SW()) / k, vh = () => (on ? SW() : SH()) / k
export const onScreen = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
export const isField = (t: EventTarget | null): t is HTMLInputElement | HTMLTextAreaElement => t instanceof HTMLElement && t.matches('input:not([type=range],[type=checkbox],[type=radio]),textarea')
let typeInto: (f: HTMLInputElement | HTMLTextAreaElement) => void = () => {}
export const onType = (f: typeof typeInto) => { typeInto = f }
function layout() {
  const root = document.getElementById('root'); if (!root) return; const html = document.documentElement, phone = isPhone(); on = phone && SW() < SH(); const h = on ? SW() : SH(); k = phone ? Math.max(0.68, Math.min(1, h / TALL)) : 1
  html.classList.toggle('rot', on); html.classList.toggle('phone-size', phone); html.classList.toggle('tall', SH() > (probe?.offsetHeight ?? SH()) || SW() > (probe?.offsetWidth ?? SW())); html.style.setProperty('--k', String(k)); html.style.height = document.body.style.height = `${SH()}px`; const plain = !on && k === 1 && !(navigator as { standalone?: boolean }).standalone
  root.style.width = plain ? '' : `${vw()}px`; root.style.height = plain ? '' : `${vh()}px`; root.style.transform = plain ? '' : on ? `translateX(${SW()}px) rotate(90deg) scale(${k})` : `scale(${k})`; subs.forEach(f => f())
}
export function startRotation() {
  const rect = Element.prototype.getBoundingClientRect, at = document.elementFromPoint.bind(document)
  Element.prototype.getBoundingClientRect = function (this: Element) { const r = rect.call(this); return on ? new DOMRect(r.top / k, (SW() - r.right) / k, r.height / k, r.width / k) : k === 1 ? r : new DOMRect(r.left / k, r.top / k, r.width / k, r.height / k) }
  document.elementFromPoint = (x, y) => (on ? at(SW() - y * k, x * k) : at(x * k, y * k))
  const turn = (e: Event) => { if (!on && k === 1) return; const m = e as MouseEvent, x = (on ? m.clientY : m.clientX) / k, y = (on ? SW() - m.clientX : m.clientY) / k; Object.defineProperty(e, 'clientX', { value: x }); Object.defineProperty(e, 'clientY', { value: y }) }
  for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click', 'dblclick', 'mousedown', 'wheel', 'contextmenu']) addEventListener(t, turn, { capture: true, passive: true })
  // touch screens type on the game's own keyboard: the real field never takes focus, so nothing zooms, pans or pops up over it
  const quiet = (e: Event) => { if (isField(e.target) && isTouch()) { e.target.inputMode = 'none'; e.target.readOnly = true; if (e.type === 'mousedown') { e.preventDefault(); typeInto(e.target) } } }
  addEventListener('pointerdown', quiet, true); addEventListener('mousedown', quiet, true)
  addEventListener('focusin', e => { quiet(e); if (isField(e.target) && isTouch()) { const f = e.target; f.blur(); typeInto(f) } }, true)
  // fixed size: no pinching, no double-tap zoom, no page scrolling
  for (const t of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick']) document.addEventListener(t, e => e.preventDefault(), { passive: false })
  document.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault() }, { passive: false }); addEventListener('wheel', e => { if (e.ctrlKey) e.preventDefault() }, { passive: false, capture: true })
  addEventListener('scroll', () => { if (scrollX || scrollY) scrollTo(0, 0) })
  probe = document.createElement('div'); probe.style.cssText = 'position:fixed;inset:0;visibility:hidden;pointer-events:none;z-index:-1'; document.body.append(probe); new ResizeObserver(() => layout()).observe(probe)
  addEventListener('resize', layout); const settle = () => { for (const t of [0, 120, 400, 1000]) setTimeout(layout, t) }; addEventListener('orientationchange', settle); addEventListener('pageshow', settle); document.addEventListener('visibilitychange', settle); layout()
  // where the browser allows it, go full screen and lock to landscape for real
  const real = () => { removeEventListener('pointerup', real); if (!isPhone() || matchMedia('(display-mode:fullscreen)').matches || !document.fullscreenEnabled || document.fullscreenElement) return; void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape')).catch(() => {}) }
  addEventListener('pointerup', real)
}
