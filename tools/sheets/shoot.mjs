// node tools/sheets/shoot.mjs [ids] : builds the page and writes PNG sheets to docs/sheets
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { open } from '../../tests/e2e/lib.mjs'
const root = path.resolve(import.meta.dirname, '../..'); execSync('npx vite build --config tools/sheets/vite.config.ts', { cwd: root, stdio: 'ignore' })
const out = path.join(root, 'docs/sheets'); fs.mkdirSync(out, { recursive: true }); const N = { player_f: 'Karakter-1-Pemain-Feminin', player_m: 'Karakter-2-Pemain-Maskulin', raka: 'Karakter-3-Raka', laras: 'Karakter-4-Kak-Laras', bimo: 'Karakter-5-Pak-Bimo', tari: 'Karakter-6-Bu-Tari', kakek: 'Karakter-7-Kakek-Wiryo', nenek: 'Karakter-8-Nenek-Asih', N: 'NPC-0-Semua-Warga', mila: 'NPC-01-Mila', gilang: 'NPC-02-Gilang', sinta: 'NPC-03-Sinta', yusuf: 'NPC-04-Yusuf', arga: 'NPC-05-Arga', nadia: 'NPC-06-Nadia', kevin: 'NPC-07-Kevin', bagas: 'NPC-08-Bagas', ujang: 'NPC-09-Mang-Ujang', joko: 'NPC-10-Pak-Joko', ratna: 'NPC-11-Bu-Ratna', dion: 'NPC-12-Dion', vina: 'NPC-13-Bu-Vina', hendra: 'NPC-14-Koh-Hendra', maya: 'NPC-15-Maya', lilis: 'NPC-16-Bu-Lilis', karel: 'NPC-17-Opa-Karel', A: 'Katalog-1-Tubuh-Rambut-Wajah', B: 'Katalog-2-Pakaian-Sepatu', C: 'Katalog-3-Aksesori' }
const { page, errors, close } = await open({ root: path.join(root, 'dist-sheets'), viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 }); await page.waitForFunction(() => window.__sheet)
for (const id of (process.argv[2] ?? Object.keys(N).join()).split(',')) { await page.evaluate(i => window.__sheet(i), id); await page.waitForTimeout(300); await page.locator('.page').screenshot({ path: `${out}/${N[id]}.png`, timeout: 120000 }); console.log(N[id]) }
console.log(errors); await close()
