/** Every cafe you can work from: which sponsor slot it carries, its own name, the part of town it belongs to, and what its table looks like. Plain data, so any file may import it. */
export interface Kafe { slot: string; own: string; area: string; meja: string; lap: 'gang' | 'kota' | 'taman' | 'pantai' }
export const KAFE: Record<string, Kafe> = {
  cafe: { slot: 'kafe', own: 'Kopi Tepi Gang', area: 'gang', meja: '#c98f5c', lap: 'gang' },
  kafe_kota: { slot: 'kafe_kota', own: 'Loteng Kerja', area: 'kota', meja: '#9a6b4a', lap: 'kota' },
  kafe_taman: { slot: 'kafe_taman', own: 'Kopi Rimbun', area: 'taman', meja: '#d9b07c', lap: 'taman' },
  kafe_pantai: { slot: 'kafe_pantai', own: 'Kopi Ujung Ombak', area: 'pantai', meja: '#e2c193', lap: 'pantai' }
}
export const isKafe = (place: string) => place in KAFE
