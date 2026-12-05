import { describe, expect, it } from 'vitest'
import {
  abilityMod, addDice, applyDamage, applyHealing, applyTempHp, casterLevel, computeSpellSlots, initiative, longRest,
  pactMagic, proficiencyBonus, saveBonus, shortRest, skillBonus, spellAttack, spellDamageFormula, spellSaveDC, weaponAttack,
} from './rules'
import { parseFormula, roll } from './dice'
import { exampleEduard } from '../data/examples'
import { SPELLS } from '../data/spells'
import { WEAPONS } from '../data/weapons'
import { FEATURES } from '../data/features'
import type { CharacterFeature, Feature } from './types'

const spell = (id: string) => SPELLS.find(s => s.id === `srd-${id}`)!
const weapon = (id: string) => WEAPONS.find(w => w.id === `srd-w-${id}`)!

describe('reglas básicas', () => {
  it('modificadores de característica', () => {
    expect(abilityMod(10)).toBe(0)
    expect(abilityMod(9)).toBe(-1)
    expect(abilityMod(18)).toBe(4)
    expect(abilityMod(1)).toBe(-5)
  })
  it('bono de competencia por nivel', () => {
    expect([1, 4, 5, 8, 9, 13, 17, 20].map(proficiencyBonus)).toEqual([2, 2, 3, 3, 4, 5, 6, 6])
  })
})

describe('Eduard (datos de la guía)', () => {
  const e = exampleEduard()
  it('CD 15, ataque +7, iniciativa +3', () => {
    expect(spellSaveDC(e)).toBe(15)
    expect(spellAttack(e)).toBe(7)
    expect(initiative(e)).toBe(3)
  })
  it('dos ranuras de pacto de nivel 4', () => {
    expect(e.pactSlots).toEqual({ level: 4, max: 2, used: 0 })
    expect(e.spellSlots).toEqual([])
  })
  it('dagas +6 1d4+3 y garrote +3 1d4', () => {
    const [dagger, club] = e.weapons
    expect(weaponAttack(e, weapon('dagger'), dagger)).toMatchObject({ toHit: 6, damage: '1d4+3' })
    expect(weaponAttack(e, weapon('club'), club)).toMatchObject({ toHit: 3, damage: '1d4' })
  })
  it('Explosión sobrenatural: dos rayos de 1d10+4 a nivel 7 con Explosión Agonizante', () => {
    const eb = { ...spell('eldritch-blast'), damage: { dice: '1d10', type: 'fuerza', addMod: true } }
    expect(spellDamageFormula(eb, 7, 0, 4)).toEqual({ formula: '1d10+4', beams: 2, type: 'fuerza' })
  })
  it('Marchitar 8d8 y Armadura de Agathys 20 con ranura 4', () => {
    expect(spellDamageFormula(spell('blight'), 7, 4, 4)?.formula).toBe('8d8')
    expect(spellDamageFormula(spell('armor-of-agathys'), 7, 4, 4)?.formula).toBe('20')
  })
  it('Shillelagh usa d10 a nivel 7 (reglas 2024)', () => {
    expect(spellDamageFormula(spell('shillelagh'), 7, 0, 4)?.formula).toBe('1d10+4')
  })
  it('salvaciones con competencia de Brujo', () => {
    expect(saveBonus(e, 'cha')).toBe(7)
    expect(saveBonus(e, 'str')).toBe(0)
    expect(skillBonus(e, 'arcana')).toBe(0)
  })
})

