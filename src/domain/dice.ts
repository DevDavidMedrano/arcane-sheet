// Motor de dados. Analiza fórmulas simples ("2d6+3", "1d20+5-1d4") sin ejecutar código del usuario.

export type RollMode = 'normal' | 'advantage' | 'disadvantage'

interface Term {
  sign: 1 | -1
  count?: number
  sides?: number
  value?: number
}

export function parseFormula(formula: string): Term[] | null {
  const clean = formula.replace(/\s+/g, '').toLowerCase()
  if (!clean || !/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(clean)) return null
  const terms: Term[] = []
  const re = /([+-]?)(\d*d\d+|\d+)/g
  let m: RegExpExecArray | null
  while ((m = re.exec(clean))) {
    const sign: 1 | -1 = m[1] === '-' ? -1 : 1
    const body = m[2]
    if (body.includes('d')) {
      const [n, s] = body.split('d')
      const count = n === '' ? 1 : Number(n)
      const sides = Number(s)
      if (count > 100 || sides < 1 || sides > 1000) return null
      terms.push({ sign, count, sides })
    } else {
      terms.push({ sign, value: Number(body) })
    }
  }
  return terms
}

export const isValidFormula = (f: string) => parseFormula(f) !== null

export type Rng = () => number
const defaultRng: Rng = () => {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const a = new Uint32Array(1)
    crypto.getRandomValues(a)
    return a[0] / 2 ** 32
  }
  return Math.random()
}

const die = (sides: number, rng: Rng) => 1 + Math.floor(rng() * sides)

export interface RollResult {
  total: number
  detail: string
  natural?: number // valor del d20 elegido, si la fórmula empieza con 1d20
  crit?: 'hit' | 'miss'
}

/**
 * Tira una fórmula.
 * - mode: ventaja/desventaja se aplica al primer 1d20.
 * - critical: duplica los dados (no los modificadores), regla de crítico 2024.
 */
export function roll(formula: string, opts: { mode?: RollMode; critical?: boolean; rng?: Rng } = {}): RollResult | null {
  const terms = parseFormula(formula)
  if (!terms) return null
  const rng = opts.rng ?? defaultRng
  let total = 0
  let natural: number | undefined
  let d20Applied = false
  const parts: string[] = []
  for (const t of terms) {
    const sign = t.sign === -1 ? '−' : parts.length ? '+' : ''
    if (t.value !== undefined) {
      total += t.sign * t.value
      parts.push(`${sign}${t.value}`)
      continue
    }
    const count = (t.count ?? 1) * (opts.critical ? 2 : 1)
    const sides = t.sides!
    if (sides === 20 && count === 1 && !d20Applied && opts.mode && opts.mode !== 'normal') {
      d20Applied = true
      const a = die(20, rng), b = die(20, rng)
      const pick = opts.mode === 'advantage' ? Math.max(a, b) : Math.min(a, b)
      natural = pick
      total += t.sign * pick
      parts.push(`${sign}[${a}, ${b} → ${pick}]`)
      continue
    }
    const rolls = Array.from({ length: count }, () => die(sides, rng))
    if (sides === 20 && count === 1 && natural === undefined) natural = rolls[0]
    total += t.sign * rolls.reduce((s, r) => s + r, 0)
    parts.push(`${sign}${count}d${sides}(${rolls.join(', ')})`)
  }
  const crit = natural === 20 ? 'hit' : natural === 1 ? 'miss' : undefined
  return { total, detail: parts.join(' '), natural, crit }
}
