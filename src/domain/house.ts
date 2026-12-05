// Reglas de la habilidad especial de la casa (homebrew). Puras y probadas.
import type { Character, HouseAbility, HouseCounter } from './types'

export const emptyHouseAbility = (): HouseAbility => ({
  name: '',
  description: '',
  results: [],
  extras: [],
})

/** Natural mínimo necesario en el d20 para ganar otro punto del contador (nunca menor que 2). */
export function counterThreshold(k: HouseCounter | undefined): number | undefined {
  if (!k || k.thresholdBase === undefined) return undefined
  return Math.max(2, k.thresholdBase - (k.thresholdStep ?? 1) * k.value)
}

/** Aplica el resultado natural de un ataque de conjuro. Devuelve el personaje y si ganó un punto. */
export function onSpellAttackNatural(c: Character, natural: number | undefined): { c: Character; gained: boolean } {
  const h = c.houseAbility
  const k = h?.counter
  const th = counterThreshold(k)
  if (!h || !k || !k.autoOnSpellAttack || th === undefined || natural === undefined || natural < th) {
    return { c, gained: false }
  }
  return { c: { ...c, houseAbility: { ...h, counter: { ...k, value: k.value + 1 } } }, gained: true }
}

/** Caras del dado de la tabla: el indicado o, si no, una por entrada. */
export const tableDie = (h: HouseAbility) => Math.max(1, h.table?.die || h.table?.entries.length || 1)

/** Entrada para un resultado 1..dado. Si el dado es mayor que la lista, los sobrantes usan la última entrada. */
export function tableEntry(h: HouseAbility, roll: number) {
  const e = h.table?.entries ?? []
  return e.length ? e[Math.min(roll, e.length) - 1] : undefined
}

/** "Se repite la tirada y se agrega otra…": la entrada indica tirar de nuevo. */
export const isRerollEntry = (text: string | undefined) => !!text && /se repite la tirada|vuelve a tirar|tira de nuevo/i.test(text)
