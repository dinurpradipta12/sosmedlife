// Renders the town map and puts the pins where the places are. Usage: node tools/peta/render.mjs
import { execSync, spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
const require = createRequire(import.meta.url), root = path.resolve(import.meta.dirname, '../..'); let pw; try { pw = require('playwright') } catch { pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')) }
const v = spawn('npx', ['vite', '--port', '5199', '--strictPort'], { cwd: root, detached: true }); await new Promise(r => setTimeout(r, 3500))
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message))
try {
  await p.goto('http://localhost:5199/tools/peta/index.html'); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 90000 })
  fs.writeFileSync('/tmp/peta.png', Buffer.from((await p.evaluate(() => document.querySelector('canvas').toDataURL('image/png'))).split(',')[1], 'base64')); execSync(`python3 -c "from PIL import Image; Image.open('/tmp/peta.png').convert('RGB').resize((1920,1080),Image.LANCZOS).save('${root}/public/art/peta.webp',quality=86,method=6)"`)
  const pins = await p.evaluate(() => window.pins), f = root + '/src/content/areas.json', a = JSON.parse(fs.readFileSync(f, 'utf8')); for (const x of a) [x.x, x.y] = pins[x.id]; fs.writeFileSync(f, JSON.stringify(a)); console.log(pins)
} finally { await b.close(); process.kill(-v.pid) }
