// Casos de uso de personajes: listar, cargar, guardar, duplicar, archivar, eliminar, exportar/importar.
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../infrastructure/db'
import { duplicateCharacter, newCharacter } from '../domain/factory'
import { recalcSlots } from '../domain/rules'
import type { Character, RollEntry } from '../domain/types'
import { AGONIZING, FOBIAS_Y_MANIAS, HORROR_COSMICO, NEW_REVIEW_NOTE, OLD_REVIEW_NOTE, exampleEduard } from '../data/examples'
import { notify } from './toast'

export const useCharacters = () =>
  useLiveQuery(() => db.characters.orderBy('updatedAt').reverse().toArray(), [])

export const useCharacter = (id: string | undefined) =>
  useLiveQuery(async () => (id ? (await db.characters.get(id)) ?? null : null), [id])

export async function saveCharacter(c: Character, opts: { silent?: boolean } = {}) {
  const next = c.autoSlots ? { ...c, ...recalcSlots(c) } : c
  await db.characters.put({ ...next, updatedAt: Date.now() })
  if (!opts.silent) notify('Guardado')
}

/** Aplica una transformación al personaje guardado (evita pisar cambios concurrentes). */
export async function updateCharacter(id: string, fn: (c: Character) => Character, opts?: { silent?: boolean }) {
  const cur = await db.characters.get(id)
  if (!cur) return
  await saveCharacter(fn(cur), opts)
}

export async function createCharacter(partial?: Partial<Character>) {
  const c = newCharacter(partial)
  await db.characters.add(c)
  return c.id
}

export async function duplicate(id: string) {
  const c = await db.characters.get(id)
  if (!c) return
  const copy = duplicateCharacter(c)
  await db.characters.add(copy)
  notify('Personaje duplicado')
  return copy.id
}

export async function removeCharacter(id: string) {
  await db.transaction('rw', db.characters, db.rolls, async () => {
    await db.characters.delete(id)
    await db.rolls.where('characterId').equals(id).delete()
  })
  notify('Personaje eliminado')
}

export async function seedExampleIfEmpty() {
  const seeded = await db.settings.get('seeded')
  if (!seeded) {
    if ((await db.characters.count()) === 0) await db.characters.add(exampleEduard())
    await db.settings.put({ key: 'seeded', value: true })
    await db.settings.put({ key: 'seedVersion', value: 6 })
    return
  }
  await upgradeExampleV2()
  await upgradeExampleV3()
  await upgradeExampleV4()
  await upgradeExampleV5()
  await upgradeExampleV6()
}

/**
 * v2: el Eduard de ejemplo de la guía (campaña "Campaña de ejemplo") se reemplaza una sola vez
 * por el Eduard real del usuario (ficha PDF + presentación), conservando su id.
 * No toca personajes creados por el usuario ni copias renombradas.
 */
async function upgradeExampleV2() {
  const v = (await db.settings.get('seedVersion'))?.value as number | undefined
  if ((v ?? 1) >= 2) return
  await db.transaction('rw', db.characters, db.settings, async () => {
    const olds = await db.characters.filter(c => c.name === 'Eduard Bruen' && c.campaign === 'Campaña de ejemplo').toArray()
    for (const old of olds) {
      const fresh = exampleEduard()
      await db.characters.put({ ...fresh, id: old.id, portrait: old.portrait, createdAt: old.createdAt })
    }
    await db.settings.put({ key: 'seedVersion', value: 2 })
  })
}

export async function addExample() {
  const c = exampleEduard()
  await db.characters.add(c)
  return c.id
}

/** v3: repara Explosión Agonizante (+CAR al daño) en el Eduard migrado en v2. */
async function upgradeExampleV3() {
  const v = (await db.settings.get('seedVersion'))?.value as number | undefined
  if ((v ?? 1) >= 3) return
  await db.transaction('rw', db.characters, db.settings, async () => {
    const eds = await db.characters.filter(c => isEduardHouse(c)).toArray()
    for (const c of eds) {
      const spells = c.spells.map(s => s.libraryId === 'srd-eldritch-blast' && !s.override.damage ? { ...s, override: { ...s.override, damage: AGONIZING } } : s)
      await db.characters.put({ ...c, spells })
    }
    await db.settings.put({ key: 'seedVersion', value: 3 })
  })
}

