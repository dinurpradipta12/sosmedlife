// node tools/qa/jalan.mjs out.png WxH cols "query" "query" ...
import { createServer } from 'vite'
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'
const pw = createRequire(import.meta.url)(path.join(execSync('npm root -g').toString().trim(), 'playwright')), root = path.resolve(import.meta.dirname, '../..'), [, , out, wh, cols, ...qs] = process.argv, [w, h] = wh.split('x').map(Number)
const v = await createServer({ root, server: { port: 0, hmr: false }, logLevel: 'error' }); await v.listen(); const port = v.httpServer.address().port
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), shots = []
for (const q of qs) { const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => console.log(e.message)); p.on('console', m => m.type() === 'error' && !/favicon|404/.test(m.text()) && console.log(m.text())); await p.goto(`http://localhost:${port}/tools/qa/drama.html?${q}`); await p.waitForFunction(() => window.done, null, { timeout: 90000 }).catch(() => console.log('belum selesai', q)); await p.waitForTimeout(400); shots.push((await p.screenshot()).toString('base64')); await p.close() }
const p = await b.newPage({ viewport: { width: w * +cols, height: h * Math.ceil(qs.length / +cols) } }); await p.setContent(`<body style="margin:0;display:grid;grid-template-columns:repeat(${cols},${w}px)">${shots.map(s => `<img src="data:image/png;base64,${s}">`).join('')}`); fs.writeFileSync(out, await p.screenshot()); await b.close(); await v.close(); process.exit(0)
