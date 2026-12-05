// Reglas puras de D&D 5.5e (Player's Handbook 2024 / SRD 5.2).
import type {
  Ability, Character, CharacterClass, CharacterFeature, CharacterSpell, CharacterWeapon,
  ClassId, Feature, SkillId, SlotState, Spell, Weapon,
} from './types'

export const abilityMod = (score: number) => Math.floor((score - 10) / 2)

export const fmtMod = (n: number) => (n >= 0 ? `+${n}` : `${n}`)

export const totalLevel = (c: Pick<Character, 'classes'>) =>
  Math.max(1, c.classes.reduce((s, k) => s + (k.level || 0), 0))

/** Bono de competencia por nivel total de personaje. */
export const proficiencyBonus = (level: number) => 2 + Math.floor((Math.max(1, Math.min(20, level)) - 1) / 4)

export const SKILL_ABILITY: Record<SkillId, Ability> = {
  acrobatics: 'dex', animalHandling: 'wis', arcana: 'int', athletics: 'str', deception: 'cha',
  history: 'int', insight: 'wis', intimidation: 'cha', investigation: 'int', medicine: 'wis',
  nature: 'int', perception: 'wis', performance: 'cha', persuasion: 'cha', religion: 'int',
  sleightOfHand: 'dex', stealth: 'dex', survival: 'wis',
}

export function prof(c: Character) {
  return proficiencyBonus(totalLevel(c))
}

/** Agotamiento 2024: −2 por nivel a las pruebas de d20. */
export const exhaustionPenalty = (c: Character) => -2 * (c.exhaustion || 0)

export function saveBonus(c: Character, a: Ability) {
  return abilityMod(c.abilities[a]) + (c.saveProficiencies.includes(a) ? prof(c) : 0)
}

export function skillBonus(c: Character, s: SkillId) {
  const lvl = c.skills[s] ?? 0
  return abilityMod(c.abilities[SKILL_ABILITY[s]]) + lvl * prof(c)
}

export const passive = (c: Character, s: SkillId) => 10 + skillBonus(c, s)

export const initiative = (c: Character) => abilityMod(c.abilities.dex) + (c.initiativeBonus || 0)

/** Velocidad efectiva: el agotamiento 2024 resta 5 pies por nivel. */
export const effectiveSpeed = (c: Character) => Math.max(0, c.speed - 5 * (c.exhaustion || 0))

export function spellAbility(c: Character): Ability | undefined {
  if (c.spellcastingAbility) return c.spellcastingAbility
  for (const k of c.classes) {
    const a = k.classId !== 'custom' ? CASTER_INFO[k.classId]?.ability : undefined
    if (a) return a
  }
  return undefined
}

export function spellSaveDC(c: Character) {
  const a = spellAbility(c)
  return a ? 8 + prof(c) + abilityMod(c.abilities[a]) : undefined
}

export function spellAttack(c: Character) {
  const a = spellAbility(c)
  return a ? prof(c) + abilityMod(c.abilities[a]) : undefined
}

// ---------- Lanzamiento de conjuros ----------

type CasterKind = 'full' | 'half' | 'pact' | 'none'
export const CASTER_INFO: Record<ClassId, { kind: CasterKind; ability?: Ability }> = {
  barbarian: { kind: 'none' },
  bard: { kind: 'full', ability: 'cha' },
  cleric: { kind: 'full', ability: 'wis' },
  druid: { kind: 'full', ability: 'wis' },
  fighter: { kind: 'none' },
  monk: { kind: 'none' },
  paladin: { kind: 'half', ability: 'cha' },
  ranger: { kind: 'half', ability: 'wis' },
  rogue: { kind: 'none' },
  sorcerer: { kind: 'full', ability: 'cha' },
  warlock: { kind: 'pact', ability: 'cha' },
  wizard: { kind: 'full', ability: 'int' },
}