/** v4: Fobias y Manías con 1d100 y SHC sin suma automática (el jugador lleva la cuenta). */
async function upgradeExampleV4() {
  const v = (await db.settings.get('seedVersion'))?.value as number | undefined
  if ((v ?? 1) >= 4) return
  await db.transaction('rw', db.characters, db.settings, async () => {
    const eds = await db.characters.filter(c => isEduardHouse(c)).toArray()
    for (const c of eds) {
      const h = c.houseAbility!
      await db.characters.put({
        ...c,
        houseAbility: {
          ...h,
          counter: h.counter && { ...h.counter, autoOnSpellAttack: false },
          table: h.table && { ...h.table, die: h.table.die ?? 100 },
        },
      })
    }
    await db.settings.put({ key: 'seedVersion', value: 4 })
  })
}

const isEduardHouse = (c: Character) =>
  c.name === 'Eduard Bruen' && ['Horror Cósmico', HORROR_COSMICO.name].includes(c.houseAbility?.name ?? '')

/**
 * v5: tabla de Fobias y Manías corregida según el PDF numerado del usuario (100 entradas:
 * la 4 es «Horror Cósmico», la 99 Teratofobia, la 100 «Se repite»). Conserva SHC y resultados.
 */
async function upgradeExampleV5() {
  const v = (await db.settings.get('seedVersion'))?.value as number | undefined
  if ((v ?? 1) >= 5) return
  await db.transaction('rw', db.characters, db.settings, async () => {
    for (const c of await db.characters.filter(isEduardHouse).toArray()) {
      const h = c.houseAbility!
      await db.characters.put({
        ...c,
        houseAbility: { ...h, name: HORROR_COSMICO.name, quote: undefined, table: { title: 'Fobias y Manías', entries: [...FOBIAS_Y_MANIAS], die: 100 } },
      })
    }
    await db.settings.put({ key: 'seedVersion', value: 5 })
  })
}

/** v6: el usuario confirmó Brujo nivel 7; se cambia la nota de "revisar" solo si sigue intacta. */
async function upgradeExampleV6() {
  const v = (await db.settings.get('seedVersion'))?.value as number | undefined
  if ((v ?? 1) >= 6) return
  await db.transaction('rw', db.characters, db.settings, async () => {
    for (const c of await db.characters.filter(isEduardHouse).toArray()) {
      if (c.notes.includes(OLD_REVIEW_NOTE)) await db.characters.put({ ...c, notes: c.notes.replace(OLD_REVIEW_NOTE, NEW_REVIEW_NOTE) })
    }
    await db.settings.put({ key: 'seedVersion', value: 6 })
  })
}

// ----- Exportar / importar JSON -----
export interface ExportFile {
  app: 'arcane-sheet'
  version: 1
  exportedAt: string
  characters: Character[]
  library: unknown[]
}

export async function exportAll(): Promise<ExportFile> {
  return {
    app: 'arcane-sheet',
    version: 1,
    exportedAt: new Date().toISOString(),
    characters: await db.characters.toArray(),
    library: await db.library.toArray(),
  }
}

export async function importFile(json: unknown): Promise<{ characters: number; library: number }> {
  const f = json as Partial<ExportFile>
  if (!f || f.app !== 'arcane-sheet' || !Array.isArray(f.characters)) {
    throw new Error('El archivo no es una exportación válida de Arcane Sheet.')
  }
  const chars = f.characters.filter(c => c && typeof c.id === 'string' && typeof c.name === 'string')
  const lib = (Array.isArray(f.library) ? f.library : []) as { id: string }[]
  await db.transaction('rw', db.characters, db.library, async () => {
    // No pisa personajes existentes: si el id ya existe, importa como copia.
    for (const c of chars) {
      const exists = await db.characters.get(c.id)
      await db.characters.put(exists ? duplicateCharacter(c) : { ...newCharacter(), ...c })
    }
    for (const r of lib) if (r && typeof r.id === 'string') await db.library.put(r as never)
  })
  return { characters: chars.length, library: lib.length }
}

// ----- Historial de tiradas -----
export const useRolls = (characterId: string | undefined) =>
  useLiveQuery(
    () => db.rolls.where('characterId').equals(characterId ?? '').reverse().sortBy('at').then(r => r.slice(0, 50)),
    [characterId],
    [] as RollEntry[],
  )

export async function logRoll(r: RollEntry) {
  await db.rolls.add(r)
}

export async function clearRolls(characterId: string) {
  await db.rolls.where('characterId').equals(characterId).delete()
}
