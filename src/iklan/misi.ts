/** Turns a sponsor's request into a photo mission. What it pays is fixed by the game, never by the sponsor. */
import S from '../content/sponsor.json'
import { guests, type Brief } from '../core/kamera'
import { KAFE } from '../core/kafe'
import { nameCafe } from '../core/nama'
import { adIn, adsIn, SLOTS, startSponsor, useSponsor } from '../sponsor'
const list = (): Brief[] => adsIn('klien').flatMap((a): Brief[] => {
  const m = S.missions.find(x => x.id === a.mission) ?? S.missions[0], own = m.place ? null : SLOTS.find(s => (s.kind === 'poster' || s.kind === 'baliho') && adIn(s.id)?.brand.toLowerCase() === a.brand.toLowerCase()), f = m.place ? m : own ? null : S.missions.find(x => x.id === 'alun')!
  return [{ id: 'sp_' + a.id, by: 'mitra', title: `Misi ${a.brand}`, ask: a.text, kind: 'foto', place: f ? f.place! : own!.place!, subject: f ? f.subject! : 'spot:iklan_' + own!.id, pay: S.pay, caption: `Kerja bareng ${a.brand}.`, ...(f && 'me' in f && f.me ? { me: true } : {}) }]
})
export function beginSponsors() { guests.list = list; const name = () => { for (const [p, k] of Object.entries(KAFE)) { const a = adIn(k.slot); nameCafe(a?.rename ? a.brand : null, p) } }; useSponsor.subscribe(name); name(); startSponsor() }