/** Tabla de ranuras de lanzador completo (niveles 1-20 → ranuras por nivel 1-9). */
const FULL_SLOTS: number[][] = [
  [], [2], [3], [4, 2], [4, 3], [4, 3, 2], [4, 3, 3], [4, 3, 3, 1], [4, 3, 3, 2], [4, 3, 3, 3, 1],
  [4, 3, 3, 3, 2], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1], [4, 3, 3, 3, 2, 1, 1], [4, 3, 3, 3, 2, 1, 1],
  [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 2, 1, 1, 1, 1],
  [4, 3, 3, 3, 3, 1, 1, 1, 1], [4, 3, 3, 3, 3, 2, 1, 1, 1], [4, 3, 3, 3, 3, 2, 2, 1, 1],
]

/**
 * Nivel de lanzador para ranuras (reglas de multiclase 2024):
 * niveles completos + mitad de Paladín/Explorador (redondeo arriba)
 * + un tercio de Guerrero/Pícaro con subclase lanzadora (redondeo abajo).
 * Un solo lanzador "medio" usa su propia tabla, equivalente a ceil(nivel/2).
 */
export function casterLevel(classes: CharacterClass[]) {
  let full = 0, half = 0, third = 0
  for (const k of classes) {
    if (k.classId === 'custom') continue
    const kind = CASTER_INFO[k.classId].kind
    if (kind === 'full') full += k.level
    else if (kind === 'half') half += k.level
    else if (k.thirdCaster && (k.classId === 'fighter' || k.classId === 'rogue')) third += k.level
  }
  const lanzadores = classes.filter(k => k.classId !== 'custom' &&
    (CASTER_INFO[k.classId].kind === 'full' || CASTER_INFO[k.classId].kind === 'half' || k.thirdCaster)).length
  if (lanzadores === 1 && third > 0) return Math.ceil(third / 3) // tabla propia del lanzador de 1/3
  return full + Math.ceil(half / 2) + Math.floor(third / 3)
}

export function computeSpellSlots(classes: CharacterClass[]): number[] {
  const lvl = Math.min(20, casterLevel(classes))
  return FULL_SLOTS[lvl] ?? []
}

/** Magia de pacto del Brujo: [número de ranuras, nivel de ranura]. */
export function pactMagic(warlockLevel: number): { count: number; level: number } | undefined {
  if (warlockLevel < 1) return undefined
  const count = warlockLevel === 1 ? 1 : warlockLevel <= 10 ? 2 : warlockLevel <= 16 ? 3 : 4
  const level = warlockLevel <= 2 ? 1 : warlockLevel <= 4 ? 2 : warlockLevel <= 6 ? 3 : warlockLevel <= 8 ? 4 : 5
  return { count, level }
}

/** Recalcula ranuras conservando las ya gastadas. */
export function recalcSlots(c: Character): Pick<Character, 'spellSlots' | 'pactSlots'> {
  const maxes = computeSpellSlots(c.classes)
  const spellSlots: SlotState[] = maxes.map((max, i) => {
    const prev = c.spellSlots.find(s => s.level === i + 1)
    return { level: i + 1, max, used: Math.min(prev?.used ?? 0, max) }
  })
  const wl = c.classes.filter(k => k.classId === 'warlock').reduce((s, k) => s + k.level, 0)
  const pm = pactMagic(wl)
  const pactSlots = pm ? { level: pm.level, max: pm.count, used: Math.min(c.pactSlots?.used ?? 0, pm.count) } : undefined
  return { spellSlots, pactSlots }
}

// ---------- Asignaciones (biblioteca + override) ----------

export function resolve<T extends object>(base: T | undefined, override: Partial<T>): T {
  return { ...(base ?? ({} as T)), ...override }
}

/** Dados de un truco que escala con el nivel de personaje (5/11/17). */
export const cantripTier = (charLevel: number) => (charLevel >= 17 ? 4 : charLevel >= 11 ? 3 : charLevel >= 5 ? 2 : 1)

