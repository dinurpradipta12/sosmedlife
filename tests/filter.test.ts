import { describe, expect, it } from 'vitest'
// @ts-expect-error plain JS shared with the worker
import { refuse } from '../worker/filter.js'
describe('saringan chat', () => {
  it('membiarkan obrolan biasa', () => { for (const s of ['Halo, baru pindah ya?', 'kamu di kamar nomor 12?', 'ketemu jam 19.30 di kafe', 'Anjingku namanya Bolu', 'dapat Rp250.000 dari klien', 'santai aja, besok libur', 'aku suka sekali konten kamu', 'level 15 akhirnya!', 'wkwkwk mantap', 'Analisis kontennya bagus', 'a b c d']) expect(refuse(s), s).toBeNull() })
  it('menahan kata kasar walau disamarkan', () => { for (const s of ['goblok', 'G0BL0K lu', 'gobloook', 'g o b l o k', 't.o.l.o.l', 'dasar kont0l', 'fuuuck you', 'bangsatnya']) expect(refuse(s), s).toBe('kasar') })
  it('menahan link dan data pribadi', () => { for (const s of ['cek https://x.co', 'buka bit.ly', 'www.situs', 'wa aku 0812 3456 7890', '08123456789', 'nama@contoh.id', 'follow @akunku']) expect(refuse(s), s).toBe('pribadi') })
})
