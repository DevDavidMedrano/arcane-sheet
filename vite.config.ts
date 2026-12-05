import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  base: './',
  // 5173 lo usa otro proyecto (Barbería)
  server: { port: 5180 },
  preview: { port: 5181 },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      // el sitio va detrás de contraseña: el manifest debe pedirse con credenciales
      useCredentials: true,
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
  test: { environment: 'node' },
})
