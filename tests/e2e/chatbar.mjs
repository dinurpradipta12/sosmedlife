/** The chat bar never touches the clock box or the buttons on the right, at any weather and screen size. */
import assert from 'node:assert/strict'
import { open } from './lib.mjs'
const d = await open({ viewport: { width: 896, height: 414 }, serviceWorkers: 'block' }), p = d.page; await p.waitForSelector('.title.done', { timeout: 90000 })
await p.evaluate(async () => { const g = await window.__jp.fresh(); g.seen.push('intro'); g.place = 'kota'; g.minutes = 1440 * 50 + 620; g.weather = 'lebat'; const s = window.__jp.store.getState(); s.start(g, 1); s.setSettings({ ruangOk: true, whensOk: true }) }); await p.waitForSelector('.clock', { timeout: 90000 })
const online = () => p.evaluate(async () => { const N = await window.__jp.net(), s = window.__jp.store; s.setState({ reward: null }); N.useRoom.setState({ state: 'on', people: { a: { id: 'a', name: 'Nara', look: s.getState().g.look, x: 0, z: 3, r: 0, a: '' } } }) })
for (const [width, height] of [[896, 414], [844, 390], [740, 360], [667, 375], [1024, 768], [1280, 760]]) {
  await p.setViewportSize({ width, height }); await p.waitForTimeout(700); for (let i = 0; i < 20; i++) { await online(); await p.waitForTimeout(300); if (await p.locator('.chatbar').count()) break }
  await online(); await p.waitForTimeout(700); await online()
  const r = await p.evaluate(() => Object.fromEntries(['.clock', '.chatbar', '.cam-btn', '.phone-btn'].map(c => { const b = document.querySelector(c).getBoundingClientRect(); return [c, [b.left, b.top, b.right, b.bottom].map(Math.round)] })))
  if (process.env.SHOT) await p.screenshot({ path: `${process.env.SHOT}${width}.png` })
  const c = r['.chatbar']; for (const k of ['.clock', '.cam-btn', '.phone-btn']) { const o = r[k]; assert.ok(c[2] <= o[0] || c[0] >= o[2] || c[3] <= o[1] || c[1] >= o[3], `${width}x${height} ${k} ${JSON.stringify(r)}`) }
  assert.ok(c[2] - c[0] >= 190); console.log('ok   ', width, height, JSON.stringify(r))
}
await d.close()
