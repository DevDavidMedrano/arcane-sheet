// Sesión con una contraseña compartida. El token es "vence.firma" con HMAC-SHA256; la firma
// incluye una huella de la contraseña, así que cambiarla cierra todas las sesiones abiertas.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto'

export const SESSION_DAYS = 180

const sha = (s: string) => createHash('sha256').update(s).digest()

export function passwordMatches(given: unknown, expected: string): boolean {
  if (typeof given !== 'string' || !expected) return false
  return timingSafeEqual(sha(given), sha(expected))
}

function sign(exp: number, password: string, secret: string) {
  return createHmac('sha256', secret).update(`${exp}.${sha(password).toString('hex')}`).digest('base64url')
}

export function makeToken(password: string, secret: string, now = Date.now()): string {
  const exp = now + SESSION_DAYS * 86_400_000
  return `${exp}.${sign(exp, password, secret)}`
}

export function tokenValid(token: string | undefined, password: string, secret: string, now = Date.now()): boolean {
  if (!token) return false
  const [expStr, sig] = token.split('.')
  const exp = Number(expStr)
  if (!Number.isFinite(exp) || exp < now || !sig) return false
  const good = Buffer.from(sign(exp, password, secret))
  const got = Buffer.from(sig)
  return good.length === got.length && timingSafeEqual(good, got)
}

/** Limita intentos de contraseña fallidos por IP (ventana deslizante sencilla en memoria). */
export class LoginLimiter {
  private fails = new Map<string, number[]>()
  private max: number
  private windowMs: number
  constructor(max = 10, windowMs = 15 * 60_000) {
    this.max = max
    this.windowMs = windowMs
  }

  blocked(ip: string, now = Date.now()) {
    const list = (this.fails.get(ip) ?? []).filter(t => now - t < this.windowMs)
    this.fails.set(ip, list)
    return list.length >= this.max
  }

  fail(ip: string, now = Date.now()) {
    const list = this.fails.get(ip) ?? []
    list.push(now)
    this.fails.set(ip, list)
    if (this.fails.size > 10_000) this.fails.clear()
  }

  reset(ip: string) {
    this.fails.delete(ip)
  }
}
