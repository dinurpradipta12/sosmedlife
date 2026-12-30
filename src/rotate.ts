/** Phones held upright see the game turned on its side, so it always plays in landscape without touching the phone's settings.
 *  Everything below keeps the rest of the code unaware: events, rectangles and sizes are reported as if the screen really were wide. */
let on = false, typing = false, back: ReturnType<typeof setTimeout> | undefined
const subs = new Set<() => void>(), isPhone = () => matchMedia('(pointer:coarse)').matches && Math.min(innerWidth, innerHeight) < 600
export const rotated = () => on
export const vw = () => (on ? innerHeight : innerWidth), vh = () => (on ? innerWidth : innerHeight)
export const onScreen = (f: () => void) => { subs.add(f); return () => { subs.delete(f) } }
const isField = (t: EventTarget | null) => t instanceof HTMLElement && t.matches('input:not([type=range],[type=checkbox],[type=radio]),textarea')
function layout() {
  const root = document.getElementById('root'); if (!root) return; const html = document.documentElement; if (!typing) on = isPhone() && innerWidth < innerHeight; else on = false
  html.classList.toggle('rot', on); html.classList.toggle('phone-size', isPhone()); root.style.width = on ? `${innerHeight}px` : ''; root.style.height = on ? `${innerWidth}px` : ''; root.style.transform = on ? `translateX(${innerWidth}px) rotate(90deg)` : ''; subs.forEach(f => f())
}
export function startRotation() {
  const rect = Element.prototype.getBoundingClientRect, at = document.elementFromPoint.bind(document)
  Element.prototype.getBoundingClientRect = function (this: Element) { const r = rect.call(this); return on ? new DOMRect(r.top, innerWidth - r.right, r.height, r.width) : r }
  document.elementFromPoint = (x, y) => (on ? at(innerWidth - y, x) : at(x, y))
  const turn = (e: Event) => { if (!on) return; const m = e as MouseEvent, x = m.clientY, y = innerWidth - m.clientX; Object.defineProperty(e, 'clientX', { value: x }); Object.defineProperty(e, 'clientY', { value: y }) }
  for (const t of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'click', 'dblclick', 'wheel', 'contextmenu']) addEventListener(t, turn, { capture: true, passive: true })
  // a keyboard needs the phone upright: typing turns the page back, and leaving the field turns it again
  addEventListener('focusin', e => { if (!isField(e.target) || !isPhone()) return; clearTimeout(back); if (on) { typing = true; layout(); setTimeout(() => (e.target as HTMLElement).scrollIntoView({ block: 'center' }), 250) } })
  addEventListener('focusout', e => { if (!isField(e.target) || !typing) return; clearTimeout(back); back = setTimeout(() => { typing = false; layout() }, 450) })
  addEventListener('resize', layout); addEventListener('orientationchange', () => setTimeout(layout, 120)); layout()
  // where the browser allows it, go full screen and lock to landscape for real
  const real = () => { removeEventListener('pointerup', real); if (!isPhone() || !document.fullscreenEnabled || document.fullscreenElement) return; void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => (screen.orientation as unknown as { lock?: (o: string) => Promise<void> }).lock?.('landscape')).catch(() => {}) }
  addEventListener('pointerup', real)
}
