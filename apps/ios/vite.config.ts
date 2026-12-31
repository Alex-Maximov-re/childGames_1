import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const appRoot = fileURLToPath(new URL('.', import.meta.url))
const repoRoot = fileURLToPath(new URL('../..', import.meta.url))

export default defineConfig({
  root: appRoot,
  publicDir: fileURLToPath(new URL('../../public', import.meta.url)),
  plugins: [react()],
  base: './',
  server: {
    host: true,
    port: 5175,
    strictPort: true,
    fs: { allow: [repoRoot, appRoot] },
  },
  build: {
    rollupOptions: { output: { manualChunks: { react: ['react', 'react-dom'] } } },
    outDir: fileURLToPath(new URL('./dist', import.meta.url)),
    emptyOutDir: true,
    target: 'es2020',
  },
})