export function multiplyDice(dice: string, factor: number) {
  return dice.replace(/(\d*)d(\d+)/i, (_m, n, d) => `${(Number(n) || 1) * factor}d${d}`)
}

export function addDice(base: string, extra: string, times: number) {
  if (times <= 0) return base
  if (/^\d+$/.test(base.trim()) && /^\d+$/.test(extra.trim())) return String(Number(base) + Number(extra) * times)
  const m = /^(\d*)d(\d+)(.*)$/i.exec(base.trim())
  const e = /^(\d*)d(\d+)$/i.exec(extra.trim())
  if (m && e && m[2] === e[2]) {
    return `${(Number(m[1]) || 1) + (Number(e[1]) || 1) * times}d${m[2]}${m[3]}`
  }
  return `${base} + ${multiplyDice(extra, times)}`
}

/**
 * Fórmula de daño de un hechizo según nivel de personaje y nivel de ranura.
 * No confunde nivel del hechizo con nivel de ranura: el escalado solo usa la diferencia.
 */
export function spellDamageFormula(s: Spell, charLevel: number, slotLevel: number, mod: number) {
  if (!s.damage) return undefined
  let dice = s.damage.dice
  let beams = 1
  if (s.scaling.kind === 'cantripDice') dice = multiplyDice(dice, cantripTier(charLevel))
  if (s.scaling.kind === 'cantripBeams') beams = cantripTier(charLevel)
  if (s.scaling.kind === 'cantripSteps') dice = s.scaling.steps[cantripTier(charLevel) - 1] ?? dice
  if (s.scaling.kind === 'slot') dice = addDice(dice, s.scaling.perLevel, Math.max(0, slotLevel - s.level))
  const withMod = s.damage.addMod ? `${dice}${mod >= 0 ? '+' : ''}${mod}` : dice
  return { formula: withMod, beams, type: s.damage.type }
}

export function spellHealFormula(s: Spell, slotLevel: number, mod: number) {
  if (!s.heal) return undefined
  let dice = s.heal.dice
  if (s.scaling.kind === 'slot') dice = addDice(dice, s.scaling.perLevel, Math.max(0, slotLevel - s.level))
  return s.heal.addMod ? `${dice}${mod >= 0 ? '+' : ''}${mod}` : dice
}

// ---------- Armas ----------

export function weaponAbility(c: Character, w: Weapon, cw: CharacterWeapon): Ability {
  if (cw.ability) return cw.ability
  const ranged = w.category === 'simpleRanged' || w.category === 'martialRanged'
  const finesse = w.properties.some(p => /sutil|finesse/i.test(p))
  if (ranged) return 'dex'
  if (finesse) return abilityMod(c.abilities.dex) > abilityMod(c.abilities.str) ? 'dex' : 'str'
  return 'str'
}

export function weaponAttack(c: Character, w: Weapon, cw: CharacterWeapon) {
  const a = weaponAbility(c, w, cw)
  const toHit = abilityMod(c.abilities[a]) + (cw.proficient ? prof(c) : 0) + (cw.magicBonus || 0)
  const dmgMod = abilityMod(c.abilities[a]) + (cw.magicBonus || 0)
  const sign = dmgMod >= 0 ? '+' : ''
  return {
    ability: a,
    toHit,
    damage: dmgMod !== 0 ? `${w.damage}${sign}${dmgMod}` : w.damage,
    versatile: w.versatile ? (dmgMod !== 0 ? `${w.versatile}${sign}${dmgMod}` : w.versatile) : undefined,
  }
}

// ---------- Rasgos y recursos ----------

export function featureMaxUses(c: Character, f: Feature): number | undefined {
  if (f.usesFormula === 'prof') return prof(c)
  if (f.usesFormula) return Math.max(1, abilityMod(c.abilities[f.usesFormula]))
  return f.usesMax
}

// ---------- Descansos (2024) ----------

export interface RestContext {
  featureLookup: (cf: CharacterFeature) => Feature
}

