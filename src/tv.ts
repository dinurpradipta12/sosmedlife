/** The television that is on: what it shows, how far in, and whether somebody is sitting in front of it. */
import { create } from 'zustand'
import * as T from './core/tv'
export interface Tv { /** The layout key of the set, or null when everything is off. */ key: string | null; s: T.Saluran; id: string; at: number; jeda: boolean; habis: boolean }
export const useTv = create<Tv>(() => ({ key: null, s: 'film', id: 'kucing', at: 0, jeda: false, habis: false }))
export const putar = (s: T.Saluran, id: string) => useTv.setState({ s, id, at: 0, jeda: false, habis: false })
export const matikan = () => useTv.setState({ key: null, at: 0, jeda: false, habis: false })