describe('ranuras de conjuro', () => {
  it('lanzador completo nivel 5', () => {
    expect(computeSpellSlots([{ classId: 'wizard', level: 5 }])).toEqual([4, 3, 2])
  })
  it('paladín 2024 tiene ranuras a nivel 1', () => {
    expect(computeSpellSlots([{ classId: 'paladin', level: 1 }])).toEqual([2])
    expect(computeSpellSlots([{ classId: 'paladin', level: 5 }])).toEqual([4, 2])
  })
  it('multiclase: Mago 3 + Paladín 3 = nivel de lanzador 5', () => {
    expect(casterLevel([{ classId: 'wizard', level: 3 }, { classId: 'paladin', level: 3 }])).toBe(5)
  })
  it('Caballero Arcano solo usa su tabla de 1/3', () => {
    expect(computeSpellSlots([{ classId: 'fighter', level: 3, thirdCaster: true }])).toEqual([2])
    expect(computeSpellSlots([{ classId: 'fighter', level: 7, thirdCaster: true }])).toEqual([4, 2])
  })
  it('magia de pacto', () => {
    expect(pactMagic(1)).toEqual({ count: 1, level: 1 })
    expect(pactMagic(11)).toEqual({ count: 3, level: 5 })
    expect(pactMagic(17)).toEqual({ count: 4, level: 5 })
  })
  it('escalado por ranura no confunde nivel de hechizo con nivel de ranura', () => {
    expect(spellDamageFormula(spell('fireball'), 9, 3, 0)?.formula).toBe('8d6')
    expect(spellDamageFormula(spell('fireball'), 9, 5, 0)?.formula).toBe('10d6')
    expect(addDice('1d4+1', '1d4', 2)).toBe('3d4+1')
  })
})

describe('PG y descansos', () => {
  const ctx = { featureLookup: (cf: CharacterFeature) => (FEATURES.find(f => f.id === cf.libraryId) ?? (cf.override as Feature)) }
  it('el daño consume primero los PG temporales', () => {
    let e = applyTempHp(exampleEduard(), 20)
    e = applyDamage(e, 25)
    expect(e.hp).toEqual({ max: 59, current: 54, temp: 0 })
    expect(applyHealing(e, 100).hp.current).toBe(59)
    expect(applyTempHp(applyTempHp(e, 10), 5).hp.temp).toBe(10)
  })
  it('descanso corto recupera pacto; largo recupera todo y baja agotamiento', () => {
    const e = exampleEduard()
    const spent = { ...e, pactSlots: { ...e.pactSlots!, used: 2 }, exhaustion: 2, hitDiceUsed: 3, hp: { ...e.hp, current: 10 },
      features: e.features.map(f => ({ ...f, used: 1 })) }
    const s = shortRest(spent, ctx)
    expect(s.pactSlots?.used).toBe(0)
    const l = longRest(spent, ctx)
    expect(l.hp.current).toBe(59)
    expect(l.hitDiceUsed).toBe(0)
    expect(l.exhaustion).toBe(1)
    const magical = l.features.find(f => f.libraryId === 'srd-f-magical-cunning')
    expect(magical?.used).toBe(0)
    // los contadores homebrew no se reinician
    expect(l.features.find(f => f.override.counter)?.used).toBe(1)
  })
})

describe('dados', () => {
  it('analiza fórmulas válidas y rechaza código', () => {
    expect(parseFormula('2d6+3')).not.toBeNull()
    expect(parseFormula('1d20 - 1d4 + 2')).not.toBeNull()
    expect(parseFormula('alert(1)')).toBeNull()
    expect(parseFormula('2d6*3')).toBeNull()
  })
  it('crítico duplica dados, no modificadores', () => {
    const r = roll('1d4+3', { critical: true, rng: () => 0 })!
    expect(r.total).toBe(2 + 3)
  })
  it('ventaja toma el mayor', () => {
    const seq = [0.1, 0.9]
    let i = 0
    const r = roll('1d20+5', { mode: 'advantage', rng: () => seq[i++] })!
    expect(r.natural).toBe(19)
    expect(r.total).toBe(24)
  })
})

describe('catálogo', () => {
  it('ids únicos y fórmulas válidas', () => {
    const ids = [...SPELLS, ...WEAPONS, ...FEATURES].map(x => x.id)
    expect(new Set(ids).size).toBe(ids.length)
    for (const s of SPELLS) if (s.damage) expect(parseFormula(s.damage.dice), s.id).not.toBeNull()
    for (const w of WEAPONS) expect(parseFormula(w.damage), w.id).not.toBeNull()
  })
  it('todos los registros tienen nombre en español e inglés', () => {
    for (const r of [...SPELLS, ...WEAPONS, ...FEATURES]) {
      expect(r.name.es, r.id).toBeTruthy()
      expect(r.name.en, r.id).toBeTruthy()
    }
  })
})