/** Descanso corto: recupera ranuras de pacto y rasgos de recuperación corta. */
export function shortRest(c: Character, ctx: RestContext, hitDiceSpent = 0, hpGained = 0): Character {
  const features = c.features.map(cf => {
    const f = ctx.featureLookup(cf)
    return f.recovery === 'short' && !f.counter ? { ...cf, used: 0 } : cf
  })
  return {
    ...c,
    features,
    pactSlots: c.pactSlots ? { ...c.pactSlots, used: 0 } : undefined,
    hitDiceUsed: Math.min(totalLevel(c), c.hitDiceUsed + hitDiceSpent),
    hp: { ...c.hp, current: Math.min(c.hp.max, c.hp.current + hpGained) },
  }
}

/**
 * Descanso largo 2024: recupera todos los PG, todos los Dados de Golpe gastados,
 * todas las ranuras, reduce el agotamiento en 1 y restablece rasgos (corto/largo/alba).
 */
export function longRest(c: Character, ctx: RestContext): Character {
  const features = c.features.map(cf => {
    const f = ctx.featureLookup(cf)
    return f.recovery && f.recovery !== 'none' && f.recovery !== 'manual' && !f.counter ? { ...cf, used: 0 } : cf
  })
  return {
    ...c,
    features,
    hp: { ...c.hp, current: c.hp.max, temp: 0 },
    hitDiceUsed: 0,
    spellSlots: c.spellSlots.map(s => ({ ...s, used: 0 })),
    pactSlots: c.pactSlots ? { ...c.pactSlots, used: 0 } : undefined,
    exhaustion: Math.max(0, (c.exhaustion || 0) - 1),
    deathSaves: { success: 0, failure: 0 },
  }
}

/** Daño: primero se consumen los PG temporales. */
export function applyDamage(c: Character, amount: number): Character {
  let n = Math.max(0, Math.floor(amount))
  const temp = Math.max(0, c.hp.temp - n)
  n = Math.max(0, n - c.hp.temp)
  return { ...c, hp: { ...c.hp, temp, current: Math.max(0, c.hp.current - n) } }
}

export function applyHealing(c: Character, amount: number): Character {
  const n = Math.max(0, Math.floor(amount))
  const revived = c.hp.current === 0 && n > 0
  return {
    ...c,
    hp: { ...c.hp, current: Math.min(c.hp.max, c.hp.current + n) },
    deathSaves: revived ? { success: 0, failure: 0 } : c.deathSaves,
  }
}

/** Los PG temporales no se acumulan: se conserva el mayor. */
export const applyTempHp = (c: Character, amount: number): Character =>
  ({ ...c, hp: { ...c.hp, temp: Math.max(c.hp.temp, Math.floor(amount)) } })

export function spendSlot(c: Character, level: number, pact: boolean): Character | undefined {
  if (pact) {
    if (!c.pactSlots || c.pactSlots.used >= c.pactSlots.max) return undefined
    return { ...c, pactSlots: { ...c.pactSlots, used: c.pactSlots.used + 1 } }
  }
  const s = c.spellSlots.find(x => x.level === level)
  if (!s || s.used >= s.max) return undefined
  return { ...c, spellSlots: c.spellSlots.map(x => (x.level === level ? { ...x, used: x.used + 1 } : x)) }
}

/** Niveles de ranura con los que se puede lanzar un hechizo de cierto nivel. */
export function castableSlots(c: Character, spellLevel: number) {
  const opts: { level: number; pact: boolean; available: number }[] = []
  for (const s of c.spellSlots) {
    if (s.level >= spellLevel && s.max > 0) opts.push({ level: s.level, pact: false, available: s.max - s.used })
  }
  if (c.pactSlots && c.pactSlots.level >= spellLevel) {
    opts.push({ level: c.pactSlots.level, pact: true, available: c.pactSlots.max - c.pactSlots.used })
  }
  return opts
}

export const isPrepared = (cs: CharacterSpell) => cs.prepared || !!cs.alwaysPrepared
