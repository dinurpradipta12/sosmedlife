// node tools/qa/shoot.mjs shots.json out.png [cols] [size]
import { createServer } from 'vite'
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'
const pw = createRequire(import.meta.url)(path.join(execSync('npm root -g').toString().trim(), 'playwright')), root = path.resolve(import.meta.dirname, '../..')
const v = await createServer({ root, server: { port: 0, hmr: false }, logLevel: 'error' }); await v.listen(); const port = v.httpServer.address().port
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()))
await p.goto(`http://localhost:${port}/tools/qa/index.html`); await p.waitForFunction(() => window.shoot, null, { timeout: 60000 })
const r = await p.evaluate(([s, c, z]) => window.shoot(s, c, z), [JSON.parse(fs.readFileSync(process.argv[2], 'utf8')), +(process.argv[4] ?? 4), +(process.argv[5] ?? 420)]); fs.writeFileSync(process.argv[3], Buffer.from(r.png.split(',')[1], 'base64')); console.log('triangles', r.info.join(' ')); await b.close(); await v.close(); process.exit(0)
