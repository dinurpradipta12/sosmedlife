// Copies dist/ to a new folder where models travel as JSON. Usage: node scripts/pack-models.mjs <new folder>
import fs from 'node:fs'
import path from 'node:path'
const out = path.resolve(process.argv[2]), dist = path.resolve(import.meta.dirname, '../dist')
if (fs.existsSync(out)) throw new Error('Folder tujuan sudah ada: ' + out)
fs.cpSync(dist, out, { recursive: true, filter: f => !/(\/sw\.js|\.webmanifest|textures|hebrew.*|cyrillic.*|vietnamese.*|nunito-extra.*|\.glb|\.mp3)$/.test(f) })
for (const f of fs.readdirSync(dist + '/models').filter(f => f.endsWith('.glb'))) fs.writeFileSync(`${out}/models/${f.replace('.glb', '.json')}`, JSON.stringify({ glb: fs.readFileSync(`${dist}/models/${f}`).toString('base64') }))
for (const f of fs.readdirSync(dist + '/suara')) fs.writeFileSync(`${out}/suara/${f.replace('.mp3', '.json')}`, JSON.stringify({ glb: fs.readFileSync(`${dist}/suara/${f}`).toString('base64') }))
const h = fs.readFileSync(out + '/index.html', 'utf8'); fs.writeFileSync(out + '/index.html', h.replace(/<link rel="manifest"[^>]*>/, '').replaceAll(' crossorigin', '').replace('<link rel="icon"', '<meta name="jp-models" content="json"><link rel="icon"'))
