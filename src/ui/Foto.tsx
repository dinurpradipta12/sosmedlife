/** Pictures for the practice screens, rendered from the game's own models by tools/foto. */
import type { ReactNode } from 'react'
import { useStore } from '../store'
import { Icon } from './bits'
export const Foto = ({ id, alt = '', className = '' }: { id?: string; alt?: string; className?: string }) => (id ? <img className={`foto ${className}`} src={`${import.meta.env.BASE_URL}foto/${id}.webp`} alt={alt} draggable={false} decoding="async" /> : null)
const INK = ['#e07f45', '#5f8f6b', '#7a5c93', '#c25f6e', '#3f7f96'], tone = (n: string) => INK[[...n].reduce((a, c) => a + c.charCodeAt(0), 0) % INK.length]
/** A round brand mark: initials on the brand's colour. */
export const Mark = ({ n, className = '' }: { n: string; className?: string }) => <i className={`merek ${className}`} style={{ background: tone(n) }} aria-hidden="true">{n.split(' ').map(w => w[0]).join('').slice(0, 2)}</i>
/** The post as followers will see it: brand, place, picture, actions, caption. */
export function Pratinjau({ brand, pic, text }: { brand?: string; pic?: string; text: string }): ReactNode {
  const g = useStore(s => s.g)!, me = brand === 'kamu', name = me ? g.name : brand ?? 'Akun klien', handle = me ? g.handle : name.toLowerCase().replace(/[^a-z0-9]+/g, '.')
  return <div className="feed-mock lini"><div className="mock-head"><Mark n={name} /><span><b>{handle}</b><small>Kota Bahari</small></span><em aria-hidden="true">...</em></div><Foto id={pic} className="lini-pic" alt="Foto unggahan" /><div className="lini-act" aria-hidden="true"><Icon n="heart" size={24} /><Icon n="chat" size={24} /><Icon n="send" size={24} /><span /><Icon n="save" size={24} /></div><p className="lini-cap">{text ? <><b>{handle}</b> {text}</> : <span className="soft">Captionmu muncul di sini.</span>}</p></div>
}
