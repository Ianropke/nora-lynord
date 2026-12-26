/// <reference types="vitest" />
import fs from 'node:fs'
import path from 'node:path'
import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

/**
 * Injects built hashed app-shell assets (dist/assets/*) into dist/sw.js
 * and stamps a build-specific cache name so updates invalidate old caches.
 */
function injectPrecachePlugin(): Plugin {
  return {
    name: 'nora-inject-sw-precache',
    apply: 'build',
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist')
      const swPath = path.join(distDir, 'sw.js')
      const assetsDir = path.join(distDir, 'assets')
      if (!fs.existsSync(swPath)) return

      const assetUrls = fs.existsSync(assetsDir)
        ? fs
            .readdirSync(assetsDir)
            .filter((f) => !f.endsWith('.map'))
            .map((f) => `/assets/${f}`)
        : []

      let sw = fs.readFileSync(swPath, 'utf-8')
      const stamp = Date.now().toString(36)
      sw = sw.replace('nora-lynord-cache-v3', `nora-lynord-cache-${stamp}`)
      sw = sw.replace(
        '/*__PRECACHE_ASSETS__*/',
        assetUrls.map((u) => JSON.stringify(u)).join(', ')
      )
      fs.writeFileSync(swPath, sw, 'utf-8')
    },
  }
}

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    injectPrecachePlugin(),
  ],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/setupTests.ts'],
    globals: true,
  },
})
