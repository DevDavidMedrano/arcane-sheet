// Cloudflare Pages Function: protege TODO el sitio con usuario y contraseña (HTTP Basic Auth).
// Se ejecuta en el servidor de Cloudflare antes de entregar cualquier archivo.
//
// Configura en Cloudflare → tu proyecto → Settings → Variables and Secrets:
//   SITE_PASSWORD  (Secret, obligatoria)  la contraseña que compartirás con tus amigos
//   SITE_USER      (opcional)             usuario; si no existe, se acepta cualquier usuario
//
// La contraseña NUNCA va en el código: este repositorio es público.
// Si SITE_PASSWORD no está configurada, el sitio queda cerrado (falla segura).

export interface Env {
  SITE_PASSWORD?: string
  SITE_USER?: string
}

interface Context {
  request: Request
  env: Env
  next: () => Promise<Response>
}

const REALM = 'Arcane Sheet'

/** Comparación en tiempo constante para no filtrar la contraseña por tiempos de respuesta. */
function safeEqual(a: string, b: string): boolean {
  const enc = new TextEncoder()
  const x = enc.encode(a)
  const y = enc.encode(b)
  let diff = x.length ^ y.length
  const len = Math.max(x.length, y.length)
  for (let i = 0; i < len; i++) diff |= (x[i] ?? 0) ^ (y[i] ?? 0)
  return diff === 0
}

function decodeBasic(header: string | null): { user: string; pass: string } | null {
  if (!header || !header.startsWith('Basic ')) return null
  try {
    const bytes = Uint8Array.from(atob(header.slice(6).trim()), ch => ch.charCodeAt(0))
    const raw = new TextDecoder().decode(bytes)
    const i = raw.indexOf(':')
    if (i < 0) return null
    return { user: raw.slice(0, i), pass: raw.slice(i + 1) }
  } catch {
    return null
  }
}

function unauthorized(message: string): Response {
  return new Response(message, {
    status: 401,
    headers: {
      'WWW-Authenticate': `Basic realm="${REALM}", charset="UTF-8"`,
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  })
}

export async function onRequest({ request, env, next }: Context): Promise<Response> {
  const expected = env.SITE_PASSWORD
  if (!expected) {
    return new Response('Sitio cerrado: falta configurar SITE_PASSWORD en Cloudflare.', {
      status: 503,
      headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' },
    })
  }
  const cred = decodeBasic(request.headers.get('Authorization'))
  const userOk = !env.SITE_USER || (cred !== null && safeEqual(cred.user, env.SITE_USER))
  if (!cred || !userOk || !safeEqual(cred.pass, expected)) {
    return unauthorized('Necesitas la contraseña para entrar a Arcane Sheet.')
  }
  const res = await next()
  const out = new Response(res.body, res)
  out.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return out
}
