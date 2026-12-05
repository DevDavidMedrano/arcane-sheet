// Biblioteca: catálogo base (código) + registros propios/homebrew (IndexedDB).
import { useLiveQuery } from 'dexie-react-hooks'
import { useMemo } from 'react'
import { SPELLS } from '../data/spells'
import { WEAPONS } from '../data/weapons'
import { FEATURES, ITEMS } from '../data/features'
import { db } from '../infrastructure/db'
import { uid } from '../domain/factory'
import { resolve } from '../domain/rules'
import type {
  CharacterFeature, CharacterItem, CharacterSpell, CharacterWeapon, Feature, Item,
  LibraryKind, LibraryRecord, Spell, Weapon,
} from '../domain/types'

export const BUILTIN: { spell: Spell[]; weapon: Weapon[]; feature: Feature[]; item: Item[] } = {
  spell: SPELLS, weapon: WEAPONS, feature: FEATURES, item: ITEMS,
}

export interface Library {
  spell: Map<string, Spell>
  weapon: Map<string, Weapon>
  feature: Map<string, Feature>
  item: Map<string, Item>
  custom: Set<string>
}

function buildLibrary(custom: { kind: LibraryKind; data: LibraryRecord }[]): Library {
  const lib: Library = {
    spell: new Map(BUILTIN.spell.map(x => [x.id, x])),
    weapon: new Map(BUILTIN.weapon.map(x => [x.id, x])),
    feature: new Map(BUILTIN.feature.map(x => [x.id, x])),
    item: new Map(BUILTIN.item.map(x => [x.id, x])),
    custom: new Set(),
  }
  for (const r of custom) {
    ;(lib[r.kind] as Map<string, LibraryRecord>).set(r.data.id, r.data)
    lib.custom.add(r.data.id)
  }
  return lib
}

export function useLibrary(): Library {
  const custom = useLiveQuery(() => db.library.toArray(), [], [])
  return useMemo(() => buildLibrary(custom), [custom])
}

export async function saveLibraryRecord(kind: LibraryKind, data: LibraryRecord) {
  const id = data.id || `custom-${uid()}`
  await db.library.put({ id, kind, data: { ...data, id }, updatedAt: Date.now() })
  return id
}

export async function deleteLibraryRecord(id: string) {
  await db.library.delete(id)
}

// ----- Resolución de asignaciones -----
const blankSpell: Spell = {
  id: '', name: { es: 'Hechizo sin nombre' }, level: 0, school: 'evocation', classes: [], castingTime: 'Acción',
  range: '', duration: 'Instantánea', concentration: false, ritual: false, components: { v: false, s: false, m: false },
  scaling: { kind: 'none' }, description: '', source: 'Homebrew', edition: 'homebrew',
}
const blankWeapon: Weapon = {
  id: '', name: { es: 'Arma sin nombre' }, category: 'simpleMelee', damage: '1d4', damageType: 'contundente',
  properties: [], weightLb: 0, priceGp: 0, source: 'Homebrew', edition: 'homebrew',
}
const blankFeature: Feature = {
  id: '', name: { es: 'Rasgo sin nombre' }, category: 'other', description: '', source: 'Homebrew', edition: 'homebrew',
}
const blankItem: Item = {
  id: '', name: { es: 'Objeto sin nombre' }, category: 'Equipo', weightLb: 0, priceGp: 0, source: 'Homebrew', edition: 'homebrew',
}

export const BLANK = { spell: blankSpell, weapon: blankWeapon, feature: blankFeature, item: blankItem }

export const resolveSpell = (lib: Library, a: CharacterSpell): Spell =>
  resolve({ ...blankSpell, ...(a.libraryId ? lib.spell.get(a.libraryId) : {}) }, a.override)
export const resolveWeapon = (lib: Library, a: CharacterWeapon): Weapon =>
  resolve({ ...blankWeapon, ...(a.libraryId ? lib.weapon.get(a.libraryId) : {}) }, a.override)
export const resolveFeature = (lib: Library, a: CharacterFeature): Feature =>
  resolve({ ...blankFeature, ...(a.libraryId ? lib.feature.get(a.libraryId) : {}) }, a.override)
export const resolveItem = (lib: Library, a: CharacterItem): Item =>
  resolve({ ...blankItem, ...(a.libraryId ? lib.item.get(a.libraryId) : {}) }, a.override)

/**
 * Calcula el override mínimo: solo los campos que difieren del registro de biblioteca.
 * Así, si se corrige el catálogo, el personaje hereda lo que no haya personalizado.
 */
export function diffOverride<T extends object>(base: T | undefined, edited: T): Partial<T> {
  if (!base) return { ...edited }
  const out: Partial<T> = {}
  for (const k of Object.keys(edited) as (keyof T)[]) {
    if (k === 'id') continue
    if (JSON.stringify(edited[k]) !== JSON.stringify(base[k])) out[k] = edited[k]
  }
  return out
}
