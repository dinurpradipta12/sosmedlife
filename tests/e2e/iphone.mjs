/** What an installed iPhone does to us: a page height without the status bar, dropped downloads, and graphics taken away in the background. */
import assert from 'node:assert/strict'
import { open } from './lib.mjs'
const { page, close, errors } = await open({ viewport: { width: 896, height: 366 }, screen: { width: 414, height: 896 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2, serviceWorkers: 'block' })
await page.addInitScript(() => { Object.defineProperty(navigator, 'standalone', { value: true }); Object.defineProperty(screen, 'width', { value: 414 }); Object.defineProperty(screen, 'height', { value: 896 }) })
// IndexedDB that never answers, as an installed iPhone app can do on a cold start
await page.addInitScript(() => { const o = IDBFactory.prototype.open; let n = 0; IDBFactory.prototype.open = function (...a) { const r = o.apply(this, a); if (n++ < 2) r.addEventListener = () => {}; return r } })
let cut = 1; await page.route('**/char_femme.glb*', r => cut-- > 0 ? r.abort() : r.continue()); await page.reload()
page.on('console', m => m.type() === 'error' && console.log('  ', m.text().slice(0, 160)));
const live = () => page.waitForSelector('.title-live.on', { timeout: 90000 })
await live(); console.log('unduhan putus lalu pulih: lulus'); const r = await page.evaluate(() => { const b = document.getElementById('root').getClientRects()[0]; return [b.width, b.height].map(Math.round) }); assert.deepEqual(r, [896, 414]); console.log('layar terisi sampai bawah: lulus')
await page.waitForSelector('.title.done'); await page.evaluate(() => { const c = document.querySelector('.title-3d canvas'); (c.getContext('webgl2') ?? c.getContext('webgl')).getExtension('WEBGL_lose_context').loseContext() }); await page.waitForSelector('.title-live:not(.on)', { timeout: 20000, state: 'attached' }); await live(); console.log('grafis diputus lalu pulih: lulus')
await page.evaluate(() => { const s = window.__jp.store.getState(); s.set({ slot: 1, screen: 'create' }) }); await page.waitForSelector('#nm'); await page.evaluate(() => [...document.querySelectorAll('button')].find(b => b.textContent.includes('Mulai cerita')).click()); await page.waitForTimeout(1500)
await page.evaluate(async () => { const s = window.__jp.store.getState(), g = (await window.__jp.fresh()); s.start(g, 1) }); await page.waitForSelector('.hud', { timeout: 90000, state: 'attached' }); await page.waitForTimeout(2000); await Promise.all([page.waitForEvent('load', { timeout: 30000 }), page.evaluate(() => window.__gl.getContext().getExtension('WEBGL_lose_context').loseContext())]); await page.waitForSelector('.hud', { timeout: 90000, state: 'attached' }); console.log('kembali ke tempat yang sama setelah grafis diputus: lulus')
const bad = errors.filter(e => !/ERR_FAILED|Failed to load|char_femme|Context Lost|reading 'precision'/i.test(e)); assert.deepEqual(bad, []); if (process.env.SHOT) await page.screenshot({ path: process.env.SHOT }); await close()
