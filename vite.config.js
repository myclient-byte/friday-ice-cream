import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
export default defineConfig(({ mode }) => {
  process.env.VITE_SITE_URL ??= loadEnv(mode, '.').VITE_SITE_URL ?? '.' // your final address, needed for link previews
  return {
    base: './', plugins: [react()], define: { __TEST__: JSON.stringify(!!process.env.FRIDAY_TEST) },
    build: { target: ['es2020', 'safari15', 'chrome90', 'firefox90'], chunkSizeWarningLimit: 700, assetsInlineLimit: 0, rollupOptions: { output: { manualChunks: id => id.includes('node_modules/three/build') ? 'three' : id.includes('node_modules/react') || id.includes('node_modules/scheduler') ? 'react' : undefined } } },
  }
})
