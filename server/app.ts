// API de Arcane Sheet: inicio de sesión con contraseña compartida y sincronización de
// personajes y registros propios de la biblioteca. Las rutas de la app (estáticos) se montan en index.ts.
import { Hono } from 'hono'
import { deleteCookie, getCookie, setCookie } from 'hono/cookie'
import { bodyLimit } from 'hono/body-limit'
import { LoginLimiter, SESSION_DAYS, makeToken, passwordMatches, tokenValid } from './auth.ts'
import { DOC_KINDS, type DocKind, type Store } from './store.ts'

export interface AppOptions {
  store: Store
  password: string
  secret: string
  /** Cookie solo por HTTPS (producción detrás de Caddy). */
  secureCookie: boolean
  limiter?: LoginLimiter
}

const COOKIE = 'arcane_session'
const MAX_BODY = 8 * 1024 * 1024 // retratos en data URL incluidos
const ID_RE = /^[A-Za-z0-9_-]{1,100}$/

const kindFromPath = (p: string): DocKind | undefined =>
  p === 'characters' ? 'character' : p === 'library' ? 'library' : undefined

/** Validación mínima: que sea el documento que dice ser. El contenido lo interpreta el cliente. */
function validDoc(kind: DocKind, id: string, data: unknown): data is Record<string, unknown> {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false
  const d = data as Record<string, unknown>
  if (d.id !== id) return false
  if (kind === 'character') return typeof d.name === 'string'
  return DOC_KINDS.includes(kind) && typeof d.kind === 'string' && !!d.data && typeof d.data === 'object'
}

export function createApp(o: AppOptions) {
  const limiter = o.limiter ?? new LoginLimiter()
  const app = new Hono()

  const clientIp = (c: { req: { header: (n: string) => string | undefined } }) =>
    c.req.header('x-forwarded-for')?.split(',')[0]?.trim() || 'local'

  app.use('/api/*', async (c, next) => {
    c.header('Cache-Control', 'no-store')
    await next()
  })

  app.get('/api/health', c => c.json({ ok: true }))

  app.post('/api/login', bodyLimit({ maxSize: 4096 }), async c => {
    const ip = clientIp(c)
    if (limiter.blocked(ip)) return c.json({ error: 'Demasiados intentos. Espera 15 minutos.' }, 429)
    const body = await c.req.json().catch(() => ({}))
    if (!passwordMatches((body as { password?: unknown }).password, o.password)) {
      limiter.fail(ip)
      return c.json({ error: 'Contraseña incorrecta' }, 401)
    }
    limiter.reset(ip)
    setCookie(c, COOKIE, makeToken(o.password, o.secret), {
      httpOnly: true,
      secure: o.secureCookie,
      sameSite: 'Lax',
      path: '/',
      maxAge: SESSION_DAYS * 86_400,
    })
    return c.json({ ok: true })
  })

  app.post('/api/logout', c => {
    deleteCookie(c, COOKIE, { path: '/', secure: o.secureCookie })
    return c.json({ ok: true })
  })

  // Todo lo demás de /api requiere sesión.
  app.use('/api/*', async (c, next) => {
    if (!tokenValid(getCookie(c, COOKIE), o.password, o.secret)) return c.json({ error: 'Sin sesión' }, 401)
    await next()
  })

  app.get('/api/session', c => c.json({ ok: true }))

  app.get('/api/changes', c => {
    const since = Math.max(0, Math.floor(Number(c.req.query('since') ?? 0)) || 0)
    return c.json(o.store.changesSince(since))
  })

  app.put('/api/:kind/:id', bodyLimit({ maxSize: MAX_BODY, onError: c => c.json({ error: 'Demasiado grande (máx. 8 MB)' }, 413) }), async c => {
    const kind = kindFromPath(c.req.param('kind'))
    const id = c.req.param('id')
    if (!kind || !ID_RE.test(id)) return c.json({ error: 'Ruta no válida' }, 404)
    const body = (await c.req.json().catch(() => null)) as { data?: unknown } | null
    if (!body || !validDoc(kind, id, body.data)) return c.json({ error: 'Documento no válido' }, 400)
    return c.json({ rev: o.store.put(kind, id, body.data) })
  })

  app.delete('/api/:kind/:id', c => {
    const kind = kindFromPath(c.req.param('kind'))
    const id = c.req.param('id')
    if (!kind || !ID_RE.test(id)) return c.json({ error: 'Ruta no válida' }, 404)
    return c.json({ rev: o.store.put(kind, id, null) })
  })

  app.all('/api/*', c => c.json({ error: 'No encontrado' }, 404))

  return app
}
