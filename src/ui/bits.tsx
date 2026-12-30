import { useEffect, useRef, type ReactNode } from 'react'
import { Icon } from './icons'
export { Icon }
export const Stars = ({ n }: { n: number }) => <span className="stars" role="img" aria-label={`${n} dari 5 bintang`}>{[1, 2, 3, 4, 5].map(i => <Icon key={i} n="star" size={18} fill={i <= n} />)}</span>
export function Sheet({ title, onClose, children, wide, className = '', icon }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean; className?: string; icon?: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { const prev = document.activeElement as HTMLElement | null; ref.current?.focus(); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); onClose() } }; addEventListener('keydown', k); return () => { removeEventListener('keydown', k); prev?.focus?.() } }, []) // eslint-disable-line
  return <div className="scrim" onPointerDown={e => { if (e.target === e.currentTarget) onClose() }}><div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={`sheet ${wide ? 'wide' : ''} ${className}`}><header className="sheet-head">{icon && <Icon n={icon} />}<h2>{title}</h2><button className="round" onClick={onClose} aria-label="Tutup"><Icon n="close" /></button></header><div className="sheet-body">{children}</div></div></div>
}
export const Bar = ({ v, tone }: { v: number; tone?: string }) => <span className={`bar ${tone ?? ''}`}><i style={{ width: `${Math.max(3, Math.min(100, v))}%` }} /></span>
