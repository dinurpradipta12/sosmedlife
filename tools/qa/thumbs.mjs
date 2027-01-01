// node tools/qa/thumbs.mjs   Draws missing shop pictures straight from the game's own models.
import { createServer } from 'vite'
import { createRequire } from 'node:module'
import { execSync } from 'node:child_process'
import path from 'node:path'
import fs from 'node:fs'
const pw = createRequire(import.meta.url)(path.join(execSync('npm root -g').toString().trim(), 'playwright')), root = path.resolve(import.meta.dirname, '../..')
const items = JSON.parse(fs.readFileSync(root + '/src/content/items.json')), want = [...items.filter(i => i.prop).map(i => [i.id, i.prop]), ['wardrobe', 'wardrobe'], ['shelf', 'shelf'], ['kitchen', 'kitchenette'], ['dispenser', 'dispenser'], ['poster', 'poster'], ...['sepeda_ku', 'motor_tua', 'motor_matic', 'mobil_kecil', 'mobil_keluarga'].map(x => [x, x]), ...[...fs.readFileSync(root + '/src/core/lahan.ts', 'utf8').matchAll(/\{ id: '(\w+)', prop: '(\w+)'/g)].map(m => ['lhn_' + m[1], m[2]])].filter(([id]) => !fs.existsSync(`${root}/public/thumbs/${id}.webp`))
const v = await createServer({ root, server: { port: 0, hmr: false }, logLevel: 'error' }); await v.listen()
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log(e.message)); await p.goto(`http://localhost:${v.httpServer.address().port}/tools/qa/index.html`); await p.waitForFunction(() => window.thumb, null, { timeout: 60000 })
for (const [id, prop] of want) { const u = await p.evaluate(x => window.thumb(x), prop); fs.writeFileSync(`${root}/public/thumbs/${id}.webp`, Buffer.from(u.split(',')[1], 'base64')); console.log(id) }
const W = { top_cardigan: '#a86a4a', top_grancardi: '#e9c9a0', bottom_shorts: '#8f8a68', bottom_knee: '#5a7ba6', shoes_sandals: '#7d4f38', shoes_vkicks: '#c3b0c0', hat_caping: '#e8bf74', bag_waistbag: '#e9803a', neck_scarf: '#c4574a', neck_towel: '#8fc3b4' }
for (const i of items.filter(i => i.wear && !fs.existsSync(`${root}/public/thumbs/${i.id}.webp`))) { const u = await p.evaluate(a => window.baju(...a), [i.base ?? 'masc', i.wear.part, i.wear.value, W[i.id] ?? '#b094ae']); fs.writeFileSync(`${root}/public/thumbs/${i.id}.webp`, Buffer.from(u.split(',')[1], 'base64')); console.log(i.id) }
await b.close(); await v.close(); process.exit(0)
