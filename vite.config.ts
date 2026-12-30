import react from '@vitejs/plugin-react'
import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
/** Dev only: lets the content editor write validated JSON back to src/content. Never part of a build. */
const contentWriter: Plugin = { name: 'content-writer', apply: 'serve', configureServer(s) {
  s.middlewares.use('/__content', (req, res) => {
    const name = path.basename(req.url ?? ''), file = path.resolve('src/content', name + '.json'), local = /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(req.headers.host ?? '')
    if (req.method !== 'POST' || !local || !/^[a-z]+$/.test(name) || !fs.existsSync(file)) { res.statusCode = 400; res.end('ditolak'); return }
    let b = ''; req.on('data', d => (b += d)); req.on('end', () => { try { fs.writeFileSync(file, JSON.stringify(JSON.parse(b), null, 1)); res.end('ok') } catch { res.statusCode = 400; res.end('JSON tidak valid') } })
  }) } }
export default defineConfig({ base: './', plugins: [react(), contentWriter], build: { target: 'es2022', chunkSizeWarningLimit: 1500, rollupOptions: { output: { manualChunks: (id: string) => (/node_modules\/three\//.test(id) ? 'three' : undefined) } } } })
