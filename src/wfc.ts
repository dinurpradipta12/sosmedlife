/** Sitting behind a laptop, seen from your own eyes: at a cafe, or at the desk at home. The cafe rules live in core/wfc. */
import { create } from 'zustand'
import type { Sikap } from './render/meja'
export interface Sesi { place: string; from: number; minum: boolean; sikap: Sikap }
export const useWfc = create<{ sesi: Sesi | null; /** Something is being eaten at the table right now. */ makan: boolean; /** Lying back on a beach chair: own eyes, or seen from outside. */ kursi: 'pov' | 'badan' | null }>(() => ({ sesi: null, kursi: null, makan: false }))
