import { describe, expect, it } from 'vitest'
import { onRequest } from '../functions/_middleware'

const ok = () => Promise.resolve(new Response('<html>app</html>', { status: 200 }))
const req = (auth?: string) => new Request('https://x.pages.dev/', { headers: auth ? { Authorization: auth } : {} })
const basic = (user: string, pass: string) => `Basic ${btoa(`${user}:${pass}`)}`

describe('contraseña del sitio (Cloudflare Pages)', () => {
  it('sin SITE_PASSWORD el sitio queda cerrado', async () => {
    const r = await onRequest({ request: req(basic('a', 'b')), env: {}, next: ok })
    expect(r.status).toBe(503)
  })
  it('sin credenciales pide usuario y contraseña', async () => {
    const r = await onRequest({ request: req(), env: { SITE_PASSWORD: 'dragon' }, next: ok })
    expect(r.status).toBe(401)
    expect(r.headers.get('WWW-Authenticate')).toContain('Basic')
  })
  it('contraseña incorrecta → 401', async () => {
    const r = await onRequest({ request: req(basic('amigo', 'goblin')), env: { SITE_PASSWORD: 'dragon' }, next: ok })
    expect(r.status).toBe(401)
  })
  it('contraseña correcta deja pasar (cualquier usuario si no hay SITE_USER)', async () => {
    const r = await onRequest({ request: req(basic('amigo', 'dragon')), env: { SITE_PASSWORD: 'dragon' }, next: ok })
    expect(r.status).toBe(200)
    expect(await r.text()).toContain('app')
    expect(r.headers.get('X-Robots-Tag')).toContain('noindex')
  })
  it('con SITE_USER el usuario también debe coincidir', async () => {
    const env = { SITE_PASSWORD: 'dragon', SITE_USER: 'mesa' }
    expect((await onRequest({ request: req(basic('otro', 'dragon')), env, next: ok })).status).toBe(401)
    expect((await onRequest({ request: req(basic('mesa', 'dragon')), env, next: ok })).status).toBe(200)
  })
  it('contraseñas con acentos y dos puntos', async () => {
    const pass = 'contraseña:ñ'
    const header = `Basic ${btoa(String.fromCharCode(...new TextEncoder().encode(`x:${pass}`)))}`
    const r = await onRequest({ request: req(header), env: { SITE_PASSWORD: pass }, next: ok })
    expect(r.status).toBe(200)
  })
  it('cabecera malformada → 401', async () => {
    const r = await onRequest({ request: req('Basic %%%'), env: { SITE_PASSWORD: 'dragon' }, next: ok })
    expect(r.status).toBe(401)
  })
})
