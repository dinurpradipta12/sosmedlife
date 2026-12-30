// node tools/qa/thumbs.mjs   Draws missing shop pictures straight from the game's own models.
import { createServer } from 'vite'
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'
const pw = createRequire(import.meta.url)(path.join(execSync('npm root -g').toString().trim(), 'playwright')), root = path.resolve(import.meta.dirname, '../..')
const items = JSON.parse(fs.readFileSync(root + '/src/content/items.json')), want = [...items.filter(i => i.prop).map(i => [i.id, i.prop]), ['wardrobe', 'wardrobe'], ['shelf', 'shelf'], ['kitchen', 'kitchenette'], ['dispenser', 'dispenser'], ['poster', 'poster']].filter(([id]) => !fs.existsSync(`${root}/public/thumbs/${id}.webp`))
const v = await createServer({ root, server: { port: 0, hmr: false }, logLevel: 'error' }); await v.listen()
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); await p.goto(`http://localhost:${v.httpServer.address().port}/tools/qa/index.html`); await p.waitForFunction(() => window.thumb, null, { timeout: 60000 })
for (const [id, prop] of want) { const u = await p.evaluate(x => window.thumb(x), prop); fs.writeFileSync(`${root}/public/thumbs/${id}.webp`, Buffer.from(u.split(',')[1], 'base64')); console.log(id) }
await b.close(); await v.close(); process.exit(0)
