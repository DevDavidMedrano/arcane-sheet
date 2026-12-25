// Arranque del servidor: API + la app compilada (dist/). Se ejecuta con `node server/index.ts`
// (Node 24 quita los tipos de TypeScript sin compilar).
import { serve } from '@hono/node-server'
import { serveStatic } from '@hono/node-server/serve-static'
import { createApp } from './app.ts'
import { Store } from './store.ts'

const env = (k: string, def?: string) => {
  const v = process.env[k] ?? def
  if (v === undefined || v === '') {
    console.error(`Falta la variable de entorno ${k}`)
    process.exit(1)
  }
  return v
}

const password = env('APP_PASSWORD')
const secret = env('SESSION_SECRET')
if (secret.length < 32) {
  console.error('SESSION_SECRET debe tener al menos 32 caracteres')
  process.exit(1)
}
const dataDir = env('DATA_DIR', './data')
const staticDir = env('STATIC_DIR', './dist')
const port = Number(env('PORT', '8080'))

const store = new Store(`${dataDir}/arcane.db`)
const app = createApp({ store, password, secret, secureCookie: env('COOKIE_SECURE', '1') === '1' })

// App compilada. El service worker y el index nunca se cachean para que las actualizaciones lleguen.
app.use('/*', async (c, next) => {
  await next()
  const p = c.req.path
  if (p === '/' || p.endsWith('.html') || p.endsWith('sw.js') || p.includes('workbox') || p.endsWith('.webmanifest')) {
    c.header('Cache-Control', 'no-cache')
  } else if (p.startsWith('/assets/')) {
    c.header('Cache-Control', 'public, max-age=31536000, immutable')
  }
})
app.use('/*', serveStatic({ root: staticDir }))
app.get('*', serveStatic({ root: staticDir, path: 'index.html' }))

// Respaldo diario (conserva 14) y uno al arrancar.
const backupDir = `${dataDir}/backups`
const doBackup = () => {
  try {
    console.log('Respaldo:', store.backup(backupDir))
  } catch (e) {
    console.error('Respaldo fallido:', e)
  }
}
doBackup()
setInterval(doBackup, 24 * 3_600_000).unref()

const server = serve({ fetch: app.fetch, port, hostname: '0.0.0.0' }, i =>
  console.log(`Arcane Sheet en http://localhost:${i.port} · ${store.count('character')} personajes`),
)

const stop = () => {
  server.close()
  store.close()
  process.exit(0)
}
process.on('SIGTERM', stop)
process.on('SIGINT', stop)
