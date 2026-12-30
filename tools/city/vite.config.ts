import path from 'node:path'
import { defineConfig } from 'vite'
export default defineConfig({ root: import.meta.dirname, base: './', publicDir: path.resolve(import.meta.dirname, '../../public'), build: { outDir: path.resolve(import.meta.dirname, '../../dist-city'), emptyOutDir: true, rollupOptions: { input: { index: path.resolve(import.meta.dirname, 'index.html'), assets: path.resolve(import.meta.dirname, 'assets.html') } }, target: 'es2022', chunkSizeWarningLimit: 2000 } })
