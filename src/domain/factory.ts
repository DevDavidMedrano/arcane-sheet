import type { Character, CharacterClass, ClassId } from './types'
import { recalcSlots } from './rules'

export const uid = () =>
  (typeof crypto !== 'undefined' && 'randomUUID' in crypto)
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`

export function newCharacter(partial: Partial<Character> = {}): Character {
  const now = Date.now()
  const base: Character = {
    id: uid(),
    name: 'Nuevo personaje',
    edition: '2024',
    species: '',
    background: '',
    classes: [{ classId: 'fighter', level: 1 }],
    xp: 0,
    languages: 'Común',
    abilities: { str: 10, dex: 10, con: 10, int: 10, wis: 10, cha: 10 },
    saveProficiencies: [],
    skills: {},
    otherProficiencies: '',
    hp: { max: 10, current: 10, temp: 0 },
    hitDiceUsed: 0,
    deathSaves: { success: 0, failure: 0 },
    ac: 10,
    speed: 30,
    initiativeBonus: 0,
    heroicInspiration: false,
    exhaustion: 0,
    conditions: [],
    autoSlots: true,
    spellSlots: [],
    spells: [],
    weapons: [],
    features: [],
    items: [],
    coins: { cp: 0, sp: 0, ep: 0, gp: 0, pp: 0 },
    notes: '',
    archived: false,
    createdAt: now,
    updatedAt: now,
    ...partial,
  }
  return base.autoSlots ? { ...base, ...recalcSlots(base) } : base
}

/** Copia profunda con ids nuevos (para "Duplicar"). */
export function duplicateCharacter(c: Character): Character {
  const copy: Character = structuredClone(c)
  const now = Date.now()
  return {
    ...copy,
    id: uid(),
    name: `${c.name} (copia)`,
    spells: copy.spells.map(s => ({ ...s, uid: uid() })),
    weapons: copy.weapons.map(s => ({ ...s, uid: uid() })),
    features: copy.features.map(s => ({ ...s, uid: uid() })),
    items: copy.items.map(s => ({ ...s, uid: uid() })),
    concentration: undefined,
    archived: false,
    createdAt: now,
    updatedAt: now,
  }
}

export const classLabel = (k: CharacterClass, names: Record<ClassId, string>) =>
  k.classId === 'custom' ? (k.customName || 'Clase personalizada') : names[k.classId]
