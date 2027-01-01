import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { createHash } from 'node:crypto'
import { defineConfig, type Plugin } from 'vite'
/** Dev only: lets the content editor write validated JSON back to src/content. Never part of a build. */
const contentWriter: Plugin = { name: 'content-writer', apply: 'serve', configureServer(s) {
  s.middlewares.use('/__content', (req, res) => {
    const name = path.basename(req.url ?? ''), file = path.resolve('src/content', name + '.json'), local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host ?? '')
    if (req.method !== 'POST' || !local || !/^[a-z]+$/.test(name) || !fs.existsSync(file)) { res.statusCode = 400; res.end('ditolak'); return }
    let b = ''; req.on('data', d => (b += d)); req.on('end', () => { try { fs.writeFileSync(file, JSON.stringify(JSON.parse(b), null, 1)); res.end('ok') } catch { res.statusCode = 400; res.end('JSON tidak valid') } })
  }) } }
/** Every build carries an id. Open games compare it with version.json on the server to notice a new release. */
const BUILD = new Date().toISOString().replace(/\D/g, '').slice(0, 14)
const release: Plugin = { name: 'release', apply: 'build', generateBundle() { this.emitFile({ type: 'asset', fileName: 'version.json', source: JSON.stringify({ id: BUILD, notes: JSON.parse(fs.readFileSync('news.json', 'utf8')) }) }) } }
const SUARA = fs.readdirSync('public/suara').sort().reduce((h, f) => h.update(fs.readFileSync('public/suara/' + f)), createHash('sha1')).digest('hex').slice(0, 10)
const MODELS = fs.readdirSync('public/models').sort().reduce((h, f) => h.update(fs.readFileSync('public/models/' + f)), createHash('sha1')).digest('hex').slice(0, 10)
export default defineConfig({ base: './', define: { __BUILD__: JSON.stringify(BUILD), __MODELS__: JSON.stringify(MODELS), __SUARA__: JSON.stringify(SUARA) }, plugins: [react(), contentWriter, release], build: { target: 'es2022', chunkSizeWarningLimit: 1500, rollupOptions: { input: { main: 'index.html', statistik: 'statistik/index.html', sponsor: 'sponsor/index.html', feedback: 'feedback/index.html' }, output: { manualChunks: (id: string) => (/node_modules\/three\//.test(id) ? 'three' : undefined) } } } })
