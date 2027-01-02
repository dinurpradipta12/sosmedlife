import { execSync } from 'node:child_process'
import { createRequire } from 'node:module'
import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
const require = createRequire(import.meta.url)
let pw; try { pw = require('playwright') } catch { pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')) }
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.glb': 'model/gltf-binary', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' }
/** Serves dist/ and opens it in a real Chromium. */
export async function open(opts = {}) {
  const root = opts.root ?? process.env.DIST ?? path.resolve(import.meta.dirname, '../../dist'), srv = http.createServer((q, r) => { let f = path.join(root, decodeURIComponent(new URL(q.url, 'http://x').pathname)); if (q.url.startsWith('/api/me')) { r.setHeader('content-type', 'application/json'); return r.end('{"enabled":false}') } if (f.endsWith('/')) f += 'index.html'; if (!f.startsWith(root) || !fs.existsSync(f)) { r.statusCode = 404; return r.end() } r.setHeader('content-type', T[path.extname(f)] ?? 'application/octet-stream'); fs.createReadStream(f).pipe(r) })
  await new Promise(r => srv.listen(0, r)); const url = `http://localhost:${srv.address().port}/`
  const browser = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), ctx = await browser.newContext({ viewport: { width: 1280, height: 760 }, ...opts, root: undefined }), page = await ctx.newPage(), errors = []
  page.on('pageerror', e => errors.push('pageerror: ' + e.message)); page.on('console', m => { if (m.type() === 'error' && !/favicon/.test(m.text())) errors.push('console: ' + m.text()) }); await page.goto(url)
  return { page, ctx, browser, url, errors, close: async () => { await browser.close(); srv.close() } }
}
export const S = page => page.evaluate(() => { const s = window.__jp.store.getState(); return { screen: s.screen, panel: s.panel, tab: s.tab, talk: s.talk?.id, fade: s.fade, g: s.g } })
