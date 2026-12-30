// node tools/city/shoot.mjs [scale] : renders the city to docs/kota
import { execSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { open } from '../../tests/e2e/lib.mjs'
const root = path.resolve(import.meta.dirname, '../..'), s = Number(process.argv[2] ?? 2); execSync('npx vite build --config tools/city/vite.config.ts', { cwd: root, stdio: 'ignore' })
const { page, errors, close, url } = await open({ root: path.join(root, 'dist-city'), viewport: { width: 1920, height: 1080 }, deviceScaleFactor: s }); await page.goto(url + '?s=' + s); await page.waitForFunction(() => window.__done, null, { timeout: 560000 }); console.log(await page.evaluate(() => window.__done))
const out = path.join(root, 'docs/kota'); fs.mkdirSync(out, { recursive: true }); await page.locator('#c').screenshot({ path: `${out}/Kota-Kenanga.png`, timeout: 200000 }); await page.evaluate(() => window.__labels(true)); await page.locator('#c').screenshot({ path: `${out}/Kota-Kenanga-Berlabel.png`, timeout: 200000 }); console.log(errors.slice(0, 5)); await close()
