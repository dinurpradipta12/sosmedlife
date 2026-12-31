import { expect, it } from 'vitest'
// @ts-expect-error js
import { CADANGAN, shapeAcara, tampak } from '../worker/acara.js'
it('acara cadangan sah', () => { const x = shapeAcara(CADANGAN[0]); expect(typeof x, String(x)).toBe('object'); expect(tampak(CADANGAN, Date.parse('2026-12-31T23:40:00+08:00')).length).toBe(1); expect(tampak(CADANGAN, Date.parse('2027-01-02T00:00:00+08:00')).length).toBe(0) })
