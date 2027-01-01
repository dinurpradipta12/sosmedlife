/** Clothes: what can be worn, ready-made outfits, a haircut, and outfits kept for later. */
import { C } from './content'
import * as E from './engine'
import type { Look } from './schema'
export const BAGIAN = [['top', 'Atasan', 'topColor'], ['bottom', 'Bawahan', 'bottomColor'], ['shoes', 'Alas kaki', 'shoesColor'], ['hat', 'Kepala', 'hatColor'], ['bag', 'Tas', 'bagColor'], ['neck', 'Leher', 'neckColor'], ['acc', 'Aksesori', 'accColor']] as const
export type Bagian = (typeof BAGIAN)[number][0]
export const KUNCI = [...BAGIAN.flatMap(([a, , c]) => [a, c]), 'innerColor', 'cuffColor'] as (keyof Look)[]
/** One garment covers the legs as well. */
export const terusan = (top: string) => /pinafore|dress/.test(top)
export const barang = (base: Look['base']) => C.items.filter(i => i.wear && i.price > 0 && (!i.base || i.base === base))
export const itemOf = (base: Look['base'], part: Bagian, value: string) => barang(base).find(i => i.wear!.part === part && i.wear!.value === value)
export const punya = (g: E.GameState, part: Bagian, value: string) => g.wardrobe[part].includes(value)
/** What is on this look that still has to be paid for. */
export function kurang(g: E.GameState, L: Look) { return BAGIAN.filter(([k]) => !(k === 'bottom' && terusan(L.top)) && (L[k] ?? 'none') !== 'none' && !punya(g, k, L[k]!)).map(([k]) => itemOf(g.look.base, k, L[k]!)).filter(i => !!i) }
export interface Setelan { id: string; name: string; note: string; base: Look['base']; look: Partial<Look> }
const s = (id: string, base: Look['base'], name: string, note: string, look: Partial<Look>): Setelan => ({ id, base, name, note, look: { hat: 'none', bag: 'none', neck: 'none', acc: 'none', ...look } })
export const SETELAN: Setelan[] = [
  s('m_kafe', 'masc', 'Anak kafe', 'Santai tapi tetap rapi', { top: 'flannel', topColor: '#c4574a', bottom: 'cuffed', bottomColor: '#4a6078', shoes: 'kicks', shoesColor: '#fbefd9', hat: 'beanie', hatColor: '#3b3436', neck: 'headset', neckColor: '#f0c35a' }),
  s('m_pitch', 'masc', 'Siap pitching', 'Klien langsung yakin', { top: 'blazer', topColor: '#4a6078', innerColor: '#fbefd9', bottom: 'slacks', bottomColor: '#3b3436', shoes: 'loafers', shoesColor: '#7d4f38', bag: 'satchel', bagColor: '#7d4f38' }),
  s('m_batik', 'masc', 'Jumat batik', 'Pakaian wajib akhir pekan kerja', { top: 'batik', topColor: '#c98a4a', bottom: 'slacks', bottomColor: '#5a4636', shoes: 'loafers', shoesColor: '#3b3436' }),
  s('m_pantai', 'masc', 'Ke pantai', 'Tinggal bawa tikar', { top: 'rolled', topColor: '#6fa3ad', bottom: 'knee', bottomColor: '#e9d9c3', shoes: 'sandals', shoesColor: '#7d4f38', hat: 'straw', hatColor: '#e8bf74', bag: 'waistbag', bagColor: '#e9803a' }),
  s('m_lapangan', 'masc', 'Kru lapangan', 'Siap angkut lampu dan tripod', { top: 'jacket', topColor: '#6f9470', innerColor: '#fbefd9', bottom: 'cargo', bottomColor: '#8f8a68', shoes: 'boots', shoesColor: '#7d4f38', hat: 'cap', hatColor: '#e9803a', neck: 'towel', neckColor: '#fbefd9' }),
  s('m_hujan', 'masc', 'Hari hujan', 'Hangat dari leher sampai kaki', { top: 'cardigan', topColor: '#7d6189', innerColor: '#f0c35a', bottom: 'slacks', bottomColor: '#4a6078', shoes: 'boots', shoesColor: '#3b3436', neck: 'scarf', neckColor: '#c4574a' }),
  s('f_kafe', 'femme', 'Anak kafe', 'Santai tapi tetap rapi', { top: 'sweater', topColor: '#e8a3a3', bottom: 'cuffed', bottomColor: '#4a6078', shoes: 'vkicks', shoesColor: '#fbefd9', hat: 'beret', hatColor: '#c4574a', bag: 'daisybag', bagColor: '#7d4f38' }),
  s('f_pitch', 'femme', 'Siap pitching', 'Klien langsung yakin', { top: 'blazer', topColor: '#7d6189', innerColor: '#fbefd9', bottom: 'wide', bottomColor: '#3b3436', shoes: 'loafers', shoesColor: '#3b3436', bag: 'crossbag', bagColor: '#e9d9c3' }),
  s('f_batik', 'femme', 'Jumat batik', 'Pakaian wajib akhir pekan kerja', { top: 'batik', topColor: '#c98a4a', bottom: 'pleat', bottomColor: '#5a4636', shoes: 'maryjane', shoesColor: '#3b3436' }),
  s('f_taman', 'femme', 'Piknik di taman', 'Bunga ketemu bunga', { top: 'dress', topColor: '#fbefd9', shoes: 'maryjane', shoesColor: '#c4574a', hat: 'flower', hatColor: '#f0c35a', bag: 'daisybag', bagColor: '#e9803a' }),
  s('f_kampus', 'femme', 'Kakak tingkat', 'Kelihatan selalu siap presentasi', { top: 'blouse', topColor: '#fbefd9', bottom: 'plaidskirt', bottomColor: '#c08a5a', shoes: 'boots', shoesColor: '#7d4f38', bag: 'backpack', bagColor: '#6f9470' }),
  s('f_hujan', 'femme', 'Hari hujan', 'Hangat dari leher sampai kaki', { top: 'grancardi', topColor: '#6fa3ad', innerColor: '#fbefd9', bottom: 'cargo', bottomColor: '#8f8a68', shoes: 'boots', shoesColor: '#3b3436', neck: 'scarf', neckColor: '#f0c35a' })]
