import { useEffect, useRef } from 'react'
import { BABAK, DH, DW, gambarDrama } from './drama'
/** An episode of a serial on Nyetok, drawn while it plays. A still one shows its first scene. */
export function Drama({ id, ep, alt, className = '', still = false }: { id: string; ep: number; alt: string; className?: string; still?: boolean }) {
  const r = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const el = r.current!, c = el.getContext('2d')!, k = el.width / DW; c.setTransform(k, 0, 0, k, 0, 0); if (still) { void document.fonts.ready.then(() => gambarDrama(c, id, ep, BABAK * 0.5)); return }
    let f = 0, t = 0, last = performance.now(), mark = 0; const go = (now: number) => { f = requestAnimationFrame(go); if (document.hidden || !el.offsetParent) { last = now; return } t += Math.max(0, Math.min(0.1, (now - last) / 1000)); last = now; if (now - mark < 30) return; mark = now; gambarDrama(c, id, ep, t) }
    f = requestAnimationFrame(go); return () => cancelAnimationFrame(f)
  }, [id, ep, still])
  const s = still ? 1 : 2; return <canvas ref={r} className={`drama ${className}`} width={DW * s} height={DH * s} role="img" aria-label={`Drama: ${alt}`} />
}
