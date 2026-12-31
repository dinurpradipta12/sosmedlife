import { useEffect, useState } from 'react'
import { play } from '../audio'
import S from '../content/sponsor.json'
import { compose, type Kind } from '../iklan/gambar'
import { adIn, adsIn, count, loadPic, SLOTS, useSponsor, type Ad } from '../sponsor'
import { Icon } from './bits'
const host = (l: string) => { try { return new URL(l).hostname.replace(/^www\./, '') } catch { return '' } }
export function Picture({ ad, kind, className = '' }: { ad: Ad | null; kind: Kind; className?: string }) { const [src, setSrc] = useState(''); useEffect(() => { let on = true; void Promise.all([loadPic(ad), document.fonts?.load('600 40px Fredoka').catch(() => null)]).then(([i]) => { if (on) setSrc(compose(kind, i, ad ?? { bg: '#ffd45c', fit: 'pas' }).toDataURL('image/webp', 0.9)) }); return () => { on = false } }, [ad, kind]); return src ? <img className={className} src={src} alt={ad ? `Iklan ${ad.brand}` : 'Pasang iklanmu di sini'} /> : <span className={`${className} ik-wait`} /> }
const go = (ad: Ad | null, link: string) => { count(ad, 'kunjung'); window.open(link, '_blank', 'noopener,noreferrer') }
/** The poster up close. Leaving the game is always the player's own tap, and the button says where it leads. */
export function IklanCard() {
  const slot = useSponsor(s => s.open); useSponsor(s => s.list); const ad = slot ? adIn(slot) : null, kind = SLOTS.find(s => s.id === slot)?.kind, close = () => { play('close'); useSponsor.setState({ open: null }) }
  useEffect(() => { if (!slot) return; count(adIn(slot), 'buka'); const k = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [slot])
  if (!slot || !kind) return null; const link = ad ? ad.link : S.house.link
  return <div className="scrim" onClick={close}><section className={`ik-card ${kind}`} role="dialog" aria-label={ad ? `Iklan ${ad.brand}` : 'Pasang iklan'} onClick={e => e.stopPropagation()}><Picture ad={ad} kind={kind} /><div><span className="ik-tag">{ad ? 'Sponsor' : 'Tempat kosong'}</span><h2>{ad ? ad.brand : 'Pasang iklanmu di sini'}</h2><p>{ad ? ad.text || (ad.handle && `@${ad.handle}`) : `Brand atau usahamu bisa tampil di tempat ini. Hubungi @${S.house.handle} di Instagram.`}</p>{link && <button className="btn main" onClick={() => go(ad, link)}><Icon n="send" size={20} />Buka {host(link)}</button>}<button className="btn" onClick={close}>Kembali main</button>{link && <small>Tautan ini membuka situs di luar game.</small>}</div></section></div>
}
/** One sponsored post, set between ordinary ones and always marked. */
export function SponsorPost({ n, app }: { n: number; app: 'lifagram' | 'reads' }) {
  useSponsor(s => s.list); const l = adsIn('feed'), ad = l.length ? l[n % l.length] : null; useEffect(() => { count(ad, 'lihat') }, [ad?.id]); if (!ad) return null; const letter = ad.brand[0].toUpperCase()
  return <article className={`ph spons ${app}`}><header><span className="sp-av" style={{ background: ad.bg }}>{ad.img ? <img src={`/api/sponsor/img/${ad.img}`} alt="" /> : letter}</span><b className="nm">{ad.handle || ad.brand}<small>Sponsor</small></b></header>{app === 'reads' && <p className="cap">{ad.text}</p>}<div className="frame"><Picture ad={ad} kind="feed" /></div>{app === 'lifagram' && <p className="cap"><b>{ad.handle || ad.brand}</b> {ad.text}</p>}{ad.link && <button className="sp-go" onClick={() => { play('tap'); go(ad, ad.link) }}>Buka {host(ad.link)}<small>Keluar dari game</small></button>}</article>
}
