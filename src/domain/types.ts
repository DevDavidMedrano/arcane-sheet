// Entidades del dominio. No dependen de React ni de la base de datos.

export type Edition = '2024' | '2014' | 'homebrew'

export type Ability = 'str' | 'dex' | 'con' | 'int' | 'wis' | 'cha'
export const ABILITIES: Ability[] = ['str', 'dex', 'con', 'int', 'wis', 'cha']

/** Nombre bilingüe: español obligatorio, inglés original opcional. */
export interface BiName {
  es: string
  en?: string
}

export type SkillId =
  | 'acrobatics' | 'animalHandling' | 'arcana' | 'athletics' | 'deception' | 'history'
  | 'insight' | 'intimidation' | 'investigation' | 'medicine' | 'nature' | 'perception'
  | 'performance' | 'persuasion' | 'religion' | 'sleightOfHand' | 'stealth' | 'survival'

/** 0 = sin competencia, 1 = competente, 2 = pericia */
export type ProficiencyLevel = 0 | 1 | 2

export type SpellSchool =
  | 'abjuration' | 'conjuration' | 'divination' | 'enchantment'
  | 'evocation' | 'illusion' | 'necromancy' | 'transmutation'

export type ClassId =
  | 'barbarian' | 'bard' | 'cleric' | 'druid' | 'fighter' | 'monk'
  | 'paladin' | 'ranger' | 'rogue' | 'sorcerer' | 'warlock' | 'wizard'

/** Cómo escala el daño de un hechizo. */
export type SpellScaling =
  | { kind: 'none' }
  | { kind: 'cantripDice' } // trucos: dados ×2/×3/×4 a niveles 5/11/17
  | { kind: 'cantripBeams' } // trucos tipo Explosión sobrenatural: rayos extra
  | { kind: 'cantripSteps'; steps: string[] } // el dado cambia por nivel 1/5/11/17 (Shillelagh)
  | { kind: 'slot'; perLevel: string } // dados extra por cada nivel de ranura sobre el base

export interface SourceInfo {
  source: string // p. ej. "SRD 5.2", "PHB 2024", "Homebrew"
  edition: Edition
}

export interface Spell extends SourceInfo {
  id: string
  name: BiName
  level: number // 0 = truco
  school: SpellSchool
  classes: ClassId[]
  castingTime: string
  range: string
  area?: string
  duration: string
  concentration: boolean
  ritual: boolean
  components: { v: boolean; s: boolean; m: boolean; material?: string; costGp?: number; consumed?: boolean }
  attack?: 'melee' | 'ranged'
  save?: Ability
  damage?: { dice: string; type: string; addMod?: boolean }
  heal?: { dice: string; addMod?: boolean }
  onSave?: string
  scaling: SpellScaling
  higherLevels?: string
  description: string
  notes?: string
  image?: string
}

export type WeaponCategory = 'simpleMelee' | 'simpleRanged' | 'martialMelee' | 'martialRanged'
export type WeaponMastery = 'cleave' | 'graze' | 'nick' | 'push' | 'sap' | 'slow' | 'topple' | 'vex'

export interface Weapon extends SourceInfo {
  id: string
  name: BiName
  category: WeaponCategory
  damage: string // "1d8"
  damageType: string // "cortante"
  versatile?: string
  properties: string[]
  range?: { normal: number; long: number }
  reach?: boolean
  mastery?: WeaponMastery
  weightLb: number
  priceGp: number
  description?: string
}

export type FeatureCategory =
  | 'classFeature' | 'subclassFeature' | 'invocation' | 'feat' | 'species' | 'background' | 'other'

/** Tipo de dote 2024: de origen (nivel 1), general (4+), estilo de combate o don épico (19+). */
export type FeatType = 'origin' | 'general' | 'fightingStyle' | 'epicBoon'

export type Recovery = 'none' | 'short' | 'long' | 'dawn' | 'manual'

export interface Feature extends SourceInfo {
  id: string
  name: BiName
  category: FeatureCategory
  featType?: FeatType
  className?: string
  subclass?: string
  levelRequired?: number
  prerequisites?: string
  activation?: string
  range?: string
  duration?: string
  save?: string
  usesMax?: number
  /** Fórmula simple para usos: 'prof' (bono de competencia) o un atributo ('cha'...) */
  usesFormula?: 'prof' | Ability
  recovery?: Recovery
  /** Contador acumulativo sin máximo fijo (p. ej. reglas homebrew) */
  counter?: boolean
  description: string
}

