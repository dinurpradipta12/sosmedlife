/** Photographs every boarding room straight from the built game: npm run build, then node tools/foto/kos.mjs */
import { execSync } from 'node:child_process'
import { open } from '../../tests/e2e/lib.mjs'
const { page, close } = await open({ viewport: { width: 1000, height: 625 }, serviceWorkers: 'block' })
await page.waitForSelector('.title.done', { timeout: 90000 }); await page.mouse.click(400, 200)
await page.evaluate(async () => { const g = await window.__jp.fresh(); g.seen.push('intro'); g.minutes = 640; window.__jp.store.getState().start(g, 1); window.__jp.store.setState({ speed: 0 }) }); await page.waitForSelector('.phone-btn', { timeout: 60000 }); await page.addStyleTag({ content: '.hud,.toasts,.rw-scrim{display:none!important}' })
for (const id of ['melati', 'kenanga', 'anggrek', 'cempaka', 'dahlia']) {
  await page.evaluate(async id => { const R = await window.__jp.room(); window.__jp.store.getState().mut(g => { g.kos.id = id; R.arrange(g, false) }) }, id); await page.waitForTimeout(2500)
  await page.evaluate(() => { const s = window.__jp.stage(); s.player.c.group.visible = false; s.marker.visible = false; s.markers = () => {}; s.cam.tDist *= 0.97 }); await page.waitForTimeout(900); const f = `/tmp/kos_${id}.png`; await page.screenshot({ path: f }); execSync(`python3 -c "from PIL import Image; Image.open('${f}').convert('RGB').resize((640,400),Image.LANCZOS).save('public/foto/kos_${id}.webp',quality=82)"`)
}
await close()