/** Covering the hair leaves no room for a hat or something around the neck. */
export const sopan = (L: Look): Look => (L.hijab ? { ...L, hat: 'none', neck: 'none' } : L)
export const pakaiSetelan = (L: Look, x: Partial<Look>): Look => sopan({ ...L, ...x })
/** Several pieces bought together cost 15% less. */
export const POTONG = 0.15
export const harga = (list: { price: number }[]) => { const n = list.reduce((a, i) => a + i.price, 0); return list.length > 1 ? Math.round((n * (1 - POTONG)) / 1000) * 1000 : n }
export function beli(g: E.GameState, L: Look): 'ok' | 'poor' {
  const list = kurang(g, L), n = harga(list); if (!list.length) return 'ok'; if (g.money < n || !E.ledger(g, `baju:${g.counter++}`, list.length > 1 ? `Belanja ${list.length} pakaian` : list[0]!.name, -n)) return 'poor'
  for (const i of list) { g.owned.push(i!.id); g.wardrobe[i!.wear!.part].push(i!.wear!.value) } g.needs.mood = Math.min(100, g.needs.mood + 4 + list.length); E.update(g); return 'ok'
}
const beda = (a: Look, b: Look) => KUNCI.some(k => (a[k] ?? 'none') !== (b[k] ?? 'none'))
/** Puts on clothes that are owned. A fresh outfit lifts the mood once a day. */
export function pakai(g: E.GameState, L: Look): boolean {
  if (kurang(g, L).length) return false; const was = g.look, next = { ...g.look } as Record<string, unknown>; for (const k of KUNCI) next[k] = L[k]; g.look = next as unknown as Look; const d = `gaya:${E.day(g.minutes)}`
  if (beda(was, g.look) && !g.claimed[d]) { for (const k of Object.keys(g.claimed)) if (k.startsWith('gaya:')) delete g.claimed[k]; g.claimed[d] = true; g.needs.mood = Math.min(100, g.needs.mood + 5); E.toast(g, 'Gaya baru, semangat baru. Suasana hati naik', 'good') } return true
}
export const SLOT = 4
export const simpan = (g: E.GameState, i: number, L: Look) => { if (i < 0 || i >= SLOT || kurang(g, L).length) return; g.gaya ??= []; while (g.gaya.length < SLOT) g.gaya.push(null); g.gaya[i] = { look: Object.fromEntries(KUNCI.map(k => [k, L[k]]).filter(([, v]) => v !== undefined)) as Partial<Look> } }
/** The salon: a cut, a colour, or both. Putting on or taking off a hijab is always free. */
export const SALON = { potong: 35000, warna: 45000 }
export const RAMBUT: Record<Look['base'], string[]> = { masc: ['messy', 'wavydad', 'crop', 'sidepart', 'curls', 'bun', 'quiff', 'buzz', 'bowl'], femme: ['wavybob', 'momwave', 'topbun', 'bob', 'long', 'ponytail', 'curls', 'pigtails', 'braid'] }
export const ongkos = (g: E.GameState, L: Look) => (L.hair !== g.look.hair ? SALON.potong : 0) + (L.hairColor !== g.look.hairColor ? SALON.warna : 0)
export function salon(g: E.GameState, L: Look): 'ok' | 'poor' {
  const n = ongkos(g, L); if (L.hair && !RAMBUT[g.look.base].includes(L.hair) && L.hair !== g.look.hair) return 'poor'; if (n && (g.money < n || !E.ledger(g, `salon:${g.counter++}`, 'Salon Arunika', -n))) return 'poor'
  g.look = sopan({ ...g.look, hair: L.hair, hairColor: L.hairColor, hijab: g.look.base === 'femme' ? L.hijab : undefined, hijabColor: L.hijabColor ?? g.look.hijabColor }); if (n) g.needs.mood = Math.min(100, g.needs.mood + 6); return 'ok'
}
