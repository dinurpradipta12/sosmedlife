// Renders tools/foto/scenes.js to public/foto/*.webp with the game's own models. Usage: node tools/foto/render.mjs [id ...]
import { execSync, spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import fs from 'node:fs'
import path from 'node:path'
const require = createRequire(import.meta.url), root = path.resolve(import.meta.dirname, '../..'); let pw; try { pw = require('playwright') } catch { pw = require(path.join(execSync('npm root -g').toString().trim(), 'playwright')) }
const v = spawn('npx', ['vite', '--port', '5198', '--strictPort'], { cwd: root, detached: true }); await new Promise(r => setTimeout(r, 3500))
const b = await pw.chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log(m.text()))
await p.goto('http://localhost:5198/tools/foto/index.html'); await p.waitForFunction(() => document.title === 'ok', null, { timeout: 60000 }); const ids = process.argv.slice(2).length ? process.argv.slice(2) : await p.evaluate(() => window.ids)
fs.mkdirSync(root + '/public/foto', { recursive: true }); for (const id of ids) { try { const d = await p.evaluate(i => window.shoot(i), id); fs.writeFileSync(`${root}/public/foto/${id}.webp`, Buffer.from(d.split(',')[1], 'base64')) } catch (e) { console.log(id, e.message.split('\n')[0]) } }
await b.close(); process.kill(-v.pid)
