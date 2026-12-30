import path from 'node:path'
import { defineConfig } from 'vite'
/** Builds the reference-sheet page. Separate from the game on purpose. */
export default defineConfig({ root: import.meta.dirname, base: './', publicDir: path.resolve(import.meta.dirname, '../../public'), build: { outDir: path.resolve(import.meta.dirname, '../../dist-sheets'), emptyOutDir: true, target: 'es2022', chunkSizeWarningLimit: 2000 } })
