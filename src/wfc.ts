/** A work session at a cafe as the interface sees it. The rules live in core/wfc. */
import { create } from 'zustand'
import type { Sikap } from './render/meja'
export interface Sesi { place: string; from: number; minum: boolean; sikap: Sikap }
export const useWfc = create<{ sesi: Sesi | null; hasil: string | null }>(() => ({ sesi: null, hasil: null }))
