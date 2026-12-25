import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
import { viteSingleFile } from 'vite-plugin-singlefile'

// Modo "pages": todo en un único index.html (JS, CSS y fuentes incrustados) para cifrarlo
// con StatiCrypt y publicarlo en GitHub Pages detrás de una contraseña.
// Modo "server": la app sincroniza con la API de server/ (en desarrollo, proxy a localhost:8080).
export default defineConfig(({ mode }) => ({
  base: './',
  // 5173 lo usa otro proyecto (Barbería)
  server: { port: 5180, proxy: mode === 'server' ? { '/api': 'http://localhost:8080' } : undefined },
  preview: { port: 5181 },
  build: mode === 'pages' ? { assetsInlineLimit: Number.MAX_SAFE_INTEGER, cssCodeSplit: false } : undefined,
  plugins: [
    react(),
    tailwindcss(),
    mode === 'pages' ? viteSingleFile() : VitePWA({
      registerType: 'autoUpdate',
      workbox: { navigateFallbackDenylist: [/^\/api\//] },
      includeAssets: ['icon.svg'],
      manifest: {
        name: 'Arcane Sheet — Fichas D&D 2024',
        short_name: 'Arcane Sheet',
        description: 'Fichas de personaje de Dungeons & Dragons 5.5e (2024) en español.',
        lang: 'es',
        theme_color: '#171717',
        background_color: '#F4EFE4',
        display: 'standalone',
        start_url: './',
        icons: [
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' },
        ],
      },
    }),
  ],
  test: { environment: 'node', include: ['src/**/*.test.ts', 'server/**/*.test.ts'] },
}))
