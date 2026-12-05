// Casos de uso de personajes: listar, cargar, guardar, duplicar, archivar, eliminar, exportar/importar.
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../infrastructure/db'
import { duplicateCharacter, newCharacter } from '../domain/factory'
import { recalcSlots } from '../domain/rules'
import type { Character, RollEntry } from '../domain/types'
import { exampleEduard } from '../data/examples'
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
  if (seeded) return
  if ((await db.characters.count()) === 0) await db.characters.add(exampleEduard())
  await db.settings.put({ key: 'seeded', value: true })
}

export async function addExample() {
  const c = exampleEduard()
  await db.characters.add(c)
  return c.id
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
