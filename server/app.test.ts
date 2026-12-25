import { describe, expect, it } from 'vitest'
import { mkdtempSync, readdirSync, renameSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createApp } from './app.ts'
import { LoginLimiter, makeToken, tokenValid } from './auth.ts'
import { Store } from './store.ts'

const SECRET = 'x'.repeat(40)

function setup() {
  const store = new Store(':memory:')
  const app = createApp({ store, password: 'clave-de-prueba', secret: SECRET, secureCookie: false, limiter: new LoginLimiter(3) })
  return { store, app }
}

async function login(app: ReturnType<typeof setup>['app'], password = 'clave-de-prueba') {
  const r = await app.request('/api/login', { method: 'POST', body: JSON.stringify({ password }), headers: { 'content-type': 'application/json' } })
  return { r, cookie: r.headers.get('set-cookie')?.split(';')[0] ?? '' }
}

const char = (id: string, name = 'Eduard') => ({ id, name, classes: [] })

describe('auth', () => {
  it('token: válido, vencido, otra contraseña o firma alterada', () => {
    const t = makeToken('clave-de-prueba', SECRET, 1000)
    expect(tokenValid(t, 'clave-de-prueba', SECRET, 2000)).toBe(true)
    expect(tokenValid(t, 'otra', SECRET, 2000)).toBe(false)
    expect(tokenValid(t, 'clave-de-prueba', SECRET, Number.MAX_SAFE_INTEGER)).toBe(false)
    expect(tokenValid(t.slice(0, -2) + 'AA', 'clave-de-prueba', SECRET, 2000)).toBe(false)
    expect(tokenValid(undefined, 'clave-de-prueba', SECRET)).toBe(false)
  })

  it('sin sesión la API responde 401; health es público', async () => {
    const { app } = setup()
    expect((await app.request('/api/changes')).status).toBe(401)
    expect((await app.request('/api/health')).status).toBe(200)
  })

  it('contraseña incorrecta 401 y bloqueo tras varios intentos', async () => {
    const { app } = setup()
    for (let i = 0; i < 3; i++) expect((await login(app, 'mal')).r.status).toBe(401)
    expect((await login(app, 'clave-de-prueba')).r.status).toBe(429)
  })

  it('login correcto da cookie HttpOnly que abre la API', async () => {
    const { app } = setup()
    const { r, cookie } = await login(app)
    expect(r.status).toBe(200)
    expect(r.headers.get('set-cookie')).toMatch(/HttpOnly/i)
    expect((await app.request('/api/session', { headers: { cookie } })).status).toBe(200)
  })
})

describe('sincronización', () => {
  it('guardar, listar cambios desde una revisión y borrar', async () => {
    const { app } = setup()
    const { cookie } = await login(app)
    const h = { cookie, 'content-type': 'application/json' }
    const put = (id: string, data: unknown) => app.request(`/api/characters/${id}`, { method: 'PUT', headers: h, body: JSON.stringify({ data }) })

    expect((await put('a', char('a'))).status).toBe(200)
    const r2 = await (await put('b', char('b', 'Lia'))).json() as { rev: number }
    expect(r2.rev).toBe(2)

    const all = await (await app.request('/api/changes?since=0', { headers: h })).json() as { rev: number; changes: { id: string; data: unknown }[] }
    expect(all.rev).toBe(2)
    expect(all.changes.map(c => c.id)).toEqual(['a', 'b'])

    await app.request('/api/characters/a', { method: 'DELETE', headers: h })
    const since = await (await app.request('/api/changes?since=2', { headers: h })).json() as { changes: { id: string; data: unknown }[] }
    expect(since.changes).toEqual([{ kind: 'character', id: 'a', data: null, rev: 3 }])
  })

  it('rechaza documentos que no coinciden con la ruta o mal formados', async () => {
    const { app } = setup()
    const { cookie } = await login(app)
    const h = { cookie, 'content-type': 'application/json' }
    expect((await app.request('/api/characters/a', { method: 'PUT', headers: h, body: JSON.stringify({ data: char('b') }) })).status).toBe(400)
    expect((await app.request('/api/characters/a', { method: 'PUT', headers: h, body: 'no json' })).status).toBe(400)
    expect((await app.request('/api/otros/a', { method: 'PUT', headers: h, body: JSON.stringify({ data: char('a') }) })).status).toBe(404)
    expect((await app.request('/api/characters/..%2Fx', { method: 'PUT', headers: h, body: JSON.stringify({ data: char('../x') }) })).status).toBe(404)
    const lib = { id: 'custom-1', kind: 'spell', data: { id: 'custom-1' }, updatedAt: 1 }
    expect((await app.request('/api/library/custom-1', { method: 'PUT', headers: h, body: JSON.stringify({ data: lib }) })).status).toBe(200)
  })

  it('respaldo con VACUUM INTO conserva solo los últimos', () => {
    const dir = mkdtempSync(join(tmpdir(), 'arcane-'))
    const store = new Store(join(dir, 'a.db'))
    store.put('character', 'a', char('a'))
    for (let i = 0; i < 3; i++) {
      const f = store.backup(join(dir, 'b'), 2)
      // nombres con segundos: forzar distintos
      if (i < 2) renameSync(f, f.replace('.db', `-${i}.db`))
    }
    expect(readdirSync(join(dir, 'b')).length).toBe(2)
    store.close()
  })
})