export interface Item extends SourceInfo {
  id: string
  name: BiName
  category: string
  weightLb: number
  priceGp: number
  description?: string
  attunement?: boolean
  charges?: number
}

export type LibraryKind = 'spell' | 'weapon' | 'feature' | 'item'
export type LibraryRecord = Spell | Weapon | Feature | Item

/** Asignación: referencia a la biblioteca + cambios propios de este personaje. */
export interface Assignment<T> {
  uid: string
  libraryId?: string // vacío = creado solo para este personaje
  override: Partial<T>
}

export interface CharacterSpell extends Assignment<Spell> {
  prepared: boolean
  alwaysPrepared?: boolean
}

export interface CharacterWeapon extends Assignment<Weapon> {
  quantity: number
  equipped: boolean
  proficient: boolean
  magicBonus: number
  ability?: Ability // forzar atributo de ataque
  notes?: string
}

export interface CharacterFeature extends Assignment<Feature> {
  used: number // usos gastados o valor del contador
}

export interface CharacterItem extends Assignment<Item> {
  quantity: number
  equipped?: boolean
  attuned?: boolean
  chargesUsed?: number
}

export interface CharacterClass {
  classId: ClassId | 'custom'
  customName?: string
  subclass?: string
  level: number
  /** Para multiclase de Guerrero/Pícaro con subclase lanzadora (Caballero Arcano / Embaucador Arcano) */
  thirdCaster?: boolean
}

export interface SlotState {
  level: number
  max: number
  used: number
}

export interface Familiar {
  name: string
  kind: string
  ac: number
  hpMax: number
  hpCurrent: number
  speed: string
  senses: string
  abilities: Record<Ability, number>
  actions: string
  notes: string
}

/**
 * Habilidad especial de la casa (homebrew de la mesa): cada personaje tiene una.
 * Es genérica: nombre, cita, reglas, un contador opcional con umbral que baja,
 * una tabla para tirar (p. ej. fobias/manías), resultados obtenidos y rasgos extra.
 */
export interface HouseCounter {
  label: string // "SHC"
  value: number
  /** Umbral para ganar uno nuevo: base − paso × valor (p. ej. 20 − SHC). Vacío = sin umbral. */
  thresholdBase?: number
  thresholdStep?: number
  /** Si una tirada de ataque de conjuro saca un natural ≥ umbral, suma 1 automáticamente. */
  autoOnSpellAttack?: boolean
}

export interface HouseTableResult {
  id: string
  roll: number
  text: string
  at: number
}

export interface HouseAbility {
  name: string
  quote?: string
  description: string
  counter?: HouseCounter
  /** die: caras del dado (p. ej. 100). Si sale más que el número de entradas, cuenta la última. */
  table?: { title: string; entries: string[]; die?: number }
  results: HouseTableResult[]
  extras: { name: string; description: string }[]
  notes?: string
}

export interface Coins {
  cp: number
  sp: number
  ep: number
  gp: number
  pp: number
}

export interface Character {
  id: string
  name: string
  player?: string
  portrait?: string // data URL
  campaign?: string
  edition: Edition
  species: string
  /** Subraza 2024: linaje, legado o ascendencia de la especie (p. ej. "Drow"). */
  lineage?: string
  background: string
  alignment?: string
  classes: CharacterClass[]
  xp: number
  languages: string
  abilities: Record<Ability, number>
  saveProficiencies: Ability[]
  skills: Partial<Record<SkillId, ProficiencyLevel>>
  otherProficiencies: string // armaduras, armas, herramientas
  hp: { max: number; current: number; temp: number }
  hitDiceUsed: number
  deathSaves: { success: number; failure: number }
  ac: number
  speed: number
  initiativeBonus: number
  heroicInspiration: boolean
  exhaustion: number
  conditions: string[]
  concentration?: string // uid del hechizo en concentración
  spellcastingAbility?: Ability
  autoSlots: boolean
  spellSlots: SlotState[] // niveles 1-9
  pactSlots?: SlotState
  spells: CharacterSpell[]
  weapons: CharacterWeapon[]
  features: CharacterFeature[]
  items: CharacterItem[]
  coins: Coins
  familiar?: Familiar
  houseAbility?: HouseAbility
  notes: string
  archived: boolean
  createdAt: number
  updatedAt: number
}

export interface RollEntry {
  id: string
  characterId?: string
  label: string
  formula: string
  detail: string
  total: number
  crit?: 'hit' | 'miss'
  at: number
}
